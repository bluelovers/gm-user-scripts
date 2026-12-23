/** 片源按鈕選擇器：舊版為 a.ctuijian、新版為 #playeroptionsul 下帶 data-idx 的 li（預告片 li 無 data-idx 故不列入）；DOM 順序即按鈕序列，名稱不列入偵測 */
export const SOURCE_BUTTON_SELECTOR = 'a.ctuijian, #playeroptionsul > li[data-idx]';

/** 片源按鈕的「目前選中」選擇器：舊版按鈕標記 selected、新版 li 標記 on */
const SOURCE_SELECTED_SELECTOR = 'a.ctuijian.selected, #playeroptionsul > li[data-idx].on';

/** 各集按鈕選擇器：每顆按鈕為 a.dooplay_player_option，名稱不列入偵測 */
export const EPISODE_BUTTON_SELECTOR = 'a.dooplay_player_option';

/** 各集按鈕的「作用中（目前播放）」class 標記 */
export const EPISODE_ACTIVE_CLASS = 'active';

/** 各集按鈕的分組容器：每個 .sourcelist 內含一組各集按鈕（.jujiepisodios） */
export const EPISODE_GROUP_SELECTOR = '.sourcelist';

/** 片源按鈕的結構資訊：名稱與排序的意義由呼叫端自行決定 */
export interface ISourceButtonStructure
{
	/** 按鈕於 DOM 順序中的序列索引 */
	index: number;

	/** 是否為目前選中的片源 */
	selected: boolean;
}

/** 各集按鈕組的結構資訊：以分組為單位，不使用按鈕名稱 */
export interface IEpisodeButtonGroupStructure
{
	/** 分組於 DOM 順序中的序列索引 */
	groupIndex: number;

	/** 分組內的集數按鈕數量 */
	buttonCount: number;

	/** 作用中集數按鈕於分組內的序列索引；無作用中按鈕時為 -1 */
	activeIndex: number;
}

/** 目前選中的片源按鈕元素；無選中者時為 null */
export function getSelectedSourceButton(): Element | null
{
	return document.querySelector(SOURCE_SELECTED_SELECTOR);
}

/** 判斷片源按鈕是否處於選中態：新舊版結構的選中 class 不同，統一由此判定 */
export function isSourceSelected(button: Element): boolean
{
	return button.matches(SOURCE_SELECTED_SELECTOR);
}

/**
 * 列舉片源按鈕組：僅回傳結構資訊（索引與選中態），
 * 不使用按鈕名稱，名稱與排序的意義由呼叫端自行決定。
 *
 * @returns 依 DOM 順序排列的片源按鈕結構
 */
export function getSourceButtons(): ISourceButtonStructure[]
{
	return Array.from(document.querySelectorAll(SOURCE_BUTTON_SELECTOR)).map((button, index) => ({
		index,
		selected: isSourceSelected(button),
	}));
}

/**
 * 依序列索引取得片源按鈕元素：切換目標以索引傳遞，套用狀態前才重新解析元素，
 * 避免於選中態換位前固定元素引用而錯位。
 *
 * @param index - 片源按鈕於 DOM 順序中的序列索引
 * @returns 片源按鈕；索引不存在時為 null
 */
export function getSourceButton(index: number): Element | null
{
	return document.querySelectorAll(SOURCE_BUTTON_SELECTOR)[index] ?? null;
}

/**
 * 取得片源按鈕於 DOM 順序中的序列索引。
 *
 * @param button - 片源按鈕元素
 * @returns 序列索引；不屬於片源按鈕時為 -1
 */
export function getSourceButtonIndex(button: Element): number
{
	return Array.from(document.querySelectorAll(SOURCE_BUTTON_SELECTOR)).indexOf(button);
}

/**
 * 列舉各集按鈕組：以 .sourcelist 分組，僅回傳結構資訊
 * （組索引、按鈕數與作用中索引），不使用按鈕名稱。
 *
 * @returns 依 DOM 順序排列的各集按鈕組結構；activeIndex 無作用中按鈕時為 -1
 */
export function getEpisodeButtonGroups(): IEpisodeButtonGroupStructure[]
{
	return Array.from(document.querySelectorAll(EPISODE_GROUP_SELECTOR)).map((group, groupIndex) =>
	{
		const buttons = group.querySelectorAll(EPISODE_BUTTON_SELECTOR);

		/** 作用中索引以組內枚舉位置表示，而非按鈕名稱 */
		let activeIndex = -1;
		buttons.forEach((button, index) =>
		{
			if (button.classList.contains(EPISODE_ACTIVE_CLASS))
			{
				activeIndex = index;
			}
		});

		return {
			groupIndex,
			buttonCount: buttons.length,
			activeIndex,
		};
	});
}

/** 目前選中的片源按鈕索引；無選中者時為 -1 */
export function getCurrentSourceIndex(): number
{
	const selected = getSourceButtons().find((button) => button.selected);

	return selected ? selected.index : -1;
}

/** 含作用中集數按鈕的分組結構；無作用中集數時為 undefined */
function findActiveEpisodeGroup(): IEpisodeButtonGroupStructure | undefined
{
	return getEpisodeButtonGroups().find((group) => group.activeIndex !== -1);
}

/** 目前集數索引：作用中集數按鈕在其分組內的序列位置；無作用中集數時為 -1 */
export function getCurrentEpisodeIndex(): number
{
	const activeGroup = findActiveEpisodeGroup();

	return activeGroup ? activeGroup.activeIndex : -1;
}

/**
 * 循環序列的位移索引：依 offset 向前／向後移一位並首尾循環；
 * current 為 -1 或序列為空時回傳 -1
 *
 * @param current - 目前位置索引
 * @param count - 序列長度
 * @param offset - 位移量（-1 為前一位、1 為後一位）
 * @returns 位移後的索引；無法位移時為 -1
 */
export function shiftSequenceIndex(current: number, count: number, offset: number): number
{
	if (current === -1 || count === 0)
	{
		return -1;
	}

	return (current + offset + count) % count;
}

/** 上一個片源按鈕索引：依 DOM 順序往前一位，循環往復 */
export function getPreviousSourceIndex(): number
{
	return shiftSequenceIndex(getCurrentSourceIndex(), getSourceButtons().length, -1);
}

/** 下一個片源按鈕索引：依 DOM 順序往後一位，循環往復 */
export function getNextSourceIndex(): number
{
	return shiftSequenceIndex(getCurrentSourceIndex(), getSourceButtons().length, 1);
}

/** 上一個集數索引：於目前集數所在分組內依 DOM 順序往前一位，循環往復 */
export function getPreviousEpisodeIndex(): number
{
	const activeGroup = findActiveEpisodeGroup();

	return activeGroup ? shiftSequenceIndex(activeGroup.activeIndex, activeGroup.buttonCount, -1) : -1;
}

/**
 * 下一個集數索引（不循環）：供「下一集」判斷用（資訊顯示與自動切換）——
 * 已是分組最後一集時回傳 -1，不循環回首集。
 *
 * @returns 下一集索引；無下一集或無作用中集數時為 -1
 */
export function getFollowingEpisodeIndex(): number
{
	const activeGroup = findActiveEpisodeGroup();

	if (!activeGroup)
	{
		return -1;
	}

	return activeGroup.activeIndex < activeGroup.buttonCount - 1 ? activeGroup.activeIndex + 1 : -1;
}

/**
 * 上一個集數索引（不循環）：供「上一集」按鈕判斷用——
 * 已是分組第一集時回傳 -1，不循環至最後一集。
 *
 * @returns 上一集索引；已是第一集或無作用中集數時為 -1
 */
export function getPrecedingEpisodeIndex(): number
{
	const activeGroup = findActiveEpisodeGroup();

	if (!activeGroup)
	{
		return -1;
	}

	return activeGroup.activeIndex > 0 ? activeGroup.activeIndex - 1 : -1;
}

/**
 * 取得作用中集數所在分組內的集數按鈕（依 DOM 順序）。
 * 分組以作用中按鈕反查，不依賴與片源按鈕索引的位置對應。
 *
 * @returns 集數按鈕清單；無作用中集數時為空陣列
 */
export function getEpisodeButtonsInActiveGroup(): HTMLAnchorElement[]
{
	const activeEpisode = document.querySelector(EPISODE_BUTTON_SELECTOR + '.' + EPISODE_ACTIVE_CLASS);
	const group = activeEpisode ? activeEpisode.closest(EPISODE_GROUP_SELECTOR) : null;

	return group ? Array.from(group.querySelectorAll<HTMLAnchorElement>(EPISODE_BUTTON_SELECTOR)) : [];
}

/**
 * 取得作用中集數所在分組內指定位置的集數按鈕。
 *
 * @param index - 集數按鈕於分組內的位置索引
 * @returns 集數按鈕；位置不存在時為 null
 */
export function getEpisodeButtonInActiveGroup(index: number): HTMLAnchorElement | null
{
	const buttons = getEpisodeButtonsInActiveGroup();

	return index >= 0 && index < buttons.length ? buttons[index] : null;
}

/**
 * 點擊作用中集數所在分組內指定位置的集數按鈕。
 *
 * @param index - 集數按鈕於分組內的位置索引
 * @returns 是否點擊成功；位置不存在時為 false
 */
export function clickEpisodeButtonInActiveGroup(index: number): boolean
{
	const button = getEpisodeButtonInActiveGroup(index);

	if (!button)
	{
		return false;
	}

	button.click();

	return true;
}
