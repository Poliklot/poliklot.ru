in vec4 plume;
out vec4 color;
void main() {
	vec2 d = gl_PointCoord - .5;
	color = plume * exp(-dot(d,d) * 17.);
}
