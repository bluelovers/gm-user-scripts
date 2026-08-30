/**
 * 鍵盤按鍵名稱列舉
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
