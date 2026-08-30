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
pnpm run build        # 編譯 src 下所有腳本目錄 → dist/
```

輸出位於 `dist/<目錄名>.user.js`，`==UserScript==` 標頭位於檔案最頂端，
整體包裝為 `(() => { ... })();` 的 IIFE，可直接匯入 Tampermonkey / Violentmonkey。
