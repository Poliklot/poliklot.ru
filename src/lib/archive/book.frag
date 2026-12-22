uniform bool sky;
in vec2 uv;
out vec4 color;

vec3 shafts(vec2 d) {
	float r = length(d);
	float a = atan(d.x, max(.1, -d.y)) - .18 * hand.x;
	float t = time * .87;
	float rays = .5 + .5 * sin(29. * a + 1.6 * sin(t + a * 16.));
	float fine = .5 + .5 * sin(76. * a - 2. * cos(19. * a - t));
	float flare = .5 + .5 * cos(7. * a + t);
	float light = .12 + .14 * flare + .18 * rays * rays + .12 * pow(fine, 6.) + .037 * sin(a * 131. + t);
	float cone = exp(-1.6 * abs(a)) + .22;
	float power = (.78 + .62 * pulse() + .2 * hand.z) * smoothstep(0., 180., -d.y);
	return amber * power * cone * light * (1. - smoothstep(160., 735., r))
		+ mix(amber, gold, .32) * (1.74 + .5 * pulse()) * exp(-r / 135.);
}

void main() {
	vec2 p = uv * size;
	vec2 d = p - spine;
	if (sky) {
		color = vec4(shafts(d) * smoothstep(0., 90., p.y), 1.);
		return;
	}
	vec4 leather = texture(art, uv);
	float side = abs(d.x);
	float paper = 1. - smoothstep(548. - side * .11, 583. - side * .11, p.y);
	// A wave of light runs out from the hinge. Only reflective tooling
	// catches the narrow highlight, leaving the black leather in shadow.
	float radius = length(vec2(d.x, d.y * 1.2));
	float wave = (radius - 820. * turn.x) / 78.;
	float band = exp(-wave * wave) * smoothstep(0., .14, turn.x);
	vec2 fromHand = p - (.5 + .5 * hand.xy) * size;
	float lamp = hand.z * exp(-length(fromHand) / 164.);
	float tilt = dot(d, vec2(.007, .012)) - time * 1.8;
	float glint = pow(.5 + .5 * cos(tilt), 9.);
	vec3 gilt = leather.rgb * vec3(1., 1.23, 1.46) * (1. - leather.rgb * .84);
	leather.rgb *= .86 + .1 * sin(tilt * .74) + paper * (.045 + .075 * pulse());
	leather.rgb += gilt * (.48 * glint + 1.13 * band + 1.88 * lamp + .31 * turn.z) * (1. - .76 * paper);
	float rim = exp(-length(d * vec2(.85, 1.2)) / 96.);
	leather.rgb += amber * rim * (.18 + .19 * pulse()) * leather.a;
	color = leather;
}
