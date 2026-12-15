out vec4 plume;

// Two hinged triangles per wing: shoulder, wrist, pointed primary, tail.
const int order[6] = int[](0, 1, 3, 3, 1, 2);
void main() {
	bool agent = gl_VertexID < 72 * 30;
	int vertex = agent ? gl_VertexID % 30 : gl_VertexID % 12;
	float id = float(agent ? gl_VertexID / 30 : 72 + (gl_VertexID - 72 * 30) / 12);
	vec3 seed = fract(vec3(id) * vec3(.1031, .1030, .0973));
	seed += dot(seed, seed.yzx + 33.33);
	seed = fract((seed.xxy + seed.yxx) * seed.zyx);
	vec2 uv = vec2(226., -168.) + seed.xy * vec2(1550., 812.);
	if (agent) uv = vec2(772. + seed.x * 666., 55. + seed.y * 249.);
	float span = smoothstep(.18, .99, seed.z);
	float flight = id * 1.37 + time * (.79 + span * .72);
	vec2 stream = vec2(-cos(flight), sin(flight * 1.36 + seed.x * 17.));
	uv += stream * (4. + 25. * span);
	float face = smoothstep(61., 124., length(uv - vec2(716., 291.)));
	vec3 ink = paint(vec2(1731. - abs(1731. - uv.x), abs(uv.y)), 1.4);
	float opacity = plumage(uv) * face * smoothstep(.036, .2, ink.r);
	float recall = agent ? smoothstep(seed.z * .26, .8 + seed.z * .2, swarm.z) : 0.;
	if (opacity + recall < .01) {
		gl_Position = vec4(2.,2.,0.,1.);
		return;
	}
	vec3 pos = fly(uv, 38. + 104. * span);
	vec3 target = vec3(0.);
	vec2 direction = vec2(cos(.58 + .56 * stream.x), sin(.58 + .56 * stream.x));
	if (agent) {
		target = orbit(id, time);
		pos.xy = mix(pos.xy, target.xy, recall);
		vec2 trail = target.xy - pos.xy;
		pos.xy += vec2(-trail.y, trail.x) * (.44 * recall);
		direction = mix(direction, normalize(orbit(id, time + .025).xy - target.xy), recall);
	}
	float side = vertex < (agent ? 15 : 6) ? -1. : 1.;
	float beat = time * (5.2 + 2.3 * seed.z) + id * 8.19;
	float elbow = .78 * sin(beat);
	float outer = elbow + .74 * sin(beat - 1.18);
	vec2 wing = .51 * vec2(cos(elbow), sin(elbow));
	vec2 tip = wing + .66 * vec2(cos(outer), sin(outer));
	int part = vertex % (agent ? 15 : 6);
	int corner = order[part % 6];
	vec3 v = vec3(0.);
	if (corner == 0) v.x = -.13;
	if (corner == 1) v = vec3(-.25, wing.y, wing.x * side);
	if (corner == 2) v = vec3(.24, tip.y, tip.x * side);
	if (corner == 3) v = vec3(.18, .24 * wing.y, .18 * side);
	if (agent) {
		// Narrow swept primaries, breast and a forked tail on the near birds.
		if (corner == 1) v.x = .25;
		if (corner == 2) v.x = -.49;
		if (corner == 3) v = vec3(.13, 0., 0.);
		if (part >= 6) {
			vec2 profile[9] = vec2[](vec2(.62,0.), vec2(.15,.12), vec2(-.49,0.),
				vec2(-.18,0.), vec2(-.42,0.), vec2(-.72,.24),
				vec2(-.25,0.), vec2(.2,.37), vec2(-.36,.62));
			vec2 node = profile[part - 6];
			v = vec3(node.x, node.y * wing.y, node.y * side);
		}
	}
	vec2 silhouette = rotation(atan(direction.y,direction.x)) * vec2(v.x + .29 * v.y, .49 * v.y + .95 * v.z);
	gl_Position = project(pos.xy + silhouette * mix(2.8 + 7.8 * span, 11. + 5. * target.z + 4. * span, recall));
	float flash = .5 + .5 * sin(flight * 2.3);
	vec3 tint = mix(ink * .9, vec3(1.,.36,.8) + ink * .92, flash);
	plume = vec4(tint, 1.) * opacity * (.31 + .57 * flash) * (1. - .82 * swarm.z);
	vec3 hot = mix(vec3(.88,.16,1.), vec3(1.,.89,.74), flash * .7 + .24 * target.z);
	if (corner == 2) hot = vec3(1.,.93,.84);
	plume = mix(plume, vec4(hot,1.), recall);
}
