import { GM_addStyle } from '../lib/dom/dom.js';
import { ROM_DOWNLOAD_ZONE_CSS, createRomDownloadZone } from './features/download-zone.js';
import { openGameListLinksInNewTab } from './features/list-open-in-new-tab.js';
import { GAME_PAGE_PATH_PREFIX } from './features/rom-url.js';

/**
 * 腳本入口：
 * 遊戲列表連結一律以新分頁開啟並以 title 顯示完整名稱；
 * 遊戲頁（/games/<目錄名>/）另掛載右側中間的透明浮動區，
 * hover 才顯示遊戲名稱與 ROM 下載連結。
 */
function main(): void
{
	openGameListLinksInNewTab();

	if (!location.pathname.startsWith(GAME_PAGE_PATH_PREFIX))
	{
		return;
	}

	GM_addStyle(ROM_DOWNLOAD_ZONE_CSS);
	createRomDownloadZone();
}


main();
