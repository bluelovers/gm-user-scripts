import { GM_addStyle } from '../lib/dom/dom.js';
import { HIGHLIGHT_CSS, highlightCompletedItems } from './features/features.js';

/**
 * 腳本入口
 */
function main(): void
{
	GM_addStyle(HIGHLIGHT_CSS);

	highlightCompletedItems();

	// 動態內容：監聽容器變化，自動重新掃描
	const container = document.querySelector('.module .content .items');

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


main();
