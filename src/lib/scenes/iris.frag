uniform vec2 ignition;
out vec4 color;

vec3 fire(float heat) {
	return vec3(
		smoothstep(-.05, .69, heat),
		smoothstep(.37, 1.18, heat) * .92,
		smoothstep(.91, 1.51, heat)
	);
}

void main() {
	vec2 pixel = origin + vec2(gl_FragCoord.x, -gl_FragCoord.y);
	vec2 lid = pixel - vec2(1011., 351.);
	float edge = length(vec2(lid.x / 467., (lid.y + lid.x * .08) / 354.));
	vec2 gaze = gazeOffset();
	// Relight the painted eyelids and feathers outside the moving iris.
	// Keep the sky repair beneath the displaced cliff intact.
	float border = smoothstep(200.,420.,pixel.x) * (1. - smoothstep(1.05,1.76,edge));
	border *= 1. - (1. - smoothstep(978.,1050.,pixel.x)) * smoothstep(578.,635.,pixel.y);
	vec4 surround = vec4(0.);
	if (edge > .77 || pixel.y > 650.) {
		if (border <= 0. && edge >= 1.) discard;
		vec3 lit = ember(paint(pixel,0.), exposureAt(pixel,gaze));
		surround = vec4(lit,1.) * border;
		if (edge >= 1.) { color = surround; return; }
	}
	float mask = 1. - smoothstep(.78, 1., edge);
	mask *= 1. - smoothstep(654., 702., pixel.y);

	float lock = attention.z;
	vec2 ray = pixel - center - gaze;
	// The pupil contracts radially, keeping the same proportions throughout.
	float pupil = 132. * mix(1., .32, lock);
	float radius = length(ray);
	float altitude = radius - pupil;
	vec2 dir = ray / max(radius, .1);
	vec2 tangent = vec2(-dir.y, dir.x);

	// Follow outward convection in expanding cylindrical shells. A slower,
	// deeper current splits the hot ridges into branches at successively
	// smaller scales. No painted flame or fixed filament under this field.
	// An expanding pressure front pushes the moving filaments outwards.
	float clock = ignition.x;
	float distanceToFront = altitude - ignition.y * 620.;
	float wave = exp(-abs(distanceToFront) * .026) * (1. - ignition.y) * smoothstep(0., .055, ignition.y);
	float h = log(1. + max(altitude - 46. * wave, 0.) * .013);
	const mat3 turn = mat3(.00, .80, .60, -.80, .36, -.48, -.60, -.48, .64);
	vec3 gas = vec3(dir * 6.7, h * 2.45 - clock * .53);
	vec2 roll = noise3(turn * gas * .52 + vec3(0., clock * .13, clock * .15));
	gas.xy += tangent * (roll.x * .78 + h * .29);
	gas.z += roll.y * .27;
	gas = turn * turn * gas;
	vec2 plume = noise3(gas);
	vec3 p = turn * gas * 2.1 + vec3(plume * .54, clock * .38);
	vec2 curl = noise3(p);
	p = turn * p * 2.13 + vec3(curl * .51, .4);
	vec2 spray = noise3(p);
	p = turn * p * 2.08 + vec3(spray * .46, clock * .47);
	vec2 spark = noise3(p);
	vec2 grain = noise3(p * 2.17 + vec3(spark, 1.));
	vec2 branches = plume + .48 * curl + .21 * spray + .11 * spark + .042 * grain;
	float trunk = exp(-14. * abs(branches.x));
	float vein = exp(-10. * abs(branches.y));
	float fibers = exp(-11. * abs(curl.x + .46 * spray.y + .2 * spark.y + .07 * grain.y));
	float filaments = .40 * trunk + .22 * vein + .20 * fibers + .068 * spark.x + .062 * grain.y;

	float rim = abs(altitude);
	float rays = .5 + .5 * noise3(vec3(dir * 129., time)).x;
	float below = max(dir.y, 0.);
	float heat = .44 + below * .47 - h * .205 + roll.x * .11 + plume.y * .092;
	heat += wave * (.19 + .56 * filaments) + lock * .045;
	heat += filaments + .09 * exp(-rim * .026);
	heat += (.46 + rays * .44) * exp(-rim / (.89 + 3. * rays * rays));
	vec3 outside = fire(heat) + vec3(.016,.006,.008);
	vec3 inside = vec3(.008,.002,.003) + fire(.31 * exp(-rim * .048) + .67 * exp(-rim * .74));
	vec3 flame = mix(inside, outside, smoothstep(-1.3, .4, altitude));
	flame += vec3(.45,.61,.8) * exp(-rim * .78);
	flame += lock * vec3(1.,.26,.035) * exp(-rim * .065) * (.44 + .55 * rays);
	// A tiny pair of reflections moves across the cornea more slowly than the pupil.
	vec2 catchlight = ray + vec2(.16,.39) * pupil + gaze * .08;
	flame += lock * vec3(1.,.65,.43) * (exp(-length(catchlight * vec2(.63,1.)) * .2)
		+ .68 * exp(-length(catchlight - vec2(10.,7.)) * .55));
	color = mix(surround, vec4(flame, 1.), mask);
}
