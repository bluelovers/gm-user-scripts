/**
 * 使用者腳本 metadata 類型定義
 *
 * 採用嚴格的顯式欄位，避免任意字串 key 造成的疏漏。
 * 不常見 / 地區化（如 @name:zh-CN）或自訂指令，請改用 `raw` 欄位給完整行。
 *
 * 支援兩種寫法：
 * 1. 直接匯出字串（現有實作）： export const meta = `// ==UserScript== ...`;
 * 2. 匯出結構化物件（本檔採用）： export const metadata: UserscriptMeta = { ... };
 */

import { ITSRequireAtLeastOne } from "ts-type";

/** @run-at 可選值 */
export enum EnumRunAt
{
	DocumentStart = 'document-start',
	DocumentBody = 'document-body',
	DocumentEnd = 'document-end',
	DocumentIdle = 'document-idle',
	ContextMenu = 'context-menu',
}

/** @inject-into 可選值 */
export enum EnumInjectInto
{
	Page = 'page',
	Content = 'content',
	Auto = 'auto',
}

/** 常見已知的 @grant 值列舉（成員名稱即等於授權字串） */
export enum EnumKnownGrant
{
	none = 'none',
	unsafeWindow = 'unsafeWindow',

	GM_info = 'GM_info',

	GM_addElement = 'GM_addElement',
	GM_addStyle = 'GM_addStyle',
	GM_addValueChangeListener = 'GM_addValueChangeListener',
	GM_deleteValue = 'GM_deleteValue',
	GM_getResourceText = 'GM_getResourceText',
	GM_getResourceURL = 'GM_getResourceURL',
	GM_getTab = 'GM_getTab',
	GM_getTabs = 'GM_getTabs',
	GM_getValue = 'GM_getValue',
	GM_listValues = 'GM_listValues',
	GM_log = 'GM_log',
	GM_notification = 'GM_notification',
	GM_openInTab = 'GM_openInTab',
	GM_registerMenuCommand = 'GM_registerMenuCommand',
	GM_removeValueChangeListener = 'GM_removeValueChangeListener',
	GM_saveTab = 'GM_saveTab',
	GM_setClipboard = 'GM_setClipboard',
	GM_setValue = 'GM_setValue',
	GM_unregisterMenuCommand = 'GM_unregisterMenuCommand',
	GM_webRequest = 'GM_webRequest',
	GM_xmlhttpRequest = 'GM_xmlhttpRequest',
	GM_download = 'GM_download',
	GM_cookie = 'GM_cookie',
}

/**
 * @grant 值：已知值用 KnownGrant，未知值以 `as KnownGrant` 相容開放字串
 */
export type IGrant = EnumKnownGrant | (string & {});

interface I_UserscriptMeta
{
	// —— 基本資訊 ——
	name?: string;
	namespace?: string;
	version?: string;
	author?: string;
	description?: string;

	// —— 連結類（URL 字串） ——
	homepageURL?: string;
	homepage?: string;
	website?: string;
	source?: string;
	icon?: string;
	iconURL?: string;
	icon64?: string;
	icon64URL?: string;
	updateURL?: string;
	downloadURL?: string;
	supportURL?: string;

	// —— 配對規則（陣列） ——
	include?: string[];
	match?: string[];
	exclude?: string[];
	excludeMatch?: string[];
	nomatch?: string[];
	connect?: string[];

	// —— 載入與資源（陣列） ——
	require?: string[];
	resource?: string[];

	// —— 權限與執行控制 ——
	grant?: IGrant[];
	runAt?: EnumRunAt;
	injectInto?: EnumInjectInto;

	// —— 旗標（布林，true 表示存在該指令、無附帶值） ——
	noframes?: boolean;
	unwrap?: boolean;

	// —— 逃生口：任意完整行（已是 `// @xxx ...` 形式），原樣輸出 ——
	raw?: string[];
}

export type IUserscriptMeta = ITSRequireAtLeastOne<I_UserscriptMeta, 'include' | 'match'>;

