import { applyStyles, toList } from './dom.js';
import { lazyUnsafeWindow, removeEventListenerAll } from './event.js';

/**
 * 恢復被禁用的右鍵菜單和拖曳功能
 * @param mode - 模式 (1=移除屬性, 2=移除屬性和事件監聽器)
 * @param selector - 選擇器，默認為所有元素
 */
export function _uf_disable_nocontextmenu(mode: number, selector?: string): void
{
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
		const fn_events = ['dragstart', 'contextmenu', 'selectstart', 'mousedown', 'mouseup'];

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

		// @ts-ignore
		const $ = lazyUnsafeWindow.$;

		if ($ && $.fn && $.fn.jquery)
		{
			try
			{
				let arr = $('body, html');

				if (selector)
				{
					arr = arr.add(selector);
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
					if ($.fn[fn])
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
		}
	}
}
