import { EnumKnownGrant } from '../meta-types.js';
import type { IUserscriptMeta } from '../meta-types.js';

/**
 * wnacg 漫畫站使用者腳本 metadata
 *
 * 移植自舊專案 `src/ux-tweak-sc/comic/wnacg.js`：
 * 提供深色背景、圖片自動縮放、頁數指示器以及鍵盤導覽等功能。
 */
export const metadata: IUserscriptMeta = {
	name: 'wnacg 漫畫閱讀增強',
	version: '2026-08-30',
	description: 'wnacg 漫畫站增強：深色背景、圖片自動縮放、頁數指示器、鍵盤導覽與去廣告。',
	include: [
		'http*://*.wnacg.com/*',
		'http*://*.wnacg.org/*',
		'http*://wnacg.com/*',
		'http*://wnacg.org/*',
	],
	exclude: [],
	icon: 'https://www.google.com/s2/favicons?sz=64&domain=wnacg.com',
	grant: [
		EnumKnownGrant.unsafeWindow,
	],
};
