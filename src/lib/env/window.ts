export type IWindow = Window & typeof globalThis & {
	jQuery?: JQueryStatic;
	$?: JQueryStatic;
};

/**
 * 延遲取得 unsafeWindow，避免腳本在非 Tampermonkey 環境下報錯
 *
 * 在 Tampermonkey/Greasemonkey 中，unsafeWindow 是頁面原始 window 的引用；
 * 在一般瀏覽器環境中，fallback 為當前的 window 物件。
 */
export const lazyUnsafeWindow: IWindow = (() =>
{
	try
	{
		if (typeof unsafeWindow !== 'undefined')
		{
			return unsafeWindow;
		}
	}
	catch
	{
		// 忽略存取安全窗口時的錯誤
	}

	return window;
})();
