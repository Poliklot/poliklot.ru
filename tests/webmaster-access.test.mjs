import test from 'node:test';
import assert from 'node:assert/strict';
import {yandexRecipients} from '../src/lib/yandex-accounts.ts';
import {parseWebmaster, siteAddress, webmasterKeys, webmasterSections} from '../src/lib/webmaster-access.ts';

const sample = {domain: 'example.org', email: 'demo@yandex.ru', access: 'view'};

test('a Webmaster link preserves the exact site variant without URL secrets or counter fields', () => {
	for (const url of ['https://пример.рф', 'http://www.example.org', 'https://www.example.org']) {
		const input = new URLSearchParams({...sample, domain: url + '/path?token=secret#extra', currency: 'RUB', name: 'Site'});
		const {params, errors} = parseWebmaster(input);
		assert.equal(errors.size, 0);
		assert.equal(siteAddress(params.get('domain')), url);
		assert.deepEqual([...params.keys()], ['domain', 'email', 'access']);
		assert.equal(parseWebmaster(params).params.toString(), params.toString());
	}
	for (const domain of ['bad', 'https://user:pass@example.org', 'broken..org', 'javascript:alert(1)', '//example.org']) {
		assert.ok(parseWebmaster(new URLSearchParams({...sample, domain})).errors.has('domain'));
	}
});

test('Webmaster keeps full addresses for input, deduplicating Yandex logins', () => {
	const input = new URLSearchParams({...sample, email: 'Demo@Ya.Ru\nDEMO@yandex.ru, seo@yandex.ru'});
	input.append('email', 'team@company.example');
	const {params, errors} = parseWebmaster(input);
	assert.equal(errors.size, 0);
	assert.deepEqual(params.getAll('email'), ['demo@ya.ru', 'seo@yandex.ru', 'team@company.example']);
	assert.deepEqual([...parseWebmaster(params).params], [...params]);
	for (const email of ['', 'barelogin', 'test@', 'demo@ya.ru, invalid', 'a@ya.ru\n'.repeat(160)]) {
		const invalid = parseWebmaster(new URLSearchParams({...sample, email, access: 'edit'}));
		assert.ok(invalid.errors.has('email'));
		assert.deepEqual([...invalid.params], [['domain', 'example.org']]);
	}
});

test('only explicit Webmaster roles can be shared, with valid sections for partial access', () => {
	for (const access of ['', 'analytics', 'owner', 'constructor', '__proto__']) {
		const {params, errors} = parseWebmaster(new URLSearchParams({...sample, access}));
		assert.ok(errors.has('access'));
		assert.equal(params.has('access'), false);
	}
	for (const access of ['view', 'edit']) {
		const {params, errors} = parseWebmaster(new URLSearchParams({...sample, access, section: 'feeds'}));
		assert.equal(errors.size, 0);
		assert.equal(params.has('section'), false);
	}
	const form = new URLSearchParams({...sample, access: 'partial'});
	assert.ok(parseWebmaster(form).errors.has('section'));
	for (const key of ['reviews', 'indexing', 'reviews']) form.append('section', key);
	const {params, errors} = parseWebmaster(form);
	assert.equal(errors.size, 0);
	assert.deepEqual(params.getAll('section'), ['indexing', 'reviews']);
	assert.equal(parseWebmaster(params).params.toString(), params.toString());
	for (const key of Object.keys(webmasterSections)) {
		form.set('section', key);
		assert.equal(parseWebmaster(form).params.get('section'), key);
	}
	form.append('section', 'unknown');
	assert.ok(parseWebmaster(form).errors.has('section'));
});

test('Webmaster keeps each partial scope separate when sharing, reopening and removing specialists', () => {
	const site = new URLSearchParams({domain: 'http://www.example.org'});
	const rows = [
		{email: 'seo@yandex.ru', role: 'partial', permissions: ['indexing', 'appearance']},
		{email: 'dev@ya.ru', role: 'edit', permissions: []},
		{email: 'shop@company.example', role: 'partial', permissions: ['feeds', 'reviews']},
	];
	const {params, errors} = parseWebmaster(site, rows);
	assert.equal(errors.size, 0);
	assert.ok(webmasterKeys.includes('invite'));
	assert.deepEqual(params.getAll('invite'), [
		'seo@yandex.ru,partial,indexing,appearance', 'dev@ya.ru,edit', 'shop@company.example,partial,feeds,reviews',
	]);
	assert.ok(!params.has('section') && !params.has('email') && !params.has('access'));
	const received = parseWebmaster(new URLSearchParams(params.toString()));
	assert.deepEqual(yandexRecipients(received.params), rows);
	assert.equal(received.params.get('domain'), 'http://www.example.org');
	const single = parseWebmaster(site, rows.slice(2)).params;
	assert.deepEqual(single.getAll('section'), rows[2].permissions);
	assert.equal(single.get('email'), rows[2].email);
	assert.equal(single.has('invite'), false);
	const legacy = parseWebmaster(new URLSearchParams('domain=example.org&email=seo@yandex.ru,dev@ya.ru&access=partial&section=feeds'));
	assert.deepEqual(yandexRecipients(legacy.params), rows.slice(0, 2).map(({email}) => ({email, role: 'partial', permissions: ['feeds']})));
});

test('Webmaster rejects the whole list on ambiguous, duplicate or incomplete per-user permissions', () => {
	for (const extra of [
		'section=feeds', 'email=team@ya.ru', 'access=edit', 'invite=DEV@ya.ru,view', 'invite=team,edit',
		'invite=team@ya.ru,analytics', 'invite=team@ya.ru,partial', 'invite=team@ya.ru,view,feeds',
		'invite=team@ya.ru,partial,constructor', 'invite=team@ya.ru,partial,feeds,bad',
	]) {
		const {params, errors} = parseWebmaster(new URLSearchParams('domain=example.org&invite=dev@yandex.ru,edit&' + extra));
		assert.ok(errors.size, extra);
		assert.deepEqual(yandexRecipients(params), []);
	}
	const {errors} = parseWebmaster(new URLSearchParams({domain: 'example.org'}), [
		{email: 'dev@ya.ru', role: 'partial', permissions: ['feeds']},
		{email: 'seo@ya.ru', role: 'partial', permissions: []},
	]);
	assert.deepEqual([...errors.keys()], ['section2']);
});
