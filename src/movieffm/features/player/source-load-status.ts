import { EnumVideoPlaybackState, getVideoElement, watchVideoState } from '../video/state.js';
import { SOURCE_BUTTON_SELECTOR, SOURCE_SELECTED_CLASS } from './source-navigation.js';

/** 片源載入判定的逾時上限（毫秒）：逾時仍無法取得影片時間長度即判定為載入失敗 */
export const SOURCE_LOAD_TIMEOUT_MS = 30000;

/** 切換後等待來源重設的緩衝（毫秒）：舊來源的影片時間長度可能殘留，先等待其失效再判定 */
const SOURCE_RESET_GRACE_MS = 1000;

/** 載入狀態的輪詢間隔（毫秒） */
const LOAD_CHECK_INTERVAL_MS = 500;

/** 載入狀態樣式的唯一 ID：避免重複掛載樣式 */
const SOURCE_LOAD_STYLE_ID = 'vsd-source-load-style';

/** 載入成功的 class：藍色實線邊框 */
const SOURCE_LOAD_OK_CLASS = 'vsd-source-load-ok';

/** 載入失敗的 class：紅色虛線邊框 */
const SOURCE_LOAD_FAILED_CLASS = 'vsd-source-load-failed';

/** 片源按鈕的載入狀態樣式：成功為藍色實線邊框、失敗為紅色虛線邊框 */
const SOURCE_LOAD_STATUS_CSS = `
	a.ctuijian.vsd-source-load-ok {
		border: 2px solid #3b82f6 !important;
	}
	a.ctuijian.vsd-source-load-failed {
		border: 2px dashed #ef4444 !important;
	}
`;

/** 載入狀態的檢查序號：新的檢查會使前一次尚未套用的結果失效，避免舊結果覆蓋新狀態 */
let evaluationSequence = 0;

/** 是否已掛載狀態檢查：避免重複掛載監聽 */
let isMounted = false;

/** 目前選中的片源按鈕；無選中者時為 null */
function getSelectedSourceButton(): Element | null
{
	return document.querySelector(SOURCE_BUTTON_SELECTOR + '.' + SOURCE_SELECTED_CLASS);
}

/**
 * 判定影片是否載入成功：可取得影片時間長度（有限值且大於 0）即為成功。
 *
 * @returns 是否已載入成功
 */
export function isVideoLoaded(): boolean
{
	const video = getVideoElement();

	return video !== null && Number.isFinite(video.duration) && video.duration > 0;
}

/** 判定影片元素是否發生載入錯誤：發生錯誤即提前判定為失敗，不等待逾時 */
function hasVideoError(): boolean
{
	const video = getVideoElement();

	return video !== null && video.error !== null;
}

/**
 * 輪詢等待影片載入成功：以影片時間長度可取得為成功信號，
 * 影片元素錯誤提前判定為失敗，逾時仍未取得時間長度為失敗。
 * 影片元素可能於切換過程重建，故每次檢查重新查詢。
 *
 * @param timeoutMs - 等待的逾時上限（毫秒）
 * @returns 是否載入成功
 */
function waitUntilVideoLoaded(timeoutMs: number): Promise<boolean>
{
	return new Promise((resolve) =>
	{
		const startTime = Date.now();

		/** 週期性檢查載入狀態：成功即 resolve true，錯誤或逾時則 resolve false */
		const check = (): void =>
		{
			if (isVideoLoaded())
			{
				resolve(true);

				return;
			}

			if (hasVideoError() || Date.now() - startTime > timeoutMs)
			{
				resolve(false);

				return;
			}

			setTimeout(check, LOAD_CHECK_INTERVAL_MS);
		};

		check();
	});
}

/**
 * 等待切換後的來源重設：影片時間長度於來源重設後會先失效，
 * 等到失效（重設發生）或緩衝時間結束即返回，供後續載入判定不受舊來源殘留值影響。
 *
 * @param graceMs - 緩衝時間上限（毫秒）
 */
async function waitForSourceReset(graceMs: number): Promise<void>
{
	const startTime = Date.now();

	while (!hasVideoError() && isVideoLoaded() && Date.now() - startTime <= graceMs)
	{
		await new Promise((resolve) => setTimeout(resolve, LOAD_CHECK_INTERVAL_MS));
	}
}

/**
 * 套用片源按鈕的載入狀態樣式：先清除兩種狀態再套用其一。
 *
 * @param button - 片源按鈕元素
 * @param loaded - 是否載入成功
 */
function applySourceLoadStatus(button: Element, loaded: boolean): void
{
	button.classList.remove(SOURCE_LOAD_OK_CLASS, SOURCE_LOAD_FAILED_CLASS);
	button.classList.add(loaded ? SOURCE_LOAD_OK_CLASS : SOURCE_LOAD_FAILED_CLASS);
}

/**
 * 檢查目前選中片源的載入狀態並套用邊框樣式。
 * 以影片時間長度可取得為載入成功；逾時或影片元素錯誤為失敗。
 * 新的檢查會使前一次尚未套用的結果失效，避免舊結果覆蓋新狀態。
 *
 * @param timeoutMs - 載入等待的逾時上限（毫秒）
 * @returns 是否載入成功
 */
export async function evaluateSelectedSource(timeoutMs: number): Promise<boolean>
{
	const button = getSelectedSourceButton();

	if (!button)
	{
		return false;
	}

	const sequence = ++evaluationSequence;

	await waitForSourceReset(SOURCE_RESET_GRACE_MS);

	const loaded = await waitUntilVideoLoaded(Math.max(timeoutMs - SOURCE_RESET_GRACE_MS, 0));

	if (sequence === evaluationSequence)
	{
		applySourceLoadStatus(button, loaded);
	}

	return loaded;
}

/** 播放時檢查一次：目前選中片源可取得影片時間長度即標記為載入成功 */
function checkSelectedSourceOnPlayback(): void
{
	const button = getSelectedSourceButton();

	if (button && isVideoLoaded())
	{
		applySourceLoadStatus(button, true);
	}
}

/**
 * 掛載片源載入狀態檢查：
 * - 切換片源（真實使用者點擊）後檢查一次，逾時為紅色虛線邊框、成功為藍色實線邊框
 * - 播放（canplay／playing）時檢查一次，可取得影片時間長度即標記為成功
 * - 首次掛載時注入狀態樣式
 */
export function mountSourceLoadStatus(): void
{
	if (isMounted)
	{
		return;
	}

	isMounted = true;

	if (!document.getElementById(SOURCE_LOAD_STYLE_ID))
	{
		const style = document.createElement('style');
		style.id = SOURCE_LOAD_STYLE_ID;
		style.textContent = SOURCE_LOAD_STATUS_CSS;
		(document.head ?? document.documentElement).appendChild(style);
	}

	/** 切換片源後檢查一次：僅回應真實使用者點擊，程式觸發的切換由呼叫端自行檢查 */
	const handleClick = (event: MouseEvent): void =>
	{
		if (!event.isTrusted || !(event.target instanceof Element))
		{
			return;
		}

		const button = event.target.closest(SOURCE_BUTTON_SELECTOR);

		/** 點擊已選中的按鈕不會產生切換，無需檢查 */
		if (!button || button.classList.contains(SOURCE_SELECTED_CLASS))
		{
			return;
		}

		void evaluateSelectedSource(SOURCE_LOAD_TIMEOUT_MS);
	};

	document.addEventListener('click', handleClick, true);

	watchVideoState((state) =>
	{
		if (state === EnumVideoPlaybackState.PLAYING || state === EnumVideoPlaybackState.LOADED)
		{
			checkSelectedSourceOnPlayback();
		}
	});
}
