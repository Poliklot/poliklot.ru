in vec2 uv;
in vec3 position;
in float light;
out vec4 color;

void main() {
	vec3 n = normalize(cross(dFdx(position), dFdy(position)));
	vec3 lamp = vec3(spine + hand.xy * 133., 54.);
	vec3 toLight = lamp - position;
	float diffuse = abs(dot(n, normalize(toLight)));
	float spec = pow(abs(dot(n, normalize(vec3(.18, -.56, .8)))), 8.);
	// Sample the crinkled vellum inside the raised left leaf of the painting.
	vec2 texel = mix(vec2(433., 259.), vec2(564., 304.), uv.x);
	texel += uv.y * vec2(36., 52.);
	vec3 grain = texture(art, texel / size).rgb;
	vec3 fiber = texture(art, (texel + vec2(5., -4.)) / size).rgb;
	vec3 vellum = mix(vec3(.57, .29, .1), vec3(.99, .81, .59), diffuse);
	float fire = exp(-length(toLight) / 154.);
	vec3 page = vellum * (.64 + .47 * grain.g + .29 * spec + .38 * (grain - fiber));
	page += amber * fire * (1.42 + .48 * pulse());

	// Thin gold leaf catches the light along the uneven cut edges.
	vec2 edge = min(uv, 1. - uv) * vec2(1., .48);
	float rim = min(edge.x, edge.y);
	float line = exp(-rim * 121.);
	float glint = pow(.5 + .5 * cos(uv.x * 17. + uv.y * 6. - time * 4.), 6.);
	page += (amber + gold * glint) * line * (1.5 + spec);
	page += amber * exp(-abs(rim - .024) * 272.) * (.36 + .54 * glint);
	color = vec4(page * light, 1.);
}
