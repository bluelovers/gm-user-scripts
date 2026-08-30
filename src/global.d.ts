// 使用者腳本專屬的全域變數與類型宣告（Tampermonkey / 目標網站注入）
declare global
{
	/**
	 * Tampermonkey 提供的 unsafeWindow（暴露頁面原始 window）
	 */
	const unsafeWindow: Window & typeof globalThis;

	/**
	 * Chrome DevTools 專用：取得元素上綁定的事件監聽器
	 */
	function getEventListeners(target: EventTarget): Record<string, EventListener[]> | undefined;

	interface Window
	{
		/**
		 * DM5 當前頁碼（從 0 開始）
		 */
		DM5_PAGE?: number;

		/**
		 * DM5 總頁數
		 */
		DM5_IMAGE_COUNT?: number;

		/**
		 * DM5 上一頁函式
		 */
		ShowPre?: () => void;

		/**
		 * DM5 下一頁函式
		 */
		ShowNext?: () => void;

		jQuery?: JQueryStatic;
		$?: JQueryStatic;
	}
}

export {};
