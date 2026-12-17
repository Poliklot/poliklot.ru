// A pulse travels down the core and spills into the valley. Keep it in
// painting space so the turning floors pass through the same column of light.
uniform vec2 beam; // shot progress, energy from the drag
vec3 coreLight(vec2 p) {
	float y = p.y - 355.;
	float axis = 1095. + y * (.07 + .105 * look.x);
	float x = abs(p.x - axis);
	float breath = .5 + .5 * sin(time * 2.8 + y * .008);
	float power = .16 + .26 * breath + .65 * beam.y;
	float head = -170. + 1230. * beam.x;
	float burst = exp(-abs(p.y - head) / 78.);
	float wake = smoothstep(-50., 15., head - p.y) * (1. - smoothstep(.62, 1., beam.x));
	float shaft = exp(-x / 39.) + 1.65 * exp(-x / 4.);
	float flare = exp(-x / 145. - abs(p.y - head) / 7.);
	return vec3(.11,.58,.87) * shaft * (power + wake * .61)
		+ vec3(.67,1.,1.) * (burst * (shaft + .4 * exp(-x / 170.)) + .66 * flare);
}
