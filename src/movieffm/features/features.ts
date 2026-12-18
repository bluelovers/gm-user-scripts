import { GM_addStyle } from '../../lib/dom/dom.js';

/**
 * 已完結動漫項目的邊框樣式
 *
 * 使用鮮明的紅色邊框搭配微弱的外發光，
 * 讓「全XX集」的項目在列表中一眼可辨。
 */
const HIGHLIGHT_CSS = `
	.item--completed {
		border: 2px solid #e74c3c !important;
		box-shadow: 0 0 8px rgba(231, 76, 60, 0.45) !important;
	}
`;

/**
 * 掃描頁面上所有 .module .content .items .item，
 * 若其 .upinfo 文字以「全」開頭，則加上醒目邊框。
 */
function highlightCompletedItems(): void
{
	const items = document.querySelectorAll('.module .content .items .item');

	items.forEach((item) =>
	{
		const upinfo = item.querySelector('.upinfo');

		if (!upinfo)
		{
			return;
		}

		const text = upinfo.textContent?.trim() ?? '';

		if (text.startsWith('全'))
		{
			item.classList.add('item--completed');
		}
	});
}

/**
 * 腳本入口
 */
export function main(): void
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
