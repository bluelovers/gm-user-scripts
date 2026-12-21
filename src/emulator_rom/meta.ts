import type { IUserscriptMeta } from '../meta-types.js';

/**
 * emulator_rom ROM 下載浮動區
 *
 * haiyong.site 各機種遊戲頁（gba.、fc. 等子網域）採用 EmulatorJS 架構，站內沒有下載按鈕；
 * 本腳本在畫面右側中間掛載透明浮動區，hover 時顯示遊戲名稱與下載連結，按下後下載 ROM；
 * 遊戲列表連結則以新分頁開啟，hover 以 title 顯示完整名稱。
 */
export const metadata: IUserscriptMeta = {
	name: 'haiyong.site ROM 下載浮動區',
	version: '2026-12-22',
	description: 'haiyong.site 遊戲頁右側中間的透明浮動區，hover 顯示遊戲名稱與 ROM 下載連結。',
	match: [
		'https://*.haiyong.site/*',
	],
	icon: 'https://www.google.com/s2/favicons?sz=64&domain=haiyong.site',
};
