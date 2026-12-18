import {
	SOURCE_BUTTON_SELECTOR,
	SOURCE_SELECTED_CLASS,
	getCurrentEpisodeIndex,
	getCurrentSourceIndex,
	getEpisodeButtonsInActiveGroup,
} from './source-navigation.js';

/** 等待片源切換完成的逾時上限（毫秒）：實測切換為非同步，class 換屬於 600ms 內完成 */
const SOURCE_SWITCH_TIMEOUT_MS = 10000;

/** 片源切換完成檢查的輪詢間隔（毫秒） */
const SWITCH_CHECK_INTERVAL_MS = 100;

/**
 * 輪詢等待片源切換完成：以選中態到達目標索引為完成信號。
 *
 * @param targetSourceIndex - 目標片源按鈕的 DOM 序列索引
 * @returns 目標片源是否已選中；逾時為 false
 */
export function waitForSourceSwitch(targetSourceIndex: number): Promise<boolean>
{
	return new Promise((resolve) =>
	{
		const startTime = Date.now();

		/** 週期性檢查選中態：到達目標即 resolve true，逾時則 resolve false */
		const check = (): void =>
		{
			if (getCurrentSourceIndex() === targetSourceIndex)
			{
				resolve(true);

				return;
			}

			if (Date.now() - startTime > SOURCE_SWITCH_TIMEOUT_MS)
			{
				resolve(false);

				return;
			}

			setTimeout(check, SWITCH_CHECK_INTERVAL_MS);
		};

		check();
	});
}

/**
 * 等待片源切換完成後，恢復指定結構索引的集數。
 * 呼叫端須已觸發片源切換（點擊片源按鈕）；
 * 本函式等待切換完成後，以作用中集數按鈕所在分組定位目標分組，
 * 記錄索引處存在按鈕時點擊它以恢復相同集數（配對成功）；
 * 記錄索引處不存在按鈕（如目標片源集數較少）時維持網站預設並回傳 false。
 *
 * @param episodeIndex - 要恢復的集數於目標分組內的結構索引
 * @param targetSourceIndex - 目標片源按鈕的 DOM 序列索引（供等待切換完成）
 * @returns 是否恢復成功
 */
export async function restoreEpisodeAfterSwitch(episodeIndex: number, targetSourceIndex: number): Promise<boolean>
{
	const switched = await waitForSourceSwitch(targetSourceIndex);

	if (!switched || episodeIndex === -1)
	{
		return false;
	}

	const buttons = getEpisodeButtonsInActiveGroup();

	/** 配對失敗：目標分組在記錄索引處沒有按鈕（集數較少或列表結構不同） */
	if (episodeIndex >= buttons.length)
	{
		return false;
	}

	buttons[episodeIndex].click();

	return true;
}

/**
 * 切換片源並恢復相同集數。
 *
 * 網站預設於切換片源後落在第一集；本函式記錄目前集數的結構索引，
 * 點擊目標片源按鈕後交由 restoreEpisodeAfterSwitch 等待切換完成並恢復相同集數。
 *
 * @param targetSourceIndex - 目標片源按鈕的 DOM 序列索引
 * @returns 是否成功恢復相同集數（配對成功）
 */
export async function switchSourceKeepEpisode(targetSourceIndex: number): Promise<boolean>
{
	const episodeIndex = getCurrentEpisodeIndex();
	const sources = document.querySelectorAll<HTMLAnchorElement>(SOURCE_BUTTON_SELECTOR);

	if (targetSourceIndex < 0 || targetSourceIndex >= sources.length)
	{
		return false;
	}

	sources[targetSourceIndex].click();

	return restoreEpisodeAfterSwitch(episodeIndex, targetSourceIndex);
}

/**
 * 掛載點擊監聽：當使用者手動點擊片源按鈕時，自動切換片源並恢復相同集數。
 *
 * 僅回應真實使用者點擊（isTrusted）；程式觸發的點擊（如 switchSourceKeepEpisode）
 * 不具 isTrusted，因此不會被重複處理；點擊已選中的片源按鈕不會產生切換，亦跳過。
 *
 * @param onEpisodeRestored 恢復結果回呼，true 表示已恢復相同集數
 * @returns 取消監聽函式
 */
export function watchSourceClickKeepEpisode(onEpisodeRestored?: (restored: boolean) => void): () => void
{
	/** 捕捉階段監聽：確保於網站自身處理函式之前記錄切換前的集數索引 */
	const handleClick = (event: MouseEvent): void =>
	{
		if (!event.isTrusted || !(event.target instanceof Element))
		{
			return;
		}

		const button = event.target.closest(SOURCE_BUTTON_SELECTOR);

		if (!button)
		{
			return;
		}

		/** 點擊的按鈕已處於選中態時不會產生切換，無需恢復 */
		if (button.classList.contains(SOURCE_SELECTED_CLASS))
		{
			return;
		}

		const targetIndex = Array.from(document.querySelectorAll(SOURCE_BUTTON_SELECTOR)).indexOf(button);

		if (targetIndex === -1)
		{
			return;
		}

		/** 於切換發生前記錄目前集數索引；網站於切換後預設落在第一集，須由此恢復 */
		const episodeIndex = getCurrentEpisodeIndex();

		restoreEpisodeAfterSwitch(episodeIndex, targetIndex).then((restored) =>
		{
			if (onEpisodeRestored)
			{
				onEpisodeRestored(restored);
			}
		});
	};

	document.addEventListener('click', handleClick, true);

	return function disposeWatchSourceClick(): void
	{
		document.removeEventListener('click', handleClick, true);
	};
}
