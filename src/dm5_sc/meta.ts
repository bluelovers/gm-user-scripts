import { EnumKnownGrant } from '../meta-types.js';
import type { IUserscriptMeta } from '../meta-types.js';

/**
 * Tampermonkey 使用者腳本 metadata 區塊
 *
 * 支援兩種寫法：
 *  - 直接匯出字串 `meta`
 *  - 匯出結構化物件 `metadata`（本檔目前採用）
 *
 * build.ts 會將物件自動轉為 ==UserScript== 標頭，並注入檔案最頂端。
 */
export const metadata: IUserscriptMeta = {
	name: 'DM5漫画阅读器',
	namespace: 'http://tampermonkey.net/',
	version: '2026-01-10',
	description: 'DM5漫画阅读器，支持键盘导航、自动调整图片大小及显示当前页数。',
	author: 'bluelovers',
	match: [
		'https://www.dm5.com/*',
	],
	icon: 'https://www.google.com/s2/favicons?sz=64&domain=dm5.com',
	grant: [
		EnumKnownGrant.unsafeWindow,
	],
};

/**
 * 結構化物件寫法範例（類似 youtube 腳本）：
 *
 * export const metadata = {
 *   include: [
 *     '*://www.youtube.com/*',
 *     '*://youtube.com/*',
 *   ],
 *   match: [],
 *   nomatch: [],
 *   exclude: [
 *     'http*://*.youtube.com/embed/*',
 *     'http*://*.youtube.com/v/*',
 *     'http*://creatoracademy.youtube.com/*',
 *     'http*://artists.youtube.com/*',
 *     'http*://kids.youtube.com/*',
 *   ],
 *   grant: [],
 * };
 */
