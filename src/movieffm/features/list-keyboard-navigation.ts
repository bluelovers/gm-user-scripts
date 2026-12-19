import { _uf_done } from '../../lib/event/event.js';
import { EnumKeyCode } from '../../lib/event/keycodes.js';

/** 上一頁箭頭的 id：頁次列表的 prev 連結，首頁不存在此元素 */
const PREV_PAGE_ARROW_ID = 'prevpagination';

/** 下一頁箭頭的 id：頁次列表的 next 連結，末頁不存在此元素 */
const NEXT_PAGE_ARROW_ID = 'nextpagination';

/** 鍵盤導覽須略過的焦點目標：方向鍵在這些元素上是選值或移動游標 */
const EDITABLE_TARGET_SELECTOR = 'input, select, textarea, [contenteditable]';

/** 是否為可編輯的焦點目標（輸入欄位、下拉選單、可編輯區塊） */
function isEditableTarget(target: EventTarget | null): boolean
{
	return target instanceof Element && target.closest(EDITABLE_TARGET_SELECTOR) !== null;
}

/** 取得頁次列表的箭頭連結；該方向沒有頁次（首頁無上一頁、末頁無下一頁）時為 null */
function findPageArrow(arrowId: string): HTMLAnchorElement | null
{
	return document.getElementById(arrowId)?.closest('a') ?? null;
}

/**
 * 依按鍵取得要導覽的頁次箭頭：
 * PageUp／Left 為上一頁、PageDown／Right 為下一頁，其他按鍵為 null。
 *
 * @param key - 按鍵代碼
 * @returns 將被點擊的箭頭連結；無對應頁次或非導覽按鍵時為 null
 */
function resolvePageArrow(key: number): HTMLAnchorElement | null
{
	if (key === EnumKeyCode.PageUp || key === EnumKeyCode.Left)
	{
		return findPageArrow(PREV_PAGE_ARROW_ID);
	}

	if (key === EnumKeyCode.PageDown || key === EnumKeyCode.Right)
	{
		return findPageArrow(NEXT_PAGE_ARROW_ID);
	}

	return null;
}

/**
 * 列表頁鍵盤導覽：PageUp／Left 上一頁、PageDown／Right 下一頁，
 * 點擊頁次列表的箭頭連結導覽（首頁／末頁無對應箭頭時不動作）。
 *
 * 焦點位於輸入控制項時略過，避免與排序／過濾下拉及站方搜尋框爭搶方向鍵。
 */
export function mountListKeyboardNavigation(): void
{
	window.addEventListener('keydown', (event: KeyboardEvent) =>
	{
		if (isEditableTarget(event.target))
		{
			return;
		}

		const link = resolvePageArrow(event.keyCode || event.which);

		if (!link)
		{
			return;
		}

		_uf_done(event);
		link.click();
	});
}
