#version 300 es
precision highp float;
uniform float time;
uniform float density;
uniform vec3 hand; // x, y, proximity
uniform vec4 turn; // cycle, direction, gust, imprint cycle
uniform sampler2D art;
const vec2 size = vec2(1536., 1024.);
const vec2 spine = vec2(752., 560.);
const float pi = 3.14159265;
const vec3 amber = vec3(1., .48, .105);
const vec3 gold = vec3(1., .78, .36);

vec2 grid(int id, int cols, int rows) {
	int corner = int[6](0, 1, 2, 2, 1, 3)[id % 6];
	ivec2 cell = ivec2(id / 6 % cols, id / 6 / cols);
	return vec2(cell + ivec2(corner % 2, corner / 2)) / vec2(cols, rows);
}
float pulse() {
	float t = clamp(turn.x / 1.4, 0., 1.);
	return sin(pi * t) + turn.z * .85;
}
float imprintLight() {
	return smoothstep(1.29, 1.87, turn.w) * (1. - smoothstep(2.23, 2.85, turn.w));
}
vec4 project(vec3 p) {
	// The hinge is stationary in book space. Depth increases toward the reader.
	vec2 q = p.xy - spine;
	q *= 1. + p.z / 2600.;
	q.x += p.z * hand.x * .11;
	q.y += p.z * hand.y * .08;
	q.y += q.x * (.012 * sin(time * .82) + .032 * hand.x);
	q.x += 11. * hand.x;
	q.y += 10. * sin(time * 1.53) + 10. * hand.y - 7. * pulse();
	return vec4((q + spine) / size * vec2(2., -2.) + vec2(-1., 1.), -p.z / 800., 1.);
}
