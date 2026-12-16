in vec2 local;
flat in vec4 farWing;
flat in vec4 nearWing;
flat in vec3 glow;
flat in vec3 hue;
out vec4 color;

// Tapered quills share a shoulder. Keeping the contour in local space
// gives the smallest primaries a soft, sub-pixel edge during a turn.
float quill(vec2 a, vec2 b, float root, float end) {
	vec2 v = b - a;
	float t = clamp(dot(local - a, v) / max(.0001, dot(v,v)), 0., 1.);
	return length(local - a - t * v) - mix(root, end, t);
}

float feathers(vec4 wing) {
	vec2 wrist = wing.xy;
	vec2 outer = wing.zw - wrist;
	vec2 elbow = wrist * .46 - vec2(.13,0.);
	float d = quill(vec2(.02,0.), elbow, .109, .17);
	d = min(d, quill(elbow, wrist, .17, .087));
	for (int i = 0; i < 6; i++) {
		float k = float(i) * .2;
		vec2 root = mix(wrist, elbow, .86 * k);
		vec2 tip = root + outer * (1. - .65 * k) - vec2(.24 * k, 0.);
		vec2 arc = mix(root, tip, .47) + vec2(.117, outer.y * .14) * (1. - k);
		d = min(d, quill(root, arc, .11, .049));
		d = min(d, quill(arc, tip, .049, .001));
	}
	return d;
}

void main() {
	float back = feathers(farWing);
	float front = feathers(nearWing);
	float body = quill(vec2(-.53,0.), vec2(.16,0.), .018, .112);
	float beak = quill(vec2(.33,-.03), vec2(.52,-.041), .077, .003);
	body = min(body,quill(vec2(.12,0.),vec2(.36,-.03),.109,.072));
	float tail = quill(vec2(-.29,0.), vec2(-.87,.14), .054, .001);
	tail = min(tail, quill(vec2(-.29,0.), vec2(-.77,-.12), .05, .001));
	tail = min(tail, quill(vec2(-.35,0.), vec2(-.62,0.), .04, .065));
	float d = min(min(back,front), min(body,min(beak,tail)));
	float aa = .79 / glow.z;
	float alpha = 1. - smoothstep(-aa, aa, d);

	// Borrow the same luminous grain as the parent eagle. A warm rim catches
	// the leading edges while the undersides stay translucent and violet.
	vec3 ink = paint(vec2(1227.,202.) + local * 67. + glow.x * 105., .65);
	vec3 tint = hue * (.7 + 1.75 * ink.r);
	float light = .28 + .66 * smoothstep(-.52,.38,local.x);
	float edge = exp(-abs(d) * 38.);
	float spine = exp(-abs(local.y + .03) * 37.) * smoothstep(-.47,.35,local.x);
	vec3 surface = tint * light + mix(hue, vec3(1.), .68) * (edge * light + spine);
	float aura = .48 * exp(-abs(d) * 9.) + .14 * exp(-abs(d) * 3.);
	float shade = .64 + .36 * smoothstep(-aa,aa,min(back,0.) - min(front,body));
	color = vec4(surface * alpha * shade + hue * aura, alpha * .93 + .25 * exp(-abs(d) * 11.) * (1. - alpha)) * glow.y;
}
