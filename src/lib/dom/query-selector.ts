
export function querySelectorSome<T extends Element = Element>(selectors: string[], doc?: Document): T | null
{
	doc ??= document;

	for (const selector of selectors)
	{
		const element = doc.querySelector(selector);
		if (element)
		{
			return element as T;
		}
	}
	return null;
}
