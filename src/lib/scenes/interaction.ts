// Distances are in the 1732 × 908 painting, independent of its CSS crop.
export function onEagle(x: number, y: number) {
	const head = ((x - 846) / 202) ** 2 + ((y - 298) / 82) ** 2 < 1;
	const tail = x > 900 && x < 1450 && Math.abs(y - 315 - .52 * (x - 900)) < 100;
	const wing = x > 285 && x < 1680 && y > 0 && y < 338 - Math.abs(x - 895) * .27
		&& y > 225 - Math.abs(x - 902) * .56;
	return head || tail || wing;
}

export function towerTier(x: number, y: number) {
	const side = Math.abs(x - 1132) / (x < 1132 ? 468 : 314);
	if (side > 1.03 || y < 146 * side || y > 600 - 58 * side) return -1;
	return [145, 244, 355, 435].filter((height, i) => y > height + (231 + 80 * i - height) * side).length;
}

// Drag winds up the spring. Release transfers its momentum to a damped spin.
export class Tower {
	angle = 0;
	pull = 0;
	lift = 0;
	tier = 0;
	dragging = false;
	private target = 0;
	private speed = 0;
	private height = 0;
	private startX = 0;
	private startY = 0;
	private startAngle = 0;

	grab(tier: number, x: number, y: number) {
		this.tier = tier;
		this.dragging = true;
		this.target = this.startAngle = this.angle;
		this.startX = x;
		this.startY = y;
		this.speed = 0;
	}

	move(x: number, y: number) {
		this.target = this.startAngle - (x - this.startX) * .0065;
		this.height = 65 * Math.tanh((y - this.startY) / 135);
	}

	release() {
		if (!this.dragging) return;
		// A flick may begin and end between two rendered frames.
		this.speed = Math.max(-8, Math.min(8, this.speed + (this.target - this.angle) * 3));
		this.dragging = false;
		this.height = 0;
	}

	step(dt: number) {
		// Substeps keep the same response on a slow GPU and a 120 Hz screen.
		for (let left = dt; left > 0; left -= 1 / 120) {
			const h = Math.min(left, 1 / 120);
			if (this.dragging) {
				const torque = 175 * (this.target - this.angle) - 19 * this.speed;
				this.speed = Math.max(-8, Math.min(8, this.speed + torque * h));
			} else {
				this.speed *= Math.exp(-3.6 * h);
			}
			this.angle += this.speed * h;
			const strain = this.dragging ? Math.tanh(this.angle - this.target) : 0;
			this.pull += (strain - this.pull) * (1 - Math.exp(-14 * h));
			this.lift += (this.height - this.lift) * (1 - Math.exp(-13 * h));
		}
	}
}
