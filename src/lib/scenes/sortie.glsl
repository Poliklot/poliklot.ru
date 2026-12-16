vec3 variety() {
	return fract((float(gl_InstanceID) + .5) * vec3(.618034, .4397, .75488));
}

vec2 arc(vec2 a, vec2 b, vec2 c, vec2 d, float t) {
	float s = 1. - t;
	return a * s*s*s + b * 3.*s*s*t + c * 3.*s*t*t + d * t*t*t;
}

// Keep the departure point fixed, even when the pointer changes direction.
// Both curves share a tangent at the turn just outside the hooked bill.
vec2 course(vec3 seed, float progressAlongArc) {
	float t = clamp(progressAlongArc, 0., 1.);
	vec2 start = origins[gl_InstanceID];
	vec2 mouth = fly(throat).xy;
	bool high = seed.x < .47;
	float gap = clamp(length(start - mouth) * .63, 135., 393.);
	vec2 control = start + vec2((seed.y - .47) * 1.25, high ? -1. : 1.) * gap;
	control.y = clamp(control.y, 36., 671.);
	vec2 bend = mouth + vec2(-94. - 38. * seed.y, high ? 8. + 16. * seed.z : 90. + 63. * seed.z);
	vec2 tangent = vec2(high ? -6. : 4., high ? 53. : -36.);
	if (t < .75) return arc(start, control, bend - 3. * tangent, bend, t / .75);
	return arc(bend, bend + tangent, mouth + vec2(-50., 24. + seed.y * 19.), mouth, (t - .75) * 4.);
}

vec3 plumageColor() {
	const vec3 hues[7] = vec3[](
		vec3(.21,.82,1.), vec3(1.,.35,.12), vec3(.82,.23,1.),
		vec3(1.,.69,.21), vec3(.35,.34,1.), vec3(1.,.13,.46), vec3(.18,1.,.69)
	);
	return hues[gl_InstanceID % 7];
}
