out vec2 local;
flat out vec4 farWing;
flat out vec4 nearWing;
flat out vec3 glow;
flat out vec3 hue;

// Orthographic projection of a hinged wing. Roll exposes the underside
// of one wing while foreshortening the other as the bird banks.
vec2 bone(float side, float pitch, float bank) {
	vec2 span = rotation(bank) * vec2(side * cos(pitch), sin(pitch));
	return vec2(-.37 * span.y, span.x);
}

vec4 wing(float side, float beat, float bank, float effort) {
	float arm = .24 + .86 * sin(beat) * effort;
	float wrist = .06 + 1.05 * sin(beat - 1.05) * effort;
	vec2 joint = vec2(.18, 0.) + .52 * bone(side, arm, bank);
	vec2 tip = joint + vec2(-.62 + .15 * sin(beat - .8) * effort, 0.) + .67 * bone(side, wrist, bank);
	return vec4(joint, tip);
}

void main() {
	float t = progress[gl_InstanceID];
	vec3 seed = variety();
	if (t <= 0. || t >= 1.) {
		gl_Position = vec4(2.,2.,0.,1.);
		return;
	}
	vec2 center = course(seed, t);
	vec2 direction = course(seed, t + .005) - course(seed, t - .005);
	float yaw = atan(direction.y, direction.x);
	float depth = sin(3.141593 * t);
	float scale = 6. + (15. + seed.z * seed.z * 47.) * pow(depth, .82) * (1. - .56 * smoothstep(.5,.8,t));
	hue = plumageColor();
	float beat = time * (6.2 - seed.z * 2.5) + t * 9. + seed.x * 6.28;
	float effort = 1. - .74 * smoothstep(.44, .98, depth * cos(beat * .39));
	float bank = (seed.x < .47 ? -1. : 1.) * (.87 + .53 * sin(5.5 * t + seed.x * 2.4));
	farWing = wing(-1., beat, bank, effort);
	nearWing = wing(1., beat, bank, effort);
	glow = vec3(seed.z, smoothstep(0., .028, t) * (1. - smoothstep(.972, 1., t)), scale);
	const int quad[6] = int[](0, 1, 2, 2, 1, 3);
	int corner = quad[gl_VertexID];
	local = vec2(corner % 2, corner / 2) * 3. - 1.5;
	gl_Position = project(center + rotation(yaw) * (local * scale));
}
