/** ArtPlayer 播放器容器選擇器：覆蓋層幾何偵測的對象，亦為播放頁的識別特徵 */
export const PLAYER_WRAPPER_SELECTOR = '.art-video-player';

/** 播放器控制區選擇器：定位行為的避讓對象，阻擋區域為這些元素矩形的聯集 */
const PLAYER_CONTROL_AREA_SELECTORS = ['.art-control-progress', '.art-controls'];

/** 覆蓋層幾何狀態的輪詢檢查間隔（毫秒）：涵蓋視窗縮放與播放器容器重建 */
const OVERLAY_GEOMETRY_POLL_INTERVAL_MS = 300;

/** 勾選控制項的預設底部偏移（像素）：控制器完全掌管其 bottom 位置 */
const OVERLAY_DEFAULT_BOTTOM_PX = 16;

/** 覆蓋層避開播放器控制區時的額外邊距（像素）：保持與控制區上緣的間距 */
const OVERLAY_AVOID_MARGIN_PX = 16;

/** 矩形邊界：以視窗座標表示的上下左右範圍 */
export type IRectBounds = {
	/** 左邊界 */
	left: number;

	/** 右邊界 */
	right: number;

	/** 上邊界 */
	top: number;

	/** 下邊界 */
	bottom: number;
};

/** 指標座標狀態：覆蓋層行為據此判斷指標是否懸停於其範圍內 */
export type IOverlayPointerState = {
	/** 是否已取得指標座標（頁面尚未移動過指標時為 false） */
	hasPosition: boolean;

	/** 最後一次指標的水平座標 */
	x: number;

	/** 最後一次指標的垂直座標 */
	y: number;
};

/** 覆蓋層狀態套用行為：依幾何條件寫入或還原覆蓋層樣式 */
export type IOverlayStateBehavior = (overlay: HTMLElement, pointer: IOverlayPointerState) => void;

/** 覆蓋層狀態解除時的還原行為：清除該行為寫入的樣式 */
export type IOverlayStateReset = (overlay: HTMLElement) => void;

/** 已登記的覆蓋層狀態行為：同一元素可同時掛載多種行為（如定位與顯示狀態） */
interface IOverlayStateRegistration
{
	/** 狀態套用函式：以函式身份識別行為 */
	apply: IOverlayStateBehavior;

	/** 行為解除時的樣式還原函式 */
	reset: IOverlayStateReset;
}

/** 覆蓋層狀態控制器的對外操作：定位行為與顯示狀態行為的控制器共用此介面 */
export interface IOverlayStateController
{
	/** 登記覆蓋層並掛載狀態行為 */
	register(element: HTMLElement): void;

	/** 解除登記並還原該行為寫入的樣式 */
	unregister(element: HTMLElement): void;
}

/** 判斷兩個矩形是否重疊 */
export function rectsOverlap(a: IRectBounds, b: IRectBounds): boolean
{
	return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

/** 取得播放器容器元素：容器可能重建，故每次重新查詢；非播放頁（元素不存在）時為 null */
export function getPlayerElement(): HTMLElement | null
{
	return document.querySelector(PLAYER_WRAPPER_SELECTOR);
}

/** 取得播放器容器矩形：容器可能重建，故每次重新查詢 */
export function getPlayerRect(): IRectBounds | null
{
	const player = getPlayerElement();

	return player ? player.getBoundingClientRect() : null;
}

/** 取得播放器底部控制區矩形（控制元素矩形的聯集）；無控制元素時為 null */
function getPlayerControlAreaRect(): IRectBounds | null
{
	let bounds: IRectBounds | null = null;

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
function getOverlayRectAtBottom(overlay: HTMLElement, bottomPx: number): IRectBounds
{
	const rect = overlay.getBoundingClientRect();

	return {
		left: rect.left,
		right: rect.right,
		top: window.innerHeight - bottomPx - rect.height,
		bottom: window.innerHeight - bottomPx,
	};
}

/** 已登記的覆蓋層狀態行為：元素 → 其掛載的行為清單 */
const registeredOverlays = new Map<HTMLElement, IOverlayStateRegistration[]>();

let lastPointerX = 0;
let lastPointerY = 0;
let hasPointerPosition = false;
let isWatching = false;
let pollTimer: ReturnType<typeof setInterval> | null = null;

/** 取得目前指標座標狀態：供各覆蓋層行為判斷懸停 */
function getOverlayPointerState(): IOverlayPointerState
{
	return {
		hasPosition: hasPointerPosition,
		x: lastPointerX,
		y: lastPointerY,
	};
}

/** 依各覆蓋層掛載的行為重新套用幾何狀態 */
function refreshAllOverlays(): void
{
	const pointer = getOverlayPointerState();

	registeredOverlays.forEach((registrations, element) =>
	{
		registrations.forEach((entry) =>
		{
			entry.apply(element, pointer);
		});
	});
}

/** 指標移動時記錄座標並立即套用，讓隱藏中的覆蓋層能即時回應懸停 */
function handlePointerMove(event: MouseEvent): void
{
	lastPointerX = event.clientX;
	lastPointerY = event.clientY;
	hasPointerPosition = true;
	refreshAllOverlays();
}

/** 開始監聽：無任何掛載行為時不會啟動，全部解除後即停止 */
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

/** 停止監聽並清除指標座標狀態 */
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
 * 掛載覆蓋層狀態行為：同一元素可掛載多種行為，行為以函式身份區隔；
 * 掛載後立即套用一次，使覆蓋層在下一次輪詢前即反映目前幾何狀態。
 *
 * @param element - 覆蓋層元素
 * @param apply - 狀態套用行為
 * @param reset - 行為解除時的樣式還原
 */
export function watchOverlayState(element: HTMLElement, apply: IOverlayStateBehavior, reset: IOverlayStateReset): void
{
	let registrations = registeredOverlays.get(element);

	if (!registrations)
	{
		registrations = [];
		registeredOverlays.set(element, registrations);
	}

	/** 同一行為重複掛載時以新還原函式覆寫，避免同一行為套用兩次 */
	const existing = registrations.findIndex((entry) => entry.apply === apply);

	if (existing === -1)
	{
		registrations.push({ apply, reset });
	}
	else
	{
		registrations[existing] = { apply, reset };
	}

	startWatching();
	refreshAllOverlays();
}

/**
 * 解除指定的覆蓋層狀態行為：僅還原該行為寫入的樣式，
 * 同元素其餘行為不受影響；所有行為皆解除後停止輪詢。
 *
 * @param element - 覆蓋層元素
 * @param apply - 掛載時傳入的狀態套用行為
 */
export function unwatchOverlayState(element: HTMLElement, apply: IOverlayStateBehavior): void
{
	const registrations = registeredOverlays.get(element);

	if (!registrations)
	{
		return;
	}

	const registration = registrations.find((entry) => entry.apply === apply);

	if (!registration)
	{
		return;
	}

	registrations.splice(registrations.indexOf(registration), 1);
	registration.reset(element);

	if (registrations.length === 0)
	{
		registeredOverlays.delete(element);
	}

	if (registeredOverlays.size === 0)
	{
		stopWatching();
	}
}

/** 手機版底部導覽列的元素 ID：可見時覆蓋層須高於其上緣 */
const BOTTOM_MENU_ID = 'wp-bottom-menu';

/** 取得底部導覽列高度（像素）；不存在或不可見（高度為 0）時為 0 */
function getBottomMenuHeight(): number
{
	const menu = document.getElementById(BOTTOM_MENU_ID);

	return menu ? menu.getBoundingClientRect().height : 0;
}

/**
 * 勾選控制項定位行為：預設右下角；
 * 與播放器控制區重疊時上移避開、手機版底部導覽列可見時高於其上緣
 * （偏移量由幾何計算），兩條件併存時取較高的偏移。
 */
function applyCheckboxPlacement(overlay: HTMLElement): void
{
	const controlAreaRect = getPlayerControlAreaRect();

	/** 底部偏移：導覽列可見時以其高度墊高（導覽列不可見時即預設偏移） */
	let bottomPx = getBottomMenuHeight() + OVERLAY_DEFAULT_BOTTOM_PX;

	const defaultRect = getOverlayRectAtBottom(overlay, bottomPx);

	if (controlAreaRect && rectsOverlap(defaultRect, controlAreaRect))
	{
		bottomPx = Math.max(bottomPx, window.innerHeight - controlAreaRect.top + OVERLAY_AVOID_MARGIN_PX);
	}

	overlay.style.bottom = bottomPx + 'px';
}

/** 還原定位行為寫入的底部偏移 */
function resetCheckboxPlacement(overlay: HTMLElement): void
{
	overlay.style.bottom = '';
}

/**
 * 以狀態行為建立覆蓋層狀態控制器：各控制器的登記／解除登記流程相同，
 * 差異僅在套用與還原行為，故由行為函式建立而非各自實作。
 *
 * @param apply - 狀態套用行為
 * @param reset - 行為解除時的樣式還原
 * @returns 覆蓋層狀態控制器
 */
export function createOverlayStateController(apply: IOverlayStateBehavior, reset: IOverlayStateReset): IOverlayStateController
{
	return {
		register: function registerOverlayState(element: HTMLElement): void
		{
			watchOverlayState(element, apply, reset);
		},

		unregister: function unregisterOverlayState(element: HTMLElement): void
		{
			unwatchOverlayState(element, apply);
		},
	};
}

/**
 * 覆蓋層定位控制器：以輪詢檢查覆蓋層幾何狀態並套用定位，
 * 幾何條件不成立時還原預設底部偏移。
 */
export const overlayPlacementController: IOverlayStateController = createOverlayStateController(applyCheckboxPlacement, resetCheckboxPlacement);
