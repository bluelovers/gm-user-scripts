import {
	getPlayerRect,
	rectsOverlap,
	unwatchOverlayState,
	watchOverlayState,
} from './overlay-geometry.js';
import type { IOverlayPointerState } from './overlay-geometry.js';

/** 覆蓋層顯示狀態控制器的對外操作 */
export interface IOverlayVisibilityController
{
	/** 登記覆蓋層：與播放器矩形重疊時透明化，指標移入其範圍才顯示 */
	register(element: HTMLElement): void;

	/** 解除登記並還原覆蓋層的透明度與指標事件 */
	unregister(element: HTMLElement): void;
}

/** 判斷指標座標是否位於元素範圍內 */
function pointerIsInside(element: HTMLElement, x: number, y: number): boolean
{
	const rect = element.getBoundingClientRect();

	return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
}

/**
 * 顯示狀態套用行為：與播放器矩形不重疊時還原預設樣式；
 * 重疊時透明化隱藏，指標已取得座標且落在覆蓋層範圍內才顯示。
 */
function applyOverlayVisibility(overlay: HTMLElement, pointer: IOverlayPointerState): void
{
	const playerRect = getPlayerRect();
	const overlayRect = overlay.getBoundingClientRect();
	const isBlocked = playerRect !== null && rectsOverlap(playerRect, overlayRect);

	if (!isBlocked)
	{
		overlay.style.opacity = '';
		overlay.style.pointerEvents = '';
	}
	else if (pointer.hasPosition && pointerIsInside(overlay, pointer.x, pointer.y))
	{
		overlay.style.opacity = '1';
		overlay.style.pointerEvents = 'auto';
	}
	else
	{
		overlay.style.opacity = '0';
		overlay.style.pointerEvents = 'none';
	}
}

/** 還原顯示狀態行為寫入的透明度與指標事件 */
function resetOverlayVisibility(overlay: HTMLElement): void
{
	overlay.style.opacity = '';
	overlay.style.pointerEvents = '';
}

/**
 * 覆蓋層顯示狀態控制器：與播放器容器矩形重疊時透明化隱藏，
 * 指標移入覆蓋層範圍才顯示；指標以幾何座標判斷，
 * 故覆蓋層處於 pointer-events: none 時仍能因懸停而顯示。
 * 與定位行為各自獨立登記，同一覆蓋層可同時具備兩者。
 */
export const overlayVisibilityController: IOverlayVisibilityController = {
	register: function registerOverlayVisibility(element: HTMLElement): void
	{
		watchOverlayState(element, applyOverlayVisibility, resetOverlayVisibility);
	},

	unregister: function unregisterOverlayVisibility(element: HTMLElement): void
	{
		unwatchOverlayState(element, applyOverlayVisibility);
	},
};
