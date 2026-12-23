import test from 'node:test';
import assert from 'node:assert/strict';
import {myTrackerKeys, parseMyTracker} from '../src/lib/mytracker-access.ts';

test('MyTracker uses a full mailbox, with or without an account name', () => {
	const email = 'Team+analytics@vk.com';
	const input = new URLSearchParams({email: ' ' + email + ' ', domain: 'other.example', token: 'private'});
	const {params, errors} = parseMyTracker(input);
	assert.equal(errors.size, 0);
	assert.deepEqual([...params], [['email', email]]);
	const account = 'Студия «А & Б»';
	input.set('account', account);
	const link = parseMyTracker(input).params;
	assert.deepEqual([...link.keys()], myTrackerKeys);
	assert.deepEqual([...parseMyTracker(new URLSearchParams(link.toString())).params], [['email', email], ['account', account]]);
});

test('one valid invitation address is required and ambiguous links are rejected', () => {
	for (const email of ['', 'login', 'a@local', 'x@y@z.ru', 'a..b@host.ru', 'x@-test.ru', 'a@vk.com, b@vk.com',
		'a@vk.com\nb@vk.com', 'x'.repeat(65) + '@host.ru', '<script>@host.ru']) {
		const {params, errors} = parseMyTracker(new URLSearchParams({email}));
		assert.ok(errors.has('email'));
		assert.ok(!params.has('email'));
	}
	const repeated = new URLSearchParams('email=a%40vk.com&email=b%40vk.com');
	assert.ok(parseMyTracker(repeated).errors.has('email'));
	for (const account of ['<script>', 'x'.repeat(81), 'a\nb']) {
		const {errors, params} = parseMyTracker(new URLSearchParams({email: 'name@example.com', account}));
		assert.ok(errors.has('account'));
		assert.ok(!params.has('account'));
	}
});
