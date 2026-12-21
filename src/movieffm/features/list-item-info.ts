/** 列表容器選擇器：項目排序與過濾的作用範圍 */
export const LIST_ITEMS_SELECTOR = '.module .content .items';

/** 列表項目選擇器：movies / tvshows / drama 三種列表頁共用的項目結構（與已完結標記掃描同一來源） */
export const LIST_ITEM_SELECTOR = '.module .content .items .item';

/** 標題與連結來源：.data 下的標題錨點（同時提供名稱與項目網址） */
const ITEM_TITLE_SELECTOR = '.data h3 a';

/** 日期來源：.data 下的日期 span（如 2026/12/18） */
const ITEM_DATE_SELECTOR = '.data span';

/** 屬性資訊來源：.metadata 下的各屬性 span（如國家、片長、IMDb 評分） */
const ITEM_METADATA_SPAN_SELECTOR = '.metadata span';

/** 集資訊來源：.upinfo（如「更新至5集」「全12集」，亦為已完結標記的判斷依據）；已完結標記掃描共用此選擇器 */
export const ITEM_EPISODE_INFO_SELECTOR = '.upinfo';

/** 季資訊來源：.update 徽章（如「共二季」）；年份徽章 .update.upyear 除外 */
const ITEM_SEASON_INFO_SELECTOR = '.update:not(.upyear)';

/** 年份徽章來源：.update.upyear（如 drama 頁的 2026 徽章） */
const ITEM_YEAR_BADGE_SELECTOR = '.update.upyear';

/** 畫質標記來源：.mepo 下的品質標籤（如 HD，目前僅 movies 頁有） */
const ITEM_QUALITY_SELECTOR = '.mepo .quality';

/** 評星來源：.rating 徽章（如 8.2，目前僅 tvshows 頁有） */
const ITEM_RATING_SELECTOR = '.rating';

/** 分類標籤來源：.genres 下的標籤錨點（如韓劇、懸疑片） */
const ITEM_GENRE_SELECTOR = '.genres .mta a';

/** 簡介來源：.texto 段落 */
const ITEM_SYNOPSIS_SELECTOR = '.texto';

/** 年份字串：恰好 4 位數字 */
const YEAR_PATTERN = /^\d{4}$/;

/** 日期字串：YYYY/MM/DD 或 YYYY-MM-DD，分隔符相容兩種寫法 */
const DATE_PATTERN = /^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/;

/** 完結狀態的開頭字串：集資訊以此類字串起始即判定為已完結，為完結判定的單一來源 */
const COMPLETED_PREFIXES = ['全', '已完結'] as const;

export interface IListItemInfo
{
	/** 標題名稱 */
	name?: string;

	/** 項目連結（絕對網址） */
	url?: string;

	/** 發行年份（4 位數字） */
	year?: number;

	/** 發行日期（YYYY/MM/DD 原始字串） */
	date?: string;

	/** 集資訊（如「更新至5集」「全12集」） */
	episodeInfo?: string;

	/** 是否已完結：集資訊以完結狀態字串起始 */
	completed: boolean;

	/** 季資訊（如「共二季」） */
	seasonInfo?: string;

	/** 畫質標記（如 HD） */
	quality?: string;

	/** 評星（如 8.2） */
	rating?: number;

	/** 各屬性資訊（如國家、片長、IMDb 評分） */
	metadata: string[];

	/** 分類標籤（如韓劇、懸疑片） */
	genres: string[];

	/** 簡介（站方可能已截斷） */
	synopsis?: string;
}

/** 取選擇器第一個元素的去空白文字（空字串不作為有效值） */
function firstText(item: Element, selector: string): string | undefined
{
	const text = item.querySelector(selector)?.textContent?.trim();

	return text || undefined;
}

/** 判定集資訊文字是否為已完結：以完結狀態的開頭字串起始 */
export function isCompletedEpisodeInfo(episodeInfo: string | undefined): boolean
{
	const text = episodeInfo ?? '';

	return COMPLETED_PREFIXES.some((prefix) => text.startsWith(prefix));
}

/** 判定列表項目是否已完結：以集資訊（.upinfo）文字判定，供標記與過濾共用 */
export function isCompletedItem(item: Element): boolean
{
	return isCompletedEpisodeInfo(firstText(item, ITEM_EPISODE_INFO_SELECTOR));
}

/** 判定年份：依序取屬性中的 4 位數字、年份徽章、日期中的年份 */
function detectYear(item: Element, metadata: string[], dateMatch: RegExpMatchArray | null | undefined): number | undefined
{
	for (const text of metadata)
	{
		if (YEAR_PATTERN.test(text))
		{
			return Number(text);
		}
	}

	const badge = firstText(item, ITEM_YEAR_BADGE_SELECTOR);

	if (badge && YEAR_PATTERN.test(badge))
	{
		return Number(badge);
	}

	return dateMatch ? Number(dateMatch[1]) : undefined;
}

/** 將日期字串轉為 YYYYMMDD 數值，供排序比較 */
export function dateToNumber(date: string | undefined): number | undefined
{
	const match = date?.match(DATE_PATTERN);

	return match ? Number(match[1]) * 10000 + Number(match[2]) * 100 + Number(match[3]) : undefined;
}

/**
 * 判定單一列表項目的各種資訊（名稱、網址、年份、日期、集／季資訊、
 * 畫質、評星、屬性、標籤與簡介）。
 *
 * @param item - 列表項目元素
 * @returns 項目資訊
 */
export function detectItemInfo(item: Element): IListItemInfo
{
	const titleLink = item.querySelector<HTMLAnchorElement>(ITEM_TITLE_SELECTOR);
	const dateMatch = item.querySelector(ITEM_DATE_SELECTOR)?.textContent?.trim().match(DATE_PATTERN);

	const metadata = Array.from(item.querySelectorAll(ITEM_METADATA_SPAN_SELECTOR))
		.map((span) => span.textContent?.trim() ?? '')
		.filter((text) => text !== '');

	const genres = Array.from(item.querySelectorAll(ITEM_GENRE_SELECTOR))
		.map((anchor) => anchor.textContent?.trim() ?? '')
		.filter((text) => text !== '');

	const parsedRating = Number.parseFloat(firstText(item, ITEM_RATING_SELECTOR) ?? '');
	const rating = Number.isNaN(parsedRating) ? undefined : parsedRating;

	/** 簡介含大量空白（如 &nbsp; 開頭），收斂為單一空格後取用 */
	const synopsis = item.querySelector(ITEM_SYNOPSIS_SELECTOR)?.textContent?.replace(/\s+/g, ' ').trim();

	return {
		name: titleLink?.textContent?.trim() || undefined,
		url: titleLink?.href,
		year: detectYear(item, metadata, dateMatch),
		date: dateMatch?.[0],
		episodeInfo: firstText(item, ITEM_EPISODE_INFO_SELECTOR),
		completed: isCompletedEpisodeInfo(firstText(item, ITEM_EPISODE_INFO_SELECTOR)),
		seasonInfo: firstText(item, ITEM_SEASON_INFO_SELECTOR),
		quality: firstText(item, ITEM_QUALITY_SELECTOR),
		rating,
		metadata,
		genres,
		synopsis: synopsis || undefined,
	};
}

/**
 * 判定列表頁第一個項目的各種資訊。
 *
 * @returns 項目資訊
 */
export function detectFirstItemInfo(): IListItemInfo | undefined
{
	const item = document.querySelector(LIST_ITEM_SELECTOR);

	if (!item)
	{
		return;
	}

	return detectItemInfo(item);
}
