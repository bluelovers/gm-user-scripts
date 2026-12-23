import { EnumVideoPlaybackState, getVideoElement, watchVideoState } from '../video/state.js';
import {
	getSelectedSourceButton,
	getSourceButton,
	getSourceButtonIndex,
	isSourceSelected,
	SOURCE_BUTTON_SELECTOR,
} from './source-navigation.js';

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

/** 片源按鈕的載入狀態樣式：成功為藍色實線邊框、失敗為紅色虛線邊框（涵蓋新舊版按鈕結構） */
const SOURCE_LOAD_STATUS_CSS = `
	a.ctuijian.vsd-source-load-ok,
	#playeroptionsul > li[data-idx].vsd-source-load-ok {
		border: 2px solid #3b82f6 !important;
	}
	a.ctuijian.vsd-source-load-failed,
	#playeroptionsul > li[data-idx].vsd-source-load-failed {
		border: 2px dashed #ef4444 !important;
	}
`;

/** 載入狀態的檢查序號：新的評估或切換會取消前一次尚未完成的評估——等待立即停止、結果不再套用 */
let evaluationSequence = 0;

/** 進行中評估的目標片源索引；無評估進行時為 null，供播放事件區隔切換前的舊來源 */
let pendingTargetIndex: number | null = null;

/** 是否已掛載狀態檢查：避免重複掛載監聽 */
let isMounted = false;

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
 * 評估被取消（序號不符）時立即停止等待，不再消耗逾時預算。
 *
 * @param timeoutMs - 等待的逾時上限（毫秒）
 * @param sequence - 所屬評估的序號；與目前序號不符即為已取消
 * @returns 是否載入成功；評估被取消時為 false
 */
function waitUntilVideoLoaded(timeoutMs: number, sequence: number): Promise<boolean>
{
	return new Promise((resolve) =>
	{
		const startTime = Date.now();

		/** 週期性檢查載入狀態：成功即 resolve true，錯誤、逾時或已取消則 resolve false */
		const check = (): void =>
		{
			if (sequence !== evaluationSequence)
			{
				resolve(false);

				return;
			}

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
 * 評估被取消（序號不符）時立即返回。
 *
 * @param graceMs - 緩衝時間上限（毫秒）
 * @param sequence - 所屬評估的序號；與目前序號不符即為已取消
 */
async function waitForSourceReset(graceMs: number, sequence: number): Promise<void>
{
	const startTime = Date.now();

	while (sequence === evaluationSequence && !hasVideoError() && isVideoLoaded() && Date.now() - startTime <= graceMs)
	{
		await new Promise((resolve) => setTimeout(resolve, LOAD_CHECK_INTERVAL_MS));
	}
}

/** 已定案的片源載入狀態記錄（索引 → 是否成功）：供網站重寫按鈕 className 後重套 */
const sourceLoadStatusRecord = new Map<number, boolean>();

/**
 * 套用片源按鈕的載入狀態樣式：先清除兩種狀態再套用其一，並記錄於索引。
 * 網站切換片源時會整段重寫舊選中按鈕的 className，注入的狀態 class 一併被沖掉，
 * 故狀態須以索引記錄，供切換後重套恢復。
 *
 * @param button - 片源按鈕元素
 * @param loaded - 是否載入成功
 */
function applySourceLoadStatus(button: Element, loaded: boolean): void
{
	button.classList.remove(SOURCE_LOAD_OK_CLASS, SOURCE_LOAD_FAILED_CLASS);
	button.classList.add(loaded ? SOURCE_LOAD_OK_CLASS : SOURCE_LOAD_FAILED_CLASS);

	const index = getSourceButtonIndex(button);

	if (index !== -1)
	{
		sourceLoadStatusRecord.set(index, loaded);
	}
}

/** 依記錄重套所有已定案的載入狀態：恢復被網站重寫 className 沖掉的狀態框線 */
function restoreRecordedSourceLoadStatus(): void
{
	sourceLoadStatusRecord.forEach((loaded, index) =>
	{
		const button = getSourceButton(index);

		if (!button)
		{
			return;
		}

		const expectedClass = loaded ? SOURCE_LOAD_OK_CLASS : SOURCE_LOAD_FAILED_CLASS;

		/** 狀態仍正確時不觸碰 DOM，避免無謂的 class 變更 */
		if (!button.classList.contains(expectedClass))
		{
			applySourceLoadStatus(button, loaded);
		}
	});
}

/** 片源按鈕是否已有載入狀態：已有狀態代表判定已定案，收束時不覆蓋 */
function hasSourceLoadStatus(button: Element): boolean
{
	return button.classList.contains(SOURCE_LOAD_OK_CLASS) || button.classList.contains(SOURCE_LOAD_FAILED_CLASS);
}

/**
 * 切換前收束前一片源的狀態並取消其進行中的評估：
 * 切換後舊評估的等待結果已無意義，立即停止其輪詢與結果套用，
 * 並以切換當下的現有資訊（影片時間長度是否可取得）判定前一片源的最終狀態；
 * 已有定案狀態者維持不變。
 *
 * 須於網站換位選中態之前呼叫——此時選中者即切換前片源；
 * 有進行中評估時以其目標為準（該狀態尚未判定）。
 */
export function finalizeSourceBeforeSwitch(): void
{
	evaluationSequence++;

	const previousIndex = pendingTargetIndex;
	const previousButton = previousIndex !== null ? getSourceButton(previousIndex) : getSelectedSourceButton();

	pendingTargetIndex = null;

	if (previousButton && !hasSourceLoadStatus(previousButton))
	{
		applySourceLoadStatus(previousButton, isVideoLoaded());
	}
}

/**
 * 檢查指定片源的載入狀態並套用邊框樣式。
 * 目標以切換時的序列索引傳入、套用前重新解析元素——網站選中態為非同步換位，
 * 於判定起點查詢選中按鈕會取得切換前的按鈕，使狀態錯位套用。
 * 新的評估或切換會取消前一次尚未完成的評估。
 *
 * @param targetIndex - 目標片源按鈕的 DOM 序列索引
 * @param timeoutMs - 載入等待的逾時上限（毫秒）
 * @returns 是否載入成功；評估被取消時為 false
 */
export async function evaluateSelectedSource(targetIndex: number, timeoutMs: number): Promise<boolean>
{
	const sequence = ++evaluationSequence;

	pendingTargetIndex = targetIndex;

	if (!getSourceButton(targetIndex))
	{
		pendingTargetIndex = null;

		return false;
	}

	await waitForSourceReset(SOURCE_RESET_GRACE_MS, sequence);

	const loaded = await waitUntilVideoLoaded(Math.max(timeoutMs - SOURCE_RESET_GRACE_MS, 0), sequence);

	/** 已被更新的評估或切換取消時，不套用結果 */
	if (sequence !== evaluationSequence)
	{
		return false;
	}

	pendingTargetIndex = null;

	const button = getSourceButton(targetIndex);

	if (button)
	{
		applySourceLoadStatus(button, loaded);
	}

	return loaded;
}

/**
 * 播放時檢查一次：可取得影片時間長度即標記為載入成功。
 * 評估進行中的影片事件可能屬切換前的舊來源，一律不套用，由評估輪詢統一判定。
 */
function checkSelectedSourceOnPlayback(): void
{
	if (pendingTargetIndex !== null)
	{
		return;
	}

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
 * - 週期性重套已定案的狀態，恢復被網站重寫 className 沖掉的框線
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

	/** 網站切換片源時會重寫舊選中按鈕的 className，週期性重套已定案的狀態框線以恢復被沖掉者 */
	setInterval(restoreRecordedSourceLoadStatus, LOAD_CHECK_INTERVAL_MS);

	/** 切換片源後檢查一次：僅回應真實使用者點擊，程式觸發的切換由呼叫端自行檢查 */
	const handleClick = (event: MouseEvent): void =>
	{
		if (!event.isTrusted || !(event.target instanceof Element))
		{
			return;
		}

		const button = event.target.closest(SOURCE_BUTTON_SELECTOR);

		/** 點擊已選中的按鈕不會產生切換，無需檢查 */
		if (!button || isSourceSelected(button))
		{
			return;
		}

		/** 切換前先取消進行中評估並收束切換前片源的狀態，再對切換目標開始新評估 */
		finalizeSourceBeforeSwitch();

		const targetIndex = getSourceButtonIndex(button);

		if (targetIndex === -1)
		{
			return;
		}

		void evaluateSelectedSource(targetIndex, SOURCE_LOAD_TIMEOUT_MS);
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
