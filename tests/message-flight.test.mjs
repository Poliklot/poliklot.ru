import assert from 'node:assert/strict';
import test from 'node:test';
import {faces, projectPlane} from '../src/lib/messageFlight.ts';

function signedArea(points, [a, b, c]) {
	const [x, y] = points[a];
	return (points[b][0] - x) * (points[c][1] - y) - (points[c][0] - x) * (points[b][1] - y);
}

test('the nose follows the pointer, banking into the turn', () => {
	const left = projectPlane(-1, -1, 0);
	const right = projectPlane(1, 1, 0);
	assert.ok(left.points[0][0] < right.points[0][0] && left.points[0][1] < right.points[0][1]);
	assert.ok(left.bank < 0 && right.bank > 0);
});

test('all folds stay on screen and retain their winding across the steering range', () => {
	const start = projectPlane(0, 0, 0).points;
	for (const thrust of [0, 0.5, 1]) {
		for (let i = -48; i <= 48; i++) {
			for (let j = -48; j <= 48; j++) {
				const {points} = projectPlane(i / 48, j / 48, thrust);
				for (const [x, y] of points) assert.ok(x > 0 && x < 1536 && y > 0 && y < 1024);
				for (const face of faces) assert.ok(signedArea(points, face) * signedArea(start, face) > 0);
			}
		}
	}
});
