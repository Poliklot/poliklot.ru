// A modal can restore :focus-visible on a touch device without a key press.
export function hasKeyboardFocus(element: Element) {
	return !matchMedia('(pointer: coarse)').matches && element.matches(':focus-visible');
}
