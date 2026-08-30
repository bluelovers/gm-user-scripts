import { resolve } from 'node:path';
import { buildAll, buildOne, IBuildOptions } from './src/build-core';
import { parseTargetArg, validatePaths } from './src/build-paths';
import { __DIST, __ROOT, __SRC } from './__root';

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
				const parsed = parseTargetArg(args[i]);

				if (parsed.srcDir != null)
				{
					srcDir = parsed.srcDir;
				}

				targetName = parsed.targetName;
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
