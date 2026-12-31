# 建立新腳本（Userscript）說明

本專案使用 [bun](https://bun.sh) + TypeScript 編譯 Greasemonkey / Tampermonkey 使用者腳本。
建置腳本會自動遍歷 `src/` 下的子目錄，將每個**非 `lib`、非 `_` 開頭**的目錄編譯為 `dist/<目錄名>.user.js`。

---

## 目錄結構

在 `src/` 下建立一個新目錄（名稱即為最終檔名的前綴）：

```
src/
  lib/                 # 共用邏輯（不會被編成獨立腳本，建置時排除）
    dom.ts
    event.ts
    disable.ts
    keycodes.ts        # KeyCodeName 列舉
  your_script/         # ← 你的新腳本目錄
    meta.ts            # 必要：腳本 metadata（==UserScript== 標頭來源）
    index.ts           # 必要：腳本入口（頂層執行碼）
    features.ts        # 選用：腳本專屬邏輯
    styles.ts          # 選用：腳本專屬樣式 / 常數
  dm5_sc/             # 現有範例
    ...
```

**規則**
- 目錄名稱即為輸出檔名：`src/your_script/` → `dist/your_script.user.js`。
- `lib` 目錄與任何以 `_` 開頭的目錄會被建置腳本忽略。
- 每個可編譯目錄**必須**包含 `index.ts` 與 `meta.ts`。

---

## meta.ts（必要）

`meta.ts` 必須匯出 `metadata`（結構化物件，推薦）或 `meta`（字串，舊式）。

### 結構化物件（推薦）

```ts
import { EnumKnownGrant } from '../meta-types.js';
import type { IUserscriptMeta } from '../meta-types.js';

export const metadata: IUserscriptMeta = {
	name: '我的腳本',                       // 省略時預設為目錄名稱
	namespace: 'bluelovers',               // 省略時預設為 bluelovers
	version: '2026-01-10',
	author: 'bluelovers',                  // 省略時預設為 bluelovers
	description: '腳本說明',
	match: [                               // include / match 至少須有一個
		'https://example.com/*',
	],
	icon: 'https://www.google.com/s2/favicons?sz=64&domain=example.com',
	grant: [
		EnumKnownGrant.unsafeWindow,       // 已知授權用列舉；未知值以 `as EnumKnownGrant` 相容
	],
};
```

### 字串（舊式，仍支援）

```ts
export const meta = `// ==UserScript==
// @name         我的腳本
// @namespace    bluelovers
// @match        https://example.com/*
// ==/UserScript==`;
```

### metadata 約束（由 build.ts 強制）

| 項目 | 規則 |
| --- | --- |
| `meta.ts` 存在性 | 每個腳本目錄**必須**有 `meta.ts` 且匯出 `metadata` 或 `meta` |
| `include` / `match` | 兩者至少須存在其一，否則建置失敗 |
| `name` | 未設定時預設為**目錄名稱** |
| `namespace` | 未設定時預設為 `bluelovers` |
| `author` | 未設定時預設為 `bluelovers` |
| `downloadURL` / `updateURL` | 未設定時預設為 GitHub raw 安裝網址（`.../v2-202608/dist/<目錄名>.user.js`） |
| `homepage` | 未設定時預設為 GitHub 專案頁（`https://github.com/bluelovers/gm-user-scripts`） |
| 輸出順序 | 由 `META_KEY_ORDER` 標準化（`name → namespace → version → author → ...`） |

`IUserscriptMeta` 的完整欄位定義見 `src/meta-types.ts`
（含 `EnumKnownGrant`、`EnumRunAt`、`EnumInjectInto` 等列舉）。

---

## index.ts（入口）

`index.ts` 是腳本入口；其頂層執行碼會被包進 IIFE（`bun build --format iife`）。

```ts
import { applyStyles } from '../lib/dom.js';
import { debounce, lazyUnsafeWindow } from '../lib/event.js';
import keycodes from 'keycodes';
import { getImages } from './features.js';

// 使用 keycodes 套件取得按鍵碼（嚴格限定為 KeyCodeName 列舉值）
if (someKey === keycodes('pageup'))
{
	// ...
}
```

### 共用邏輯（src/lib）

- 共用函式放進 `src/lib/` 下的個別檔案（如 `dom.ts`、`event.ts`、`disable.ts`）。
- **禁止任何 re-export / barrel（不得有 `index.ts` 轉匯出）**：
  一律從來源檔案直接 `import`，例如 `import { applyStyles } from '../lib/dom.js';`。

---

## 建置

```bash
pnpm run build              # 編譯 src 下所有腳本目錄 → dist/
pnpm run build dm5_sc       # 僅編譯指定目錄
```

### CLI 參數

| 參數 | 簡寫 | 說明 |
| --- | --- | --- |
| `--src <path>` | `-s` | 指定腳本原始碼目錄（預設：`src/`） |
| `--out <path>` | `-o` | 指定編譯輸出目錄（預設：`dist/`） |
| `<dir>` | — | 指定要編譯的單一目錄名稱或路徑 |

- 傳入**目錄名稱**（如 `dm5_sc`）：以 `src/` 為基礎尋找該目錄並編譯。
- 傳入**完整路徑**（如 `./src/dm5_sc` 或 `/abs/path/dm5_sc`）：自動從中提取 `srcDir` 與目錄名稱。
- 同時指定 `--src` 與路徑形式的目標目錄時，路徑解析結果會覆蓋 `--src`。

### 範例

```bash
pnpm run build                        # 編譯全部
pnpm run build dm5_sc                 # 僅編譯 dm5_sc
pnpm run build --src other_src dm5_sc # 指定 src 目錄 + 單一脚本
pnpm run build --out build_output     # 自訂輸出目錄
```

---

輸出位於 `dist/<目錄名>.user.js`，`==UserScript==` 標頭位於檔案最頂端，
整體包裝為 `(() => { ... })();` 的 IIFE，可直接匯入 Tampermonkey / Violentmonkey。
