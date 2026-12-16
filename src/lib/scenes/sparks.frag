in vec4 plume;
out vec4 color;
void main() {
	vec2 d = gl_PointCoord - .5;
	float r = dot(d,d);
	color = plume * (.31 * exp(-r * 16.) + 1.8 * exp(-r * 150.));
}
