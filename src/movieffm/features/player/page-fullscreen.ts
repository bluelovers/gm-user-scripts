import { PLAYER_WRAPPER_SELECTOR } from './overlay-geometry.js';

/**
 * 播放器「網頁全螢幕」模式的 class 標記。
 * 該模式由播放器以 CSS 實作（容器填滿頁面視窗、瀏覽器 UI 與頁面浮動元素仍在），
 * 與瀏覽器 Fullscreen API 無關——fullscreenElement 保持 null，
 * 因此不可用 document.fullscreenElement 判斷。
 */
const PLAYER_PAGE_FULLSCREEN_CLASS = 'art-fullscreen-web';

/** 播放器「網頁全螢幕」控制項選擇器：切換該模式的按鈕 */
const PAGE_FULLSCREEN_CONTROL_SELECTOR = '.art-control-fullscreenWeb';

/** 是否目前為播放器的網頁全螢幕（播放器容器帶有網頁全螢幕 class） */
export function isPlayerPageFullscreen(): boolean
{
	const player = document.querySelector(PLAYER_WRAPPER_SELECTOR);

	return player !== null && player.classList.contains(PLAYER_PAGE_FULLSCREEN_CLASS);
}

/**
 * 進入播放器的網頁全螢幕：點擊播放器自身的控制項切換，與手動操作同一機制；
 * 已處於該模式時不動作（控制項為切換性質，重複點擊會反而退出）。
 */
export function enterPlayerPageFullscreen(): void
{
	if (isPlayerPageFullscreen())
	{
		return;
	}

	document.querySelector<HTMLElement>(PAGE_FULLSCREEN_CONTROL_SELECTOR)?.click();
}
