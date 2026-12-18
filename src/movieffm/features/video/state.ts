/**
 * 影片播放狀態 enum：狀態值的單一來源，避免狀態字串以魔術值散落各處。
 *
 * 判定優先順序（由終態往前）：ENDED > PLAYING > PAUSED > LOADED > LOADING
 */
export const VideoPlaybackState = Object.freeze({
	LOADING: 'loading',
	LOADED: 'loaded',
	PLAYING: 'playing',
	PAUSED: 'paused',
	ENDED: 'ended',
	NO_VIDEO: 'no-video',
} as const);

/** 影片播放狀態值：狀態偵測結果與狀態回呼共用的型別 */
export type VideoPlaybackStateValue = typeof VideoPlaybackState[keyof typeof VideoPlaybackState];

/** 播放器 video 元素選擇器：本站使用 ArtPlayer.js，其內部影片元素為 .art-video */
const VIDEO_ELEMENT_SELECTOR = 'video.art-video';

/**
 * 取得播放器 video 元素。
 * ArtPlayer.js 以 MSE (Media Source Extensions) 播放，來源為 blob URL；
 * 播放過程中可能重建 video 元素，因此不可快取引用，每次判定都重新查詢。
 *
 * @returns 目前的 video 元素，不存在時為 null
 */
export function getVideoElement(): HTMLVideoElement | null
{
	return document.querySelector<HTMLVideoElement>(VIDEO_ELEMENT_SELECTOR);
}

/**
 * 判定目前影片狀態。
 *
 * @returns VideoPlaybackState 的狀態值之一
 */
export function detectVideoState(): VideoPlaybackStateValue
{
	const video = getVideoElement();

	if (!video)
	{
		return VideoPlaybackState.NO_VIDEO;
	}

	/** ended 為真時 paused 亦為真，故播放結束必須優先於暫停判定 */
	if (video.ended)
	{
		return VideoPlaybackState.ENDED;
	}

	/** readyState 3 (HAVE_FUTURE_DATA) 以上代表資料已能流暢播放 */
	if (!video.paused && video.readyState >= 3)
	{
		return VideoPlaybackState.PLAYING;
	}

	/** 以 currentTime > 0 區分「暫停」與「尚未開始播放」 */
	if (video.paused && video.currentTime > 0)
	{
		return VideoPlaybackState.PAUSED;
	}

	/** readyState 2 (HAVE_CURRENT_DATA) 代表已有可播放的影格資料 */
	if (video.readyState >= 2)
	{
		return VideoPlaybackState.LOADED;
	}

	return VideoPlaybackState.LOADING;
}

/**
 * 事件監聽版狀態追蹤：以 HTMLMediaElement 事件取代輪詢。
 * 因 ArtPlayer.js 可能重建 video 元素，搭配 MutationObserver
 * 在元素被替換時自動重新掛載監聽器。
 *
 * @param onStateChange 狀態變化回呼，參數為 VideoPlaybackState 值
 * @returns 取消監聽函式
 */
export function watchVideoState(onStateChange: (state: VideoPlaybackStateValue) => void): () => void
{
	/** 事件名稱與狀態值的對應：canplay 代表已可播放，playing 為串流播放中 */
	const EVENT_STATE_MAP: Record<string, VideoPlaybackStateValue> = Object.freeze({
		canplay: VideoPlaybackState.LOADED,
		playing: VideoPlaybackState.PLAYING,
		pause: VideoPlaybackState.PAUSED,
		ended: VideoPlaybackState.ENDED,
	});

	let boundElement: HTMLVideoElement | null = null;
	let disposed = false;

	/** 綁定目前存在的元素；與已綁定元素相同時跳過，避免重複掛載監聽器 */
	function bindCurrentElement(): void
	{
		const video = getVideoElement();

		if (!video || video === boundElement || disposed)
		{
			return;
		}

		boundElement = video;

		Object.keys(EVENT_STATE_MAP).forEach((eventName) =>
		{
			video.addEventListener(eventName, () =>
			{
				if (!disposed)
				{
					onStateChange(EVENT_STATE_MAP[eventName]);
				}
			});
		});
	}

	bindCurrentElement();

	/** 播放器重建 video 元素（DOM 變動）時重新綁定新元素 */
	const elementObserver = new MutationObserver(bindCurrentElement);
	elementObserver.observe(document.body, { childList: true, subtree: true });

	return function disposeWatch(): void
	{
		disposed = true;
		elementObserver.disconnect();
		boundElement = null;
	};
}
