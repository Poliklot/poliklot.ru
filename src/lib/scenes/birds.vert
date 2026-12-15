out vec4 plume;

// Two hinged triangles per wing: shoulder, wrist, pointed primary, tail.
const int order[6] = int[](0, 1, 3, 3, 1, 2);
void main() {
	float id = float(gl_VertexID / 12);
	vec3 seed = fract(vec3(id) * vec3(.1031, .1030, .0973));
	seed += dot(seed, seed.yzx + 33.33);
	seed = fract((seed.xxy + seed.yxx) * seed.zyx);
	vec2 uv = vec2(226., -168.) + seed.xy * vec2(1550., 812.);
	float span = smoothstep(.18, .99, seed.z);
	float flight = id * 1.37 + time * (.79 + span * .72);
	vec2 stream = vec2(-cos(flight), sin(flight * 1.36 + seed.x * 17.));
	uv += stream * (4. + 25. * span);
	float face = smoothstep(61., 124., length(uv - vec2(716., 291.)));
	vec3 ink = paint(vec2(1731. - abs(1731. - uv.x), abs(uv.y)), 1.4);
	float opacity = plumage(uv) * face * smoothstep(.036, .2, ink.r);
	if (opacity < .01) {
		gl_Position = vec4(2.,2.,0.,1.);
		return;
	}
	vec3 pos = fly(uv, 38. + 104. * span);
	float side = gl_VertexID % 12 < 6 ? -1. : 1.;
	float beat = time * (5.2 + 2.3 * seed.z) + id * 8.19;
	float elbow = .78 * sin(beat);
	float outer = elbow + .74 * sin(beat - 1.18);
	vec2 wing = .51 * vec2(cos(elbow), sin(elbow));
	vec2 tip = wing + .66 * vec2(cos(outer), sin(outer));
	int corner = order[gl_VertexID % 6];
	vec3 v = vec3(0.);
	if (corner == 0) v.x = -.13;
	if (corner == 1) v = vec3(-.25, wing.y, wing.x * side);
	if (corner == 2) v = vec3(.24, tip.y, tip.x * side);
	if (corner == 3) v = vec3(.18, .24 * wing.y, .18 * side);
	vec2 silhouette = rotation(.58 + .56 * stream.x) * vec2(v.x + .35 * v.y, .68 * v.y + .88 * v.z);
	gl_Position = project(pos.xy + silhouette * (2.8 + 7.8 * span));
	float flash = .5 + .5 * sin(flight * 2.3);
	vec3 tint = mix(ink * .9, vec3(1.,.36,.8) + ink * .92, flash);
	plume = vec4(tint, 1.) * opacity * (.31 + .57 * flash);
}
