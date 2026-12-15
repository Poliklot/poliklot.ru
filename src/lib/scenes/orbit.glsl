// Each spark uses the orbit of the bird that shed it a fraction of a second ago.
vec3 orbit(float id, float t) {
	// Four streams turn at different rates. Preserve spacing within each
	// one so the whole flock can never bunch up along the same radius.
	float ring = floor(id / 18.);
	float radius = 69. + 43. * ring + 11. * sin(4. * t + id);
	float angle = id * .349066 + ring * .152 + t * (2.74 - ring * .38) + .083 * sin(id * 8.22 + t);
	float slope = .23 * sin(ring * 4.7 + .57 * t) + .097 * sin(id * 7.3) - .31;
	vec2 path = rotation(slope) * vec2(radius * cos(angle), (.61 + .125 * sin(id * 9.85)) * radius * sin(angle));
	return vec3(swarm.xy + path, sin(angle));
}
