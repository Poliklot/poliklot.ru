import test from 'node:test';
import assert from 'node:assert/strict';
import {parseTimeweb, plans, options, sectionKeys, tariffUrl, timewebKeys} from '../src/lib/timeweb-access.ts';

const read = query => parseTimeweb(new URLSearchParams(query));

test('access alone defaults to the six developer permissions without registration', () => {
	const {params, errors, plan, users: [{permissions}]} = read('');
	assert.equal(errors.size, 0);
	assert.equal(plan, null);
	assert.equal(params.has('plan'), false);
	assert.equal(params.get('suffix'), 'dev');
	assert.deepEqual(permissions, ['ftp', 'sites', 'support', 'db', 'cron', 'logs']);
	assert.deepEqual(params.getAll('permission'), permissions);
});

test('only the selected plan determines the partner link, unrelated query parameters are discarded', () => {
	for (const plan of Object.keys(plans)) {
		const source = new URLSearchParams({plan, i: '999', ref: 'other', url: 'https://example.org/', partner: '999'});
		const {params, errors} = parseTimeweb(source, [developer]);
		assert.equal(errors.size, 0);
		assert.deepEqual([...params.keys()], ['plan', 'user']);
		const target = new URL(tariffUrl(parseTimeweb(params).plan));
		assert.equal(target.origin, 'https://timeweb.com');
		assert.deepEqual(target.searchParams.getAll('i'), ['123235']);
		assert.equal(target.pathname, ['one', 'eterno', 'premium'].includes(plan) ? '/ru/services/cms/bitrix/' : '/ru/services/hosting/');
		params.delete('plan');
		const withoutPlan = parseTimeweb(params);
		assert.equal(withoutPlan.plan, null);
		assert.deepEqual(withoutPlan.users, [developer]);
	}
});

test('shared links retain only the domain, login suffix and chosen rights', () => {
	const {params, errors} = read('domain=https://EXAMPLE.ru/path&suffix=Web2&permission=logs&permission=sites&permission=sites&password=secret&email=owner');
	assert.equal(errors.size, 0);
	assert.equal(params.toString(), 'domain=example.ru&suffix=web2&permission=sites&permission=logs');
	assert.deepEqual(parseTimeweb(params).users[0].permissions, ['sites', 'logs']);
});

test('invalid selections never produce a link with broader rights', () => {
	for (const query of ['permission=', 'permission=logs', 'permission=domains', 'permission=ftp&permission=finance']) {
		const {errors, params} = read(query);
		assert.ok(errors.has('permission'), query);
		assert.equal(params.has('permission'), false);
	}
});

test('a login ending is separate from the owner login and must be unambiguous', () => {
	for (const suffix of ['', 'site_dev', '12dev', 'developer', 'dev&suffix=web', 'a<script>']) {
		assert.ok(read('suffix=' + suffix).errors.has('suffix'), suffix);
	}
	for (const domain of ['bad', 'user@example.ru', 'example.ru&domain=example.org']) {
		assert.ok(read('domain=' + domain).errors.has('domain'), domain);
	}
});

const developer = {
	suffix: 'dev', comment: 'Иван, разработчик', permissions: ['ftp', 'sites', 'db', 'logs'],
	limits: {ftp: ['shop/public_html'], sites: ['/shop', '/blog'], db: ['shop_db', 'blog_db']},
};
const accountant = {
	suffix: 'fin', comment: 'Бухгалтер', permissions: ['finance', 'documents'], limits: {},
};

test('a shared link round-trips each plan, specialist and scope independently', () => {
	assert.equal(Object.keys(plans).length, 6);
	for (const plan of Object.keys(plans)) {
		const source = new URLSearchParams({plan, owner: 'Example', domain: 'https://example.ru/', password: 'secret'});
		const {params, errors} = parseTimeweb(source, [developer, accountant]);
		assert.equal(errors.size, 0);
		assert.equal(params.getAll('user').length, 2);
		assert.equal(params.has('password'), false);
		for (const key of params.keys()) assert.ok(timewebKeys.includes(key));
		const result = read(params.toString());
		assert.equal(result.plan, plan);
		assert.equal(result.owner, 'example');
		assert.deepEqual(result.users, [developer, accountant]);
		assert.equal(result.params.toString(), params.toString());
	}
});

test('all sections support their own settings and independent mail and DNS scopes', () => {
	const user = {...developer, permissions: [...sectionKeys, ...Object.keys(options)], limits: {
		...developer.limits, mail: ['example.ru'], domains: ['example.org', 'пример.рф'],
	}};
	const {params, errors} = parseTimeweb(new URLSearchParams(), [user]);
	assert.equal(errors.size, 0);
	assert.deepEqual(read(params.toString()).users, [user]);
	for (const [option, [section]] of Object.entries(options)) {
		const invalid = {...accountant, permissions: [section === 'finance' ? 'sites' : 'finance', option]};
		assert.ok(parseTimeweb(new URLSearchParams(), [invalid]).errors.has('0.permission'), option);
	}
});

test('broken or mixed links and dangerous partial scopes do not fall back to defaults', () => {
	const {params} = parseTimeweb(new URLSearchParams(), [developer]);
	for (const value of ['', 'bad', '[]', '{}', '["dev","","sites",{}]', '["dev","",["sites"],{"sites":null}]']) {
		const invalid = new URLSearchParams(params);
		invalid.append('user', value);
		assert.ok(parseTimeweb(invalid).errors.size);
	}
	for (const extra of ['permission=ftp', 'suffix=dev', 'plan=', 'plan=unknown', 'plan=__proto__', 'plan=one&plan=eterno', 'owner=a&owner=b']) {
		assert.ok(read(params + '&' + extra).errors.size, extra);
	}
	for (const limits of [{ftp: []}, {db: ['']}, {ftp: ['dir', 'dir2']}, {ftp: ['../admin']}, {sites: ['/']},
		{db: ['x', 'bad,password']}, {domains: ['example.net']}, {bad: ['secret']}, {sites: ['a', ' ']}]) {
		const invalid = parseTimeweb(new URLSearchParams(), [{...developer, limits}]);
		assert.ok(invalid.errors.size);
		assert.equal(invalid.params.has('user'), false);
	}
});

test('rejects duplicate logins, overlong accounts and unsupported requests before sharing', () => {
	const submit = (users, owner = '') => parseTimeweb(new URLSearchParams({owner}), users).errors;
	assert.ok(submit([]).size);
	assert.ok(submit([developer, {...accountant, suffix: 'DEV'}]).has('1.suffix'));
	assert.equal(submit([developer], 'account12345').size, 0);
	assert.ok(submit([developer], 'account123456').has('0.suffix'));
	assert.ok(submit([{...developer, permissions: []}]).has('0.permission'));
	assert.ok(submit([{...developer, permissions: ['ssh']}]).has('0.permission'));
	assert.ok(submit([{...developer, comment: '<script>'}]).has('0.comment'));
	assert.ok(submit([{...developer, limits: {db: Array.from({length: 500}, (_, i) => 'example_database_' + i)}}]).has('link'));
});
