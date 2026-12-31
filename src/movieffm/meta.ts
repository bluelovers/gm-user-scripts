import type { IUserscriptMeta } from '../meta-types.js';

/**
 * movieffm 動漫列表已完成標記
 *
 * 在 movieffm 動漫列表頁面中，
 * 為集資訊（.upinfo）開頭為「全」或「已完結」（即已完結）的項目加上醒目邊框。
 */
export const metadata: IUserscriptMeta = {
	name: 'movieffm 動漫已完成標記',
	version: '2026-09-07',
	description: 'movieffm 動漫列表頁：為已完結（全XX集／已完結）的項目加上醒目邊框。',
	match: [
		/** 已被台灣政府封鎖 */
		'https://www.movieffm.net/*',
		'https://www.mvffm.net/*',
		/** 網站域名變更會在此通知 */
		'https://mvffm.com/',
	],
	icon: 'https://www.google.com/s2/favicons?sz=64&domain=mvffm.net',
};
