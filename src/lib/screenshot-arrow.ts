export type Arrow = [fromX: number, fromY: number, toX: number, toY: number];

export function arrowShape([x, y, tx, ty]: Arrow) {
	const length = Math.hypot(tx - x, ty - y);
	const angle = Math.atan2(ty - y, tx - x) * 180 / Math.PI;
	return {
		position: `translate(${x} ${y})`,
		rotation: `rotate(${angle})`,
		path: `M0 -3.5 H${length - 17} l-2 -8 19 11.5 -19 11.5 2 -8 H0 Z`,
	};
}
