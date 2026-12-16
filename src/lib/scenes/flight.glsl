// Jaw opening, sustained pressure and the flash on arrival.
uniform vec3 swarm;
const vec2 hinge = vec2(742.,302.);
const vec2 throat = vec2(714.,321.);

// Body, shoulders and two articulated wings share a flight space. Span runs
// into the screen for the far wing and towards the viewer for the near one.
vec3 fly(vec2 point) {
	float phase = time * 1.57 + .21 * sin(time * .92);
	vec2 joint = point.x < 883. ? vec2(825., 246.) : vec2(970., 312.);
	float side = point.x < 883. ? -1. : 1.;
	vec2 local = point - joint;
	float span = local.x * side;
	float upper = side < 0. ? 222. + span * .32 : 323. + span * .51;
	float wing = 1. - smoothstep(upper - 67., upper + 70., point.y);
	// The skull and both halves of the bill move as a single joint.
	wing *= smoothstep(105., 164., length(point - hinge));
	float stroke = phase - clamp(local.y * .0014, -.1, .32);
	float shoulder = (.154 * sin(stroke) - .073) * wing;
	float wrist = .19 * sin(stroke - 1.26) * wing;

	// Two hinges in the plane of the stroke. Project back through the
	// same foreshortening as the resting pose, with a delayed wrist.
	vec2 bone = vec2(max(span, 0.) * 1.23, local.y);
	vec2 rest = bone;
	vec2 elbow = vec2(286., -87.);
	bone = mix(bone, elbow + rotation(wrist) * (bone - elbow), smoothstep(246., 431., rest.x));
	bone = rotation(shoulder * smoothstep(0., 155., span)) * bone;
	vec2 travel = bone - rest;
	vec3 pos = vec3(point, 0.);
	pos += vec3(travel.x * side * .813, travel.y, (bone.x * .58) * side * wing);
	// The body rides the upstroke. The spread tail steadies the pitch.
	float tail = smoothstep(385., 670., point.y) * smoothstep(900., 1220., point.x);
	pos.y += tail * sin(phase - 1.93) * 32.;
	pos.x += tail * cos(phase - 1.21) * 16.;
	vec2 chest = vec2(920., 313.);
	pos.xy = chest + rotation(.022 * sin(phase - .68)) * (pos.xy - chest);
	pos.xy += vec2(11. * sin(time * .81), 16. * cos(phase - .56));
	pos.xy += (look * .065 + vec2(.015, .048) * sin(phase - .32)) * pos.z;
	return pos;
}

// Feather roots and sky use the same material in both the light volume
// and the individual birds. No ground or traveller in the flight volume.
float plumage(vec2 uv) {
	float base = 667. - abs(uv.x - 1070.) * .29;
	float figure = smoothstep(526., 564., uv.y) * (1. - smoothstep(27., 117., abs(uv.x - 943.)));
	return (1. - smoothstep(base - 119., base, uv.y)) * smoothstep(188., 270., uv.x) * (1. - figure);
}
