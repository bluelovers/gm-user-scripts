import { applyStyles } from '../lib/dom/dom.js';
import { debounce, _uf_done } from '../lib/event/event.js';
import { lazyUnsafeWindow } from '../lib/env/window.js';
import { _uf_disable_nocontextmenu } from '../lib/event/disable.js';
import { getScrollbarSize } from '../lib/dom/dom.js';
import { EnumKeyCode } from '../lib/event/keycodes.js';

import { comic_style } from '../lib/style/comic-style.js';
import { scrollSize } from './styles.js';
import {
	dm5,
	emitResize,
	ensurePageIndicator,
	handleKeydown,
	initDm5Cookies,
	minHeightView,
	updateImageStyles,
} from './features.js';

// ========================================
// 初始化 cookies
// ========================================

initDm5Cookies();

// ========================================
// 頁面路由：依據目前頁面類型決定執行哪段邏輯
// ========================================

if (document.querySelector('#checkAdult'))
{
	// @ts-ignore
	document.querySelector('#checkAdult')!.click();
}
else if (window.location.pathname?.match(/-end\//))
{
	// @ts-ignore
	document.querySelector('.end_mian .end_top .new_h4 a, .finalPage .topBar .right > a:has(img[src*="finalPage_4_w.png"])')?.click();
}
else if (window.location.pathname?.match(/comichistory|bookmarker|search|manhua-.+/))
{
	document.head.insertAdjacentHTML('beforeend', `
		<style>
			.uf-mh-item-same { opacity: 0.5; }
			.uf-mh-item-same:hover { opacity: 1; }

			.view-comment .view-win-list li.uf-mh-item-last-read { color: #9209e9; background: #e5cdfc; }
			.view-comment .view-win-list li:hover.uf-mh-item-last-read { background: #ffeef1; }

			.view-comment .view-win-list li.uf-mh-item-last-read a { }

			.uf-mh-item-matched {
				background-color: rgba(226 0 255 / 50%);
			}

			.uf-mh-item-matched, .uf-mh-item-matched .mh-tip-wrap.active {
				border: 3px solid rgba(226 0 255 / 25%);
				box-shadow: 1px 1px 3px rgba(226 0 255 / 50%);
			}
		</style>
	`);

	const txtKeywords = (document.querySelector('#txtKeywords') as HTMLInputElement | null)?.value?.trim().toLowerCase();

	const fnLink = debounce(200, () =>
	{
		let ls = document.querySelectorAll('.mh-list .mh-item, .mh-list .mh-itme-top, #sub-manga-1 li');

		ls.forEach((mh) =>
		{
			let a01 = mh.querySelector('.zl a');
			let a02 = mh.querySelector('.chapter a');

			mh.querySelectorAll('a').forEach(a =>
			{
				a.target = '_blank';
			});

			if (a01 && (a01?.textContent?.trim() === a02?.textContent?.trim()))
			{
				mh.classList.add('uf-mh-item-same');
			}

			if (txtKeywords)
			{
				if (mh.textContent!.trim().toLowerCase().includes(txtKeywords))
				{
					mh.classList.add('uf-mh-item-matched');
				}
			}
		});
	});

	requestAnimationFrame(() =>
	{
		fnLink();

		let manhua_detail_area = document.querySelector('.banner_detail_form');

		if (manhua_detail_area)
		{
			for (let _a of manhua_detail_area.querySelectorAll('.info .subtitle a'))
			{
				let href = _a.getAttribute('href');

				if (href?.includes('htmlurlencode'))
				{
					href = href.replace(/(?:%3C|<)%htmlurlencode\((.+)\)%(?:>|%3E)/ig, (_m, p1) =>
					{
						return encodeURIComponent(p1);
					});

					_a.setAttribute('href', href);
				}

				// @ts-ignore
				_a.target = '_blank';
			}

			let _a_read = manhua_detail_area.querySelector('.info .bottom .btn-2');

			let _a_read_href_raw = _a_read?.getAttribute('href');

			let _a_read_href = _a_read_href_raw
				?.replace(/-p(\d+)([\\\/]?)$/, (_0, _1, _2) =>
				{
					_a_read!.textContent += ` - 第 ${_1} 页`;
					return _2;
				})
			;

			if (_a_read_href)
			{
				// 註冊點擊事件：直接以 location 跳轉至 href，避免點擊後隨機跳出廣告
				_a_read!.addEventListener('click', (event) =>
				{
					_uf_done(event);

					window.location.href = _a_read_href_raw!;
				});

				for (let _li of document.querySelectorAll('.view-comment .view-win-list li'))
				{
					let _a = _li.querySelector('a');

					// @ts-ignore
					if (_a.href?.includes(_a_read_href))
					{
						_li.classList.add('uf-mh-item-last-read');
						// @ts-ignore
						_a.classList.add('active');
					}
				}
			}
		}

		const observer = new MutationObserver(() =>
		{
			fnLink();
		});

		const target = document.querySelector('div.box-body');

		if (target)
		{
			observer.observe(target, {
				childList: true,
				subtree: true,
			});
		}
	});

	window.addEventListener('keydown', (event) =>
	{
		const key = event.keyCode || event.which;

		let _a: Element | null = null;

		switch (key)
		{
		case EnumKeyCode.PageUp:

		case EnumKeyCode.Left:
				let el = document.querySelector('#search_fy a + .current');

				if (el)
				{
					let prevA = el.previousElementSibling;

					while (prevA && prevA.tagName !== 'A')
					{
						prevA = prevA.previousElementSibling;
					}

					// @ts-ignore
					if (prevA.tagName === 'A')
					{
						_a = prevA;
					}
				}

				if (!_a)
				{
					_a = null;

					for (let node of document.querySelectorAll('.page-pagination a'))
					{
						if (node.classList.contains('active'))
						{
							break;
						}

						_a = node;
					}
				}

				if (_a)
				{
					_uf_done(event);
					// @ts-ignore
					_a.click();
				}

				break;
		case EnumKeyCode.PageDown:

		case EnumKeyCode.Right:
				_a = document.querySelector('#search_fy .current + a, .page-pagination li:has(a.active) + li a');

				if (_a)
				{
					_uf_done(event);
					// @ts-ignore
					_a.click();
				}

				break;
		}
	});
}
else if (!document.querySelector('body.vPage') && !document.querySelector('#showimage'))
{
	// 只在漫畫閱讀頁面執行
}
else
{
	// ========================================
	// 漫畫閱讀頁面主邏輯
	// ========================================

	ensurePageIndicator();

	document.head.insertAdjacentHTML('beforeend', `
		<style>
			.rightToolBar { opacity: 0.1; }
			.rightToolBar:hover { opacity: 1; }
		</style>
	`);

	// 窗口事件
	window.addEventListener('resize', emitResize);
	window.addEventListener('load', () => void dm5());
	window.addEventListener('domcontentloaded', emitResize);

	// 鍵盤事件
	window.addEventListener('keydown', (event) =>
	{
		handleKeydown(event as KeyboardEvent);
	});

	// 監聽 #showimage DOM 變化（優化版）
	const showimageObserver = new MutationObserver((mutations) =>
	{
		let hasImageChanges = false;

		for (const mutation of mutations)
		{
			if (mutation.type === 'childList')
			{
				for (const node of mutation.addedNodes)
				{
					if (node.nodeType === Node.ELEMENT_NODE)
					{
						// @ts-ignore
						if (node.id === 'cp_image' ||
							(node as Element).tagName === 'IMG' ||
							(node as Element).querySelector?.('#cp_image'))
						{
							hasImageChanges = true;
							break;
						}
					}
				}
			}

			if (hasImageChanges)
			{
				break;
			}
		}

		if (hasImageChanges)
		{
			void dm5();
			setTimeout(emitResize, 300);
		}
	});

	const showimage = document.querySelector('#showimage');

	if (showimage)
	{
		showimageObserver.observe(showimage, {
			childList: true,
			subtree: true,
		});
	}

	applyStyles(document.body, comic_style.body, comic_style.bg_dark);

	// 初始化執行
	requestAnimationFrame(() =>
	{
		applyStyles(document.body, comic_style.body, comic_style.bg_dark);

		scrollSize.width = getScrollbarSize().width;

		console.log('scrollbar size:', scrollSize);

		minHeightView();

		_uf_disable_nocontextmenu(2,
			'#cp_image2, #cp_image, #cp_img, #showimage, #cp_funtb, .cp_tbimg, .view_bt, #showimage *'
		);

		void dm5();
		updateImageStyles();
		setTimeout(emitResize, 300);
	});
}
