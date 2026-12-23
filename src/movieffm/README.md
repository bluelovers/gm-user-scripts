# movieffm 用語對照

本目錄程式碼與註解使用的中文用語，與其對應的英文／術語原文對照，避免翻譯歧義。

## 用語原則

- 程式語言術語、API 與關鍵字**保留原文**，不以中文意譯取代（如 `document` 不譯作「文件」，應寫作 `document 層級`）。
- 「全屏」一律統一寫作**全螢幕**；「網頁全螢幕」專指播放器功能，不指瀏覽器 Fullscreen API。

## 對照表

| 中文用語 | 英文／術語 | 說明 | 代碼位置 |
| --- | --- | --- | --- |
| 全螢幕（播放器全屏） | fullscreen（element fullscreen） | 播放器容器或 video 元素層級的全螢幕，由瀏覽器 Fullscreen API 實作，會隱藏瀏覽器標籤列與網址列 | `features/video/controls.ts` 的 `enterFullscreen()`；控制項 `art-control-fullscreen` |
| 網頁全螢幕（網頁全屏） | page fullscreen（播放器功能） | **播放器自帶功能**：以 CSS 將播放器容器填滿頁面視窗（class `art-fullscreen-web`、inline `width/height: 100%`），非瀏覽器 Fullscreen API——`document.fullscreenElement` 保持 `null`，瀏覽器標籤列／網址列與頁面浮動元素（勾選控制項、資訊面板）仍在 | `features/player/page-fullscreen.ts`；控制項 `art-control-fullscreenWeb` |
| 畫中畫 | Picture-in-Picture（PiP） | 影片以小視窗浮動播放的模式 | `features/video/controls.ts` 的 `enterPictureInPicture()` |
| 分流／片源 | source | 影片來源的切換（同一部片的不同提供方）；切換後自動恢復相同集數 | `features/player/source-navigation.ts`、`features/player/source-switch.ts`；按鈕 `a.ctuijian`（舊版）或 `#playeroptionsul > li[data-idx]`（新版） |
| 集數／選集 | episode | 一部片的各集；切換片源或集數後依作用中按鈕定位 | `features/player/source-navigation.ts`、`features/player/episode-info-panel.ts`；按鈕 `a.dooplay_player_option`，分組 `.sourcelist` |
