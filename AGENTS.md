# AGENTS.md

## 模組依賴

- 已知已安裝於 `node_modules` 的依賴（例如 `keycodes`），**不要**執行搜尋/探索指令（如 `find`、`grep`、`ls node_modules` 等）去定位該模組，直接根據已知路徑 `node_modules/<name>` 使用即可。
- 使用第三方依賴時，直接 `import` 套件名稱，不要自行重新實作其功能。
