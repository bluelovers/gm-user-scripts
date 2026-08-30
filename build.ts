import { readdir, mkdir, writeFile, watch } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname);
const srcDir = join(root, 'src');
const distDir = join(root, 'dist');

/**
 * 將 metadata 轉為 ==UserScript== 標頭字串
 * - 字串：原樣回傳（現有實作）
 * - 物件：key 對應 @<key> 指令，陣列展開多行，純量單行，並對齊
 *   - 布林欄位（noframes/unwrap）：true 才輸出且不帶值
 *   - raw 陣列：視為已完成的完整行，直接原樣輸出
 */
function renderMeta(meta: unknown): string
{
	if (typeof meta === 'string')
	{
		return meta;
	}

	if (meta && typeof meta === 'object')
	{
		const obj = meta as Record<string, unknown>;
		const entries = Object.entries(obj).filter(([k, v]) => k !== 'raw' && v != null);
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

	try
	{
		const mod = await import(pathToFileURL(join(dir, 'meta.ts')).href);

		// 優先採用結構化物件 metadata，其次為字串 meta（現有實作）
		const raw: unknown = mod.metadata ?? mod.meta;

		meta = renderMeta(raw);
	}
	catch
	{
		// 沒有 meta.ts 也允許（輸出不含 userscript 標頭）
	}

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
