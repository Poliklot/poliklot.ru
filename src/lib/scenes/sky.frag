out vec4 color;

void main() {
	vec2 p = origin + vec2(gl_FragCoord.x, -gl_FragCoord.y);
	float side = abs(p.x - 1132.) / (p.x < 1132. ? 468. : 314.);
	float top = mix(3., 150., side);
	float bottom = mix(595., 541., side);
	float outline = min(min(p.x - 663., 1446. - p.x), min(p.y - top, bottom - p.y));
	if (outline < -32.) discard;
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
	color = vec4(sky * mask, mask);
}
