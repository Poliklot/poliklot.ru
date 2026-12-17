in vec2 uv;
in vec2 panel;
in float shine;
flat in int face;
flat in int tier;
out vec4 color;

void main() {
	vec3 glow = coreLight(origin + vec2(gl_FragCoord.x, -gl_FragCoord.y));
	vec3 glass = paint(uv, 0.);
	// The traveller is a separate foreground silhouette. Continue the
	// foundation behind his head so that it cannot drift with the tower.
	if (tier == 4) {
		float cover = smoothstep(0., 9., min(31. - abs(uv.x - 966.), uv.y - 513.));
		glass = mix(glass, paint(vec2(914. + .24 * (uv.x - 966.), uv.y - 6.), 1.5), cover);
	}
	if (face == 0 && tier != 4) {
		vec2 local = panel - .5;
		float r = length(local);
		float angle = atan(local.y, local.x) + time * .62;
		float teeth = smoothstep(.5, .76, cos(angle * 28.));
		float ring = exp(-abs(r - .32) * 167.) * (.42 + .58 * teeth);
		vec3 light = vec3(.045,.39,.61) * (ring + .024 + .63 * exp(-r * 7.));
		color = vec4(glass * .14 + light + glow * (.32 + ring), .24);
		return;
	}
	if (face > 0) {
		float fresnel = .94 + .38 * shine;
		vec2 dist = min(panel, 1. - panel);
		float edge = exp(-dist.y * 78.) + exp(-dist.x * 335.);
		glass *= fresnel;
		glass += glow * (.35 * edge + .44 * glass.b);
		glass += vec3(.045,.29,.45) * edge;
	}
	color = vec4(glass + .42 * glow, 1.);
}
