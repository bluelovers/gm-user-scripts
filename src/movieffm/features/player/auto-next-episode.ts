import { GM_addStyle } from '../../../lib/dom/dom.js';
import { getLastUserActivityTime, watchUserActivity } from '../../../lib/event/user-activity.js';
import { readStoredValue, writeStoredValue } from '../../../lib/storage/local-storage.js';
import { EnumVideoPlaybackState, getVideoElement, watchVideoState } from '../video/state.js';
import {
	EnumEpisodePanelVisibility,
	getButtonName,
	getEpisodeInfoPanelVisibility,
	setEpisodeInfoPanelVisible,
	setEpisodeInfoPanelVisibility,
	watchEpisodeInfoPanelVisibility,
} from './episode-info-panel.js';
import { captureFullscreenState, mergeFullscreenSnapshot, restoreFullscreenState } from './fullscreen-restore.js';
import type { IFullscreenSnapshot } from './fullscreen-restore.js';
import { overlayPlacementController } from './overlay-geometry.js';
import { overlayVisibilityController } from './overlay-visibility.js';
import { clickEpisodeButtonInActiveGroup, getEpisodeButtonInActiveGroup, getFollowingEpisodeIndex } from './source-navigation.js';

/** 自動切換下一集勾選控制項的唯一 ID */
const AUTO_NEXT_CONTROL_ID = 'vsd-auto-next-control';

/** 自動切換下一集倒數顯示的唯一 ID */
const AUTO_NEXT_COUNTDOWN_ID = 'vsd-auto-next-countdown';

/** 自動切換下一集的倒數秒數：播放結束後倒數至零即自動點擊下一集 */
const AUTO_NEXT_COUNTDOWN_SECONDS = 10;

/** 連續無活動而暫停自動切換的集數門檻：連續兩集未偵測到使用者活動即暫停 */
const INACTIVITY_PAUSE_EPISODE_COUNT = 2;

/** 自動切換下一集勾選狀態的儲存鍵：跨頁面載入記憶 */
const AUTO_NEXT_CHECKED_STORAGE_KEY = 'movieffm:auto-next-checked';

/** 就緒自動播放勾選狀態的儲存鍵：跨頁面載入記憶 */
const AUTO_NEXT_AUTOPLAY_STORAGE_KEY = 'movieffm:auto-next-autoplay';

/** 控制項標籤樣式：上下填充擴大點擊區，hover 變色以辨識可點擊範圍 */
const AUTO_NEXT_LABEL_CSS = `
	#vsd-auto-next-control label {
		display: block;
		padding: 4px 0;
		cursor: pointer;
	}
	#vsd-auto-next-control label:hover {
		color: #9ed8ff;
		background: rgba(255, 255, 255, 0.12);
		border-radius: 3px;
	}
`;

/** 資訊面板顯示切換鈕樣式：置於勾選項上方的獨立一列 */
const PANEL_TOGGLE_BUTTON_STYLE = 'display: block; width: 100%; margin-bottom: 4px; padding: 4px 8px; font-size: 14px; cursor: pointer; border-radius: 4px;';

/** 自動切換下一集控制項的控制代碼 */
export interface IAutoNextEpisodeHandle
{
	/** 自動切換下一集勾選框元素 */
	checkbox: HTMLInputElement;

	/** 就緒自動播放選項的勾選框元素 */
	autoplayCheckbox: HTMLInputElement;

	/** 解除倒數、狀態監聽、幾何登記與控制項掛載 */
	dispose(): void;
}

/**
 * 自動切換下一集控制項：於頁面掛載勾選框；勾選時於播放結束後顯示倒數
 * （AUTO_NEXT_COUNTDOWN_SECONDS 秒），歸零即自動點擊下一集
 * （getFollowingEpisodeIndex，不循環）。
 * 已是最後一集時不倒數、不切換，改顯示「已經是最後一集」常駐提示
 * （不主動消失，由取消按鈕或取消勾選關閉）；倒數提示會併入下一集名稱（不存在時省略）。
 *
 * 另提供就緒自動播放選項：勾選時，切換下一集後於影片就緒（canplay）時自動播放；
 * 切換前若處於全螢幕（element fullscreen）或網頁全螢幕（播放器的網頁全螢幕功能），
 * 就緒後一併試圖恢復兩者再播放。
 *
 * 倒數可經取消按鈕取消；取消勾選亦會取消倒數。
 * 播放結束偵測沿用 watchVideoState，故 video 元素重建時自動重新綁定。
 *
 * 無活動暫停：連續 INACTIVITY_PAUSE_EPISODE_COUNT 集未偵測到使用者活動
 * （按鍵、滑鼠）即暫停自動切換並顯示常駐提示，勾選狀態保留；
 * 暫停期間的活動僅記錄標記，於下次播放結束時才恢復切換，
 * 勾選狀態變更亦會清除暫停狀態。
 *
 * 資訊面板切換：控制項頂部提供切換鈕，供手機等難以觸發 hover 的裝置主動操作；
 * 模式循環為自動 → 強制顯示 → 隱藏 → 回到自動，鈕文字顯示下一次操作。
 *
 * @returns 控制代碼；頁面上已存在控制項時為 null
 */
export function createAutoNextEpisodeControl(): IAutoNextEpisodeHandle | null
{
	/** 避免重複掛載：頁面上已存在控制項時不再建立 */
	if (document.getElementById(AUTO_NEXT_CONTROL_ID))
	{
		return null;
	}

	GM_addStyle(AUTO_NEXT_LABEL_CSS);

	let countdownTimer: ReturnType<typeof setInterval> | null = null;

	/** 因連續無活動而暫停自動切換：保留勾選狀態，於下次播放結束且期間曾有活動時恢復 */
	let isPausedForInactivity = false;

	/** 暫停期間是否曾偵測到使用者活動：於下次播放結束時決定是否恢復 */
	let hasActivitySincePause = false;

	/** 連續未偵測到使用者活動的集數計數 */
	let inactiveEpisodeStreak = 0;

	/** 目前集數的活動觀察視窗起點（毫秒時間戳）：每次播放結束時結算一次 */
	let activityWindowStart = Date.now();

	/** 影片就緒自動播放的狀態監聽解除函式；尚未觸發或已觸發完成時為 null */
	let pendingAutoplayWatch: (() => void) | null = null;

	/** 切換前的全螢幕狀態快照：倒數啟動與歸零點擊前記錄，影片就緒後試圖恢復 */
	let pendingFullscreenSnapshot: IFullscreenSnapshot | null = null;

	/** 倒數顯示：固定於畫面右側中間的獨立元素，large 字級與醒目紅底 */
	const countdownDisplay = document.createElement('div');
	countdownDisplay.id = AUTO_NEXT_COUNTDOWN_ID;
	countdownDisplay.style.cssText = 'position: fixed; right: 32px; top: 50%; transform: translateY(-50%); z-index: 10000; background: #ff3b30; color: #ffffff; font-size: 32px; font-weight: bold; padding: 24px 32px; border-radius: 8px; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.35); text-align: center; user-select: none;';
	countdownDisplay.style.display = 'none';

	/** 倒數文字：子元素，每秒由倒數計時器更新（與取消按鈕並存於倒數顯示內） */
	const countdownText = document.createElement('span');
	countdownDisplay.appendChild(countdownText);

	/** 取消按鈕：位於倒數顯示內，隨倒數顯示一同隱藏 */
	const cancelButton = document.createElement('button');
	cancelButton.type = 'button';
	cancelButton.textContent = '取消';
	cancelButton.style.cssText = 'display: block; margin: 16px auto 0; padding: 8px 24px; font-size: 16px; font-weight: normal; background: #ffffff; color: #ff3b30; border: none; border-radius: 4px; cursor: pointer;';
	countdownDisplay.appendChild(cancelButton);

	const checkbox = document.createElement('input');
	checkbox.type = 'checkbox';

	/** 勾選狀態跨頁面載入記憶：預設為未勾選 */
	checkbox.checked = readStoredValue(AUTO_NEXT_CHECKED_STORAGE_KEY, false);

	/** 就緒自動播放選項：切換下一集後，影片就緒時自動開始播放 */
	const autoplayCheckbox = document.createElement('input');
	autoplayCheckbox.type = 'checkbox';
	autoplayCheckbox.checked = readStoredValue(AUTO_NEXT_AUTOPLAY_STORAGE_KEY, false);

	const control = document.createElement('div');
	control.id = AUTO_NEXT_CONTROL_ID;
	control.style.cssText = 'position: fixed; right: 16px; z-index: 9999; background: rgba(0, 0, 0, 0.75); color: #ffffff; padding: 8px 12px; border-radius: 4px; font-size: 14px; user-select: none;';

	/** 資訊面板顯示切換鈕：手機等難以觸發 hover 的裝置改以按鈕主動顯示／隱藏資訊面板 */
	const panelToggleButton = document.createElement('button');
	panelToggleButton.type = 'button';
	panelToggleButton.style.cssText = PANEL_TOGGLE_BUTTON_STYLE;
	control.appendChild(panelToggleButton);

	/** 切換鈕文字：依目前顯示模式顯示下一次操作（自動→顯示、顯示→隱藏、隱藏→自動） */
	function renderPanelToggleButton(): void
	{
		const visibility = getEpisodeInfoPanelVisibility();

		if (visibility === EnumEpisodePanelVisibility.FORCED_VISIBLE)
		{
			panelToggleButton.textContent = '隱藏資訊';
		}
		else if (visibility === EnumEpisodePanelVisibility.HIDDEN)
		{
			panelToggleButton.textContent = '回到自動';
		}
		else
		{
			panelToggleButton.textContent = '顯示資訊';
		}
	}

	renderPanelToggleButton();

	/** 面板顯示模式可能由其他來源變更，鈕文字隨之同步 */
	const disposePanelVisibilityWatch = watchEpisodeInfoPanelVisibility(renderPanelToggleButton);

	/** 下一個顯示模式：自動 → 強制顯示 → 隱藏 → 回到自動（循環，任一模式皆可回到自動） */
	function getNextPanelVisibility(): EnumEpisodePanelVisibility
	{
		const current = getEpisodeInfoPanelVisibility();

		if (current === EnumEpisodePanelVisibility.AUTO)
		{
			return EnumEpisodePanelVisibility.FORCED_VISIBLE;
		}

		return current === EnumEpisodePanelVisibility.FORCED_VISIBLE
			? EnumEpisodePanelVisibility.HIDDEN
			: EnumEpisodePanelVisibility.AUTO;
	}

	panelToggleButton.addEventListener('click', () =>
	{
		setEpisodeInfoPanelVisibility(getNextPanelVisibility());
	});

	const checkboxLabel = document.createElement('label');
	checkboxLabel.appendChild(checkbox);
	checkboxLabel.appendChild(document.createTextNode(' 播放結束後自動切換下一集'));
	control.appendChild(checkboxLabel);

	/** 第二列選項：獨立區塊，避免與第一列選項擠在同一行（區塊與 hover 樣式由 AUTO_NEXT_LABEL_CSS 提供） */
	const autoplayLabel = document.createElement('label');
	autoplayLabel.appendChild(autoplayCheckbox);
	autoplayLabel.appendChild(document.createTextNode(' 切換後影片就緒時自動播放'));
	control.appendChild(autoplayLabel);
	document.body.appendChild(control);
	document.body.appendChild(countdownDisplay);

	/** 勾選控制項採右下角偏移定位：與播放器控制區重疊時上移避開（偏移量由幾何計算） */
	overlayPlacementController.register(control);

	/** 與播放器矩形重疊時透明化隱藏，指標移入控制項範圍才顯示 */
	overlayVisibilityController.register(control);

	/** 隱藏倒數顯示（含取消按鈕）並停止倒數計時器；集數資訊面板讓回位置 */
	function hideCountdown(): void
	{
		if (countdownTimer !== null)
		{
			clearInterval(countdownTimer);
			countdownTimer = null;
		}

		countdownDisplay.style.display = 'none';
		setEpisodeInfoPanelVisible(true);
	}

	/** 更新倒數文字：秒數併入即將切換的下一集名稱（名稱不存在時省略） */
	function renderCountdownText(remaining: number, nextEpisodeLabel: string): void
	{
		countdownText.textContent = remaining + ' 秒後自動切換下一集' + nextEpisodeLabel;
	}

	/**
	 * 顯示「已經是最後一集」常駐提示：無可切換目標故不啟動倒數、不主動消失，
	 * 由取消按鈕或取消勾選關閉；倒數顯示與集數資訊面板共用位置，故面板讓位。
	 */
	function showLastEpisodeNotice(): void
	{
		countdownText.textContent = '已經是最後一集';
		countdownDisplay.style.display = 'block';
		setEpisodeInfoPanelVisible(false);
	}

	/**
	 * 因連續無活動暫停自動切換：保留勾選狀態並顯示常駐提示，
	 * 於下次播放結束且期間曾偵測到使用者活動時才恢復切換。
	 */
	function pauseForInactivity(): void
	{
		isPausedForInactivity = true;
		hasActivitySincePause = false;
		countdownText.textContent = '連續' + INACTIVITY_PAUSE_EPISODE_COUNT + '集無活動，已暫停自動切換';
		countdownDisplay.style.display = 'block';
		setEpisodeInfoPanelVisible(false);
	}

	/**
	 * 觸發自動下一集後，等待影片就緒（canplay）即自動播放；
	 * 沿用 watchVideoState，故切換過程重建 video 元素時自動重新綁定。
	 * 播放請求被瀏覽器自動播放政策拒絕時靜默忽略，不中斷後續流程。
	 * 切換前曾處於全螢幕（pendingFullscreenSnapshot）時，就緒後先恢復全螢幕再播放。
	 */
	function playVideoWhenReady(): void
	{
		/** 前一次就緒監聽尚未觸發時先解除，避免重複掛載 */
		if (pendingAutoplayWatch)
		{
			pendingAutoplayWatch();
			pendingAutoplayWatch = null;
		}

		pendingAutoplayWatch = watchVideoState((state) =>
		{
			if (state !== EnumVideoPlaybackState.LOADED)
			{
				return;
			}

			const dispose = pendingAutoplayWatch;
			pendingAutoplayWatch = null;

			if (dispose)
			{
				dispose();
			}

			const video = getVideoElement();

			/** 切換過程可能退出全螢幕（element 與網頁全螢幕），就緒後一併試圖恢復 */
			if (pendingFullscreenSnapshot)
			{
				restoreFullscreenState(pendingFullscreenSnapshot);
				pendingFullscreenSnapshot = null;
			}

			if (video && video.paused)
			{
				void video.play().catch(() => undefined);
			}
		});
	}

	/** 開始倒數：每秒更新倒數文字，歸零時隱藏倒數並自動點擊下一集；倒數期間隱藏集數資訊面板（讓位） */
	function startCountdown(): void
	{
		/** 暫停中：本次播放結束前未偵測到活動則維持暫停（提示保留，不啟動倒數） */
		if (isPausedForInactivity && !hasActivitySincePause)
		{
			return;
		}

		hideCountdown();

		/** 暫停期間曾偵測到活動：本次播放結束即恢復自動切換，倒數照常啟動 */
		if (isPausedForInactivity)
		{
			isPausedForInactivity = false;
			hasActivitySincePause = false;
			inactiveEpisodeStreak = 0;
			activityWindowStart = getLastUserActivityTime();
		}

		const followingIndex = getFollowingEpisodeIndex();

		/** 已是最後一集：無可切換目標，改顯示常駐提示，不啟動倒數 */
		if (followingIndex === -1)
		{
			showLastEpisodeNotice();

			return;
		}

		/** 結算本集的活動：連續 INACTIVITY_PAUSE_EPISODE_COUNT 集未偵測到活動即暫停 */
		const hasActivity = getLastUserActivityTime() >= activityWindowStart;
		inactiveEpisodeStreak = hasActivity ? 0 : inactiveEpisodeStreak + 1;
		activityWindowStart = Date.now();

		if (inactiveEpisodeStreak >= INACTIVITY_PAUSE_EPISODE_COUNT)
		{
			pauseForInactivity();

			return;
		}

		/** 記錄目前全螢幕狀態（element fullscreen 與網頁全螢幕）：切換後可能被退出，於影片就緒時試圖恢復 */
		pendingFullscreenSnapshot = captureFullscreenState();

		/** 下一集名稱：倒數期間集數資訊面板已讓位隱藏，併入倒數提示讓使用者得知切換目標 */
		const nextEpisodeName = getButtonName(getEpisodeButtonInActiveGroup(followingIndex));
		const nextEpisodeLabel = nextEpisodeName ? '（' + nextEpisodeName + '）' : '';

		let remaining = AUTO_NEXT_COUNTDOWN_SECONDS;
		renderCountdownText(remaining, nextEpisodeLabel);
		countdownDisplay.style.display = 'block';
		setEpisodeInfoPanelVisible(false);

		countdownTimer = setInterval(() =>
		{
			remaining -= 1;

			if (remaining <= 0)
			{
				hideCountdown();

				/** 倒數期間集數可能被手動切換，歸零時重新判定目標 */
				const targetIndex = getFollowingEpisodeIndex();

				/** 此時已是最後一集：不回首集，改顯示常駐提示 */
				if (targetIndex === -1)
				{
					showLastEpisodeNotice();

					return;
				}

				/** 點擊前再取一次全螢幕狀態（倒數期間可能被手動切換全螢幕），與倒數啟動時的記錄取併集 */
				pendingFullscreenSnapshot = mergeFullscreenSnapshot(pendingFullscreenSnapshot, captureFullscreenState());

				clickEpisodeButtonInActiveGroup(targetIndex);

				if (autoplayCheckbox.checked)
				{
					playVideoWhenReady();
				}
			}
			else
			{
				renderCountdownText(remaining, nextEpisodeLabel);
			}
		}, 1000);
	}

	cancelButton.addEventListener('click', hideCountdown);
	checkbox.addEventListener('change', () =>
	{
		hideCountdown();

		/** 勾選狀態變更即重新開始無活動觀察：清除暫停狀態與無活動計數 */
		isPausedForInactivity = false;
		hasActivitySincePause = false;
		inactiveEpisodeStreak = 0;
		activityWindowStart = Date.now();

		writeStoredValue(AUTO_NEXT_CHECKED_STORAGE_KEY, checkbox.checked);
	});

	/** 就緒自動播放的勾選狀態跨頁面載入記憶 */
	autoplayCheckbox.addEventListener('change', () =>
	{
		writeStoredValue(AUTO_NEXT_AUTOPLAY_STORAGE_KEY, autoplayCheckbox.checked);
	});

	/** 暫停期間偵測到使用者活動：僅記錄標記，於下次播放結束時才恢復切換 */
	const disposeActivityWatch = watchUserActivity(() =>
	{
		hasActivitySincePause = true;
	});

	const disposeWatch = watchVideoState((state) =>
	{
		if (state === EnumVideoPlaybackState.ENDED && checkbox.checked)
		{
			startCountdown();
		}
	});

	return {
		checkbox,
		autoplayCheckbox,
		dispose: function disposeAutoNextEpisode(): void
		{
			hideCountdown();

			if (pendingAutoplayWatch)
			{
				pendingAutoplayWatch();
				pendingAutoplayWatch = null;
			}

			disposeWatch();
			disposeActivityWatch();
			disposePanelVisibilityWatch();
			overlayPlacementController.unregister(control);
			overlayVisibilityController.unregister(control);
			control.remove();
			countdownDisplay.remove();
		},
	};
}
