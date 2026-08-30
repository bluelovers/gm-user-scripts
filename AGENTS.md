# AGENTS.md

## 模組依賴

- 已知已安裝於 `node_modules` 的依賴（例如 `keycodes`），**不要**執行搜尋/探索指令（如 `find`、`grep`、`ls node_modules` 等）去定位該模組，直接根據已知路徑 `node_modules/<name>` 使用即可。
- 使用第三方依賴時，直接 `import` 套件名稱，不要自行重新實作其功能。

## 禁止 re-export / barrel

- **絕對禁止**任何形式的 re-export 與 barrel 匯出（不得建立 `index.ts` 轉匯出或任何匯總檔）。
- 所有模組必須直接 `import` 其來源路徑，不得透過 `index.ts` 或其他 barrel 檔案間接引用。

## 建立新腳本

- 新增使用者腳本的目錄結構、命名規則、以及 `meta.ts` / `index.ts` 的寫法與約束，詳見 [docs/creating-a-script.md](docs/creating-a-script.md)。
- 關鍵約束回顧：
  - 每個腳本目錄**必須**包含 `meta.ts`（匯出 `metadata` 或 `meta`），且 `include` / `match` 至少其一。
  - `src/lib/` 為共用邏輯；建置時會排除 `lib` 與任何以 `_` 開頭的目錄。
