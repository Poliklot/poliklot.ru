out vec4 color;

void main() {
	vec2 p = origin + vec2(gl_FragCoord.x, -gl_FragCoord.y);
	float side = abs(p.x - 1132.) / (p.x < 1132. ? 468. : 314.);
	float top = mix(3., 150., side);
	float bottom = mix(595., 541., side);
	float outline = min(min(p.x - 663., 1446. - p.x), min(p.y - top, bottom - p.y));
	float spill = smoothstep(1030., 1080., p.x) * (1. - smoothstep(1190., 1350., p.x))
			* (1. - smoothstep(630., 805., p.y));
	if (outline < -32.) {
		// Follow the lit banks of cloud. Leave the cliff, traveller and
		// repaired background untouched, even at maximum parallax.
		vec2 right = (p - vec2(1590., 310.)) / vec2(215., 340.);
		vec2 left = (p - vec2(518., 507.)) / vec2(194., 157.);
		vec2 low = (p - vec2(1240., 694.)) / vec2(225., 166.);
		float radius = min(dot(right,right), min(dot(left,left), dot(low,low)));
		if (radius >= 1.) discard;
		float mask = (1. - smoothstep(.45, 1., radius)) * smoothstep(32., 65., -outline);
		mask *= smoothstep(0., 52., 1732. - p.x);
		vec3 base = paint(p, 0.);
		mask *= smoothstep(.07, .38, base.b - base.r * .6);
		vec2 wind = p.x < 800. ? vec2(36., 19.) : vec2(-39., 29.);
		vec2 eddy = noise3(vec3((p - time * wind * .53) * .014, time * .24));
		// Crossfade two advected samples so the flow can run indefinitely.
		float t = fract(time * .31 + eddy.y * .09);
		vec2 drift = wind + eddy * 27.;
		vec2 uv = p + eddy * 9.;
		vec3 a = paint(uv - drift * (t - .5), 0.);
		vec3 b = paint(uv - drift * (fract(t + .5) - .5), 0.);
		vec3 fog = mix(a, b, abs(t * 2. - 1.));
		float flash = exp(-abs(beam.x - .72) * 9.);
		fog *= 1. + .17 * eddy.x + .46 * flash + .14 * beam.y;
		color = vec4(mix(base, fog, mask) + coreLight(p), 1.) * max(mask, spill);
		return;
	}
	// Continue the sky behind the dismantled levels.
	float mask = smoothstep(-32., -3., outline);
	vec3 fog = vec3(p * .009, time * .15);
	fog.x += time * .13;
	float clouds = noise3(fog).x + .42 * noise3(fog * 2.8).y + .21 * noise3(fog * 6.7).x;
	float light = pow(max(0., p.y / 605.), 2.7) * (1. + clouds * .23);
	float axis = abs(p.x - 1095.);
	float shaft = exp(-axis / 38.) + .54 * exp(-axis / 5.);
	float source = exp(-length((p - vec2(1095., 355.)) * vec2(.68, 1.)) / 44.);
	vec3 sky = vec3(.002,.061,.099) + vec3(.016,.54,.73) * light + vec3(.09,.48,.66) * shaft;
	sky += vec3(.89, 1.19, 1.21) * source;
	color = vec4(mix(paint(p, 0.), sky, mask) + coreLight(p), 1.) * max(mask, spill);
}
