import { resolve, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pathInsideDirectory } from 'path-in-dir';
import { pathIsSame } from 'path-is-same';
import { buildAll, buildOne, IBuildOptions } from './src/build-core';
import { __DIST, __ROOT, __SRC, __TEST_TEMP, __TEST_FIXTURE } from './__root';

interface IParsedArgs extends IBuildOptions
{
	/** 要建置的單一目錄名稱（僅資料夾名，非完整路徑） */
	targetName?: string;
}

function requireArg(args: string[], i: number, flag: string): string
{
	const val = args[i];

	if (val == null || val?.trim() === '')
	{
		throw new TypeError(`[${flag}] 需要指定一個值`);
	}

	return val;
}

function isAllowedPath(input: string, { exactDirs, prefixDirs }: { exactDirs?: readonly string[]; prefixDirs?: readonly string[] }): boolean
{
	if (exactDirs?.some(dir => pathIsSame(input, dir)))
	{
		return true;
	}

	if (prefixDirs?.some(dir => pathInsideDirectory(input, dir)))
	{
		return true;
	}

	return false;
}

function validatePaths(srcDir: string, distDir: string): void
{
	if (pathInsideDirectory(srcDir, __ROOT)
		&& !isAllowedPath(srcDir, { exactDirs: [__SRC], prefixDirs: [__TEST_TEMP, __TEST_FIXTURE] }))
	{
		throw new RangeError(`[src] 路徑不允許：${srcDir}\n  專案內只允許 __SRC（精確）、__TEST_TEMP、__TEST_FIXTURE 及其子目錄`);
	}

	if (pathInsideDirectory(distDir, __ROOT)
		&& !isAllowedPath(distDir, { exactDirs: [__DIST], prefixDirs: [__TEST_TEMP] }))
	{
		throw new RangeError(`[out] 路徑不允許：${distDir}\n  專案內只允許 __DIST（精確）、__TEST_TEMP 及其子目錄`);
	}
}

function parseArgs(): IParsedArgs
{
	const args = process.argv.slice(2);

	let srcDir = __SRC;
	let distDir = __DIST;
	let targetName: string | undefined;

	for (let i = 0; i < args.length; i++)
	{
		switch (args[i])
		{
		case '--src':
		case '-s':
		{
			const val = requireArg(args, i + 1, args[i]);
			srcDir = resolve(__ROOT, val);
			i++;
			break;
		}
		case '--out':
		case '-o':
		{
			const val = requireArg(args, i + 1, args[i]);
			distDir = resolve(__ROOT, val);
			i++;
			break;
		}
		default:
			// 非選項參數視為要建置的目錄
			if (!args[i].startsWith('-'))
			{
				const target = resolve(args[i]);
				const targetBase = basename(target);

				// 若是完整路徑（含路徑分隔符），從中取出 srcDir 與目錄名稱
				if (target !== targetBase)
				{
					srcDir = dirname(target);
				}

				targetName = targetBase;
			}
			break;
		}
	}

	return { srcDir, distDir, targetName };
}

const { targetName, ...options } = parseArgs();

validatePaths(options.srcDir, options.distDir);

if (targetName)
{
	await buildOne(targetName, options);
}
else
{
	await buildAll(options);
}
