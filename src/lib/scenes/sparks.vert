out vec4 plume;
void main() {
	float id = float(gl_VertexID / 8);
	float seed = float(gl_VertexID % 8) + id * 7.3;
	float age = fract(time * 1.86 + .381 * seed);
	vec3 bird = orbit(id, time - age * .45);
	vec2 drift = vec2(sin(seed * 176.), cos(seed * 39.)) * 39. * age;
	gl_Position = project(bird.xy + drift + vec2(0., 44. * age * age));
	gl_PointSize = (3. + 9. * fract(seed * .837)) * (1. - age * .65);
	float light = (1. - age) * smoothstep(.44, .99, swarm.z);
	plume = vec4(mix(vec3(1.,.25,.04), vec3(1.,.81,.39), 1. - age), .22) * light;
}
