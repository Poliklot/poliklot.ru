out vec2 uv;
out float light;

void main() {
	const int quad[6] = int[](0, 1, 2, 2, 1, 3);
	int corner = quad[gl_VertexID % 6];
	int cell = gl_VertexID / 6;
	vec2 grid = vec2(cell % 70, cell / 70);
	uv = vec2(196., -196.) + (grid + vec2(corner % 2, corner / 2)) * 24.;
	vec3 pos = fly(uv, 0.);
	gl_Position = project(pos.xy);
	light = pos.z / 460.;
}
