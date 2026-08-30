import { applyStyles, toList } from '../dom/dom.js';
import { removeEventListenerAll } from './event.js';
import { resolveJQueryAll } from '../env/jquery.js';

export interface IOptions
{
	/** 額外要處理的事件類型（會與預設事件合併） */
	types?: string[];
}

/**
 * 恢復被禁用的右鍵菜單和拖曳功能
 * @param mode - 模式 (1=移除屬性, 2=移除屬性和事件監聽器)
 * @param selector - 選擇器，默認為所有元素
 * @param options - 額外選項
 */
export function _uf_disable_nocontextmenu(mode: number, selector?: string, options: IOptions = {}): void
{
	const fn_events = [
		'dragstart',
		'contextmenu',
		'selectstart',
		'mousedown',
		'mouseup',
		'source',
		'copy',
		'select',
		...(options.types ?? []),
	];

	const elements = selector
		? document.querySelectorAll(selector)
		: [document.body, document.documentElement];

	elements.forEach(el =>
	{
		if (!el || !(el instanceof HTMLElement))
		{
			return;
		}

		el.removeAttribute('ondragstart');
		el.removeAttribute('oncontextmenu');
		el.removeAttribute('onselectstart');
		el.removeAttribute('onmousedown');
		el.removeAttribute('onmouseup');
		el.removeAttribute('onsource');

		applyStyles(el, {
			'-moz-user-select': 'auto',
			'-webkit-user-select': 'auto',
			'-ms-user-select': 'auto',
			'user-select': 'auto',
		});
	});

	if (mode > 1)
	{
		elements.forEach(el =>
		{
			if (!el || !(el instanceof HTMLElement))
			{
				return;
			}

			try
			{
				el.oncontextmenu = null;
				el.ondragstart = null;
				el.onselectstart = null;
				el.onmousedown = null;
				el.onmouseup = null;
				// @ts-ignore
				el.onsource = null;
			}
			catch (e)
			{
				console.error(e);
			}

			fn_events.forEach(event =>
			{
				try
				{
					removeEventListenerAll(el, event, false);
				}
				catch (e)
				{
					console.error(e);
				}
			});
		});

		// =====================================================================
		// jQuery 處理 — 取得所有 jQuery 實例並逐一處理
		// =====================================================================
		const jqList = resolveJQueryAll();

		jqList.forEach((jq: any) =>
		{
			try
			{
				let arr = jq(selector ?? 'body, html');

				if (selector)
				{
					arr = arr.add('body, html');
				}

				arr
					.removeAttr('ondragstart')
					.removeAttr('oncontextmenu')
					.removeAttr('onselectstart')
					.removeAttr('onmousedown')
					.removeAttr('onmouseup')
					.removeAttr('onsource')
					.css({
						'-moz-user-select': 'auto',
						'-webkit-user-select': 'auto',
						'-ms-user-select': 'auto',
						'user-select': 'auto',
					});

				arr.each(function (this: any)
				{
					try
					{
						this.oncontextmenu = this.ondragstart = this.onselectstart = this.onmousedown = this.onmouseup = this.onsource = null;
					}
					catch (e)
					{
						console.error(e);
					}
				});

				['unbind', 'die', 'off'].forEach((fn: string) =>
				{
					if (jq.fn[fn])
					{
						fn_events.forEach(event =>
						{
							try
							{
								arr[fn].call(arr, event);
							}
							catch (e)
							{
								console.error(e);
							}
						});
					}
				});
			}
			catch (e)
			{
				console.error('jQuery error in _uf_disable_nocontextmenu:', e);
			}
		});
	}
}
