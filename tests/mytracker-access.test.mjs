import test from 'node:test';
import assert from 'node:assert/strict';
import {myTrackerKeys, myTrackerPermissions, myTrackerRoles, parseMyTracker, prepareMyTracker, readMyTrackerLink} from '../src/lib/mytracker-access.ts';

test('MyTracker uses a full mailbox, with or without an account name', () => {
	const email = 'Team+analytics@vk.com';
	const input = new URLSearchParams({email: ' ' + email + ' ', access: 'view', domain: 'other.example', token: 'private'});
	const {params, errors} = parseMyTracker(input);
	assert.equal(errors.size, 0);
	assert.deepEqual([...params], [['email', email], ['access', 'view']]);
	const account = 'Студия «А & Б»';
	input.set('account', account);
	input.set('permission', 'segments');
	const link = parseMyTracker(input).params;
	assert.deepEqual([...link.keys()], ['email', 'account', 'access', 'permission']);
	assert.ok([...link.keys()].every(key => myTrackerKeys.includes(key)));
	assert.deepEqual([...readMyTrackerLink(new URLSearchParams(link.toString())).params], [
		['email', email], ['account', account], ['access', 'view'], ['permission', 'segments'],
	]);
});

test('only the original email and account links imply owner, never a new form or a malformed role', () => {
	for (const query of ['email=name%40example.com', 'email=name%40example.com&account=Example']) {
		const old = new URLSearchParams(query);
		assert.ok(parseMyTracker(old).errors.has('access'));
		assert.equal(readMyTrackerLink(old).params.get('access'), 'owner');
		assert.equal(old.has('access'), false);
		for (const suffix of ['access=', 'access=other', 'access=__proto__', 'access=owner&access=view',
			'role=view', 'permission=segments', 'account=&account=Example', 'email=other%40example.com']) {
			const {params, errors} = readMyTrackerLink(new URLSearchParams(query + '&' + suffix));
			assert.ok(errors.size > 0);
			assert.ok(!params.has('access'));
		}
	}
	assert.ok(!readMyTrackerLink(new URLSearchParams()).params.has('access'));
});

test('links preserve selected MyTracker permissions only for configurable roles', () => {
	assert.deepEqual(myTrackerRoles, {view: 'Только чтение', manager: 'Менеджер', owner: 'Владелец'});
	for (const access of Object.keys(myTrackerRoles)) {
		const input = new URLSearchParams({email: 'name@example.com', access});
		assert.equal(parseMyTracker(input).errors.size, 0);
		assert.deepEqual(parseMyTracker(input).params.getAll('permission'), []);
		const keys = Object.keys(myTrackerPermissions);
		for (const key of [...keys].reverse()) input.append('permission', key);
		input.append('permission', 'segments');
		const {params, errors} = parseMyTracker(input);
		assert.equal(errors.size, 0);
		assert.equal(params.get('access'), access);
		assert.deepEqual(params.getAll('permission'), access === 'owner' ? [] : keys);
		assert.deepEqual([...readMyTrackerLink(params).params], [...params]);
	}
	const bad = new URLSearchParams({email: 'name@example.com', access: 'manager', permission: 'constructor'});
	assert.ok(parseMyTracker(bad).errors.has('permission'));
});

test('one valid address per invitation is required and ambiguous links are rejected', () => {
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

const team = [
	{email: 'Analyst+app@company.ru', role: 'view', permissions: ['segments']},
	{email: 'dev@company.ru', role: 'manager', permissions: ['raw', 'protocol']},
	{email: 'owner@company.ru', role: 'owner', permissions: []},
];

test('each invitation keeps its own address, role and permissions when reopened, removed or reordered', () => {
	assert.ok(myTrackerKeys.includes('invite'));
	for (const people of [team, [team[2], team[0]], [team[1]], [team[0], {...team[1], permissions: []}]]) {
		const {params, errors} = prepareMyTracker('Приложение «А & Б»', people);
		assert.equal(errors.size, 0);
		assert.equal(params.getAll('invite').length, people.length > 1 ? people.length : 0);
		assert.equal(params.has('email'), people.length === 1);
		const reopened = readMyTrackerLink(new URLSearchParams(params.toString() + '&token=private'));
		assert.deepEqual(reopened.recipients, people);
		assert.deepEqual([...reopened.params], [...params]);
	}
	const one = prepareMyTracker('', [team[1]]);
	assert.deepEqual(one.params.getAll('permission'), ['raw', 'protocol']);
	assert.ok(!one.params.has('account'));
});

test('a bad row or a duplicate address blocks the whole team link', () => {
	for (const row of [
		{...team[1], email: team[0].email.toLowerCase()},
		{...team[1], email: 'dev@company.ru,owner'},
		{...team[1], role: ''},
		{...team[1], role: 'constructor'},
		{...team[1], permissions: ['other']},
	]) {
		const invalid = prepareMyTracker('', [team[0], row, team[2]]);
		assert.ok(invalid.errors.size);
		assert.equal(invalid.params.size, 0);
		assert.deepEqual(invalid.recipients, []);
	}
	for (const suffix of ['invite=b@company.ru', 'invite=b@company.ru,', 'invite=b@company.ru,manager,unknown',
		'invite=a@company.ru,owner', 'email=b@company.ru', 'access=owner', 'permission=manage']) {
		const invalid = readMyTrackerLink(new URLSearchParams('invite=a@company.ru,view&' + suffix));
		assert.ok(invalid.errors.size);
		assert.deepEqual(invalid.recipients, []);
	}
});
