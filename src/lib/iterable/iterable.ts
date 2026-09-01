
export function* iterableGenerator<T>(ls: Iterable<T>)
{
	for (const item of ls)
	{
		yield item;
	}
}
