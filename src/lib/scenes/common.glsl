#version 300 es
precision highp float;
precision highp sampler3D;

uniform sampler2D art;
uniform sampler3D field;
uniform float time;
uniform vec2 look;
uniform float density;

// All geometry shares the coordinates of the original 1732 × 908 painting.
const vec2 size = vec2(1732., 908.);
const vec2 origin = vec2(196., 908.);
const vec2 extent = vec2(1536., -908.);
vec2 painting(vec2 pixel) {
	return origin + pixel * vec2(1., -1.) / density;
}
vec4 project(vec2 p) {
	return vec4(2. * (p - origin) / extent - 1., 0., 1.);
}
vec3 paint(vec2 p, float lod) {
	return textureLod(art, p / size, lod).rgb;
}
vec2 noise3(vec3 p) {
	vec3 f = fract(p);
	return textureLod(field, (floor(p) + f*f*(3. - 2.*f) + .5) / 64., 0.).rg * 2. - 1.;
}
mat2 rotation(float angle) {
	float c = cos(angle), s = sin(angle);
	return mat2(c, s, -s, c);
}
