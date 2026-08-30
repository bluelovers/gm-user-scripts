/**
 * 鍵盤按鍵名稱列舉（字串）
 *
 * 成員值即為 `keycodes` 套件接受的鍵名；
 * 與 `ITSTypeAndStringLiteral` 搭配，使 `keycodes(input)` 只能接受這些名稱
 * （含對應的字串字面量），避免任意字串造成的筆誤。
 */
export const enum EnumKeyCodeName
{
	ctrl = 'ctrl',
	control = 'control',
	alt = 'alt',
	option = 'option',
	shift = 'shift',
	windows = 'windows',
	command = 'command',
	esc = 'esc',
	escape = 'escape',
	backspace = 'backspace',
	tab = 'tab',
	enter = 'enter',
	space = 'space',
	pause = 'pause',
	insert = 'insert',
	home = 'home',
	end = 'end',
	pageup = 'pageup',
	pagedown = 'pagedown',
	left = 'left',
	up = 'up',
	right = 'right',
	down = 'down',
	capslock = 'capslock',
	numlock = 'numlock',
	scrolllock = 'scrolllock',
	f1 = 'f1',
	f2 = 'f2',
	f3 = 'f3',
	f4 = 'f4',
	f5 = 'f5',
	f6 = 'f6',
	f7 = 'f7',
	f8 = 'f8',
	f9 = 'f9',
	f10 = 'f10',
	f11 = 'f11',
	f12 = 'f12',
}

/**
 * 鍵盤按鍵碼列舉（數值）
 *
 * 取代 `keycodes()` 執行時查表，改為編譯時常數內聯，
 * 可完全 tree-shake，無需依賴 `keycodes` 套件。
 *
 * @example
 * ```ts
 * // Before (runtime)
 * import keycodes from 'keycodes';
 * if (key === keycodes('pageup')) { ... }
 *
 * // After (compile-time)
 * if (key === EnumKeyCode.PageUp) { ... }
 * ```
 */
export const enum EnumKeyCode
{
	Ctrl = 17,
	Control = 17,
	Alt = 18,
	Option = 18,
	Shift = 16,
	Windows = 91,
	Command = 91,
	Esc = 27,
	Escape = 27,
	Backquote = 192,
	Minus = 189,
	Equal = 187,
	Backspace = 8,
	Tab = 9,
	Backslash = 220,
	BracketLeft = 219,
	BracketRight = 221,
	Semicolon = 186,
	Quote = 222,
	Enter = 13,
	Return = 13,
	Comma = 188,
	Period = 190,
	Slash = 191,
	Space = 32,
	Pause = 19,
	Break = 19,
	Insert = 45,
	Delete = 46,
	Home = 36,
	End = 35,
	PageUp = 33,
	PageDown = 34,
	Left = 37,
	Up = 38,
	Right = 39,
	Down = 40,
	CapsLock = 20,
	NumLock = 144,
	ScrollLock = 145,
	F1 = 112,
	F2 = 113,
	F3 = 114,
	F4 = 115,
	F5 = 116,
	F6 = 117,
	F7 = 118,
	F8 = 119,
	F9 = 120,
	F10 = 121,
	F11 = 122,
	F12 = 123,
}
