/**
 * 漫畫頁面專屬樣式定義（與 dm5 共用之 comic_style 結構相容）
 */
export const comic_style = {
	// 頁數顯示樣式
	page: {
		position: 'absolute',
		padding: '10px',
		'z-index': 100,
		'min-width': '80px',
		'text-align': 'center',
	},
	// 背景深色
	bg_dark: {
		background: '#34353b',
	},
	// 背景深色邊框
	bg_dark_border: {
		border: '1px solid #000000',
	},
	// 背景深色文字
	bg_dark_text: {
		color: '#DDDDDD',
	},
	// Body 樣式
	body: {
		'min-width': 'auto',
		margin: 0,
		padding: 0,
		outline: 0,
	},
	// 圖片樣式
	photo: {
		filter: 'contrast(115%)',
		padding: 0,
		margin: 'auto',
		border: '0px none #fff',
		outline: 0,

		'max-width': 'initial',
		'max-height': 'initial',

		'min-width': 'initial',
		'min-height': 'initial',

		'border-spacing': 0,
	},
};
