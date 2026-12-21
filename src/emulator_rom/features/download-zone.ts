import { resolveGameName, resolveRomDownloadTarget } from './rom-url.js';

/** 浮動區唯一 ID：樣式選擇器與重複掛載檢查共用 */
const ROM_DOWNLOAD_ZONE_ID = 'emulator-rom-download-zone';

/**
 * 浮動區樣式：
 * 固定於畫面右側垂直置中，預設 opacity 0 完全透明（元素仍接收 hover），
 * 滑入才淡入顯示；深色半透明底襯確保連結在模擬器畫面上可讀。
 */
export const ROM_DOWNLOAD_ZONE_CSS = `
	#${ROM_DOWNLOAD_ZONE_ID} {
		position: fixed;
		right: 8px;
		top: 50%;
		transform: translateY(-50%);
		z-index: 10000;
		padding: 10px 14px;
		background: rgba(0, 0, 0, 0.75);
		border-radius: 8px;
		font-size: 16px;
		line-height: 1.5;
		opacity: 0;
		transition: opacity 0.25s ease;
	}
	#${ROM_DOWNLOAD_ZONE_ID}:hover {
		opacity: 1;
	}
	#${ROM_DOWNLOAD_ZONE_ID} > span {
		display: block;
		max-width: 260px;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		color: #ffffff;
		font-size: 14px;
		margin-bottom: 4px;
	}
	#${ROM_DOWNLOAD_ZONE_ID} > a {
		color: #ffffff;
		text-decoration: underline;
		white-space: nowrap;
	}
	#${ROM_DOWNLOAD_ZONE_ID} > a:not([href]) {
		color: #999999;
		text-decoration: none;
		cursor: default;
	}
`;

/**
 * 建立 ROM 下載浮動區：
 * 顯示遊戲名稱（超出寬度以省略號截斷，完整名稱由 title 補上）與下載連結；
 * 下載目標與名稱於每次滑入時才解析，因 `EJS_gameUrl`、`EJS_gameName`
 * 可能晚於腳本執行才寫入，解析結果直接反映在連結與名稱上。
 *
 * @returns 浮動區元素；頁面上已存在浮動區時為 null
 */
export function createRomDownloadZone(): HTMLDivElement | null
{
	/** 避免重複掛載：頁面上已存在浮動區時不再建立 */
	if (document.getElementById(ROM_DOWNLOAD_ZONE_ID))
	{
		return null;
	}

	const zone = document.createElement('div');
	zone.id = ROM_DOWNLOAD_ZONE_ID;

	const gameNameText = document.createElement('span');
	zone.appendChild(gameNameText);

	const downloadLink = document.createElement('a');
	downloadLink.textContent = '下載 ROM';
	zone.appendChild(downloadLink);

	/** 滑入時重新解析：確保 EmulatorJS 變數於腳本執行後才寫入時仍能取得正確名稱與直鏈 */
	zone.addEventListener('mouseenter', function refreshRomDownloadTarget(): void
	{
		const gameName = resolveGameName();
		const downloadTarget = resolveRomDownloadTarget();

		gameNameText.textContent = gameName;
		gameNameText.title = gameName;
		downloadLink.href = downloadTarget.url;
		downloadLink.setAttribute('download', downloadTarget.filename);
	});

	document.body.appendChild(zone);

	return zone;
}
