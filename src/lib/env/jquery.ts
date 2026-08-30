import { IWindow, lazyUnsafeWindow } from './window.js';

/**
 * 偵測單一來源是否為有效的 jQuery 實例
 * 驗證 `.fn.jquery` 屬性存在
 */
function tryResolve(source?: JQueryStatic)
{
	try
	{
		if (source?.fn?.jquery)
		{
			return source;
		}
	}
	catch
	{
		// 忽略
	}

	return undefined;
}

/**
 * 偵測頁面上所有可用的 jQuery 實例，回傳去重後的陣列
 *
 * 按優先順序依次嘗試以下來源，每個來源驗證 `.fn.jquery` 後收集：
 * 1. unsafeWindow.jQuery — 頁面原始上下文（最可靠）
 * 2. unsafeWindow.$ — 同上
 * 3. window.jQuery — 當前執行環境
 * 4. window.$ — 同上
 * 5. globalThis.$ / 全域 $ — 最後手段
 *
 * @returns 去重的 jQuery 實例陣列，若完全無可用 jQuery 則回傳空陣列
 *
 * @example
 * ```ts
 * const jqList = resolveJQueryAll();
 * jqList.forEach(jq => {
 *     const arr = jq('body, html');
 *     arr.off('contextmenu');
 * });
 * ```
 */
export function resolveJQueryAll(): JQueryStatic[]
{
	const uw = lazyUnsafeWindow;
	const list: JQueryStatic[] = [];
	const seen = new Set<JQueryStatic>();

	function collect(source?: JQueryStatic): void
	{
		const jq = tryResolve(source);

		if (jq && !seen.has(jq))
		{
			seen.add(jq);
			list.push(jq);
		}
	}

	// 來源 1 & 2：unsafeWindow 上的 jQuery
	collect(uw?.jQuery);
	collect(uw?.$);

	// 來源 3 & 4：window 上的 jQuery
	collect((window as IWindow).jQuery);
	collect((window as IWindow).$);

	// 來源 5：全域 $
	if (typeof globalThis !== 'undefined')
	{
		collect((globalThis as any as IWindow).$);
	}

	return list;
}

/**
 * 取得頁面上可用的 jQuery 實例（單數版本）
 *
 * 回傳偵測到的第一個有效 jQuery 實例。
 * 若需同時操作所有偵測到的 jQuery，請使用 {@link resolveJQueryAll}。
 *
 * @returns jQuery 實例，或 undefined
 */
export function resolveJQuery(jq_list?: JQueryStatic[])
{
	jq_list ??= resolveJQueryAll();
	return jq_list[0];
}
