uniform bool sky;
out vec2 uv;

void main() {
	if (sky) {
		vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.);
		uv = (p * vec2(1., -1.) + 1.) * .5;
		gl_Position = vec4(p, 0., 1.);
		return;
	}
	uv = grid(gl_VertexID, 100, 52);
	uv.y = .21 + .79 * uv.y;
	vec2 p = uv * size;
	vec2 d = p - spine;
	float reach = abs(d.x) / 540.;
	// The leather stays rigid. The air wave only reaches the unbound edges.
	float flex = 1. - smoothstep(285., 544. - 80. * reach, p.y);
	float side = 2. * smoothstep(-90., 90., d.x) - 1.;
	float phase = time * 2.8 - reach * 3.7 + side * .76;
	float wave = sin(phase) + .32 * sin(phase * 2.13 + p.y * .026);
	float air = hand.z * exp(-abs(d.x - hand.x * 620.) * .004);
	float lift = 16. * wave + (18. + 12. * reach) * pulse() + 36. * air;
	p.y -= flex * (lift + 12. * hand.y);
	p.x += flex * (16. * cos(phase) + 46. * hand.x - side * lift * .31);
	gl_Position = project(vec3(p, 0.));
}
