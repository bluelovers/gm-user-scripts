/**
 * 讀取 localStorage 中的 JSON 值。
 * 儲存被拒絕（如隱私模式）、鍵不存在或內容非合法 JSON 時回傳預設值。
 *
 * @param key - 儲存鍵
 * @param fallback - 鍵不存在或讀取失敗時的回傳值
 * @returns 儲存值或預設值
 */
export function readStoredValue<T>(key: string, fallback: T): T
{
	try
	{
		const raw = window.localStorage.getItem(key);

		return raw === null ? fallback : JSON.parse(raw) as T;
	}
	catch
	{
		return fallback;
	}
}

/**
 * 寫入 JSON 值至 localStorage。
 * 儲存被拒絕時略過，不中斷呼叫端流程。
 *
 * @param key - 儲存鍵
 * @param value - 要序列化寫入的值
 */
export function writeStoredValue(key: string, value: unknown): void
{
	try
	{
		window.localStorage.setItem(key, JSON.stringify(value));
	}
	catch
	{
		/** 儲存空間不可用時略過寫入 */
	}
}
