# AGENTS.md

## 單一事實來源（最高原則）

- **單一事實來源（Single Source of Truth）為本專案的最高原則**，凌駕於其他所有規範之上。
- **絕對禁止任何形式的重覆定義**：同一份邏輯、常數、型別、樣式或工具函式，不得在不同檔案中各自複製一份。
- 任何被多個腳本（或潛在會被多個腳本）共用的程式碼，都必須抽取到 `src/lib/` 下的對應模組，並由各使用方直接 `import` 其來源路徑。
- 判斷標準：若你在兩個地方看到「看起來一樣」的定義，它就應該只有一份。即便目前只有一個使用方，只要其本質上屬於通用能力（例如 `comic_style`、`GM_addStyle`、`_uf_fixsize2` 等），也應歸入 `src/lib/`，而非寫死在某個腳本目錄內。
- 重覆定義包含但不限於：
  - 重覆的常數 / 樣式物件（如多份 `comic_style`）。
  - 重覆的工具函式（如多份 `_uf_fixsize2`）。
  - 重覆的型別或列舉定義。
- 違反本原則的程式碼必須重構為共用模組後再合併，不可保留副本。

## 模組依賴

- 已知已安裝於 `node_modules` 的依賴（例如 `keycodes`），**不要**執行搜尋/探索指令（如 `find`、`grep`、`ls node_modules` 等）去定位該模組，直接根據已知路徑 `node_modules/<name>` 使用即可。
- 使用第三方依賴時，直接 `import` 套件名稱，不要自行重新實作其功能。

## 禁止 re-export / barrel

- **絕對禁止**任何形式的 re-export 與 barrel 匯出（不得建立 `index.ts` 轉匯出或任何匯總檔）。
- 所有模組必須直接 `import` 其來源路徑，不得透過 `index.ts` 或其他 barrel 檔案間接引用。

## 建置

- 執行 `build` 時**不需要**額外執行 `test:tsc`，兩者為獨立操作。
- 編譯一律使用 `pnpm run build`，禁止自行拼接指令（如 `bun run build.ts`）。

## 建立新腳本

- 新增使用者腳本的目錄結構、命名規則、以及 `meta.ts` / `index.ts` 的寫法與約束，詳見 [docs/creating-a-script.md](docs/creating-a-script.md)。
- 關鍵約束回顧：
  - 每個腳本目錄**必須**包含 `meta.ts`（匯出 `metadata` 或 `meta`），且 `include` / `match` 至少其一。
  - `src/lib/` 為共用邏輯；建置時會排除 `lib` 與任何以 `_` 開頭的目錄。凡是通用能力（常數、樣式、工具函式等）皆應置於此處，避免重覆定義（見上方「單一事實來源」）。
