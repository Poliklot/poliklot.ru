// The painting provides two glass facades and the lit underside of each floor.
// Rotate a complete footprint, then draw the two faces towards the viewer.
const vec3 levels[6] = vec3[](
	vec3(150., 3., 150.), vec3(231., 145., 242.), vec3(307., 244., 320.),
	vec3(389., 355., 396.), vec3(470., 435., 472.), vec3(541., 509., 541.)
);
const vec2 corners[4] = vec2[](vec2(-391., -55.), vec2(77., 367.), vec2(390., 55.), vec2(-77., -367.));
const int quad[6] = int[](0, 1, 2, 2, 1, 3);

uniform vec4 spin;
out vec2 uv;
out vec2 panel;
out float shine;
flat out int face;
flat out int tier;

void main() {
	int i = 4 - gl_InstanceID;
	tier = i;
	float level = float(i);
	face = gl_VertexID / 6;
	int vertex = quad[gl_VertexID % 6];
	// Each physical side keeps its own UVs as it comes back into view.
	int column = face == 0 ? int[4](0, 1, 3, 2)[vertex] : (face - 1) % 2 + vertex % 2;
	vec3 base = levels[i + 1];
	vec3 roof = levels[i];
	float y;
	if (face == 0 && column == 3) y = i == 4 ? 593. : 2. * base.x - base.y;
	else y = face == 0 || vertex > 1 ? base[column] : roof[column];
	uv = vec2(column == 3 ? 1118. : 1055. + corners[column].x, y);
	panel = vec2(vertex % 2, vertex / 2);

	float span = .5 - .5 * cos(time * 1.03);
	float grip = exp(-.83 * abs(level - spin.w));
	float yaw = spin.x - spin.y * .57 * grip + .075 * sin(time * .62)
		+ .105 * span * sin(time * .82 + level * .94) + look.x * .16;
	mat2 turn = rotation(yaw);
	int index = column;
	if (face != 0) {
		vec2 from = turn * corners[face - 1];
		vec2 to = turn * corners[face % 4];
		if (from.x >= to.x) {
			gl_Position = vec4(2.,2.,0.,1.);
			return;
		}
		index = (face - 1 + vertex % 2) % 4;
	}
	vec2 pos = turn * corners[index];
	vec3 edge = face == 0 || vertex > 1 ? base : roof;
	float depth = (pos.y + 55.) / 422.;
	float height = mix(edge.x, edge.y, depth);
	if (i == 4 && (face == 0 || vertex > 1)) height += 28. * max(0., -depth);
	float lift = 10. * sin(time * 1.34 - level * .36) + (level - 1.8) * (span * 11. + 2.);
	lift += spin.z * (.25 + .75 * grip) + abs(spin.y) * (level - 2.) * 15.;
	vec2 screen = vec2(1055. + pos.x + 82. * grip * spin.y, height + lift + pos.y * .049 * look.y);
	gl_Position = project(screen);
	shine = (pos.y / 400. + .18 * sin(time + level)) * .48 + abs(spin.y) * grip;
}
