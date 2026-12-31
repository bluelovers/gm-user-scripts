import { GM_addStyle } from '../lib/dom/dom.js';
import { adBlocker } from './features/ad-blocker.js';
import { HIGHLIGHT_CSS, highlightCompletedItems } from './features/features.js';
import { LIST_ITEMS_SELECTOR } from './features/list-item-info.js';
import { mountListKeyboardNavigation } from './features/list-keyboard-navigation.js';
import { openListLinksInNewTab } from './features/list-open-in-new-tab.js';
import { mountListSortFilter } from './features/list-sort-filter.js';
import { createAutoNextEpisodeControl } from './features/player/auto-next-episode.js';
import { createAutoSourceSwitchControl } from './features/player/auto-source-switch.js';
import { createEpisodeInfoPanel } from './features/player/episode-info-panel.js';
import { getPlayerElement } from './features/player/overlay-geometry.js';
import { mountSourceLoadStatus } from './features/player/source-load-status.js';
import { watchSourceClickKeepEpisode } from './features/player/source-switch.js';

/**
 * 列表頁功能：掃描已完結項目與連結新分頁標記、掛載鍵盤導覽與動態重掃，
 * 容器不存在（如播放頁）時僅掃描一次。
 */
function setupListFeatures(): void
{
	/** 列表頁單次掃描：項目重繪後需重新套用標記 */
	const rescanListItems = (): void =>
	{
		highlightCompletedItems();
		openListLinksInNewTab();
	};

	rescanListItems();

	const container = document.querySelector(LIST_ITEMS_SELECTOR);

	if (!container)
	{
		return;
	}

	mountListKeyboardNavigation();

	const observer = new MutationObserver(rescanListItems);

	observer.observe(container, {
		childList: true,
		subtree: true,
	});
}

/**
 * 播放頁功能組裝：
 * - 集數資訊面板（目前集數、下一集、片源名稱，含上一集／下一集操作與顯示／隱藏切換）
 * - 自動切換下一集控制項（播放結束倒數、重疊時自動隱藏；頂部含資訊面板顯示模式切換鈕）
 * - 片源載入狀態邊框（切換或播放時檢查，成功藍色實線、逾時紅色虛線）
 * - 自動切換分流控制項（由目前分流往後逐一嘗試一輪，載入成功或一輪結束即停止）
 * - 手動切換片源後自動恢復相同集數
 */
function setupPlayerFeatures(): void
{
	const mountPlayerFeatures = (): void =>
	{
		createEpisodeInfoPanel();
		createAutoNextEpisodeControl();
		mountSourceLoadStatus();
		createAutoSourceSwitchControl();
		watchSourceClickKeepEpisode();
	};

	if (getPlayerElement())
	{
		mountPlayerFeatures();

		return;
	}

	/** 播放器容器可能晚於腳本執行才渲染，出現後中斷觀察並組裝 */
	const playerObserver = new MutationObserver(() =>
	{
		if (!getPlayerElement())
		{
			return;
		}

		playerObserver.disconnect();
		mountPlayerFeatures();
	});

	playerObserver.observe(document.body, { childList: true, subtree: true });
}

/**
 * 腳本入口
 */
function main(): void
{
	GM_addStyle(HIGHLIGHT_CSS);

	adBlocker();

	setupListFeatures();
	mountListSortFilter();
	setupPlayerFeatures();
}


main();
