out vec4 plume;
void main() {
	float position = progress[gl_InstanceID];
	vec3 seed = variety();
	float index = float(gl_VertexID);
	float random = fract(index * .618034 + seed.y);
	// A fine continuous wake, then individual motes carried away by the air.
	bool trail = gl_VertexID < 48;
	float age = trail ? index / 48. : fract(.79 * index + time / .53);
	float t = position - age * .21;
	if (t <= 0. || t >= 1.) {
		gl_Position = vec4(2.,2.,0.,1.);
		gl_PointSize = 1.;
		return;
	}
	vec2 drift = vec2(sin(index * 31.), cos(index * 5.17)) * (2. + age * age * 45.);
	gl_Position = project(course(seed, t) + (trail ? vec2(0.) : drift + vec2(0., 23. * age * age)));
	gl_PointSize = density * (trail ? 14. : 7. + 13. * random) * (1. - age * .55);
	float light = (1. - age) * smoothstep(0., .12, min(t, 1. - t));
	vec3 hue = mix(plumageColor(), vec3(1.,.79,.47), .43 * random);
	plume = vec4((trail ? .19 : 1.3) * hue, .035) * light;
}
