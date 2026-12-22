out vec2 uv;
out vec3 position;
out float light;

vec3 bound(float page) {
	float t = clamp(turn.x - page * .2, 0., 1.);
	float bow = sin(t * pi);
	float s = uv.x;
	float v = uv.y - .5;
	// Integrate a bent strip, with a delayed free corner. Both faces meet
	// at the same fixed spine even when the outside edge is edge-on.
	float angle = pi * t + bow * (.72 + v * .34 + .09 * page);
	float bend = -.001 - bow * (1.87 + .26 * sin(5. * t + page));
	float arc = angle + .5 * bend * s;
	float reach = 489. * 2. * sin(bend * s * .5) / bend;
	vec2 p = vec2(turn.y * cos(arc), -sin(arc)) * reach;
	p.y += v * 109. - sin(pi * s) * (86. - 56. * bow);
	p.x -= turn.y * v * s * bow * (63. + 38. * sin(6. * s - 8. * t));
	light = .91 + .14 * bow;
	return vec3(p, 280. * v + s * (48. * sin(arc) + 32. * page));
}

vec3 loose(int i) {
	// Each current carries a sheet from the spine to a different vanishing point.
	// x = reach, y = ascent, z = length, w = initial age
	const vec4 flights[7] = vec4[](
		vec4(-793., 321., 171., .7), vec4(475., 462., 351., .44),
		vec4(-357., 508., 202., .62), vec4(808., 341., 232., .64),
		vec4(-731., 415., 124., .82), vec4(214., 521., 105., .75),
		vec4(744., 442., 151., .18)
	);
	vec4 flight = flights[i];
	float seed = float(i) * 2.39;
	float side = sign(flight.x);
	float age = fract(flight.w + time / (6.1 + 1.45 * sin(seed)));
	float rise = age * (1.54 - .54 * age);
	float wind = .64 * sin(time * 1.17 + seed) + .36 * sin(time * 2.64 + seed);
	float extent = smoothstep(.01, .28, age) * (1. - smoothstep(.7, 1., age));
	float span = flight.z * extent;
	vec2 center = vec2(flight.x * age, -flight.y * rise);
	center.x += 63. * sin(age * 8. + seed) + 77. * hand.x * rise;
	// Part the airborne leaves as the mark forms in the updraft.
	center.x += side * imprintLight() * max(0., 365. - abs(center.x)) * rise;
	center.y += 26. * wind + 34. * hand.y * rise - 25. * turn.z;
	float s = uv.x - .5;
	float v = uv.y - .5;
	float roll = seed + time * (1.26 + .37 * sin(seed)) - 2.2 * s;
	float angle = .6 + .51 * wind + .38 * cos(seed + age * 6.) + .3 * hand.x;
	float curl = 1.5 * cos(roll + seed) * s * s + .19 * sin(6. * s - time * 2. + seed);
	float along = s * span;
	float across = .38 * span * (v * cos(roll) + curl);
	vec2 offset = mat2(cos(angle), -sin(angle), sin(angle), cos(angle)) * vec2(along, across);
	offset.x *= side;
	light = extent * (.94 + .16 * cos(seed));
	return vec3(center + offset, -166. + 119. * sin(age * 6. + seed) + span * .45 * v * sin(roll));
}

void main() {
	uv = grid(gl_VertexID, 32, 10);
	if (gl_InstanceID < 3) {
		float age = turn.x - float(gl_InstanceID) * .2;
		if (age <= 0. || age >= 1.) {
			gl_Position = vec4(2.);
			return;
		}
		position = bound(float(gl_InstanceID));
	} else {
		position = loose(gl_InstanceID - 3);
	}
	position.xy += spine;
	gl_Position = project(position);
}
