uniform vec2 belt;
uniform vec2 offset;
uniform bool repair;
out vec4 color;

void main() {
	vec2 pixel = origin + vec2(gl_FragCoord.x, -gl_FragCoord.y);
	vec2 p = repair ? pixel : pixel - offset;
	vec2 local = p - belt;
	bool red = belt.y < 530.;
	vec2 tip = red ? vec2(988.,600.) : (belt.y < 580. ? vec2(1015.,645.) : vec2(991.,687.));
	float run = max(tip.x - p.x, 0.);
	float ridge = tip.y + run * (red ? .142 : .126) - 2. * smoothstep(0.,100.,run);
	float drop = max(0., p.y - tip.y);
	float slope = belt.y > 580. ? .602 : .69;
	float edge = tip.x - drop * slope - 2. * smoothstep(0., 18., drop);
	float rock = min(p.y - ridge, edge - p.x);
	float width = smoothstep(210., 380., p.x);

	if (repair) {
		// Extend the illuminated sky under the displaced silhouette. Project
		// the continuation from the horizon above or the ravine to its right.
		float actor = length((local - vec2(-39., 27.)) / vec2(109., 125.));
		float mask = max(smoothstep(-17., -4., rock), 1. - smoothstep(.71, 1.25, actor));
		if (mask < .001) discard;
		float around = smoothstep(-86., 22., local.x);
		vec2 sky = vec2(p.x, min(p.y, ridge - 19.) - min(46., max(0.,p.y - ridge) * .33));
		vec3 upper = paint(sky, 2.);
		vec3 gap = mix(paint(vec2(belt.x - 136., min(p.y, ridge - 18.)), 4.),
			paint(vec2(tip.x + 29., min(p.y, tip.y + 14.)), 4.), around);
		if (belt.y > 580.) {
			// A continuation of the violet mist behind the traveller.
			float fog = noise3(vec3(p * .021, time * .16)).r + .4 * noise3(vec3(p * .064, time * .23)).g;
			gap = mix(vec3(.32,.048,.5), vec3(.99,.52,1.), smoothstep(496.,704.,p.y + fog * 32.));
		}
		upper = mix(upper, gap, smoothstep(-171., -116., local.x));
		vec3 below = paint(vec2(edge + 30. + max(0., edge - p.x) * .6, p.y), 2.);
		vec3 fill = mix(upper, below, smoothstep(-3., 59., p.y - tip.y));
		fill *= 1. + noise3(vec3(p * .032, 2.)).r * .064;
		color = vec4(fill,1.) * (mask * width);
		return;
	}

	// The rock, boots and body move as one. The moving cloth covers the
	// original trailing hem, so only retain the vertical silhouette here.
	float ground = smoothstep(-.8, .8, rock);
	bool body = local.y >= -52. && local.y <= 99. && local.x <= 24. && local.x >= (local.y > 17. ? -17. : -24.);
	if (!body && ground <= 0.) discard;
	vec3 ink = paint(vec2(p.x, min(p.y,906.)), 0.);
	float actor = body ? 1. - smoothstep(.16, .69, max(ink.r, ink.b)) : 0.;
	color = vec4(ink, 1.) * (max(actor, ground) * width);
}
