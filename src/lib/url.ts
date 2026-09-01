/**
 * URL 操作工具函式
 *
 * 提供通用的 URL 處理能力，
 * 可供各腳本共用，避免重覆實作。
 */

/**
 * 拼接 pathname 與 query string，自動處理 `?` 前綴
 *
 * - 若 `query` 為空或 undefined，僅回傳 `pathname`
 * - 若 `query` 已以 `?` 開頭，直接拼接
 * - 若 `query` 不以 `?` 開頭，自動補上
 *
 * @param pathname  路徑（如 `/search`）
 * @param query     query string（可含或不含 `?` 前綴）
 * @returns         完整的 URL 路徑
 *
 * @example
 * ```ts
 * appendQuery('/search', '?q=test')       // '/search?q=test'
 * appendQuery('/search', 'q=test')        // '/search?q=test'
 * appendQuery('/search', '')              // '/search'
 * appendQuery('/search')                  // '/search'
 * ```
 */
export function appendQuery(pathname: string, query?: string): string
{
	if (!query?.length)
	{
		return pathname;
	}

	return (query.startsWith('?') || pathname.endsWith('?'))
		? pathname + query
		: pathname + '?' + query;
}
