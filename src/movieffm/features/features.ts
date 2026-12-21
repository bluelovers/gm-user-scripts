import { GM_addStyle } from '../../lib/dom/dom.js';
import { LIST_ITEM_SELECTOR, isCompletedItem } from './list-item-info.js';

/**
 * 已完結動漫項目的邊框樣式
 *
 * 使用鮮明的紅色邊框搭配微弱的外發光，
 * 讓「全XX集」的項目在列表中一眼可辨。
 */
export const HIGHLIGHT_CSS = `
	.item--completed {
		border: 2px solid #e74c3c !important;
		box-shadow: 0 0 8px rgba(231, 76, 60, 0.45) !important;
	}
	.module .content .items .item {
		/*
		 * DOM 元素注入 item--completed 樣式後，
		 * 會產生不明原因的排版破壞，
		 * 導致無法維持既有的每列 6 項目，
		 * 所以改用 display: inline-block; 維持行內排版流。
		 */
		display: inline-block;
		float: unset;
		border-radius: 7px;
	}
`;

/**
 * 掃描頁面上所有 .module .content .items .item，
 * 若其集資訊（.upinfo）判定為已完結，則加上醒目邊框。
 */
export function highlightCompletedItems(): void
{
	const items = document.querySelectorAll(LIST_ITEM_SELECTOR);

	items.forEach((item) =>
	{
		if (isCompletedItem(item))
		{
			item.classList.add('item--completed');
		}
	});
}
