import { VideoPlaybackState, watchVideoState } from '../video/state.js';
import { setEpisodeInfoPanelVisible } from './episode-info-panel.js';
import { overlayPlacementController } from './overlay-geometry.js';
import { overlayVisibilityController } from './overlay-visibility.js';
import { clickEpisodeButtonInActiveGroup, getNextEpisodeIndex } from './source-navigation.js';

/** 自動切換下一集勾選控制項的唯一 ID */
const AUTO_NEXT_CONTROL_ID = 'vsd-auto-next-control';

/** 自動切換下一集倒數顯示的唯一 ID */
const AUTO_NEXT_COUNTDOWN_ID = 'vsd-auto-next-countdown';

/** 自動切換下一集的倒數秒數：播放結束後倒數至零即自動點擊下一集 */
const AUTO_NEXT_COUNTDOWN_SECONDS = 10;

/** 自動切換下一集控制項的控制代碼 */
export interface AutoNextEpisodeHandle
{
	/** 勾選框元素 */
	checkbox: HTMLInputElement;

	/** 解除倒數、狀態監聽、幾何登記與控制項掛載 */
	dispose(): void;
}

/**
 * 自動切換下一集控制項：於頁面掛載勾選框；勾選時於播放結束後顯示倒數
 * （AUTO_NEXT_COUNTDOWN_SECONDS 秒），歸零即自動點擊下一集
 * （getNextEpisodeIndex，於作用中集數所在分組內循環）。
 *
 * 倒數可經取消按鈕取消；取消勾選亦會取消倒數。
 * 播放結束偵測沿用 watchVideoState，故 video 元素重建時自動重新綁定。
 *
 * @returns 控制代碼；頁面上已存在控制項時為 null
 */
export function createAutoNextEpisodeControl(): AutoNextEpisodeHandle | null
{
	/** 避免重複掛載：頁面上已存在控制項時不再建立 */
	if (document.getElementById(AUTO_NEXT_CONTROL_ID))
	{
		return null;
	}

	let countdownTimer: ReturnType<typeof setInterval> | null = null;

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

	const control = document.createElement('div');
	control.id = AUTO_NEXT_CONTROL_ID;
	control.style.cssText = 'position: fixed; right: 16px; z-index: 9999; background: rgba(0, 0, 0, 0.75); color: #ffffff; padding: 8px 12px; border-radius: 4px; font-size: 14px; user-select: none;';

	const checkboxLabel = document.createElement('label');
	checkboxLabel.appendChild(checkbox);
	checkboxLabel.appendChild(document.createTextNode(' 播放結束後自動切換下一集'));
	control.appendChild(checkboxLabel);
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

	/** 開始倒數：每秒更新倒數文字，歸零時隱藏倒數並自動點擊下一集；倒數期間隱藏集數資訊面板（讓位） */
	function startCountdown(): void
	{
		hideCountdown();

		let remaining = AUTO_NEXT_COUNTDOWN_SECONDS;
		countdownText.textContent = remaining + ' 秒後自動切換下一集';
		countdownDisplay.style.display = 'block';
		setEpisodeInfoPanelVisible(false);

		countdownTimer = setInterval(() =>
		{
			remaining -= 1;

			if (remaining <= 0)
			{
				hideCountdown();
				clickEpisodeButtonInActiveGroup(getNextEpisodeIndex());
			}
			else
			{
				countdownText.textContent = remaining + ' 秒後自動切換下一集';
			}
		}, 1000);
	}

	cancelButton.addEventListener('click', hideCountdown);
	checkbox.addEventListener('change', () =>
	{
		if (!checkbox.checked)
		{
			hideCountdown();
		}
	});

	const disposeWatch = watchVideoState((state) =>
	{
		if (state === VideoPlaybackState.ENDED && checkbox.checked)
		{
			startCountdown();
		}
	});

	return {
		checkbox,
		dispose: function disposeAutoNextEpisode(): void
		{
			hideCountdown();
			disposeWatch();
			overlayPlacementController.unregister(control);
			overlayVisibilityController.unregister(control);
			control.remove();
			countdownDisplay.remove();
		},
	};
}
