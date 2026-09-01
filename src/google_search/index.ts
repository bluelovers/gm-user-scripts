import { filterLinks } from '../lib/dom/dom.js';
import { querySelectorSome } from '../lib/dom/query-selector.js';
import { appendQuery } from '../lib/url.js';

// ========================================
// Google Search Tweak — 搜尋頁面增強
// ========================================

const url = new URL(window.location.href);
const host = url.hostname;
const path = url.pathname;

// 僅在搜尋頁面或 blank.html 執行
if (!host.match(/\.google\./) || (!path.match(/\/blank\.html/) && !path.match(/\/search/)))
{
	// 非目標頁面，不執行
}
else if (!document.querySelector('body#gsr'))
{
	// 非 Google 搜尋頁面佈局
}
else
{
	initSearchTweak();
}

function initSearchTweak()
{
	filterLinks([
		// 新版選擇器
		'#search a h3',
		'#search a.zReHs',
		// 舊版選擇器（向下相容）
		'#ires .g h3 a',
		'#ires .g .s .th a',
		'._qgd a',
		'#topstuff .gl a',
	]);
	addSearchFilters();
	addSearchBarTranslate();
}

// ========================================
// 搜尋篩選連結（中文、日本）
// ========================================

function addSearchFilters()
{
	const area = querySelectorSome([
		'#topstuff .std.card-section',
		'#topstuff',
		'#taw > div:nth-child(1)',
		'#ucs',
	]);

	if (!area)
	{
		return;
	}

	const container = document.createElement('div');
	container.style.marginTop = '0.5em';
	container.style.marginBottom = '1em';
	area.appendChild(container);

	// 「只顯示中文搜尋結果」連結
	const zhLink = document.createElement('a');
	const cleanQuery = url.search.replace(/\&(?:tbs|lr)=[^&]*($|\&|\#)/ig, '$1');
	zhLink.href = appendQuery(url.pathname, cleanQuery) + '&tbs=lr:lang_1zh-CN%7Clang_1zh-TW&lr=lang_zh-CN%7Clang_zh-TW';
	zhLink.innerHTML = '只顯示<em>中文</em>搜尋結果。';
	container.appendChild(zhLink);

	// 「以日本作為搜尋」連結（非 www.google.co.jp 時顯示）
	if (host !== 'www.google.co.jp')
	{
		const jpLink = document.createElement('a');
		const jpQuery = url.search.replace(/\&(?:tbs|lr|hl)=[^&]*($|\&|\#)/ig, '$1');
		jpLink.href = 'https://www.google.co.jp' + appendQuery(url.pathname, jpQuery) + '&hl=ja';
		jpLink.innerHTML = '以<em>日本</em>作為搜尋。';
		container.appendChild(jpLink);
	}
}

// ========================================
// 搜尋列翻譯連結
// ========================================

const catalogs: Record<string, { messages: Record<string, string> }> = {
	ja: {
		messages: {
			translate: '翻訳',
		},
	},
	'zh-TW': {
		messages: {
			translate: '翻譯',
		},
	},
};

function getDomain(): string
{
	const parts = host.split('.');
	if (parts.length >= 2)
	{
		return parts.slice(-2).join('.');
	}
	return host;
}

function translateLink(text: string, lang: string): string
{
	const domain = getDomain();
	return `https://translate.${domain}/#auto/${lang}/${text}`;
}

function getTranslateText(lang: string): string
{
	return catalogs[lang]?.messages.translate ?? catalogs['zh-TW'].messages.translate;
}

function addSearchBarTranslate()
{
	const area = document.querySelector('#hdtb-msb-vis');

	if (!area)
	{
		return;
	}

	const searchInput = document.querySelector<HTMLInputElement>('#lst-ib');
	const keyword = searchInput?.value ?? '';

	if (!keyword)
	{
		return;
	}

	const lang = document.documentElement.lang || 'zh-TW';
	const templateItem = area.querySelector('.hdtb-mitem.hdtb-imb');

	if (!templateItem)
	{
		return;
	}

	const clonedItem = templateItem.cloneNode(true) as HTMLElement;
	const link = clonedItem.querySelector('a.q');

	if (link)
	{
		link.setAttribute('href', translateLink(keyword, lang));
		link.textContent = getTranslateText(lang);
	}

	area.appendChild(clonedItem);
}
