/** 使用者活動事件：按鍵、滑鼠按下、滑鼠移動與滾輪捲動 */
const USER_ACTIVITY_EVENT_NAMES = ['keydown', 'mousedown', 'mousemove', 'wheel'] as const;

/** 最後一次使用者活動的時間戳（毫秒）；開始監聽前為 0 */
let lastActivityTime = 0;

/** 是否已掛載活動監聽：避免重複掛載事件 */
let isWatching = false;

/** 活動回呼集合：以集合去重，同一回呼重複訂閱僅保留一份 */
const activityListeners = new Set<() => void>();

/** 使用者活動時更新時間戳並通知所有回呼 */
function handleUserActivity(): void
{
	lastActivityTime = Date.now();

	activityListeners.forEach((listener) => listener());
}

/** 開始監聽：首次訂閱時掛載事件監聽，並以目前時間建立活動基準 */
function startWatching(): void
{
	if (isWatching)
	{
		return;
	}

	isWatching = true;
	lastActivityTime = Date.now();

	USER_ACTIVITY_EVENT_NAMES.forEach((eventName) => document.addEventListener(eventName, handleUserActivity));
}

/**
 * 訂閱使用者活動：活動（按鍵、滑鼠按下、滑鼠移動、滾輪捲動）發生時觸發回呼。
 * 首次訂閱即開始監聽事件，監聽於頁面存續期間持續有效。
 *
 * @param onActivity - 使用者活動回呼
 * @returns 取消訂閱函式（事件監聽不卸載，僅停止觸發該回呼）
 */
export function watchUserActivity(onActivity: () => void): () => void
{
	startWatching();
	activityListeners.add(onActivity);

	return function disposeWatchUserActivity(): void
	{
		activityListeners.delete(onActivity);
	};
}

/** 最後一次使用者活動的時間戳（毫秒）；尚未開始監聽時為 0 */
export function getLastUserActivityTime(): number
{
	return lastActivityTime;
}
