// Fire advances on a separate clock so a press never speeds up the cloak.
export class Iris {
	x = 0;
	y = 0;
	lock = 0;
	fire = 0;
	pulse = 1;
	held = false;
	private idle = 3 + Math.random() * 1.5;
	private glance = 0;
	private side = 0;
	private elevation = 0;

	track() {
		this.idle = 4;
		this.glance = 0;
	}

	press() {
		this.track();
		this.held = true;
		this.pulse = 0;
	}

	step(dt: number, x: number, y: number) {
		if (!this.held) this.idle -= dt;
		this.glance = Math.max(0, this.glance - dt);
		if (this.idle <= 0) {
			this.idle = 6 + Math.random() * 4;
			this.glance = .75;
			// Look away from the resting cursor, then make a smaller correction.
			this.side = (Math.abs(this.x) < .25 ? Math.random() < .5 : this.x > 0) ? -.82 : .82;
			this.elevation = Math.random() * 1.1 - .55;
		}
		const follow = 1 - Math.exp(-dt * (this.glance ? 36 : 11));
		const dx = this.glance ? this.side * (this.glance > .32 ? 1 : .79) : Math.tanh((x - 1022) / 315);
		const dy = this.glance ? this.elevation : Math.tanh((y - 335) / 237);
		this.x += (dx - this.x) * follow;
		this.y += (dy - this.y) * follow;
		this.pulse = Math.min(1, this.pulse + dt / .74);
		if (this.held && this.pulse === 1) this.pulse = 0;
		// A quick tap still gives one contraction and one outgoing wave.
		const tight = this.held || this.pulse < .24;
		this.lock += (Number(tight) - this.lock) * (1 - Math.exp(-dt * (tight ? 19 : 6)));
		this.fire += dt * (1 + 5.5 * this.lock);
	}

	get shake() {
		// Start each wave at rest rather than jumping the camera on a frame boundary.
		const attack = Math.min(1, this.pulse / .055);
		return attack * attack * (3 - 2 * attack) * (12 * Math.exp(-this.pulse * 6) + 1.4 * this.lock) * (1 - this.pulse);
	}
}

// 24 birds at full strength, plus room for their fading trails.
export const flockSize = 32;
export class Flock {
	readonly progress = new Float32Array(flockSize).fill(-1);
	readonly origins = new Float32Array(flockSize * 2);
	held = false;
	jaw = 0;
	power = 0;
	flash = 0;
	private slot = 0;
	private next = 0;

	reset() {
		this.progress.fill(-1);
		this.held = false;
		this.slot = this.next = this.jaw = this.power = this.flash = 0;
	}

	private launch(t: number, x: number, y: number) {
		this.origins[2 * this.slot] = x;
		this.origins[2 * this.slot + 1] = y;
		this.progress[this.slot] = t;
		this.slot = (this.slot + 1) % flockSize;
	}

	press(x: number, y: number) {
		this.held = true;
		// Stagger the first three departures without starting mid-trajectory.
		if (!this.progress.some(t => t > -1 && t < 1)) {
			this.launch(0, x, y);
			this.launch(-.055, x, y);
			this.launch(-.11, x, y);
			this.next = .2;
		} else if (!this.progress.some(t => t >= 0 && t < .04)) {
			this.launch(0, x, y);
			this.next = 1 / (4 + 20 * this.power);
		}
	}

	step(dt: number, x: number, y: number) {
		if (this.held) this.power = Math.min(1, this.power + dt / 4);
		// Advance everyone by the same distance. Increasing speed never
		// skips a bird ahead of its neighbours or restarts its trajectory.
		const travel = dt * (.61 + .83 * this.power);
		this.flash *= Math.exp(-dt * 12);
		let open = this.held;
		for (let i = 0; i < flockSize; i++) {
			const t = this.progress[i];
			if (t === -1) continue;
			// A queued bird still belongs to the pointer until it takes off.
			if (t < 0 && this.held) {
				this.origins[2 * i] = x;
				this.origins[2 * i + 1] = y;
			}
			if (t < 1 && t + travel >= 1) this.flash = 1;
			if (t + travel < 1) open = true;
			this.progress[i] = t + travel < 1.24 ? t + travel : -1;
		}
		if (this.held) {
			this.next -= travel;
			while (this.next <= 0) {
				this.launch(-this.next, x, y);
				this.next += 1 / (4 + 20 * this.power);
			}
		} else if (!open) {
			this.power = Math.max(0, this.power - dt * 3);
		}
		this.jaw += (Number(open) - this.jaw) * (1 - Math.exp(-dt * (open ? 31 : 15)));
		if (!open && this.jaw < .001) this.jaw = 0;
	}
}

// Distances are in the 1732 × 908 painting, independent of its CSS crop.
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
	shot = 1;
	charge = 0;
	private nextShot = 2;
	private target = 0;
	private speed = 0;
	private height = 0;
	private startX = 0;
	private startY = 0;
	private startAngle = 0;

	grab(tier: number, x: number, y: number) {
		if (this.shot >= 1) this.fire();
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

	private fire() {
		this.shot = 0;
		this.nextShot = 5 + Math.random() * 3;
	}

	step(dt: number) {
		this.nextShot -= dt;
		if (this.nextShot <= 0) this.fire();
		this.shot = Math.min(1, this.shot + dt / 1.15);
		const energy = this.dragging ? 1 : Math.min(1, Math.abs(this.speed) / 5);
		this.charge += (energy - this.charge) * (1 - Math.exp(-dt * 6));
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
