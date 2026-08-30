import { resolve, dirname, basename } from 'node:path';
import { pathInsideDirectory } from 'path-in-dir';
import { pathIsSame } from 'path-is-same';
import { __DIST, __ROOT, __SRC, __TEST_FIXTURE, __TEST_TEMP } from '../__root';

/**
 * 路徑允許規則
 * - exactDirs：僅允許精確匹配（不允許子目錄）
 * - prefixDirs：允許目錄本身與其子目錄
 */
export interface IAllowedPathOptions
{
	exactDirs?: readonly string[];
	prefixDirs?: readonly string[];
}

/**
 * 檢查 input 是否落在允許的目錄範圍內
 */
export function isAllowedPath(input: string, { exactDirs, prefixDirs }: IAllowedPathOptions): boolean
{
	if (exactDirs?.some(dir => pathIsSame(input, dir)))
	{
		return true;
	}

	// pathInsideDirectory 僅比對嚴格子目錄，故 prefixDirs 需另以 pathIsSame 允許目錄本身
	if (prefixDirs?.some(dir => pathIsSame(input, dir) || pathInsideDirectory(input, dir)))
	{
		return true;
	}

	return false;
}

/**
 * 輸入路徑（src）允許規則：僅允許 __SRC（精確），或 __TEST_TEMP / __TEST_FIXTURE 及其子目錄
 */
export const SRC_ALLOWED_PATHS: IAllowedPathOptions = {
	exactDirs: [__SRC],
	prefixDirs: [__TEST_TEMP, __TEST_FIXTURE],
};

/**
 * 輸出路徑（out）允許規則：僅允許 __DIST（精確），或 __TEST_TEMP 及其子目錄
 */
export const DIST_ALLOWED_PATHS: IAllowedPathOptions = {
	exactDirs: [__DIST],
	prefixDirs: [__TEST_TEMP],
};

/**
 * 驗證建置的輸入 / 輸出路徑
 * - 路徑位於專案內時，必須落在允許範圍（SRC_ALLOWED_PATHS / DIST_ALLOWED_PATHS）
 * - 專案外路徑不受限制
 */
export function validatePaths(srcDir: string, distDir: string): void
{
	// pathInsideDirectory 僅比對嚴格子目錄，需另以 pathIsSame 將專案根目錄本身視為專案內
	const inProject = (p: string) => pathIsSame(p, __ROOT) || pathInsideDirectory(p, __ROOT);

	if (inProject(srcDir) && !isAllowedPath(srcDir, SRC_ALLOWED_PATHS))
	{
		throw new RangeError(`[src] 路徑不允許：${srcDir}\n  專案內只允許 __SRC（精確）、__TEST_TEMP、__TEST_FIXTURE 及其子目錄`);
	}

	if (inProject(distDir) && !isAllowedPath(distDir, DIST_ALLOWED_PATHS))
	{
		throw new RangeError(`[out] 路徑不允許：${distDir}\n  專案內只允許 __DIST（精確）、__TEST_TEMP 及其子目錄`);
	}
}

/**
 * 解析 positional arg（要建置的目標目錄）
 * - 純目錄名稱：僅回傳 targetName（來源目錄由 --src / 預設 srcDir 決定）
 * - 路徑（含分隔符或 ..）：拆出 srcDir 與目錄名稱
 */
export function parseTargetArg(arg: string): { srcDir?: string; targetName: string }
{
	if (arg.includes('/') || arg.includes('\\') || arg.includes('..'))
	{
		const resolved = resolve(arg);
		return { srcDir: dirname(resolved), targetName: basename(resolved) };
	}

	return { targetName: arg };
}
