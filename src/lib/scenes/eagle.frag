in vec2 uv;
in float light;
out vec4 color;

// Curve of the closed bill in the original painting, from hinge to tip.
float seam(vec2 p) {
	float x = hinge.x - p.x;
	return p.y - hinge.y - .318 * x - .0021 * x * x - 4. * smoothstep(42., 65., x);
}

vec3 beak(vec2 p, float opening) {
	vec2 q = p - hinge;
	float turn = opening * (1. - smoothstep(102., 181., length(q)));
	vec2 upper = hinge + rotation(-.47 * turn) * q;
	vec2 lower = hinge + rotation(.49 * turn) * q;
	// Continue the rotation into the cheek without a cut behind the hinge.
	if (q.x >= 0.) {
		float spread = 1. + .85 * q.x;
		return paint(mix(lower, upper, smoothstep(-spread, spread, -q.y)), 0.);
	}

	float curl = max(upper.y - 349., 0.);
	float hook = 28. * (1. - smoothstep(661., 667., upper.x - .009 * curl * curl));
	float top = seam(upper) - hook;
	float bottom = seam(lower);
	// Continue the sky behind the tips. Only the base of the bill has
	// a dark interior, with reflected light on both inner edges.
	vec3 sky = paint(p + vec2(-46., 64.), 1.1);
	float depth = 1. - smoothstep(29., 69., length(q));
	vec3 cavity = mix(sky, vec3(.12,.014,.078), depth);
	float glow = length((p - throat) * vec2(.72, 1.));
	cavity += vec3(1.,.33,.14) * exp(-.085 * glow) * (.54 + swarm.z);
	float rim = min(abs(top), abs(bottom));
	float lip = smoothstep(657., 676., top < -bottom ? upper.x : lower.x);
	cavity += vec3(1.,.36,.21) * (exp(-rim * .57) + .28 * exp(-rim * .096)) * lip;
	float end = 2. + smoothstep(2.,21.,bottom) * 32.;
	float mandible = smoothstep(666. - end, 666. + end, lower.x) * smoothstep(-.72,.72,bottom);
	vec3 jaw = mix(cavity, paint(lower, 0.), mandible);
	return mix(jaw, paint(upper, 0.), 1. - smoothstep(-.72,.72,top));
}

void main() {
	vec2 p = vec2(1731. - abs(1731. - uv.x), abs(uv.y));
	if (uv.y < 0.) p.x += uv.y * (uv.x < 860. ? -2. : 1.65);
	float mask = plumage(uv);
	if (mask < .001) discard;
	vec3 feathers = paint(p, 0.);
	vec3 aura = paint(p, 3.);
	float volume = smoothstep(.024, .17, aura.r);
	float head = 1. - smoothstep(94., 182., length(uv - hinge));
	if (head > 0. && swarm.x > 0.) {
		float opening = swarm.x * (.89 + .11 * swarm.y);
		vec2 eye = hinge + rotation(.47 * opening) * (vec2(732.,285.) - hinge);
		vec3 face = beak(uv, opening);
		face += vec3(1.,.47,.15) * exp(-.068 * length(uv - eye)) * swarm.x;
		feathers = mix(feathers, face, smoothstep(0.,.1,head) * smoothstep(0.,.11,swarm.x));
		volume = mix(volume, 1., head * swarm.x);
	}
	float shimmer = noise3(vec3(uv * .013, time * .83)).y;
	vec3 lit = feathers * (.95 + light * .19 + .18 * shimmer);
	lit *= 1. - (.115 + .045 * swarm.y) * swarm.x * (1. - head);
	lit += .065 * aura * (1. - head);
	color = vec4(lit, 1.) * (mask * volume);
}
