import { getVideoElement } from './state.js';

/** 靜音控制：直接寫入 video 元素的 muted 屬性 */
export function setMuted(muted: boolean): void
{
	const video = getVideoElement();

	if (video)
	{
		video.muted = muted;
	}
}

/** 音量控制：0 至 1，超出範圍的數值會截斷至邊界 */
export function setVolume(volume: number): void
{
	const video = getVideoElement();

	if (video)
	{
		video.volume = Math.min(1, Math.max(0, volume));
	}
}

/** 時間跳轉：將播放位置移至指定秒數 */
export function seekTo(seconds: number): void
{
	const video = getVideoElement();

	if (video)
	{
		video.currentTime = seconds;
	}
}

/**
 * 進入畫中畫 (Picture-in-Picture, PiP) 模式。
 *
 * @returns 進入 PiP 時 resolve
 */
export function enterPictureInPicture(): Promise<PictureInPictureWindow>
{
	const video = getVideoElement();

	return video ? video.requestPictureInPicture() : Promise.reject(new Error('VideoStateDetect: video element not found'));
}

/**
 * 進入全螢幕（video 元素層級）。
 * 瀏覽器安全性要求由使用者手勢（真實點擊）觸發，純腳本呼叫會被拒絕。
 *
 * @returns 進入全螢幕時 resolve
 */
export function enterFullscreen(): Promise<void>
{
	const video = getVideoElement();

	return video ? video.requestFullscreen() : Promise.reject(new Error('VideoStateDetect: video element not found'));
}

/** 網頁全螢幕（document 層級）；同樣需由使用者手勢觸發 */
export function enterPageFullscreen(): Promise<void>
{
	return document.documentElement.requestFullscreen();
}

/** 是否目前為網頁全螢幕（document 層級全螢幕，即播放器網頁全螢幕功能所使用的模式） */
export function isPageFullscreen(): boolean
{
	return document.fullscreenElement === document.documentElement;
}
