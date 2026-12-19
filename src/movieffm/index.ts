import { GM_addStyle } from '../lib/dom/dom.js';
import { HIGHLIGHT_CSS, highlightCompletedItems } from './features/features.js';
import { LIST_ITEMS_SELECTOR } from './features/list-item-info.js';
import { mountListSortFilter } from './features/list-sort-filter.js';
import { createAutoNextEpisodeControl } from './features/player/auto-next-episode.js';
import { createEpisodeInfoPanel } from './features/player/episode-info-panel.js';
import { PLAYER_WRAPPER_SELECTOR } from './features/player/overlay-geometry.js';
import { watchSourceClickKeepEpisode } from './features/player/source-switch.js';

/**
 * 列表頁功能：掃描已完結項目並掛載動態重掃，
 * 容器不存在（如播放頁）時僅掃描一次。
 */
function setupCompletedItemsHighlight(): void
{
	highlightCompletedItems();

	const container = document.querySelector(LIST_ITEMS_SELECTOR);

	if (!container)
	{
		return;
	}

	const observer = new MutationObserver(() =>
	{
		highlightCompletedItems();
	});

	observer.observe(container, {
		childList: true,
		subtree: true,
	});
}

/**
 * 播放頁功能組裝：
 * - 集數資訊面板（目前集數、下一集、片源名稱）
 * - 自動切換下一集控制項（播放結束倒數、重疊時自動隱藏）
 * - 手動切換片源後自動恢復相同集數
 */
function setupPlayerFeatures(): void
{
	const mountPlayerFeatures = (): void =>
	{
		createEpisodeInfoPanel();
		createAutoNextEpisodeControl();
		watchSourceClickKeepEpisode();
	};

	if (document.querySelector(PLAYER_WRAPPER_SELECTOR))
	{
		mountPlayerFeatures();

		return;
	}

	/** 播放器容器可能晚於腳本執行才渲染，出現後中斷觀察並組裝 */
	const playerObserver = new MutationObserver(() =>
	{
		if (!document.querySelector(PLAYER_WRAPPER_SELECTOR))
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

	setupCompletedItemsHighlight();
	mountListSortFilter();
	setupPlayerFeatures();
}


main();
