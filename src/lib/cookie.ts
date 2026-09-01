/**
 * Cookie 操作工具函式
 *
 * 提供通用的 Cookie 讀寫與初始化能力，
 * 可供各腳本共用，避免重覆實作。
 */

import { IFnValueTransform, IValueOrFnValueTransform } from "./types/fn-types";

export interface ICookieOptions
{
	/** cookie 路徑，預設 '/' */
	path?: string;
	/** cookie 過期秒數，預設 1 年 */
	maxAge?: number;
	/** cookie domain */
	domain?: string;
	/** 僅透過 HTTPS 傳輸 */
	secure?: boolean;
	/** 限制 SameSite 屬性 */
	sameSite?: 'Strict' | 'Lax' | 'None';
}

/**
 * 解析 document.cookie 回傳 key-value 物件
 */
function parseCookies(): Record<string, string>
{
	const result: Record<string, string> = {};

	document.cookie.split(';').forEach((pair) =>
	{
		const [key, ...rest] = pair.split('=');
		const name = key.trim();

		if (name)
		{
			result[name] = decodeURIComponent(rest.join('='));
		}
	});

	return result;
}

/**
 * 取得指定名稱的 cookie 值
 *
 * @param name  cookie 名稱
 * @returns     cookie 值，不存在時回傳 undefined
 */
export function getCookie(name: string): string | undefined
{
	return parseCookies()[name];
}

/**
 * 設定 cookie
 *
 * @param name     cookie 名稱
 * @param value    cookie 值
 * @param options  額外選項（path、maxAge 等）
 */
export function setCookie(name: string, value: string, options?: ICookieOptions): void
{
	const parts: string[] = [
		`${name}=${encodeURIComponent(value)}`,
		`path=${options?.path ?? '/'}`,
		`max-age=${options?.maxAge ?? 31536000}`,
	];

	if (options?.domain)
	{
		parts.push(`domain=${options.domain}`);
	}

	if (options?.secure)
	{
		parts.push('secure');
	}

	if (options?.sameSite)
	{
		parts.push(`SameSite=${options.sameSite}`);
	}

	document.cookie = parts.join('; ');
}

/**
 * 初始化 cookie：若不存在則寫入預設值
 *
 * - 若 `defaultValue` 為函式，會接收目前已有值（可能為 undefined）作為參數：
 *   - 回傳 `undefined` → 不覆寫，直接回傳已有值
 *   - 回傳其他值 → 以該值覆寫 cookie
 * - 若 `defaultValue` 為字串或物件，僅在 cookie 不存在時寫入
 *
 * @param name          cookie 名稱
 * @param defaultValue  預設值（字串、物件、或根據已有值決定新值的函式）
 * @param options       額外選項
 * @returns             最終的 cookie 值（已解析）
 */
export function initCookie<T = string>(
	name: string,
	defaultValue: IValueOrFnValueTransform<T>,
	options?: ICookieOptions,
): string
{
	const existing = getCookie(name);

	const resolved = typeof defaultValue === 'function'
		? (defaultValue as IFnValueTransform<T>)(existing as T)
		: (existing !== undefined ? existing : defaultValue);

	if (resolved === undefined)
	{
		return existing!;
	}

	const value = typeof resolved === 'string'
		? resolved
		: JSON.stringify(resolved);

	setCookie(name, value, options);

	return value;
}

/**
 * 刪除指定名稱的 cookie（設定為立即過期）
 *
 * @param name    cookie 名稱
 * @param options 額外選項（path、domain 等），用於匹配需刪除的 cookie
 */
export function deleteCookie(name: string, options?: ICookieOptions): void
{
	setCookie(name, '', { ...options, maxAge: 0 });
}
