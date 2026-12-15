in vec2 uv;
in float light;
out vec4 color;

void main() {
	vec2 p = vec2(1731. - abs(1731. - uv.x), abs(uv.y));
	if (uv.y < 0.) p.x += uv.y * (uv.x < 860. ? -2. : 1.65);
	float mask = plumage(uv);
	if (mask < .001) discard;
	// Resolve the beak and eye sharply. The distant flock lights the wing
	// surfaces, while the near ranks are individual flying silhouettes.
	float head = 1. - smoothstep(77., 185., length((uv - vec2(717., 294.)) * vec2(.84, 1.23)));
	vec3 feathers = paint(p, 0.);
	vec3 aura = paint(p, 3.);
	float volume = smoothstep(.024, .17, aura.r);
	float shimmer = noise3(vec3(uv * .013, time * .83)).y;
	vec3 lit = feathers * (.95 + light * .19 + .18 * shimmer);
	lit += .065 * aura * (1. - head);
	color = vec4(lit, 1.) * (mask * volume * (1. - .76 * swarm.z));
}
