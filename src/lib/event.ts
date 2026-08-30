import { toList } from './dom.js';

/**
 * 延遲取得 unsafeWindow，避免腳本在非 Tampermonkey 環境下報錯
 */
export const lazyUnsafeWindow: Window = (() =>
{
	if (typeof unsafeWindow !== 'undefined')
	{
		return unsafeWindow;
	}

	return window;
})();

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
 */
export function removeEventListenerAll(
	element: Element | Element[] | NodeListOf<Element>,
	event: string,
	...args: any[]
): void
{
	toList(element).forEach(el =>
	{
		el.removeEventListener?.(event, () => {}, ...args);

		if (typeof getEventListeners === 'function')
		{
			getEventListeners(el)?.[event]?.forEach(listener =>
			{
				el.removeEventListener(event, listener as EventListener, ...args);
			});
		}
	});
}
