import { applyStyles, firstListValue, isVisible } from '../lib/dom.js';
import { lazyUnsafeWindow, throttle, _uf_done } from '../lib/event.js';
import { _uf_disable_nocontextmenu } from '../lib/disable.js';
import keycodes from 'keycodes';

import { comic_style, scrollSize } from './styles.js';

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
 * 滾動到指定元素
 */
export function scrollToElement(element: any): void
{
	if (element)
	{
		const list = Array.from(element instanceof NodeList || Array.isArray(element) ? element as ArrayLike<any> : [element]);
		let target: any = null;

		for (const el of list)
		{
			if (isVisible(el))
			{
				target = el;
				break;
			}
		}

		if (!target)
		{
			target = list[0];
		}

		if (target)
		{
			console.log('scrollToElement', target, target.getBoundingClientRect?.());
			target.scrollIntoView({ behavior: 'instant', block: 'start' });
		}
	}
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
 * 計算圖片比例
 */
function calc_scale(width: number, height: number): number
{
	return width / height;
}

/**
 * 調整圖片尺寸以適應容器
 */
function _uf_fixsize2(elem: any, area: any, force: number, scrollsize: any): any
{
	let ok: any;

	if (area === true || area === elem)
	{
		scrollsize = null;
		ok = true;
	}
	else if (area)
	{
		ok = area;
	}
	else
	{
		ok = window;
	}

	if (!scrollsize || ok === true || (scrollsize.width === undefined && scrollsize.height === undefined) || (!scrollsize.width && !scrollsize.height))
	{
		scrollsize = null;
	}
	else
	{
		if (scrollsize === 'auto')
		{
			scrollsize = { width: 'auto', height: 'auto' };
		}

		scrollsize.width = scrollsize.width || 0;
		scrollsize.height = scrollsize.height || 0;
	}

	Array.from(elem).forEach((element: any) =>
	{
		if (!(element instanceof HTMLElement))
		{
			return;
		}

		let container = ok === true ? element : (ok instanceof HTMLElement ? ok : window);

		// @ts-ignore
		let w = element.naturalWidth || element.width;
		// @ts-ignore
		let h = element.naturalHeight || element.height;

		let w2: number, h2: number;

		if (container === window)
		{
			w2 = window.innerWidth;
			h2 = window.innerHeight;
		}
		else
		{
			// @ts-ignore
			w2 = container.offsetWidth;
			// @ts-ignore
			h2 = container.offsetHeight;
		}

		if (scrollsize)
		{
			if (container === window)
			{
				w2 = scrollsize.width === 'auto' ? window.innerWidth : w2 - scrollsize.width;
				h2 = scrollsize.height === 'auto' ? window.innerHeight : h2 - scrollsize.height;
			}
			else
			{
				// @ts-ignore
				w2 = scrollsize.width === 'auto' ? container.clientWidth : w2 - scrollsize.width;
				// @ts-ignore
				h2 = scrollsize.height === 'auto' ? container.clientHeight : h2 - scrollsize.height;
			}
		}

		let w3 = w;
		let h3 = h;

		if (w > w2)
		{
			w3 = w2;
			h3 = h * (w2 / w);

			if (h3 > h2)
			{
				w3 = w3 * (h2 / h3);
				h3 = h2;
			}
		}
		else if (force > 1)
		{
			let scale = calc_scale(w, h);
			w3 = w2 * scale;
			h3 = h2;
		}
		else if (force || (h > h2))
		{
			w3 = w * calc_scale(h2, h);
			h3 = h2;

			if (w3 > w2)
			{
				w3 = w2;
				h3 = h * calc_scale(w2, w);
			}
		}

		element.style.width = `${w3}px`;
		element.style.height = `${h3}px`;

		element.dataset.naturalWidth = w;
		element.dataset.naturalHeight = h;
		element.dataset.width = w3;
		element.dataset.height = h3;
	});

	return elem;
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

	if (key === keycodes('pageup') || key === keycodes('left'))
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
	else if (key === keycodes('pagedown') || key === keycodes('right'))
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
		keyCode: keycodes('pagedown'),
		which: keycodes('pagedown'),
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
