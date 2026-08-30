import {
	applyStyles,
	isVisible,
	scrollToElement,
	_uf_fixsize2,
	GM_addStyle,
} from '../lib/dom/dom.js';
import {
	debounce,
	throttle,
	_uf_done,
} from '../lib/event/event.js';
import { lazyUnsafeWindow } from '../lib/env/window.js';
import { _uf_disable_nocontextmenu } from '../lib/event/disable.js';
import { EnumKeyCode } from '../lib/event/keycodes.js';

import { comic_style } from '../lib/style/comic-style.js';

/**
 * 去廣告 / 解除右鍵限制
 *
 * - 覆寫 unsafeWindow.open，阻擋非 wnacg 的彈窗
 * - 解除 oncontextmenu / 拖曳等限制
 * - 移除 iframe 與廣告物件
 */
export function adblock(): void
{
	try
	{
		// @ts-ignore
		lazyUnsafeWindow.open = function (url: any, ...argv: any[])
		{
			console.log('window.open', url, ...argv);

			if (url && url.toString().match(/wnacg/))
			{
				return window.open(url, ...argv);
			}
		};
	}
	catch (e)
	{
		console.error(e);
	}

	_uf_disable_nocontextmenu(2, '.gallary_wrap a, body, #bodywrap, a, img, input');

	document.querySelectorAll('iframe').forEach(el => el.remove());

	try
	{
		// @ts-ignore
		lazyUnsafeWindow.Advisor = null;
		// @ts-ignore
		lazyUnsafeWindow.adsbyjuicy = null;
	}
	catch
	{
		// 忽略
	}
}

/**
 * 延遲載入圖片：將 data-original 填入 src
 */
export function lzyLoad(): void
{
	const imgs = document.querySelectorAll('.pic_box img[data-original], .uwthumb img[data-original]');

	imgs.forEach((img) =>
	{
		const el = img as HTMLImageElement;
		const old = el.getAttribute('src') || '';
		const src = el.getAttribute('data-original') || '';

		if (old.indexOf('loading.jpg') !== -1 && src.length)
		{
			el.src = src;
		}
	});
}

/**
 * 單張漫畫閱讀頁（#photo_body）
 */
function mainPhotoBody(): void
{
	const photoBody = document.querySelector('#photo_body, .photo_body, #imgarea');
	const img = document.querySelector('#photo_body .photo') as HTMLImageElement | null;

	applyStyles(document.body, comic_style.bg_dark, comic_style.bg_dark_text);
	applyStyles(photoBody, comic_style.body);

	GM_addStyle(`a { color: ${comic_style.bg_dark_text.color}; }`);

	if (img)
	{
		applyStyles(img, comic_style.photo);
		img.addEventListener('load', () =>
		{
			window.dispatchEvent(new Event('resize'));
		});
	}

	const divPage = document.createElement('div');
	applyStyles(divPage,
		comic_style.page,
		comic_style.bg_dark,
		comic_style.bg_dark_border,
		comic_style.bg_dark_text,
	);
	document.body.appendChild(divPage);

	const tuzaoblock = document.querySelector('#tuzaoblock');
	if (tuzaoblock)
	{
		(tuzaoblock as HTMLElement).style.display = 'none';
	}

	scrollToElement(img);

	function updatePage(): void
	{
		if (img)
		{
			applyStyles(img, comic_style.photo);
			_uf_fixsize2(img, window, 1);
		}

		const label = (document.querySelector('.newpagelabel')?.textContent || '').replace(/[\n\s]/ig, '');
		divPage.textContent = label;

		if (img)
		{
			const rect = img.getBoundingClientRect();
			divPage.style.top = `${window.scrollY + rect.top + 50}px`;
			divPage.style.left = `${window.scrollX + rect.left - divPage.offsetWidth}px`;
		}

		scrollToElement(img);
	}

	window.addEventListener('resize', updatePage);

	window.addEventListener('keydown', (event: KeyboardEvent) =>
	{
		const key = event.keyCode || (event as any).which;

		if (key === EnumKeyCode.PageUp || key === EnumKeyCode.Left)
		{
			const btns = document.querySelectorAll('.newpage a.btntuzao');
			const a = btns[0];

			_uf_done(event);

			if (a)
			{
				(a as HTMLElement).click();
			}
		}
		else if (key === EnumKeyCode.PageDown || key === EnumKeyCode.Right)
		{
			const btns = document.querySelectorAll('.newpage a.btntuzao');
			const a = btns[btns.length - 1];

			_uf_done(event);

			if (a)
			{
				(a as HTMLElement).click();
			}
		}
	});

	setTimeout(updatePage, 500);
}

/**
 * 多圖列表頁（#img_list，縱向連載）
 */
function mainImgList(): void
{
	const imgArea = document.querySelector('#img_list') as HTMLElement | null;

	if (!imgArea)
	{
		return;
	}

	const imgSelector = '#img_list img';

	function getImgs(): HTMLImageElement[]
	{
		return Array.from(document.querySelectorAll(imgSelector)) as HTMLImageElement[];
	}

	const m = window.location.search.match(/page=(\d+)/);

	if (m)
	{
		const page = parseInt(m[1], 10);

		window.addEventListener('load', debounce(1000, () =>
		{
			const imgs = getImgs();
			const target = imgs[page - 1];

			scrollToElement(target?.parentElement || target);
		}));
	}

	GM_addStyle([
		'#img_list img { vertical-align: middle; display: inline-block; }',
		'#img_list > div { padding: 0 !important; overflow: hidden; }',
		`#img_list > div:before { content: ''; display: inline-block; vertical-align: middle; height: 100%; }`,
	].join('\n'));

	applyStyles(document.body, comic_style.body, comic_style.bg_dark);

	const divPage = document.createElement('div');
	applyStyles(divPage,
		comic_style.page,
		comic_style.bg_dark,
		comic_style.bg_dark_border,
		comic_style.bg_dark_text,
		{
			top: '50px',
			position: 'fixed',
		},
	);
	document.body.appendChild(divPage);

	function resizeImg(el: Element): void
	{
		_uf_fixsize2(el, window, 1);
		applyStyles(el, comic_style.photo);
	}

	divPage.addEventListener('click', (event: Event) =>
	{
		window.open(window.location.href.replace(/photos-slide-aid/, 'photos-index-aid'), '_blank');

		_uf_done(event);
	});

	function updateDivPageTo(target: Element): void
	{
		divPage.textContent = `${parseInt((target as HTMLElement).dataset.index || '0') + 1}/${getImgs().length}`;

		divPage.style.left = `${window.scrollX + target.getBoundingClientRect().left - divPage.offsetWidth}px`;
	}

	function setupImages(): void
	{
		const imgs = getImgs();

		imgs.forEach((im, i) =>
		{
			if (im.dataset.bound)
			{
				return;
			}

			im.dataset.bound = '1';
			im.dataset.index = String(i);
			im.setAttribute('name', 'img' + i);

			im.addEventListener('load', () =>
			{
				if (im.parentElement)
				{
					im.parentElement.style.height = `${window.innerHeight}px`;
				}

				resizeImg(im);
			});
		});

		updateDivPage();
	}

	function updateDivPage(): void
	{
		const imgs = getImgs();
		const onScreen = imgs.filter(isVisible);
		const target = onScreen[onScreen.length - 1] || imgs[0];

		if (!target)
		{
			return;
		}

		divPage.textContent = `${parseInt((target as HTMLElement).dataset.index || '0') + 1}/${imgs.length}`;

		divPage.style.left = `${window.scrollX + target.getBoundingClientRect().left - divPage.offsetWidth}px`;
	}

	const observer = new MutationObserver(() =>
	{
		setupImages();
	});

	observer.observe(imgArea, {
		childList: true,
		subtree: true,
	});

	window.addEventListener('load', () =>
	{
		setupImages();
		window.dispatchEvent(new Event('resize'));
	});

	window.addEventListener('resize', () =>
	{
		const imgs = getImgs();

		imgs.forEach((im) =>
		{
			if (im.parentElement)
			{
				im.parentElement.style.height = `${window.innerHeight}px`;
			}

			resizeImg(im);
		});
	});

	window.addEventListener('resize', debounce(100, () =>
	{
		const imgs = getImgs();
		const onScreen = imgs.filter(isVisible);
		const target = onScreen[onScreen.length - 1] || imgs[0];

		updateDivPage();
		scrollToElement(target?.parentElement || target);
	}));

	window.addEventListener('scroll', debounce(1000, () =>
	{
		window.dispatchEvent(new Event('resize'));
	}));

	window.addEventListener('keydown', (event: KeyboardEvent) =>
	{
		const imgs = getImgs();
		let i = imgs.findIndex(im => isVisible(im));

		if (i < 0)
		{
			i = 0;
		}

		const key = event.keyCode || (event as any).which;

		if (key === EnumKeyCode.PageUp || key === EnumKeyCode.Left)
		{
			if (i > 0)
			{
				i--;
			}

			const a = imgs[i];

			_uf_done(event);

			if (a)
			{
				updateDivPageTo(a);
				scrollToElement(a.parentElement || a);
			}
		}
		else if (key === EnumKeyCode.PageDown || key === EnumKeyCode.Right)
		{
			if (i < imgs.length - 1)
			{
				i++;
			}

			const a = imgs[i];

			_uf_done(event);

			if (a)
			{
				updateDivPageTo(a);
				scrollToElement(a.parentElement || a);
			}
		}
	});

	window.dispatchEvent(new Event('resize'));
}

/**
 * 圖片閱讀頁（#viewport #content，新版閱讀器）
 */
function mainViewportContent(): void
{
	applyStyles(document.body, comic_style.bg_dark, comic_style.bg_dark_text);

	const divPage = document.createElement('div');
	applyStyles(divPage,
		comic_style.page,
		comic_style.bg_dark,
		comic_style.bg_dark_border,
		comic_style.bg_dark_text,
	);
	document.body.appendChild(divPage);

	function updatePosition(img: HTMLImageElement): void
	{
		const rect = img.getBoundingClientRect();

		let visX = rect.left;
		let visY = rect.top;
		let visW = rect.width;
		let visH = rect.height;

		if (img.naturalWidth && img.naturalHeight)
		{
			const style = window.getComputedStyle(img);

			if (style.objectFit === 'contain')
			{
				const imgAR = img.naturalWidth / img.naturalHeight;
				const boxAR = rect.width / rect.height;

				if (imgAR > boxAR)
				{
					visH = rect.width / imgAR;
					visY = rect.top + (rect.height - visH) / 2;
				}
				else
				{
					visW = rect.height * imgAR;
					visX = rect.left + (rect.width - visW) / 2;
				}
			}
		}

		divPage.style.top = `${window.scrollY + visY + 50}px`;
		divPage.style.left = `${window.scrollX + visX - divPage.offsetWidth}px`;
	}

	function updateText(): void
	{
		const counter = document.querySelector('#page-counter');
		const text = counter?.textContent?.trim() || '';

		if (text)
		{
			divPage.textContent = text;
		}
	}

	const throttledUpdateText = throttle(300, updateText);

	function updatePage(img: HTMLImageElement): void
	{
		updateText();
		updatePosition(img);
		scrollToElement(img);
	}

	let rafId = 0;

	function scheduleUpdatePosition(img: HTMLImageElement): void
	{
		cancelAnimationFrame(rafId);
		rafId = requestAnimationFrame(() => updatePosition(img));
	}

	function initImg(img: HTMLImageElement): void
	{
		img.addEventListener('load', () =>
		{
			Promise.resolve(img.decode()).then(() => scheduleUpdatePosition(img)).catch(() => scheduleUpdatePosition(img));
		});
		updatePage(img);

		// 監聽 #page-counter 文字變化
		const counter = document.querySelector('#page-counter');

		if (counter)
		{
			let lastText = counter.textContent?.trim() || '';

			new MutationObserver(() =>
			{
				const newText = counter.textContent?.trim() || '';

				if (newText && newText !== lastText)
				{
					lastText = newText;
					throttledUpdateText();
				}
			}).observe(counter, {
				childList: true,
				subtree: true,
				characterData: true,
			});
		}
	}

	function findImg(): HTMLImageElement | null
	{
		return document.querySelector('#viewport #content img') as HTMLImageElement | null;
	}

	const img = findImg();

	if (img)
	{
		initImg(img);
	}
	else
	{
		const observer = new MutationObserver(() =>
		{
			const img = findImg();

			if (img)
			{
				observer.disconnect();
				initImg(img);
			}
		});

		const content = document.querySelector('#viewport #content');

		if (content)
		{
			observer.observe(content, {
				childList: true,
				subtree: true,
			});
		}
	}

	window.addEventListener('keydown', (event: KeyboardEvent) =>
	{
		const key = event.keyCode || (event as any).which;

		// @ts-ignore
		const reader = lazyUnsafeWindow.reader as { clickLeft?: () => void; clickRight?: () => void } | undefined;

		if (key === EnumKeyCode.PageUp || key === EnumKeyCode.Left)
		{
			_uf_done(event);

			if (reader?.clickLeft)
			{
				reader.clickLeft();

				// 強制重新計算頁數
				throttledUpdateText();
			}
		}
		else if (key === EnumKeyCode.PageDown || key === EnumKeyCode.Right)
		{
			_uf_done(event);

			if (reader?.clickRight)
			{
				reader.clickRight();

				// 強制重新計算頁數
				throttledUpdateText();
			}
		}
	});
}

/**
 * 列表 / 索引頁（相簿、搜尋、首頁等）
 */
function mainIndex(): void
{
	const stopClick = (event: Event) =>
	{
		event.stopImmediatePropagation();
	};

	window.addEventListener('click', stopClick);

	const path = window.location.pathname;

	if (path.match(/photos-index(?:-page-\d+)?-aid-(\d+)/))
	{
		const firstItem = document.querySelector('.gallary_wrap .gallary_item');

		if (firstItem)
		{
			const nameEl = firstItem.querySelector('.info .title .name');
			const num = nameEl ? parseInt(nameEl.textContent || '', 10) : NaN;

			firstItem.querySelectorAll('a').forEach((a) =>
			{
				(a as HTMLAnchorElement).href = path
					.replace(/photos-index(?:-page-\d+)?-aid-/, 'photos-slide-aid-')
					.concat(isNaN(num) ? '' : '?page=' + num);
			});
		}
	}

	if (path.match(/albums|/))
	{
		lzyLoad();
	}

	scrollToElement(document.querySelector('.gallary_wrap'));

	window.addEventListener('load', debounce(500, () =>
	{
		adblock();
		lzyLoad();
	}));

	window.addEventListener('keydown', (event: KeyboardEvent) =>
	{
		const key = event.keyCode || (event as any).which;

		if (key === EnumKeyCode.PageUp || key === EnumKeyCode.Left)
		{
			const a = document.querySelector('.paginator .prev a');

			if (a)
			{
				_uf_done(event);
				(a as HTMLElement).click();
			}
		}
		else if (key === EnumKeyCode.PageDown || key === EnumKeyCode.Right)
		{
			const a = document.querySelector('.paginator .next a');

			if (a)
			{
				_uf_done(event);
				(a as HTMLElement).click();
			}
		}
	});

	window.dispatchEvent(new Event('load'));
}

/**
 * 若 cookies 內沒有 wnacg_reader_settings 則自動定義預設值
 */
function initReaderSettings(): void
{
	if (!document.cookie.includes('wnacg_reader_settings='))
	{
		document.cookie = `wnacg_reader_settings=${encodeURIComponent('{"mode":"single","vWidthIdx":1,"direction":"ltr","theme":"dark","anim":"slide","savedVerticalSpeed":180,"savedPageSpeed":10}')}; path=/; max-age=31536000`;
	}
}

/**
 * 腳本入口
 */
export function main(): void
{
	initReaderSettings();

	// 讓清單連結在新分頁開啟
	document.querySelectorAll('.gallary_item a').forEach((a) =>
	{
		(a as HTMLAnchorElement).target = '_blank';
	});

	// 去廣告 / 解除限制
	adblock();

	if (document.querySelector('#photo_body'))
	{
		mainPhotoBody();
	}
	else if (document.querySelector('#img_list'))
	{
		mainImgList();
	}
	else if (document.querySelector('#viewport #content'))
	{
		mainViewportContent();
	}
	else
	{
		mainIndex();
	}
}
