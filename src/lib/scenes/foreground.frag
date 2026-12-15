uniform vec2 belt;
out vec4 color;

void main() {
	vec2 pixel = origin + vec2(gl_FragCoord.x, -gl_FragCoord.y);
	vec2 local = pixel - belt;
	vec3 ink = paint(pixel, 0.);
	float key = max(ink.r, ink.b);
	float alpha = 1. - smoothstep(.16, .69, key);
	// Exclude the old hem but retain the hand and both legs in front of the light.
	if (local.y < -52. || local.y > 99. || local.x > 24. || local.x < (local.y > 17. ? -17. : -24.)) discard;
	color = vec4(ink * alpha, alpha);
}
