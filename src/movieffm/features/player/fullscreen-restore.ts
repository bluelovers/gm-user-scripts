import { EnumVideoPlaybackState, watchVideoState } from '../video/state.js';
import { enterPlayerPageFullscreen, isPlayerPageFullscreen } from './page-fullscreen.js';
import { getPlayerElement } from './overlay-geometry.js';

/** 全螢幕狀態快照：切換集數前記錄，於影片就緒後試圖恢復 */
export interface IFullscreenSnapshot
{
	/** 切換前的 fullscreen element（即 document.fullscreenElement）；null 代表非 element fullscreen */
	fullscreenElement: Element | null;

	/** 切換前是否處於網頁全螢幕（播放器的 CSS 模式，非 Fullscreen API） */
	pageFullscreen: boolean;
}

/**
 * 記錄目前全螢幕狀態：element fullscreen 與網頁全螢幕各自獨立記錄。
 *
 * @returns 目前的全螢幕狀態快照
 */
export function captureFullscreenState(): IFullscreenSnapshot
{
	return {
		fullscreenElement: document.fullscreenElement,
		pageFullscreen: isPlayerPageFullscreen(),
	};
}

/**
 * 合併兩次全螢幕快照：element fullscreen 取先記錄者、網頁全螢幕取任一為真，
 * 供「先記錄、切換前再記錄一次」的流程取併集（先記錄的狀態不因後續手動切換而流失）。
 *
 * @param existing - 先記錄的快照；null 時直接採用 current
 * @param current - 後記錄的快照
 * @returns 合併後的快照
 */
export function mergeFullscreenSnapshot(existing: IFullscreenSnapshot | null, current: IFullscreenSnapshot): IFullscreenSnapshot
{
	if (!existing)
	{
		return current;
	}

	return {
		fullscreenElement: existing.fullscreenElement ?? current.fullscreenElement,
		pageFullscreen: existing.pageFullscreen || current.pageFullscreen,
	};
}

/**
 * 恢復全螢幕狀態：element fullscreen 於其元素仍存在時重新請求
 * （該元素已被替換時改用目前播放器容器）；
 * 網頁全螢幕於尚未處於該模式時點擊播放器控制項恢復。
 * 快照兩者皆為未啟用狀態時不做任何事。
 *
 * @param snapshot - 切換前記錄的全螢幕狀態
 */
export function restoreFullscreenState(snapshot: IFullscreenSnapshot): void
{
	if (snapshot.fullscreenElement && !document.fullscreenElement)
	{
		const target = document.contains(snapshot.fullscreenElement) ? snapshot.fullscreenElement : getPlayerElement();

		if (target)
		{
			void target.requestFullscreen().catch(() => undefined);
		}
	}

	if (snapshot.pageFullscreen && !isPlayerPageFullscreen())
	{
		enterPlayerPageFullscreen();
	}
}

/**
 * 於影片就緒（canplay）後恢復全螢幕狀態：
 * 切換集數可能重建播放器而退出全螢幕，故須待就緒後恢復；
 * 沿用 watchVideoState，video 元素重建時自動重新綁定。
 *
 * @param snapshot - 切換前記錄的全螢幕狀態
 * @returns 取消恢復的函式（就緒已觸發後呼叫為無作用）
 */
export function restoreFullscreenStateWhenReady(snapshot: IFullscreenSnapshot): () => void
{
	let disposed = false;

	const disposeWatch = watchVideoState((state) =>
	{
		if (disposed || state !== EnumVideoPlaybackState.LOADED)
		{
			return;
		}

		disposed = true;
		disposeWatch();
		restoreFullscreenState(snapshot);
	});

	return disposeWatch;
}
