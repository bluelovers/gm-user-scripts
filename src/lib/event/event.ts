import { toList } from '../dom/dom.js';

// ============================================================================
// Event Registry — 當 getEventListeners (Chrome DevTools) 不可用時的備用方案
// ============================================================================

type IListenerEntry = {
	listener: EventListenerOrEventListenerObject;
	options: AddEventListenerOptions | boolean | undefined;
};

const eventRegistry = new WeakMap<EventTarget, Map<string, IListenerEntry[]>>();

/**
 * 取得或初始化某目標上特定事件類型的監聽器列表
 */
function getEntries(target: EventTarget, type: string): IListenerEntry[]
{
	let typeMap = eventRegistry.get(target);

	if (!typeMap)
	{
		typeMap = new Map();
		eventRegistry.set(target, typeMap);
	}

	let entries = typeMap.get(type);

	if (!entries)
	{
		entries = [];
		typeMap.set(type, entries);
	}

	return entries;
}

/**
 * 嘗試取得元素上的事件監聽器列表
 * 優先使用 Chrome DevTools 的 getEventListeners，不可用時回退到內部註冊表
 */
function resolveListeners(el: EventTarget, event: string): IListenerEntry[]
{
	// Chrome DevTools 環境
	if (typeof getEventListeners === 'function')
	{
		const raw = getEventListeners(el)?.[event];

		if (raw?.length)
		{
			return raw.map((item: any) => ({
				listener: item.listener,
				options: item.useCapture ?? item.capture ?? false,
			}));
		}
	}

	// 備用：從內部註冊表取得
	return eventRegistry.get(el)?.get(event) ?? [];
}

/**
 * 包裝 addEventListener，將呼叫委派給原始方法並同步記錄到內部註冊表
 */
function patchAddEventListener(target: EventTarget): void
{
	if ((target as any).__eventRegistryPatched)
	{
		return;
	}

	const original = target.addEventListener.bind(target);

	target.addEventListener = function (
		this: EventTarget,
		type: string,
		listener: EventListenerOrEventListenerObject,
		options?: AddEventListenerOptions | boolean,
	)
	{
		original(type, listener, options);
		getEntries(this, type).push({ listener, options });
	} as typeof EventTarget.prototype.addEventListener;

	(target as any).__eventRegistryPatched = true;
}

/**
 * 包裝 removeEventListener，將呼叫委派給原始方法並同步從內部註冊表中移除
 */
function patchRemoveEventListener(target: EventTarget): void
{
	if ((target as any).__eventRegistryRemovePatched)
	{
		return;
	}

	const original = target.removeEventListener.bind(target);

	target.removeEventListener = function (
		this: EventTarget,
		type: string,
		listener: EventListenerOrEventListenerObject,
		options?: EventListenerOptions | boolean,
	)
	{
		original(type, listener, options);

		const entries = (eventRegistry.get(this) as Map<string, IListenerEntry[]>)?.get(type);

		if (entries)
		{
			const idx = entries.findIndex(e =>
				e.listener === listener && e.options === options,
			);

			if (idx !== -1)
			{
				entries.splice(idx, 1);
			}
		}
	} as typeof EventTarget.prototype.removeEventListener;

	(target as any).__eventRegistryRemovePatched = true;
}

/**
 * 確保目標已接入事件註冊表包裝
 * 會同時包裝 addEventListener / removeEventListener
 */
function ensurePatched(target: EventTarget): void
{
	patchAddEventListener(target);
	patchRemoveEventListener(target);
}

/**
 * 包裝後的 addEventListener，保證事件監聽器會被內部註冊表追蹤
 *
 * 使用此函數註冊的監聽器，日後可透過 `removeEventListenerAll` 移除。
 * 在非 DevTools 環境下，原始的 addEventListener 無法被 `getEventListeners` 查詢，
 * 因此透過此函數註冊才能確保可被移除。
 *
 * @example
 * ```ts
 * trackedAddEventListener(document.body, 'contextmenu', e => e.preventDefault());
 * // 之後可移除：
 * removeEventListenerAll(document.body, 'contextmenu');
 * ```
 */
export function trackedAddEventListener(
	target: EventTarget,
	type: string,
	listener: EventListenerOrEventListenerObject,
	options?: AddEventListenerOptions | boolean,
): void
{
	ensurePatched(target);
	target.addEventListener(type, listener, options);
}

/**
 * 防抖函數 - 延遲執行，在等待期間再次觸發會重置計時器
 */
export function debounce<T extends (...args: any[]) => void>(wait: number, func: T): T
{
	let timeout: ReturnType<typeof setTimeout>;

	return function (this: any, ...args: any[])
	{
		clearTimeout(timeout);
		timeout = setTimeout(() => func.apply(this, args), wait);
	} as T;
}

/**
 * 節流函數 - 限制執行頻率，在指定時間內只執行一次
 */
export function throttle<T extends (...args: any[]) => void>(wait: number, func: T): T
{
	let lastTime = 0;

	return function (this: any, ...args: any[])
	{
		const now = Date.now();

		if (now - lastTime >= wait)
		{
			lastTime = now;
			func.apply(this, args);
		}
	} as T;
}

/**
 * 停止事件傳播，可選阻止默認行為
 * @param event - 事件對象
 * @param mode - 是否允許默認行為（true = 允許）
 */
export function _uf_done(event: Event, mode?: boolean): void
{
	event.stopPropagation();

	if (!mode)
	{
		event.preventDefault();
	}
}

/**
 * 移除元素上的所有事件監聽器（盡可能）
 *
 * 當 Chrome DevTools 的 getEventListeners 不可用時，
 * 自動從內部事件註冊表取得已攔截的監聽器並逐一移除。
 */
export function removeEventListenerAll(
	element: Element | Element[] | NodeListOf<Element>,
	event: string,
	...args: any[]
): void
{
	toList<Node>(element).forEach(el =>
	{
		ensurePatched(el);

		const entries = resolveListeners(el, event);
		const entriesSnapshot = [...entries];

		entriesSnapshot.forEach(({ listener, options }) =>
		{
			try
			{
				el.removeEventListener(event, listener, options ?? args[0]);
			}
			catch
			{
				// 忽略個別移除失敗
			}
		});

		// 確保註冊表中該事件的列表也被清空
		const typeMap = eventRegistry.get(el);

		if (typeMap)
		{
			typeMap.set(event, []);
		}
	});
}
