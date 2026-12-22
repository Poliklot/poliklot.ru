in vec3 tint;
out vec4 color;

void main() {
	vec2 d = gl_PointCoord - .5;
	float r = dot(d, d);
	color = vec4(tint * (.12 * exp(-20. * r) + 1.53 * exp(-238. * r)), 0.);
}
