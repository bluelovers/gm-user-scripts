import { captureFullscreenState, restoreFullscreenStateWhenReady } from './fullscreen-restore.js';
import { overlayVisibilityController } from './overlay-visibility.js';
import {
	clickEpisodeButtonInActiveGroup,
	getCurrentEpisodeIndex,
	getEpisodeButtonInActiveGroup,
	getFollowingEpisodeIndex,
	getPrecedingEpisodeIndex,
	getSelectedSourceButton,
} from './source-navigation.js';

/** 集數資訊面板的唯一 ID */
const EPISODE_INFO_PANEL_ID = 'vsd-episode-info-panel';

/** 資訊面板樣式：固定於畫面右側垂直置中；與倒數顯示共用同一位置（倒數出現時面板隱藏讓位） */
const EPISODE_INFO_PANEL_STYLE = 'position: fixed; right: 32px; top: 50%; transform: translateY(-50%); z-index: 10000; background: rgba(0, 0, 0, 0.75); color: #ffffff; font-size: 16px; line-height: 1.9; padding: 16px 20px; border-radius: 8px; user-select: none; transition: opacity 0.25s ease;';

/** 資訊面板顯示模式：狀態值的單一來源 */
export enum EnumEpisodePanelVisibility {
	/** 自動：與播放器重疊時透明化，指標移入才顯示（原行為） */
	AUTO = 'auto',

	/** 強制顯示：解除自動隱藏行為而恆顯示，倒數讓位時仍暫隱 */
	FORCED_VISIBLE = 'forced-visible',

	/** 手動隱藏：display 為 none，不受自動行為影響 */
	HIDDEN = 'hidden',
}

/** 目前顯示模式 */
let panelVisibility: EnumEpisodePanelVisibility = EnumEpisodePanelVisibility.AUTO;

/** 是否因倒數顯示而讓位隱藏：與顯示模式各自獨立，併同決定 display */
let isYieldedForCountdown = false;

/** 顯示模式變更回呼集合：供控制項切換鈕文字與模式同步 */
const visibilityListeners = new Set<(visibility: EnumEpisodePanelVisibility) => void>();

/** 同步面板 display：手動隱藏或倒數讓位時隱藏，其餘顯示 */
function syncPanelDisplay(): void
{
	const panel = document.getElementById(EPISODE_INFO_PANEL_ID);

	if (panel)
	{
		panel.style.display = panelVisibility === EnumEpisodePanelVisibility.HIDDEN || isYieldedForCountdown ? 'none' : 'block';
	}
}

/** 同步自動隱藏行為：僅自動模式登記覆蓋層顯示行為，其餘模式解除（強制顯示即不因重疊而透明化） */
function syncPanelOverlayBehavior(): void
{
	const panel = document.getElementById(EPISODE_INFO_PANEL_ID);

	if (!panel)
	{
		return;
	}

	if (panelVisibility === EnumEpisodePanelVisibility.AUTO)
	{
		overlayVisibilityController.register(panel);
	}
	else
	{
		overlayVisibilityController.unregister(panel);
	}
}

/** 集數導覽按鈕樣式：面板底部的上一集／下一集按鈕（端點時由 disabled 呈現停用） */
const EPISODE_NAV_BUTTON_STYLE = 'padding: 4px 12px; font-size: 14px; cursor: pointer; border-radius: 4px;';

/** 集數資訊面板的控制代碼 */
export interface IEpisodeInfoPanelHandle
{
	/** 面板元素 */
	panel: HTMLDivElement;

	/** 解除 class 監聽、幾何登記與面板掛載 */
	dispose(): void;
}

/**
 * 顯示或隱藏集數資訊面板（若存在）：倒數顯示佔用同一右側置中位置，
 * 兩者互相讓位（倒數顯示期間面板隱藏）；
 * 手動隱藏模式下不因讓位結束而重新顯示。
 *
 * @param visible - 是否顯示面板
 */
export function setEpisodeInfoPanelVisible(visible: boolean): void
{
	isYieldedForCountdown = !visible;
	syncPanelDisplay();
}

/** 取得目前顯示模式 */
export function getEpisodeInfoPanelVisibility(): EnumEpisodePanelVisibility
{
	return panelVisibility;
}

/**
 * 設定顯示模式並套用：同步自動隱藏行為與 display，並通知訂閱者。
 *
 * @param visibility - 目標顯示模式
 */
export function setEpisodeInfoPanelVisibility(visibility: EnumEpisodePanelVisibility): void
{
	if (panelVisibility === visibility)
	{
		return;
	}

	panelVisibility = visibility;
	syncPanelOverlayBehavior();
	syncPanelDisplay();

	visibilityListeners.forEach((listener) => listener(panelVisibility));
}

/**
 * 訂閱顯示模式變更：供控制項切換鈕文字與模式同步。
 *
 * @param listener - 顯示模式變更回呼
 * @returns 取消訂閱函式
 */
export function watchEpisodeInfoPanelVisibility(listener: (visibility: EnumEpisodePanelVisibility) => void): () => void
{
	visibilityListeners.add(listener);

	return function disposeWatchEpisodeInfoPanelVisibility(): void
	{
		visibilityListeners.delete(listener);
	};
}

/**
 * 讀取按鈕名稱：取第一個非空文字節點（徽章子元素如 <font>推薦N</font> 之前的名稱文字）。
 *
 * @param button - 按鈕元素
 * @returns 名稱文字；按鈕不存在時為空字串
 */
export function getButtonName(button: Element | null): string
{
	if (!button)
	{
		return '';
	}

	for (const child of button.childNodes)
	{
		const text = child.textContent?.trim();

		if (child.nodeType === Node.TEXT_NODE && text)
		{
			return text;
		}
	}

	return button.textContent?.trim() ?? '';
}

/**
 * 集數資訊面板：於畫面右側顯示目前集數、下一集與片源名稱，
 * 底部提供上一集／下一集按鈕（分組端點處停用），點擊即切換集數；
 * 以 MutationObserver 監聽 class 變更，切換片源或集數後自動更新。
 *
 * @returns 控制面板；頁面上已存在面板時為 null
 */
export function createEpisodeInfoPanel(): IEpisodeInfoPanelHandle | null
{
	/** 避免重複掛載：頁面上已存在面板時不再建立 */
	if (document.getElementById(EPISODE_INFO_PANEL_ID))
	{
		return null;
	}

	const panel = document.createElement('div');
	panel.id = EPISODE_INFO_PANEL_ID;
	panel.style.cssText = EPISODE_INFO_PANEL_STYLE;

	/** 建立一行資訊（標籤與值）並回傳值的 span 供更新 */
	function createInfoRow(labelText: string): HTMLSpanElement
	{
		const row = document.createElement('div');
		row.appendChild(document.createTextNode(labelText + '：'));

		const value = document.createElement('span');
		row.appendChild(value);
		panel.appendChild(row);

		return value;
	}

	const currentEpisodeValue = createInfoRow('目前集數');
	const nextEpisodeValue = createInfoRow('下一集');
	const sourceNameValue = createInfoRow('片源');

	/** 導覽列：面板底部的上一集／下一集按鈕，端點處停用 */
	const navRow = document.createElement('div');
	navRow.style.cssText = 'display: flex; gap: 8px; margin-top: 8px;';

	const previousButton = document.createElement('button');
	previousButton.type = 'button';
	previousButton.textContent = '上一集';
	previousButton.style.cssText = EPISODE_NAV_BUTTON_STYLE;

	const nextButton = document.createElement('button');
	nextButton.type = 'button';
	nextButton.textContent = '下一集';
	nextButton.style.cssText = EPISODE_NAV_BUTTON_STYLE;

	navRow.appendChild(previousButton);
	navRow.appendChild(nextButton);
	panel.appendChild(navRow);

	/** 切換集數後的全螢幕恢復監聽；新的切換會取消前一次尚未觸發的恢復 */
	let pendingFullscreenRestore: (() => void) | null = null;

	/**
	 * 切換集數並於影片就緒後恢復全螢幕：
	 * 切換可能使播放器退出網頁全螢幕或 element fullscreen，
	 * 故於點擊前記錄狀態、就緒後一併恢復（與自動切換下一集同一恢復路徑）。
	 *
	 * @param targetIndex - 目標集數索引；-1 時不切換
	 */
	function switchEpisode(targetIndex: number): void
	{
		if (targetIndex === -1)
		{
			return;
		}

		if (pendingFullscreenRestore)
		{
			pendingFullscreenRestore();
			pendingFullscreenRestore = null;
		}

		const snapshot = captureFullscreenState();

		clickEpisodeButtonInActiveGroup(targetIndex);
		pendingFullscreenRestore = restoreFullscreenStateWhenReady(snapshot);
	}

	/** 點擊上一集：已是分組第一集時按鈕停用，不會觸發 */
	previousButton.addEventListener('click', () =>
	{
		switchEpisode(getPrecedingEpisodeIndex());
	});

	/** 點擊下一集：已是分組最後一集時按鈕停用，不會觸發 */
	nextButton.addEventListener('click', () =>
	{
		switchEpisode(getFollowingEpisodeIndex());
	});

	/** 更新三行資訊與導覽按鈕可用性：名稱來自按鈕文字（第一個文字節點，不含徽章）；已是最後一集時下一集顯示「已是最後一集」 */
	function updateEpisodeInfo(): void
	{
		const followingIndex = getFollowingEpisodeIndex();

		currentEpisodeValue.textContent = getButtonName(getEpisodeButtonInActiveGroup(getCurrentEpisodeIndex()));
		nextEpisodeValue.textContent = followingIndex === -1 ? '已是最後一集' : getButtonName(getEpisodeButtonInActiveGroup(followingIndex));
		sourceNameValue.textContent = getButtonName(getSelectedSourceButton());

		previousButton.disabled = getPrecedingEpisodeIndex() === -1;
		nextButton.disabled = followingIndex === -1;
	}

	document.body.appendChild(panel);
	updateEpisodeInfo();

	/** 依目前顯示模式掛載自動隱藏行為並同步 display */
	syncPanelOverlayBehavior();
	syncPanelDisplay();

	/** 監聽 class 變更：切換片源或集數後資訊隨之更新 */
	const classObserver = new MutationObserver(updateEpisodeInfo);
	classObserver.observe(document.body, { attributes: true, attributeFilter: ['class'], subtree: true });

	return {
		panel,
		dispose: function disposeEpisodeInfoPanel(): void
		{
			classObserver.disconnect();

			/** 面板已卸載：取消尚未觸發的全螢幕恢復，避免卸載後仍變更全螢幕狀態 */
			if (pendingFullscreenRestore)
			{
				pendingFullscreenRestore();
				pendingFullscreenRestore = null;
			}

			overlayVisibilityController.unregister(panel);
			panel.remove();
		},
	};
}
