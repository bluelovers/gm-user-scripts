/**
 * `keycodes` 套件無內建型別宣告，此處補上定義：
 * input 嚴格限制為 KeyCodeName 列舉值（含對應字串字面量）
 *
 * 本檔為全域腳本（無頂層 import/export），
 * 透過 import() 型別查詢引用 KeyCodeName 與 ITSTypeAndStringLiteral，
 * 避免使本檔變成模組而導致環境模組宣告失效。
 */
declare module 'keycodes'
{
	function keycodes(input: import('ts-type').ITSTypeAndStringLiteral<import('./lib/event/keycodes.js').EnumKeyCodeName>): number;
	function keycodes(input: number): string;

	function code(input: import('ts-type').ITSTypeAndStringLiteral<import('./lib/event/keycodes.js').EnumKeyCodeName>): number;

	export default keycodes;
}
