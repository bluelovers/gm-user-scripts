# gm-user-scripts v2

> [!NOTE]
> 本倉庫為 [bluelovers/gm-user-scripts](https://github.com/bluelovers/gm-user-scripts) 的 **v2 重寫版本**
> 分支路徑：[v2-202608](https://github.com/bluelovers/gm-user-scripts/tree/v2-202608)

---

## 為什麼需要 v2

v1 存在三個核心問題：

### 打包腳本過時

v1 的打包工具鏈已過時，隨著上游依賴與瀏覽器 API 演進，逐漸產生相容性問題。

v2 改用 [Bun](https://bun.sh) + TypeScript，每個腳本獨立編譯為 IIFE（`bun build --format iife`），`==UserScript==` 標頭自動從結構化 metadata 生成，輸出為標準的 `.user.js` 檔案。

### 綁定特定過時 Node 版本

v1 綁定了特定的 Node.js 版本，隨著 Node 生態演進，版本相容性問題日益嚴重，難以升級或跨版本維護。

v2 改用 Bun 作為執行環境與建置工具，不再依賴特定 Node.js 版本，同時保持 TypeScript 原始碼的類型安全。

### 部分腳本包含過多網站

v1 中部分腳本將多個網站的邏輯整合在同一份檔案內。當某個特定網站的腳本過時或需要停用時，面臨兩難：

- **全面停用** → 影響其他正常運作的網站
- **加入排除清單** → 排除名單不斷增長，維護成本隨之上升

### v2 的解決方案

每個腳本為**獨立目錄**，擁有各自的 `meta.ts`（metadata 定義）與 `index.ts`（入口），彼此完全隔離：

```
src/
  lib/                 # 共用工具碼（DOM、事件處理等）
  dm5_sc/              # 獨立腳本 A
  wnacg_sc/            # 獨立腳本 B
  your_script/         # 獨立腳本 C
```

- 停用某個網站腳本：直接移除或以 `_` 前綴命名（建置時自動跳過）
- 編譯單一脚本：`pnpm run build dm5_sc`
- 編譯全部：`pnpm run build`
- 每個腳本的 metadata 為結構化物件，`include` / `match` 強制要求，不會出現未指定目標網站的情況

---

## 使用方式

```bash
pnpm install
pnpm run build              # 編譯全部
pnpm run build dm5_sc       # 編譯單一脚本
```

輸出位於 `dist/<目錄名>.user.js`，可直接匯入 Tampermonkey / Violentmonkey。

---

## 建立新腳本

詳見 [docs/creating-a-script.md](docs/creating-a-script.md)。
