out vec3 tint;
float random(float n) {
	return fract(sin(n * 17.713) * 3128.145);
}

// A curl of hot sparks writes the eagle from beak to wingtip. Break the
// silhouette apart along the same diagonal before the next page lifts.
void imprint(float id, float seed, float flicker) {
	vec2 uv = (vec2(mod(id, 128.), floor((id - 1600.) / 128.)) + vec2(seed, random(id + 35.))) / vec2(128., 100.);
	float a = textureLod(art, uv * vec2(224., 192.) / size, 0.).a;
	if (a < .5) {
		gl_Position = vec4(2., 2., 0., 1.);
		gl_PointSize = 1.;
		return;
	}
	float delay = .24 * uv.x + .17 * random(id + 31.);
	float gather = smoothstep(1.12 + delay, 1.59 + delay, turn.w);
	float scatter = smoothstep(2.07 + delay, 2.51 + delay, turn.w);
	float curl = sin(gather * pi);
	float phase = id * 4.12 + 5. * gather;
	vec2 target = (uv - .5) * vec2(336., 288.) + vec2(6., -356.);
	target += vec2(54. * hand.x, 33. * hand.y + 10. * sin(time * 2.));
	vec2 p = mix(vec2(0., -86.), target, gather);
	p += vec2(153. * sin(phase), 51. * cos(phase)) * (curl + scatter);
	p += scatter * vec2(410. * random(id - 23.), -380. * random(id + 77.));
	float life = smoothstep(.08, .74, gather) * (1. - smoothstep(.03, 1., scatter));
	float glint = exp(-abs(uv.x - (turn.w - 1.8) * 2.4) * 12.);
	tint = mix(amber, gold, flicker) * life * (.38 + .82 * flicker + .78 * glint);
	gl_Position = project(vec3(spine + p, 60. + 140. * curl * sin(id)));
	gl_PointSize = (12. + 8. * flicker + 4. * glint) * density;
}

void main() {
	float id = float(gl_VertexID);
	float seed = random(id);
	float spark = pow(.5 + .5 * sin(id * 17. + time * (2. + seed * 5.)), 6.);
	if (gl_VertexID >= 1600) {
		imprint(id, seed, spark);
		return;
	}
	float lane = mod(id, 5.);
	float side = mod(lane, 2.) < 1. ? -1. : 1.;
	float t = fract(random(id + 10.) + time / (3.3 + .58 * lane));
	float phase = lane * 4.12 + t * 9. - time * .85;
	float spread = pow(random(id + 20.), 3.);
	float width = (9. + 130. * spread) * (.2 + t);
	vec2 p = vec2(side * (155. + 134. * lane) * t, -t * (720. - 67. * lane));
	p += t * vec2(138. * sin(phase), 58. * cos(phase));
	p += vec2(sin(id + time), cos(id * 3.2 - time)) * width;
	p += t * vec2(165. * hand.x, 97. * hand.y);
	p *= 1. + turn.z * .16;
	float size = 5. + 12. * seed + 26. * spark * seed;
	float life = smoothstep(.05, .26, t) * (1. - smoothstep(.62, .99, t));
	life *= smoothstep(0., 90., spine.y + p.y) * (1. - smoothstep(630., 752., abs(p.x)));
	tint = mix(amber, gold, seed) * life * (.22 + spark + .21 * pulse()) * (1. - .4 * spread);
	gl_Position = project(vec3(spine + p, 60. * sin(id + time)));
	gl_PointSize = size * density;
}
