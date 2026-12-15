// The three visible vertical edges of the city at rest. Each storey is a
// separate solid with two facades and a mirrored glass underside.
const vec3 levels[6] = vec3[](
	vec3(150., 3., 150.), vec3(231., 145., 242.), vec3(307., 244., 320.),
	vec3(389., 355., 396.), vec3(470., 435., 472.), vec3(541., 509., 541.)
);
const vec2 corners[4] = vec2[](vec2(-391., -55.), vec2(77., 367.), vec2(390., 55.), vec2(-77., -367.));
const int quad[6] = int[](0, 1, 2, 2, 1, 3);

out vec2 uv;
out vec2 panel;
out float shine;
flat out int face;
flat out int tier;

void main() {
	// Draw from the bottom up, the two fronts after their own underside.
	int i = 4 - gl_InstanceID;
	tier = i;
	float level = float(i);
	face = gl_VertexID / 6;
	int vertex = quad[gl_VertexID % 6];
	int column = face == 0 ? int[4](0, 1, 3, 2)[vertex] : face - 1 + vertex % 2;
	bool lower = vertex > 1;
	vec2 corner = corners[column];
	vec3 base = levels[i + 1];
	vec3 roof = levels[i];
	float y;
	if (face == 0) {
		y = column == 3 ? 2. * base.x - base.y : base[column];
		// In the original view the bottom facet projects beyond the front edge.
		if (i == 4 && column == 3) y = 593.;
	} else {
		y = lower ? base[column] : roof[column];
	}
	uv = vec2(1055. + corner.x, y);
	if (face == 0 && column == 3) uv.x = 1118.;
	panel = vec2(vertex % 2, vertex / 2);

	float sway = sin(time * .82 + level * .94);
	float span = .5 - .5 * cos(time * 1.03);
	float yaw = .074 * sin(time * .62) + .11 * span * sway + look.x * .075;
	vec2 pos = rotation(yaw) * corner;
	// The underside meets both facades at the same projected corner.
	float x = face == 0 && column == 3 ? 1118. : 1055. + corner.x;
	float lift = 11. * sin(time * 1.34 - level * .36) + (level - 1.8) * (span * 13. + 2.);
	if (face == 0 && column == 3 && i == 4) pos = corner + .22 * (pos - corner);
	float perspective = 1800. / (1800. + corner.y - pos.y);
	vec2 screen = vec2(x + pos.x - corner.x, y + lift);
	screen = vec2(1055., 327.) + (screen - vec2(1055., 327.)) * perspective;
	screen.y += (pos.y - corner.y) * (.17 + look.y * .05);
	gl_Position = project(screen);
	shine = yaw * (face == 1 ? -1. : 1.) + .08 * sin(time + level);
}
