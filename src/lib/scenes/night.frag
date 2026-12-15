out vec4 color;

void main() {
	vec2 p = origin + vec2(gl_FragCoord.x, -gl_FragCoord.y);
	float horizon = 652. - abs(p.x - 1030.) * .28;
	float mask = (1. - smoothstep(horizon - 84., horizon + 28., p.y)) * smoothstep(200., 260., p.x);
	vec3 sky = vec3(.022, .013, .043);
	float mist = noise3(vec3(p * .006, time * .16)).x;
	sky += vec3(.37, .045, .56) * exp((p.y - horizon) * .009) * (.93 + mist * .26);
	color = vec4(sky * mask, mask);
}
