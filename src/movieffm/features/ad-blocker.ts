
import { lazyUnsafeWindow } from '../../lib/env/window.js';

export function adBlocker()
{
	try
	{
		(lazyUnsafeWindow as any).hexcb = () => { };

		(lazyUnsafeWindow as any).cl__abcngfg__d = null;
	}
	catch (error)
	{
		console.error('adBlocker error:', error);
	}
}
