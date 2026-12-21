/** 目錄名重建檔案名的最後手段所用副檔名（gba 站為 .gba；其餘站別優先走頁面宣告的檔名） */
const DEFAULT_ROM_EXTENSION = '.gba';

/** 遊戲頁路徑前綴：ROM 與遊戲名稱只存在於 /games/<目錄名>/ 之下 */
export const GAME_PAGE_PATH_PREFIX = '/games/';

/**
 * 頁面內聯腳本宣告 ROM 檔案名的呼叫式（fc 站）：
 * fc 站以 `loadEvent("<檔名>.nes")` 取得 ROM 後將 Blob 寫入 `EJS_gameUrl`，
 * 故該變數非字串，真實檔名只存在於內聯腳本中。
 */
const PAGE_SCRIPT_FILENAME_PATTERN = /loadEvent\(\s*["']([^"']+)["']/;

/** EmulatorJS 於頁面寫入 ROM 路徑與遊戲名稱的 window 變數 */
type EmulatorWindow = Window & { EJS_gameUrl?: unknown; EJS_gameName?: unknown };

/** ROM 下載目標：直鏈與下載檔案名 */
export interface IRomDownloadTarget
{
	/** ROM 直鏈絕對網址 */
	url: string;

	/** 下載時使用的檔案名（含副檔名） */
	filename: string;
}

/**
 * 解碼路徑片段取得原始檔名：
 * 片段含無法解碼的百分比字元（如字面 `%`）時原樣保留，
 * 後續重新編碼時會正確還原為 `%25`。
 *
 * @param segment - URL 中已部分編碼的路徑片段
 * @returns 解碼後的原始字串
 */
export function decodePathSegment(segment: string): string
{
	try
	{
		return decodeURIComponent(segment);
	}
	catch
	{
		return segment;
	}
}

/**
 * 取得頁面目錄名（仍為 URL 編碼狀態）：
 * 遊戲頁的目錄名即遊戲完整名稱，亦為 ROM 檔案名的重建來源。
 *
 * @returns 最後一個路徑片段；無路徑片段時為空字串
 */
function getRomDirectoryName(): string
{
	const pathSegments = location.pathname.split('/').filter(Boolean);

	return pathSegments.at(-1) ?? '';
}

/**
 * 由頁面目錄名重建 ROM 檔案名：
 * 目錄段在 URL 中僅部分編碼（`[`、`]` 常保持原樣），
 * 而檔案名是原始字串經 encodeURIComponent 的完整編碼，
 * 故先解碼目錄名再重新編碼，並補上預設副檔名。
 *
 * @returns 重建出的 ROM 檔案名
 */
function buildRomFilenameFromDirectory(): string
{
	return encodeURIComponent(decodePathSegment(getRomDirectoryName())) + DEFAULT_ROM_EXTENSION;
}

/**
 * 由頁面內聯腳本尋找 ROM 檔案名（fc 站）：
 * fc 站的 ROM 檔案名（含正確副檔名如 `.nes`）只寫在
 * `loadEvent("<檔名>")` 的呼叫參數中。
 *
 * @returns 檔案名（原始未編碼）；頁面無此宣告時為 null
 */
function findRomFilenameInPageScript(): string | null
{
	const scripts = document.querySelectorAll('script:not([src])');

	for (const script of scripts)
	{
		const match = script.textContent?.match(PAGE_SCRIPT_FILENAME_PATTERN);

		if (match?.[1])
		{
			return match[1];
		}
	}

	return null;
}

/**
 * 解析目前頁面的 ROM 下載目標，依序取：
 * 1. EmulatorJS 寫入的 `EJS_gameUrl` 字串（gba 站，相對檔案名）；
 * 2. 頁面內聯腳本 `loadEvent("<檔名>")` 宣告的檔名（fc 站，其 `EJS_gameUrl` 為 Blob）；
 * 3. 目錄名重建檔案名（以上皆無時的最後手段）。
 *
 * @returns 直鏈與下載檔案名
 */
export function resolveRomDownloadTarget(): IRomDownloadTarget
{
	const gameUrl = (window as EmulatorWindow).EJS_gameUrl;

	if (typeof gameUrl === 'string' && gameUrl)
	{
		const romUrl = new URL(gameUrl, location.href);

		return {
			url: romUrl.href,
			filename: decodePathSegment(romUrl.pathname.split('/').pop() ?? ''),
		};
	}

	const pageScriptFilename = findRomFilenameInPageScript();

	if (pageScriptFilename)
	{
		return {
			url: new URL(pageScriptFilename, location.href).href,
			filename: pageScriptFilename,
		};
	}

	const romFilename = buildRomFilenameFromDirectory();

	return {
		url: new URL(romFilename, location.href).href,
		filename: romFilename,
	};
}

/**
 * 取得遊戲完整名稱：
 * 優先取頁面目錄名的解碼結果（遊戲頁目錄名即遊戲完整名稱）；
 * fc 站的 `EJS_gameName` 由檔名以 `split('.')` 取首段，
 * 檔名含小數點（如 `0.5Mb`）時會被截斷，故不作為首選。
 *
 * @returns 遊戲完整名稱；皆無法取得時為空字串
 */
export function resolveGameName(): string
{
	const directoryName = decodePathSegment(getRomDirectoryName());

	if (directoryName)
	{
		return directoryName;
	}

	const gameName = (window as EmulatorWindow).EJS_gameName;

	return typeof gameName === 'string' ? gameName : '';
}
