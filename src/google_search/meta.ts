import { EnumKnownGrant } from '../meta-types.js';
import type { IUserscriptMeta } from '../meta-types.js';

export const metadata: IUserscriptMeta = {
	name: 'Google Search Tweak',
	version: '2026-08-31',
	description: 'Google 搜尋頁面增強：搜尋結果新分頁開啟、中文搜尋篩選、日本搜尋切換、翻譯連結',
	include: [
		'http*://encrypted.google.com/*',
		'http*://www.google.co.jp/*',
		'http*://*.google.*/blank.html',
		'http*://*.google.*/search*',
	],
	exclude: [
		'http*://notifications.google.com/*',
	],
	icon: 'https://www.google.com/s2/favicons?sz=64&domain=google.com',
	grant: [
		EnumKnownGrant.unsafeWindow,
	],
};
