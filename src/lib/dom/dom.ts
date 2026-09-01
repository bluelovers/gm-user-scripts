import { ITSValueOrArrayMaybeReadonly } from "ts-type";

/**
 * 將任意元素 / 集合統一轉為陣列
 */
export function toList<T>(element: T | T[] | NodeList): T[]
{
	if (typeof NodeList !== 'undefined' && element instanceof NodeList || Array.isArray(element))
	{
		return Array.from(element as ArrayLike<any>) as T[];
	}

	return [element as any as T];
}

/**
 * 取得集合中的第一個值
 */
export function firstListValue<T>(ls: Iterable<T>): T | undefined
{
	for (const el of ls)
	{
		return el;
	}
}

/**
 * 計算捲軸尺寸（同時回傳寬度和高度）
 */
export function getScrollbarSize(): { width: number; height: number }
{
	const outer = document.createElement('div');
	outer.style.visibility = 'hidden';
	outer.style.width = '100px';
	outer.style.height = '100px';
	// @ts-ignore
	outer.style.msOverflowStyle = 'scrollbar'; // IE
	outer.style.overflow = 'scroll';

	document.body.appendChild(outer);

	const widthNoScroll = outer.offsetWidth;
	const heightNoScroll = outer.offsetHeight;

	const inner = document.createElement('div');
	inner.style.width = '100%';
	inner.style.height = '100%';
	outer.appendChild(inner);

	const widthWithScroll = inner.offsetWidth;
	const heightWithScroll = inner.offsetHeight;

	outer.remove();

	return {
		width: widthNoScroll - widthWithScroll,
		height: heightNoScroll - heightWithScroll,
	};
}

/**
 * 檢測元素是否可見
 */
export function isVisible(element: any): boolean
{
	if (!element || !(element instanceof HTMLElement))
	{
		return false;
	}

	if (element.offsetParent === null && element.style.position !== 'fixed')
	{
		const parent = element.parentElement;

		if (parent && parent !== document.body && parent !== document.documentElement)
		{
			const parentStyle = window.getComputedStyle(parent);

			if (parentStyle.display === 'none' || parentStyle.visibility === 'hidden' || parentStyle.opacity === '0')
			{
				return false;
			}
		}
	}

	const style = window.getComputedStyle(element);

	if (style.display === 'none')
	{
		return false;
	}

	if (style.visibility === 'hidden')
	{
		return false;
	}

	if (style.opacity === '0')
	{
		return false;
	}

	const rect = element.getBoundingClientRect();

	if (rect.width === 0 || rect.height === 0)
	{
		return false;
	}

	if (element.clientWidth === 0 && element.clientHeight === 0)
	{
		return false;
	}

	if (element.offsetWidth === 0 && element.offsetHeight === 0)
	{
		return false;
	}

	try
	{
		const viewportWidth = window.innerWidth || document.documentElement.clientWidth;
		const viewportHeight = window.innerHeight || document.documentElement.clientHeight;

		const isCompletelyOutside = (
			rect.right < -viewportWidth ||
			rect.left > viewportWidth * 2 ||
			rect.bottom < -viewportHeight ||
			rect.top > viewportHeight * 2
		);

		if (isCompletelyOutside)
		{
			return false;
		}
	}
	catch
	{
		// 忽略錯誤
	}

	return true;
}

/**
 * 合併並應用多個 CSS 樣式對象到元素
 */
export function applyStyles(element: any, ...styles: Array<Record<string, string | number> | undefined>): any
{
	if (!element || !styles?.length)
	{
		return element;
	}

	toList(element).forEach(el =>
	{
		if (el.style)
		{
			styles.forEach(style =>
			{
				if (!style)
				{
					return;
				}

				for (const key in style)
				{
					if (Object.prototype.hasOwnProperty.call(style, key))
					{
						el.style.setProperty(key, String(style[key]));
					}
				}
			});
		}
	});

	return element;
}

/**
 * 注入一段 CSS 到頁面（對應 Greasemonkey 的 GM_addStyle）
 */
export function GM_addStyle(css: string): void
{
	const style = document.createElement('style');
	style.textContent = css;
	(document.head || document.documentElement).appendChild(style);
}

/**
 * 將元素滾動至視窗內可見位置
 */
export function scrollToElement(element: any): void
{
	if (!element)
	{
		return;
	}

	const list = toList(element);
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
		target.scrollIntoView({ behavior: 'instant', block: 'start' });
	}
}

/**
 * 篩選指定選擇器內的有效連結，並設為新分頁開啟
 *
 * 過濾掉 `javascript:`、`#`、空字串的 href，
 * 將符合条件的 `<a>` 元素 `target` 設為 `_blank`。
 *
 * @param selectors  CSS 選擇器字串（可用逗號分隔多組）
 * @param root       查詢根節點，預設 `document`
 * @returns 篩選後的連結元素陣列
 */
export function filterLinks(selectors: ITSValueOrArrayMaybeReadonly<string>, root: Element | Document = document): HTMLAnchorElement[]
{
	const links: HTMLAnchorElement[] = [];

	if (typeof selectors !== 'string')
	{
		selectors = selectors.join(', ');
	}

	root.querySelectorAll(selectors).forEach((a) =>
	{
		const href = a.getAttribute('href');

		if (href && !href.startsWith('javascript:') && !href.startsWith('#') && href !== '')
		{
			(a as HTMLAnchorElement).target = '_blank';
			links.push(a as HTMLAnchorElement);
		}
	});

	return links;
}

/**
 * 計算圖片比例
 */
function calc_scale(width: number, height: number): number
{
	return width / height;
}

/**
 * 調整圖片尺寸以適應容器 / 視窗
 *
 * @param elem      圖片元素或集合
 * @param area      容器元素，或 true 表示以元素自身為基準，未帶入時視為 window
 * @param force     強制縮放模式（>1 表示依寬高比鋪滿容器）
 * @param scrollsize 捲軸尺寸（可帶 { width, height } 或 { width: 'auto' } 等）
 */
export function _uf_fixsize2(elem: any, area?: any, force?: number, scrollsize?: any): any
{
	let ok: any;

	force = force || 0;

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

	toList(elem).forEach((element: any) =>
	{
		if (!(element instanceof HTMLElement))
		{
			return;
		}

		const img = element as HTMLImageElement;
		let container = ok === true ? element : (ok instanceof HTMLElement ? ok : window);

		let w = img.naturalWidth || img.width;
		let h = img.naturalHeight || img.height;

		let w2: number, h2: number;

		if (container === window)
		{
			w2 = window.innerWidth;
			h2 = window.innerHeight;
		}
		else
		{
			const c = container as HTMLElement;
			w2 = c.offsetWidth;
			h2 = c.offsetHeight;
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
				const c = container as HTMLElement;
				w2 = scrollsize.width === 'auto' ? c.clientWidth : w2 - scrollsize.width;
				h2 = scrollsize.height === 'auto' ? c.clientHeight : h2 - scrollsize.height;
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

		element.dataset.naturalWidth = String(w);
		element.dataset.naturalHeight = String(h);
		element.dataset.width = String(w3);
		element.dataset.height = String(h3);
	});

	return elem;
}
