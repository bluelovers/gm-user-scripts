import {
	LIST_ITEMS_SELECTOR,
	LIST_ITEM_SELECTOR,
	dateToNumber,
	detectItemInfo,
} from './list-item-info.js';
import type { IListItemInfo } from './list-item-info.js';

/** 內建排序列選擇器：.filters 內的過濾列；同型 ul.filter 於頁面上有多列（頻道、類型、地區、年份、排序），須以「排序」標籤辨識 */
const SORT_BAR_SELECTOR = 'ul.filter';

/** 排序列的辨識標籤：首個 span 文字以「排序」開頭 */
const SORT_BAR_LABEL_PREFIX = '排序';

/** 找出排序列；排序列不存在的頁面（如播放頁）回傳 undefined */
function findSortBar(): HTMLElement | undefined
{
	return Array.from(document.querySelectorAll<HTMLElement>(SORT_BAR_SELECTOR))
		.find((bar) => bar.querySelector('span')?.textContent?.trim().startsWith(SORT_BAR_LABEL_PREFIX));
}

/** 列表工具列樣式：緊湊單列，貼附於站方排序列之下 */
const LIST_CONTROLS_STYLE = 'display: flex; flex-wrap: wrap; gap: 8px; align-items: center; padding: 8px 0; font-size: 14px;';

/** 全部選項的值：年份／類型過濾不套用條件 */
const FILTER_ALL_VALUE = '';

/** 列表排序模式：選項值的單一來源 */
enum EnumListSortMode {
	DEFAULT = '',
	YEAR_DESC = 'year-desc',
	YEAR_ASC = 'year-asc',
	DATE_DESC = 'date-desc',
	DATE_ASC = 'date-asc',
	TITLE_ASC = 'title-asc',
	TITLE_DESC = 'title-desc',
	COMPLETED_FIRST = 'completed-first',
	INCOMPLETE_FIRST = 'incomplete-first',
}

/** 排序選項：value 為 EnumListSortMode 值，label 為顯示文字 */
const SORT_OPTIONS: { value: EnumListSortMode; label: string }[] = [
	{ value: EnumListSortMode.DEFAULT, label: '預設' },
	{ value: EnumListSortMode.YEAR_DESC, label: '年份 由新到舊' },
	{ value: EnumListSortMode.YEAR_ASC, label: '年份 由舊到新' },
	{ value: EnumListSortMode.DATE_DESC, label: '日期 由新到舊' },
	{ value: EnumListSortMode.DATE_ASC, label: '日期 由舊到新' },
	{ value: EnumListSortMode.TITLE_ASC, label: '標題 由A到Z' },
	{ value: EnumListSortMode.TITLE_DESC, label: '標題 由Z到A' },
	{ value: EnumListSortMode.COMPLETED_FIRST, label: '已完結 優先' },
	{ value: EnumListSortMode.INCOMPLETE_FIRST, label: '未完結 優先' },
];

/** 完結狀態過濾模式：選項值的單一來源 */
enum EnumCompletedFilter {
	ALL = '',
	COMPLETED = 'completed',
	INCOMPLETE = 'incomplete',
}

/** 完結狀態過濾選項：value 為 EnumCompletedFilter 值，label 為顯示文字 */
const COMPLETED_FILTER_OPTIONS: { value: EnumCompletedFilter; label: string }[] = [
	{ value: EnumCompletedFilter.ALL, label: '全部狀態' },
	{ value: EnumCompletedFilter.COMPLETED, label: '已完結' },
	{ value: EnumCompletedFilter.INCOMPLETE, label: '未完結' },
];

/** 排序過濾的輸入：單一項目與其解析結果 */
interface IListEntry
{
	/** 列表項目元素 */
	item: HTMLElement;

	/** 該項目的解析結果 */
	info: IListItemInfo;
}

/** 收集容器內所有項目與其解析結果 */
function collectEntries(container: HTMLElement): IListEntry[]
{
	return Array.from(container.querySelectorAll<HTMLElement>(LIST_ITEM_SELECTOR)).map((item) => ({
		item,
		info: detectItemInfo(item),
	}));
}

/** 比較排序值：缺值固定排後，不受排序方向影響 */
function compareSortValues(a: number | undefined, b: number | undefined, descending: boolean): number
{
	if (a === undefined && b === undefined)
	{
		return 0;
	}

	if (a === undefined)
	{
		return 1;
	}

	if (b === undefined)
	{
		return -1;
	}

	return descending ? b - a : a - b;
}

/** 比較標題：以 zh-Hant 語系規則比較，缺標題固定排後且不受排序方向影響 */
function compareTitleValues(a: string | undefined, b: string | undefined, descending: boolean): number
{
	if (a === undefined && b === undefined)
	{
		return 0;
	}

	if (a === undefined)
	{
		return 1;
	}

	if (b === undefined)
	{
		return -1;
	}

	const result = a.localeCompare(b, 'zh-Hant');

	return descending ? -result : result;
}

/** 依模式取出排序鍵（年份或日期的數值表示） */
function getSortKey(entry: IListEntry, useDate: boolean): number | undefined
{
	return useDate ? dateToNumber(entry.info.date) : entry.info.year;
}

/** 建立下拉選單（含前置標籤），掛入工具列並回傳選單元素 */
function createSelect(controls: HTMLDivElement, labelText: string, options: { value: string; label: string }[]): HTMLSelectElement
{
	const label = document.createElement('label');
	label.textContent = labelText;

	const select = document.createElement('select');

	options.forEach(({ value, label: optionLabel }) =>
	{
		const option = document.createElement('option');
		option.value = value;
		option.textContent = optionLabel;
		select.appendChild(option);
	});

	label.appendChild(select);
	controls.appendChild(label);

	return select;
}

/**
 * 掛載列表排序／過濾工具列緊鄰於站方排序列之下。
 * 站方內建排序／過濾為伺服端且有缺陷（如明明屬於 2026 的項目，
 * 在過濾 2026 時消失），故改以本地解析的 year / date / genres
 * 就地重排與隱藏，不仰賴伺服端結果。
 * 排序列不存在的頁面（如播放頁）不掛載。
 */
export function mountListSortFilter(): void
{
	const sortBar = findSortBar();
	const container = document.querySelector<HTMLElement>(LIST_ITEMS_SELECTOR);

	if (!sortBar || !container)
	{
		return;
	}

	/** 以收窄後的型別捕獲：閉包內 TypeScript 不保留控制流縮窄 */
	const itemsContainer: HTMLElement = container;

	const entries = collectEntries(itemsContainer);

	/** 掛載時的項目順序：切回預設排序時還原（站方排序為伺服端產物，本地重排後無法再取得） */
	const originalOrder = entries.map((entry) => entry.item);

	const years = [...new Set(entries.map((entry) => entry.info.year))]
		.filter((year): year is number => year !== undefined)
		.sort((a, b) => b - a);

	const genres = [...new Set(entries.flatMap((entry) => entry.info.genres))];

	const controls = document.createElement('div');
	controls.style.cssText = LIST_CONTROLS_STYLE;

	const sortSelect = createSelect(controls, '本頁排序：', SORT_OPTIONS);
	const completedSelect = createSelect(controls, '完結狀態：', COMPLETED_FILTER_OPTIONS);
	const yearSelect = createSelect(controls, '年份過濾：', [
		{ value: FILTER_ALL_VALUE, label: '全部年份' },
		...years.map((year) => ({ value: String(year), label: String(year) })),
	]);
	const genreSelect = createSelect(controls, '類型過濾：', [
		{ value: FILTER_ALL_VALUE, label: '全部類型' },
		...genres.map((genre) => ({ value: genre, label: genre })),
	]);

	/** 符合／隱藏計數：過濾條件變更時顯式回饋結果 */
	const countDisplay = document.createElement('span');
	controls.appendChild(countDisplay);

	let sortMode: EnumListSortMode = EnumListSortMode.DEFAULT;
	let completedFilter: EnumCompletedFilter = EnumCompletedFilter.ALL;
	let yearFilter = FILTER_ALL_VALUE;
	let genreFilter = FILTER_ALL_VALUE;

	/** 依目前排序模式與過濾條件就地套用：重排 DOM 順序，不符合條件的項目隱藏 */
	function apply(): void
	{
		const current = collectEntries(itemsContainer);
		const useDate = sortMode === EnumListSortMode.DATE_DESC || sortMode === EnumListSortMode.DATE_ASC;
		const useTitle = sortMode === EnumListSortMode.TITLE_ASC || sortMode === EnumListSortMode.TITLE_DESC;
		const descending = sortMode === EnumListSortMode.YEAR_DESC || sortMode === EnumListSortMode.DATE_DESC || sortMode === EnumListSortMode.TITLE_DESC;

		let ordered: HTMLElement[];

		if (sortMode === EnumListSortMode.DEFAULT)
		{
			/** 以掛載時順序還原，掛載後才出現的項目維持現有相對順序接在後方 */
			const originalSet = new Set(originalOrder);
			const lateItems = current.map((entry) => entry.item).filter((item) => !originalSet.has(item));
			ordered = [...originalOrder.filter((item) => itemsContainer.contains(item)), ...lateItems];
		}
		else if (sortMode === EnumListSortMode.COMPLETED_FIRST || sortMode === EnumListSortMode.INCOMPLETE_FIRST)
		{
			/** 完結優先為升冪、未完結優先為降冪，皆以完成狀態的真假值作為單一排序鍵 */
			const completedFirst = sortMode === EnumListSortMode.COMPLETED_FIRST;

			ordered = [...current]
				.sort((a, b) =>
				{
					const aRank = a.info.completed ? 0 : 1;
					const bRank = b.info.completed ? 0 : 1;

					return completedFirst ? aRank - bRank : bRank - aRank;
				})
				.map((entry) => entry.item);
		}
		else if (useTitle)
		{
			ordered = [...current]
				.sort((a, b) => compareTitleValues(a.info.name, b.info.name, descending))
				.map((entry) => entry.item);
		}
		else
		{
			ordered = [...current]
				.sort((a, b) => compareSortValues(getSortKey(a, useDate), getSortKey(b, useDate), descending))
				.map((entry) => entry.item);
		}

		ordered.forEach((item) => itemsContainer.appendChild(item));

		let matched = 0;

		current.forEach(({ item, info }) =>
		{
			const matchCompleted = completedFilter === EnumCompletedFilter.ALL
				|| (completedFilter === EnumCompletedFilter.COMPLETED) === info.completed;
			const matchYear = yearFilter === FILTER_ALL_VALUE || (info.year !== undefined && String(info.year) === yearFilter);
			const matchGenre = genreFilter === FILTER_ALL_VALUE || info.genres.includes(genreFilter);
			const isMatched = matchCompleted && matchYear && matchGenre;

			item.style.display = isMatched ? '' : 'none';

			if (isMatched)
			{
				matched += 1;
			}
		});

		countDisplay.textContent = '共 ' + current.length + '：符合 ' + matched + '、隱藏 ' + (current.length - matched);
	}

	sortSelect.addEventListener('change', () =>
	{
		sortMode = sortSelect.value as EnumListSortMode;
		apply();
	});

	completedSelect.addEventListener('change', () =>
	{
		completedFilter = completedSelect.value as EnumCompletedFilter;
		apply();
	});

	yearSelect.addEventListener('change', () =>
	{
		yearFilter = yearSelect.value;
		apply();
	});

	genreSelect.addEventListener('change', () =>
	{
		genreFilter = genreSelect.value;
		apply();
	});

	/** 掛載即顯示初始計數 */
	apply();

	sortBar.insertAdjacentElement('afterend', controls);
}
