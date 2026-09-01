import { applyStyles, firstListValue, isVisible, scrollToElement, _uf_fixsize2 } from '../lib/dom/dom.js';
import { throttle, _uf_done } from '../lib/event/event.js';
import { lazyUnsafeWindow } from '../lib/env/window.js';
import { _uf_disable_nocontextmenu } from '../lib/event/disable.js';
import { EnumKeyCode } from '../lib/event/keycodes.js';
import { initCookie, deleteCookie, getCookie } from '../lib/cookie.js';

import { comic_style } from '../lib/style/comic-style.js';
import { scrollSize } from './styles.js';

/**
 * 初始化 DM5 站台所需的 cookies 預設值
 */
export function initDm5Cookies(): void
{
 	if (getCookie('frombot') !== undefined)
 	{
		deleteCookie('frombot');
	}
 	initCookie('isLight', 'off');
	initCookie('ad-r', '1');
	initCookie('show-h-num', '3');
	initCookie('isAdult', '1');
}

/**
 * 獲取圖片元素
 */
export function getImages(): NodeListOf<Element>
{
	return document.querySelectorAll('#cp_image2, #cp_image');
}

let imgElements: NodeListOf<Element> = getImages();

/**
 * 頁數顯示浮動元素（閱讀器頁面才建立）
 */
let divPage: HTMLElement | null = null;

/**
 * 確保頁數顯示元素已建立（僅閱讀器頁面呼叫）
 */
export function ensurePageIndicator(): HTMLElement
{
	if (!divPage)
	{
		divPage = applyStyles(document.createElement('div'),
			comic_style.page,
			comic_style.bg_dark,
			comic_style.bg_dark_border,
			comic_style.bg_dark_text,
			{
				position: 'absolute',
			}
		) as HTMLElement;

		document.body.appendChild(divPage);
	}

	return divPage;
}

/**
 * 處理窗口大小調整
 */
export function handleResize(): void
{
	updateImageStyles();
}

/**
 * 觸發 resize（節流）
 */
export const emitResize = throttle(300, handleResize);

// ========================================
// 漫畫閱讀器邏輯
// ========================================

function _getAnchorID(): string
{
	return `ipg${lazyUnsafeWindow.DM5_PAGE! + 1}`;
}

/**
 * 滾動到當前圖片視圖
 */
export function scrollToImage(): void
{
	let target = document.querySelector(`#showimage, #${_getAnchorID()}`);

	if (!target)
	{
		// @ts-ignore
		target = getImages();
	}

	console.log('scrollToImage', target, window.scrollX, window.scrollY, document.querySelector(`#showimage`));

	scrollToElement(target);
}

/**
 * 更新圖片樣式與頁數顯示定位
 */
export function updateImageStyles(): void
{
	imgElements = getImages();

	if (imgElements.length > 0)
	{
		applyStyles(imgElements, comic_style.photo);
		_uf_fixsize2(imgElements, window, 1, scrollSize);

		if (divPage)
		{
			const img = firstListValue(imgElements) as HTMLElement;
			const imgRect = img.getBoundingClientRect();
			const scrollLeft = window.scrollX || document.documentElement.scrollLeft;
			const scrollTop = window.scrollY || document.documentElement.scrollTop;

			divPage.style.top = `${scrollTop + imgRect.top + 50}px`;
			divPage.style.left = `${scrollLeft + imgRect.left - divPage.offsetWidth}px`;
		}

		minHeightView();
	}

	updatePageText();
}

/**
 * 更新頁數顯示文字與錨點
 */
export function updatePageText(): void
{
	if (lazyUnsafeWindow.DM5_PAGE && lazyUnsafeWindow.DM5_IMAGE_COUNT)
	{
		const text = `${lazyUnsafeWindow.DM5_PAGE}/${lazyUnsafeWindow.DM5_IMAGE_COUNT}`;

		if (divPage && divPage.textContent != text)
		{
			console.log('更新頁數顯示:', text);
			divPage.textContent = text;
		}

		const anchor_id = _getAnchorID();

		const showimage = document.querySelector('#showimage');

		if (showimage && !document.querySelector(`#showimage #${anchor_id}`))
		{
			const anchor = document.createElement('a');
			anchor.id = anchor_id;
			anchor.name = anchor_id;
			showimage.insertBefore(anchor, showimage.firstChild);
		}
	}

	scrollToImage();
}

/**
 * 處理鍵盤導航
 */
export function handleKeydown(event: KeyboardEvent): boolean
{
	const key = event.keyCode || event.which;
	let handled = false;

	console.log('handleKeydown', key, typeof lazyUnsafeWindow !== 'undefined');

	if (key === EnumKeyCode.PageUp || key === EnumKeyCode.Left)
	{
		if (lazyUnsafeWindow.ShowPre)
		{
			_uf_done(event);
			lazyUnsafeWindow.ShowPre();
			handled = true;
		}
		else
		{
			const preLink = firstListValue(document.querySelectorAll('#s_pre a, a.s_pre'));

			if (preLink)
			{
				_uf_done(event);
				(preLink as HTMLElement).click();
				handled = true;
			}
		}
	}
	else if (key === EnumKeyCode.PageDown || key === EnumKeyCode.Right)
	{
		const lastWin = document.querySelector('#last-win');
		const viewBtnNext = isVisible(lastWin) ? lastWin!.querySelector('a.view-btn-next') : null;

		if (!viewBtnNext && lazyUnsafeWindow.ShowNext)
		{
			_uf_done(event);
			lazyUnsafeWindow.ShowNext();
			handled = true;
		}
		else
		{
			const nextLinks = document.querySelectorAll('#s_next a, a.s_next');
			const nextLink = viewBtnNext || firstListValue(nextLinks);

			if (!handled && nextLink)
			{
				_uf_done(event);
				(nextLink as HTMLElement).click();
				handled = true;
			}
		}
	}

	if (handled)
	{
		setTimeout(scrollToImage, 0);
		setTimeout(emitResize, 300);
	}

	return handled;
}

/**
 * 處理圖片點擊（觸發下一頁）
 */
export function handleImageClick(event: Event): void
{
	_uf_done(event);

	const keydownEvent = new KeyboardEvent('keydown', {
		key: 'PageDown',
		keyCode: EnumKeyCode.PageDown,
		which: EnumKeyCode.PageDown,
		bubbles: true,
		cancelable: true,
	});

	document.dispatchEvent(keydownEvent);
}

/**
 * 使用 MutationObserver 等待圖片元素出現
 */
export function waitForImages(): Promise<NodeListOf<Element>>
{
	// @ts-ignore
	return new Promise((resolve, reject) =>
	{
		imgElements = getImages();

		if (imgElements.length > 0)
		{
			resolve(imgElements);
			return;
		}

		const observer = new MutationObserver((_mutations, obs) =>
		{
			imgElements = getImages();

			if (imgElements.length > 0)
			{
				obs.disconnect();
				resolve(imgElements);
			}
		});

		const showimage = document.querySelector('#showimage');

		if (showimage)
		{
			observer.observe(showimage, {
				childList: true,
				subtree: true,
			});
		}
		else
		{
			observer.observe(document.body, {
				childList: true,
				subtree: true,
			});
		}

		setTimeout(() =>
		{
			observer.disconnect();
			reject(imgElements);
		}, 5000);
	}).catch(() => {
		console.error('Failed to load images');
		return getImages();
	});
}

/**
 * 取得圖片尺寸 (naturalWidth / naturalHeight)
 */
export function getImageSize(img: HTMLImageElement): Promise<{ width: number; height: number; method: string }>
{
	let checkSize: ReturnType<typeof setInterval>;

	return new Promise((resolve, reject) =>
	{
		let resolved = false;

		const my_resolve = (value: { width: number; height: number; method: string }) =>
		{
			clearInterval(checkSize);
			console.log('getImageSize', 'resolve', resolved, value, img);
			resolved = true;
			resolve(value);
		};

		const my_reject = (value: unknown) =>
		{
			clearInterval(checkSize);
			console.log('getImageSize', 'reject', resolved, value, img);
			resolved = true;
			reject(value);
		};

		if (img.complete && img.naturalWidth > 0)
		{
			return my_resolve({
				width: img.naturalWidth,
				height: img.naturalHeight,
				method: 'cache',
			});
		}

		checkSize = setInterval(() =>
		{
			if (img.naturalWidth > 0 && img.naturalHeight > 0 && !resolved)
			{
				my_resolve({
					width: img.naturalWidth,
					height: img.naturalHeight,
					method: 'polling',
				});
			}
		}, 50);

		img.decode().then(() =>
		{
			if (!resolved)
			{
				my_resolve({
					width: img.naturalWidth,
					height: img.naturalHeight,
					method: 'decode',
				});
			}
		}).catch(() =>
		{
			// decode 失敗時忽略
		});

		img.onload = () =>
		{
			if (!resolved)
			{
				my_resolve({
					width: img.naturalWidth,
					height: img.naturalHeight,
					method: 'onload',
				});
			}
		};

		img.onerror = () =>
		{
			if (!resolved)
			{
				my_reject(new Error('圖片載入失敗'));
			}
		};
	});
}

/**
 * 設置 #showimage 容器高度
 */
export function minHeightView(): void
{
	const showimage = document.querySelector('#showimage');

	if (showimage)
	{
		let minHeight = window.innerHeight;
		const img = firstListValue(imgElements = getImages()) as HTMLImageElement;

		if (img?.height)
		{
			minHeight = Math.max(img.height, minHeight);
		}

		// @ts-ignore
		showimage.style.minHeight = `${minHeight}px`;
	}
}

/**
 * 主要的圖片初始化邏輯
 */
export async function dm5(): Promise<void>
{
	await waitForImages();

	_uf_disable_nocontextmenu(2,
		'#cp_image2, #cp_image, #cp_img, #showimage, #cp_funtb, .cp_tbimg, .view_bt, #showimage *'
	);

	imgElements.forEach(img =>
	{
		const el = img as HTMLElement;
		el.removeAttribute('oncontextmenu');
		el.removeAttribute('load');
		el.removeAttribute('click');

		el.addEventListener('load', updateImageStyles);
		el.addEventListener('click', handleImageClick);
	});

	const first = imgElements[0] as HTMLImageElement;

	await getImageSize(first).catch(() => {});

	updateImageStyles();
	setTimeout(emitResize, 300);
}
