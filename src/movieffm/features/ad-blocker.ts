
import { lazyUnsafeWindow } from '../../lib/env/window.js';

export function adBlocker()
{
	try
	{
		(lazyUnsafeWindow as any).hexcb = () => { };
	}
	catch (error)
	{
		console.error('adBlocker error:', error);
	}
}
