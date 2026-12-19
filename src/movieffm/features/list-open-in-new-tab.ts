import { LIST_ITEM_SELECTOR } from './list-item-info.js';

/** 新分頁的 target 標記：列表連結開新分頁，避免點擊後離開列表頁 */
const LINK_TARGET = '_blank';

/** 新分頁的安全關聯：切斷影片頁對列表頁 window.opener 的存取 */
const LINK_REL = 'noopener';

/**
 * 將列表項目內的所有連結標記為以新分頁開啟影片頁。
 *
 * 以屬性標記而非點擊攔截，故一般點擊、中鍵與 Ctrl/Cmd+點擊皆走新分頁；
 * 掃描可重複執行，重複寫入相同屬性不產生副作用。
 */
export function openListLinksInNewTab(): void
{
	document.querySelectorAll(LIST_ITEM_SELECTOR).forEach((item) =>
	{
		item.querySelectorAll<HTMLAnchorElement>('a').forEach((link) =>
		{
			link.target = LINK_TARGET;
			link.rel = LINK_REL;
		});
	});
}
