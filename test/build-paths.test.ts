import { describe, expect, it } from 'bun:test';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { DIST_ALLOWED_PATHS, isAllowedPath, parseTargetArg, SRC_ALLOWED_PATHS, validatePaths } from '../src/build-paths';
import { __DIST, __ROOT, __SRC, __TEST_FIXTURE, __TEST_TEMP } from '../__root';

describe('isAllowedPath', () =>
{
	it('exactDirs：允許精確匹配', () =>
	{
		expect(isAllowedPath(__SRC, SRC_ALLOWED_PATHS)).toBe(true);
		expect(isAllowedPath(__DIST, DIST_ALLOWED_PATHS)).toBe(true);
	});

	it('exactDirs：不允許子目錄', () =>
	{
		expect(isAllowedPath(join(__SRC, 'dm5_sc'), SRC_ALLOWED_PATHS)).toBe(false);
		expect(isAllowedPath(join(__DIST, 'sub'), DIST_ALLOWED_PATHS)).toBe(false);
	});

	it('prefixDirs：允許目錄本身', () =>
	{
		expect(isAllowedPath(__TEST_TEMP, SRC_ALLOWED_PATHS)).toBe(true);
		expect(isAllowedPath(__TEST_TEMP, DIST_ALLOWED_PATHS)).toBe(true);
	});

	it('prefixDirs：允許子目錄', () =>
	{
		expect(isAllowedPath(join(__TEST_TEMP, 'my_sc'), SRC_ALLOWED_PATHS)).toBe(true);
		expect(isAllowedPath(join(__TEST_TEMP, 'my_sc'), DIST_ALLOWED_PATHS)).toBe(true);
	});

	it('prefixDirs：不允許上層目錄', () =>
	{
		expect(isAllowedPath(__ROOT, SRC_ALLOWED_PATHS)).toBe(false);
		expect(isAllowedPath(__ROOT, DIST_ALLOWED_PATHS)).toBe(false);
	});

	it('不相關路徑：不允許', () =>
	{
		expect(isAllowedPath(join(__ROOT, 'other'), SRC_ALLOWED_PATHS)).toBe(false);
		expect(isAllowedPath(join(__ROOT, 'other'), DIST_ALLOWED_PATHS)).toBe(false);
	});
});

describe('validatePaths', () =>
{
	it('預設路徑（__SRC / __DIST）允許', () =>
	{
		expect(() => validatePaths(__SRC, __DIST)).not.toThrow();
	});

	it('測試暫存目錄作為 src / out 允許', () =>
	{
		expect(() => validatePaths(__TEST_TEMP, __TEST_TEMP)).not.toThrow();
	});

	it('測試 fixture 目錄作為 src 允許', () =>
	{
		expect(() => validatePaths(__TEST_FIXTURE, __DIST)).not.toThrow();
	});

	it('__SRC 子目錄不允許（僅精確匹配）', () =>
	{
		expect(() => validatePaths(join(__SRC, 'sub'), __DIST)).toThrow(RangeError);
	});

	it('__DIST 子目錄不允許（僅精確匹配）', () =>
	{
		expect(() => validatePaths(__SRC, join(__DIST, 'sub'))).toThrow(RangeError);
	});

	it('專案內其他目錄作為 src 不允許', () =>
	{
		expect(() => validatePaths(join(__ROOT, 'not-allowed'), __DIST)).toThrow(RangeError);
	});

	it('專案內其他目錄作為 out 不允許', () =>
	{
		expect(() => validatePaths(__SRC, join(__ROOT, 'not-allowed'))).toThrow(RangeError);
	});

	it('專案根目錄本身不允許作為 src / out', () =>
	{
		expect(() => validatePaths(__ROOT, __DIST)).toThrow(RangeError);
		expect(() => validatePaths(__SRC, __ROOT)).toThrow(RangeError);
	});

	it('專案外路徑不受限制', () =>
	{
		expect(() => validatePaths(tmpdir(), tmpdir())).not.toThrow();
	});
});

describe('parseTargetArg', () =>
{
	it('純目錄名稱：不產生 srcDir', () =>
	{
		expect(parseTargetArg('dm5_sc')).toEqual({ targetName: 'dm5_sc' });
	});

	it('相對路徑（./ 前綴）：提取 srcDir 與目錄名稱', () =>
	{
		const r = parseTargetArg('./src/dm5_sc');
		expect(r.srcDir).toBe(__SRC);
		expect(r.targetName).toBe('dm5_sc');
	});

	it('相對路徑（無 ./ 前綴）：同樣提取', () =>
	{
		const r = parseTargetArg('src/dm5_sc');
		expect(r.srcDir).toBe(__SRC);
		expect(r.targetName).toBe('dm5_sc');
	});

	it('Windows 分隔符：同樣提取', () =>
	{
		const r = parseTargetArg('src\\dm5_sc');
		expect(r.srcDir).toBe(__SRC);
		expect(r.targetName).toBe('dm5_sc');
	});

	it('上層相對路徑：提取專案外 srcDir', () =>
	{
		const r = parseTargetArg('../foo/dm5_sc');
		expect(r.srcDir).toBe(resolve(__ROOT, '..', 'foo'));
		expect(r.targetName).toBe('dm5_sc');
	});
});
