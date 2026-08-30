/**
 * 將任意元素 / 集合統一轉為陣列
 */
export function toList(element: any): any[]
{
	if (element instanceof NodeList || Array.isArray(element))
	{
		return Array.from(element as ArrayLike<any>);
	}

	return [element];
}

/**
 * 取得集合中的第一個值
 */
export function firstListValue(ls: Iterable<any>): any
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
