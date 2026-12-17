// The visible pupil and the reflected corona share one light position.
uniform vec3 attention;
const vec2 center = vec2(1022., 335.);
vec2 gazeOffset() {
	return attention.xy * vec2(127.,84.) + (1. - attention.z) * vec2(7. * sin(time * .78), 3. * sin(time * 1.31));
}

// Relative falloff preserves the painting at rest. The hot side catches
// narrow highlights, while the opposite side loses its red bounce light.
float exposureAt(vec2 pixel, vec2 gaze) {
	vec2 toLight = center - pixel;
	float near = (dot(toLight,toLight) + 58000.) / (dot(toLight + gaze,toLight + gaze) + 58000.);
	return clamp(near - 1. + attention.z * .45, -.46, .97);
}
vec3 ember(vec3 ink, float light) {
	float facet = smoothstep(.015,.42,max(ink.r,ink.b));
	return ink * (1. + light * vec3(1.,.58,.42))
		+ vec3(.38,.086,.016) * max(light,0.) * facet;
}
