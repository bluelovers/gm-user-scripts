import { readdir, mkdir, writeFile, watch } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname } from 'node:path';
import { tsObjectEntries } from 'ts-type-object-entries';
import { sortObjectKeys } from 'sort-object-keys2';
import { IUserscriptMeta } from './src/meta-types';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname);
const srcDir = join(root, 'src');
const distDir = join(root, 'dist');

/**
 * metadata 標準輸出順序（未被列入的 key 由 sortObjectKeys 依字母續接在後）
 */
const META_KEY_ORDER: string[] = [
	'name',
	'namespace',
	'version',
	'author',
	'description',
	'homepage',
	'homepageURL',
	'website',
	'source',
	'icon',
	'iconURL',
	'icon64',
	'icon64URL',
	'updateURL',
	'downloadURL',
	'supportURL',
	'include',
	'match',
	'exclude',
	'excludeMatch',
	'nomatch',
	'connect',
	'require',
	'resource',
	'grant',
	'runAt',
	'injectInto',
	'noframes',
	'unwrap',
	'raw',
];

/**
 * 將 metadata 轉為 ==UserScript== 標頭字串
 * - 字串：原樣回傳（現有實作）
 * - 物件：key 對應 @<key> 指令，陣列展開多行，純量單行，並對齊
 *   - 布林欄位（noframes/unwrap）：true 才輸出且不帶值
 *   - raw 陣列：視為已完成的完整行，直接原樣輸出
 */
function renderMeta(meta?: IUserscriptMeta | string): string
{
	if (typeof meta === 'string')
	{
		return meta;
	}

	if (meta && typeof meta === 'object')
	{
		const obj = meta as IUserscriptMeta;

		// namespace / author 未設定時預設為 bluelovers
		if (obj.namespace == null)
		{
			obj.namespace = 'bluelovers';
		}

		if (obj.author == null)
		{
			obj.author = 'bluelovers';
		}

		const entries = tsObjectEntries(sortObjectKeys(obj, META_KEY_ORDER) as any as Required<IUserscriptMeta>).filter(([k, v]) => k !== 'raw' && v != null);
		const raw = (Array.isArray(obj.raw) ? obj.raw : []) as string[];

		if (entries.length === 0 && raw.length === 0)
		{
			return '';
		}

		// 計算對齊寬度（不含 raw）
		const maxKeyLen = entries.reduce((m, [k]) => Math.max(m, k.length), 0);

		const lines = ['// ==UserScript=='];

		for (const [key, value] of entries)
		{
			const pad = ' '.repeat(maxKeyLen - key.length);

			if (typeof value === 'boolean')
			{
				if (value)
				{
					lines.push(`// @${key}${pad}`);
				}
				continue;
			}

			if (Array.isArray(value))
			{
				if (value.length === 0)
				{
					lines.push(`// @${key}${pad} `);
				}
				else
				{
					for (const v of value)
					{
						lines.push(`// @${key}${pad} ${v}`);
					}
				}
				continue;
			}

			lines.push(`// @${key}${pad} ${value}`);
		}

		// 原樣附加 raw 行
		for (const line of raw)
		{
			lines.push(line);
		}

		lines.push('// ==/UserScript==');

		return lines.join('\n');
	}

	return '';
}

/**
 * 判斷某個 src 子目錄是否為可編譯的腳本目錄
 * - 排除 `lib`（共用邏輯）
 * - 排除以 `_` 開頭的目錄（輔助 / 私有）
 */
function isScriptDir(name: string): boolean
{
	if (name === 'lib')
	{
		return false;
	}

	if (name.startsWith('_'))
	{
		return false;
	}

	return true;
}

/**
 * 編譯單一目錄為 dist/<name>.user.js
 */
async function buildOne(name: string): Promise<boolean>
{
	const dir = join(srcDir, name);
	const entry = join(dir, 'index.ts');

	let meta = '';

	const metaFile = join(dir, 'meta.ts');

	let mod: typeof import('./src/dm5_sc/meta.ts');
	try
	{
		mod = await import(pathToFileURL(metaFile).href) as typeof import('./src/dm5_sc/meta.ts');
	}
	catch
	{
		console.error(`[${name}] 缺少必要的 meta.ts：${metaFile}`);
		return false;
	}

	// 優先採用結構化物件 metadata，其次為字串 meta（現有實作）
	const raw: IUserscriptMeta | string | undefined = mod.metadata ?? (mod as any).meta;

	if (raw == null)
	{
		console.error(`[${name}] meta.ts 必須匯出 \`metadata\` 或 \`meta\``);
		return false;
	}

	// name 未設定時預設為資料夾名稱
	if (raw && typeof raw === 'object' && (raw as IUserscriptMeta).name == null)
	{
		(raw as IUserscriptMeta).name = name;
	}

	// include / match 必須至少存在其一
	if (raw && typeof raw === 'object')
	{
		const o = raw as IUserscriptMeta;
		const hasInclude = Array.isArray(o.include) && o.include.length > 0;
		const hasMatch = Array.isArray(o.match) && o.match.length > 0;

		if (!hasInclude && !hasMatch)
		{
			console.error(`[${name}] metadata 必須包含 include 或 match（至少其一）`);
			return false;
		}
	}

	meta = renderMeta(raw);

	const result = await Bun.build({
		entrypoints: [entry],
		format: 'iife',
		target: 'browser',
		minify: false,
	});

	if (!result.success)
	{
		console.error(`[${name}] 編譯失敗：`);
		for (const log of result.logs)
		{
			console.error(log);
		}
		return false;
	}

	const artifact = result.outputs[0];
	let code = await artifact.text();

	// 若腳本本身未自行啟用 strict，esbuild iife 會加；這裡不再重複處理

	const outFile = join(distDir, `${name}.user.js`);

	// userscript 標頭必須位於檔案最頂端
	const finalContent = meta ? `${meta}\n${code}` : code;

	await writeFile(outFile, finalContent, 'utf8');

	console.log(`[${name}] -> dist/${name}.user.js`);
	return true;
}

/**
 * 遍歷 src，編譯所有符合條件的腳本目錄
 */
async function buildAll(): Promise<void>
{
	await mkdir(distDir, { recursive: true });

	const entries = await readdir(srcDir, { withFileTypes: true });

	const dirs = entries
		.filter(e => e.isDirectory() && isScriptDir(e.name))
		.map(e => e.name);

	if (dirs.length === 0)
	{
		console.log('沒有可編譯的腳本目錄。');
		return;
	}

	let ok = true;

	for (const name of dirs)
	{
		const r = await buildOne(name);
		ok = ok && r;
	}

	if (!ok)
	{
		process.exitCode = 1;
	}
}

/**
 * 監聽模式：src 有變動時自動重新編譯
 */
async function watchMode(): Promise<void>
{
	console.log('監聽模式：src 變動將自動重新編譯…');

	const rebuild = debounce(200, () => buildAll());

	await buildAll();

	const watcher = watch(srcDir, { recursive: true });

	for await (const _event of watcher)
	{
		rebuild();
	}
}

function debounce<T extends (...args: any[]) => void>(wait: number, func: T): T
{
	let timeout: ReturnType<typeof setTimeout>;

	return ((...args: any[]) =>
	{
		clearTimeout(timeout);
		timeout = setTimeout(() => func(...args), wait);
	}) as T;
}

const isWatch = process.argv.includes('--watch') || process.argv.includes('-w');

if (isWatch)
{
	await watchMode();
}
else
{
	await buildAll();
}
