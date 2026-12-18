/** ArtPlayer 播放器容器選擇器：覆蓋層幾何偵測的對象 */
const PLAYER_WRAPPER_SELECTOR = '.art-video-player';

/** 播放器控制區選擇器：勾選控制項的避讓對象，阻擋區域為這些元素矩形的聯集 */
const PLAYER_CONTROL_AREA_SELECTORS = ['.art-control-progress', '.art-controls'];

/** 覆蓋層幾何狀態的輪詢檢查間隔（毫秒）：涵蓋視窗縮放與播放器容器重建 */
const OVERLAY_GEOMETRY_POLL_INTERVAL_MS = 300;

/** 勾選控制項的預設底部偏移（像素）：控制器完全掌管其 bottom 位置 */
const OVERLAY_DEFAULT_BOTTOM_PX = 16;

/** 覆蓋層避開播放器控制區時的額外邊距（像素）：保持與控制區上緣的間距 */
const OVERLAY_AVOID_MARGIN_PX = 16;

/** 矩形邊界：以視窗座標表示的上下左右範圍 */
type RectBounds = {
	/** 左邊界 */
	left: number;

	/** 右邊界 */
	right: number;

	/** 上邊界 */
	top: number;

	/** 下邊界 */
	bottom: number;
};

/** 覆蓋層幾何行為：依幾何條件套用或還原樣式的行為函式 */
type OverlayGeometryBehavior = (overlay: HTMLElement) => void;

/**
 * 覆蓋層幾何行為控制器的對外操作：
 * 登記時決定具體行為——自動切換下一集勾選控制項採右下角偏移定位，
 * 集數資訊面板採透明自動隱藏。
 */
export interface OverlayGeometryController
{
	/** 登記覆蓋層為自動隱藏行為（與播放器矩形重疊時透明化、指針移入才顯示） */
	register(element: HTMLElement): void;

	/** 登記覆蓋層為偏移定位行為：預設右下角，與播放器控制區重疊時上移避開 */
	registerRepositionUp(element: HTMLElement): void;

	/** 取消登記覆蓋層並還原其預設樣式 */
	unregister(element: HTMLElement): void;
}

/** 判斷兩個矩形是否重疊 */
function rectsOverlap(a: RectBounds, b: RectBounds): boolean
{
	return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

/** 取得播放器容器矩形：容器可能重建，故每次重新查詢 */
function getPlayerRect(): RectBounds | null
{
	const player = document.querySelector(PLAYER_WRAPPER_SELECTOR);

	return player ? player.getBoundingClientRect() : null;
}

/** 取得播放器底部控制區矩形（控制元素矩形的聯集）；無控制元素時為 null */
function getPlayerControlAreaRect(): RectBounds | null
{
	let bounds: RectBounds | null = null;

	for (const selector of PLAYER_CONTROL_AREA_SELECTORS)
	{
		const element = document.querySelector(selector);

		if (!element)
		{
			continue;
		}

		const rect = element.getBoundingClientRect();

		if (rect.width === 0 && rect.height === 0)
		{
			continue;
		}

		if (bounds === null)
		{
			bounds = { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom };
		}
		else
		{
			bounds.left = Math.min(bounds.left, rect.left);
			bounds.right = Math.max(bounds.right, rect.right);
			bounds.top = Math.min(bounds.top, rect.top);
			bounds.bottom = Math.max(bounds.bottom, rect.bottom);
		}
	}

	return bounds;
}

/**
 * 計算覆蓋層放置於指定底部偏移時的矩形：
 * 覆蓋層為 fixed 定位且右側錨定，其水平範圍與高度不隨 bottom 變化。
 *
 * @param overlay - 覆蓋層元素
 * @param bottomPx - 預期的底部偏移（像素）
 * @returns 覆蓋層在該偏移下的矩形邊界
 */
function getOverlayRectAtBottom(overlay: HTMLElement, bottomPx: number): RectBounds
{
	const rect = overlay.getBoundingClientRect();

	return {
		left: rect.left,
		right: rect.right,
		top: window.innerHeight - bottomPx - rect.height,
		bottom: window.innerHeight - bottomPx,
	};
}

/** 已登記的覆蓋層：元素 → 對應的幾何行為函式 */
const registeredOverlays = new Map<HTMLElement, OverlayGeometryBehavior>();

let lastPointerX = 0;
let lastPointerY = 0;
let hasPointerPosition = false;
let isWatching = false;
let pollTimer: ReturnType<typeof setInterval> | null = null;

/** 判斷指針座標是否位於元素範圍內 */
function pointerIsInside(element: HTMLElement, x: number, y: number): boolean
{
	const rect = element.getBoundingClientRect();

	return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
}

/** 勾選控制項定位行為：預設右下角；與播放器控制區重疊時上移避開（偏移量由幾何計算） */
function applyCheckboxPlacement(overlay: HTMLElement): void
{
	const controlAreaRect = getPlayerControlAreaRect();
	const defaultRect = getOverlayRectAtBottom(overlay, OVERLAY_DEFAULT_BOTTOM_PX);

	if (controlAreaRect && rectsOverlap(defaultRect, controlAreaRect))
	{
		overlay.style.bottom = (window.innerHeight - controlAreaRect.top + OVERLAY_AVOID_MARGIN_PX) + 'px';
	}
	else
	{
		overlay.style.bottom = OVERLAY_DEFAULT_BOTTOM_PX + 'px';
	}
}

/** 資訊面板自動隱藏行為：與播放器矩形重疊時透明化，指針移入範圍內才顯示 */
function applyInfoPanelAutoHide(overlay: HTMLElement): void
{
	const playerRect = getPlayerRect();
	const overlayRect = overlay.getBoundingClientRect();
	const isBlocked = playerRect !== null && rectsOverlap(playerRect, overlayRect);

	if (!isBlocked)
	{
		overlay.style.opacity = '';
		overlay.style.pointerEvents = '';
	}
	else if (hasPointerPosition && pointerIsInside(overlay, lastPointerX, lastPointerY))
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

/** 依各覆蓋層登記時的行為函式重新套用幾何狀態 */
function refreshAllOverlays(): void
{
	registeredOverlays.forEach((applyFn, element) =>
	{
		applyFn(element);
	});
}

/** 指針移動時記錄座標並立即套用，讓自動隱藏覆蓋層能即時回應懸停 */
function handlePointerMove(event: MouseEvent): void
{
	lastPointerX = event.clientX;
	lastPointerY = event.clientY;
	hasPointerPosition = true;
	refreshAllOverlays();
}

/** 開始監聽：無任何登記覆蓋層時不會啟動，全部解除後即停止 */
function startWatching(): void
{
	if (isWatching)
	{
		return;
	}

	isWatching = true;
	document.addEventListener('mousemove', handlePointerMove);
	pollTimer = setInterval(refreshAllOverlays, OVERLAY_GEOMETRY_POLL_INTERVAL_MS);
}

/** 停止監聽並清除指針座標狀態 */
function stopWatching(): void
{
	if (!isWatching)
	{
		return;
	}

	isWatching = false;
	document.removeEventListener('mousemove', handlePointerMove);

	if (pollTimer !== null)
	{
		clearInterval(pollTimer);
		pollTimer = null;
	}

	hasPointerPosition = false;
}

/**
 * 覆蓋層幾何行為共用控制器（單一事實來源）：
 * 以輪詢檢查覆蓋層幾何狀態，並套用到各登記覆蓋層各自的行為函式；
 * 幾何條件不成立時行為函式還原預設樣式。
 */
export const overlayGeometryController: OverlayGeometryController = {
	register: function registerInfoPanel(element: HTMLElement): void
	{
		registeredOverlays.set(element, applyInfoPanelAutoHide);
		startWatching();
		refreshAllOverlays();
	},

	registerRepositionUp: function registerCheckboxPlacement(element: HTMLElement): void
	{
		registeredOverlays.set(element, applyCheckboxPlacement);
		startWatching();
		refreshAllOverlays();
	},

	unregister: function unregisterOverlay(element: HTMLElement): void
	{
		registeredOverlays.delete(element);
		element.style.opacity = '';
		element.style.pointerEvents = '';
		element.style.bottom = '';

		if (registeredOverlays.size === 0)
		{
			stopWatching();
		}
	},
};
