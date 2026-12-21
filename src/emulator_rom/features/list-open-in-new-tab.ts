import { GAME_PAGE_PATH_PREFIX, decodePathSegment } from './rom-url.js';

/** 新分頁的 target 標記：遊戲列表連結開新分頁，避免點擊後離開列表頁 */
const LINK_TARGET = '_blank';

/** 新分頁的安全關聯：切斷遊戲頁對列表頁 window.opener 的存取 */
const LINK_REL = 'noopener';

/**
 * 將遊戲列表中的連結標記為以新分頁開啟，並以 title 顯示完整遊戲名稱：
 * 列表標題以省略號截斷，hover 時由 title 補上完整名稱。
 *
 * 完整名稱優先取縮圖的 alt（列表標題雖被截斷，alt 保留全名），
 * 無縮圖時退回連結路徑的目錄名解碼結果。
 * title 掛在卡片容器而非連結：可見標題（h6.game-title）與連結是同層兄弟，
 * 掛在連結上時 hover 標題無法沿祖先鏈命中 title。
 * 以屬性標記而非點擊攔截，故一般點擊、中鍵與 Ctrl/Cmd+點擊皆走新分頁；
 * 掃描可重複執行，重複寫入相同屬性不產生副作用。
 */
export function openGameListLinksInNewTab(): void
{
	document.querySelectorAll<HTMLAnchorElement>('a[href]').forEach((link) =>
	{
		/** 鉤子連結（如 EmulatorJS 工具列的 `href="#"`）解析後指向目前遊戲頁，須先排除避免誤判與覆寫其 title */
		const rawHref = link.getAttribute('href');

		if (!rawHref || rawHref.startsWith('#'))
		{
			return;
		}

		const linkUrl = new URL(link.href);

		/** 僅處理遊戲頁連結：排除分類、搜尋與站外連結 */
		if (!linkUrl.pathname.startsWith(GAME_PAGE_PATH_PREFIX))
		{
			return;
		}

		link.target = LINK_TARGET;
		link.rel = LINK_REL;

		const thumbnailAlt = link.querySelector<HTMLImageElement>('img[alt]')?.alt;
		const directoryName = linkUrl.pathname.split('/').filter(Boolean).pop() ?? '';
		const fullName = thumbnailAlt || decodePathSegment(directoryName);

		if (fullName)
		{
			/** 標題與連結同層，title 掛在共同的卡片容器上，hover 標題或縮圖皆可觸發 */
			const titleHost = link.closest<HTMLElement>('.card') ?? link;

			titleHost.title = fullName;
		}
	});
}
