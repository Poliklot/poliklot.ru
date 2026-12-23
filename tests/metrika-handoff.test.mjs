import test from 'node:test';
import assert from 'node:assert/strict';
import {yandexRecipients} from '../src/lib/yandex-accounts.ts';
import {counterDefaults, counterField, guideParams, handoffKeys, parseHandoff, prepareShare, yandexLogin} from '../src/lib/metrika-handoff.ts';

test('only typed counter fields can be copied, selects and checkboxes show the intended choice', () => {
	for (const [key, value] of [['name', 'Магазин'], ['domain', 'example.ru']]) {
		assert.deepEqual(counterField(key, value), {text: value, copyable: true});
	}
	for (const [key, value, text] of [
		['currency', 'RUB', 'RUB — Российский рубль'],
		['currency', 'USD', 'USD — Доллар США'],
		['timezone', counterDefaults.timezone, '(GMT+03:00) Москва, Санкт-Петербург'],
		['timezone', 'Екатеринбург (UTC+5)', 'Екатеринбург (UTC+5)'],
		['webvisor', '1', 'поставьте галочку'],
		['subdomains', '0', 'оставьте поле без галочки'],
	]) {
		assert.deepEqual(counterField(key, value), {text, copyable: false});
	}
});

test('older links and a fresh form use the choices shown on the Metrika screenshot', () => {
	for (const query of ['', 'domain=example.ru&email=team&access=edit', 'timezone=&currency=&subdomains=&webvisor=']) {
		const params = guideParams(new URLSearchParams(query));
		assert.equal(params.get('timezone'), 'Москва (UTC+3)');
		assert.equal(params.get('currency'), 'RUB');
		assert.equal(params.get('subdomains'), '0');
		assert.equal(params.get('webvisor'), '1');
	}
});

test('a developer can only share complete counter settings, including an explicit role for recipients', () => {
	const form = new URLSearchParams({domain: 'example.ru', ...counterDefaults});
	assert.equal(prepareShare(form).errors.size, 0);
	form.set('email', 'team');
	assert.ok(prepareShare(form).errors.has('access'));
	form.set('access', 'analytics');
	for (const key of ['domain', ...Object.keys(counterDefaults)]) {
		for (const value of ['', '  ', '<invalid>']) {
			const missing = new URLSearchParams(form);
			missing.set(key, value);
			assert.ok(prepareShare(missing).errors.has(key));
		}
	}
});

test('custom counter settings survive opening and re-sharing without falling back to defaults', () => {
	const form = new URLSearchParams({
		domain: 'example.org', timezone: 'Екатеринбург (UTC+5)', currency: 'usd', webvisor: '0', subdomains: '1',
	});
	const {params, errors} = prepareShare(form);
	assert.equal(errors.size, 0);
	const received = guideParams(new URLSearchParams(params.toString()));
	assert.equal(received.get('currency'), 'USD');
	for (const key of ['timezone', 'webvisor', 'subdomains']) assert.equal(received.get(key), form.get(key));
	assert.equal(prepareShare(received).params.toString(), params.toString());
});

test('a generic guide stays generic and re-sharing drops unrelated query data', () => {
	for (const query of ['', 'utm_source=chat&token=private&redirect=https://example.org']) {
		const {params, errors} = parseHandoff(new URLSearchParams(query));
		assert.equal(params.size, 0);
		assert.equal(errors.size, 0);
	}
});

test('the client gets the normalized domain, every recipient and the exact requested settings', () => {
	const source = new URLSearchParams({
		domain: ' https://Пример.РФ/catalog/?token=private#section ',
		email: 'Test.One@yandex.ru, test.two@ya.ru\ntest.one',
		access: 'analytics',
		name: 'Интернет-магазин «А & Б»', timezone: 'Москва (UTC+3)', currency: 'rub',
		webvisor: '0', subdomains: '1',
	});
	const {params, errors} = parseHandoff(source);
	assert.equal(errors.size, 0);
	assert.equal(params.get('domain'), 'пример.рф');
	assert.deepEqual(params.getAll('email'), ['test.one@yandex.ru', 'test.two@ya.ru']);
	assert.equal(params.get('currency'), 'RUB');
	for (const key of ['name', 'timezone', 'access', 'webvisor', 'subdomains']) {
		assert.equal(params.get(key), source.get(key));
	}
	assert.deepEqual(new Set([...params.keys(), 'invite']), new Set(handoffKeys));
	assert.deepEqual([...parseHandoff(new URLSearchParams(params.toString())).params], [...params]);
});

test('email can be repeated or supplied alone without requesting broad permissions', () => {
	const {params} = parseHandoff(new URLSearchParams('email=dev.demo%40yandex.ru&email=seo-demo&email=team%40company.example'));
	assert.deepEqual(params.getAll('email').map(yandexLogin), ['dev.demo', 'seo-demo', 'team@company.example']);
	assert.equal(params.has('access'), false);
});

test('old links retain Metrika settings and never carry Webmaster into a new link', () => {
	const old = new URLSearchParams('domain=example.org&email=team&email=seo&access=edit&webmaster=view');
	const guide = guideParams(old);
	assert.deepEqual(guide.getAll('email'), ['team', 'seo']);
	assert.equal(guide.get('access'), 'edit');
	assert.equal(guide.has('webmaster'), false);
	const shared = prepareShare(guide);
	assert.equal(shared.errors.size, 0);
	assert.deepEqual(Object.fromEntries(shared.params), Object.fromEntries(guide));
	assert.deepEqual(shared.params.getAll('email'), ['team', 'seo']);
	old.delete('access');
	assert.equal(guideParams(old).has('access'), false);
});

test('a bad address does not silently produce a partial list or an access request', () => {
	for (const email of ['', 'test@yandex.ru, invalid@', 'user@@example.org', '<b>test</b>', 'abc '.repeat(400)]) {
		const {params, errors} = parseHandoff(new URLSearchParams({email, access: 'edit', domain: 'example.ru'}));
		assert.ok(errors.has('email'));
		assert.deepEqual([...params], [['domain', 'example.ru']]);
	}
});

test('rejects malformed or unsafe settings and unknown Metrika rights', () => {
	for (const domain of ['javascript:alert(1)', 'https://owner:pwd@example.ru', 'bad..ru', 'no spaces.ru', 'example.ru:80']) {
		const {params, errors} = parseHandoff(new URLSearchParams({
			domain, email: 'demo', name: '<img src=x>', currency: '123', timezone: 'X'.repeat(81),
			access: '__proto__', webvisor: 'on', subdomains: 'constructor',
		}));
		assert.deepEqual([...params], [['email', 'demo']]);
		assert.deepEqual([...errors.keys()], ['domain', 'name', 'timezone', 'currency']);
	}
});

test('Metrika shares one role per login and keeps the counter settings common', () => {
	const settings = new URLSearchParams({...counterDefaults, domain: 'example.org', currency: 'USD'});
	const rows = [
		{email: 'dev@ya.ru', role: 'edit', permissions: []},
		{email: 'seo', role: 'analytics', permissions: []},
		{email: 'pm@company.example', role: 'view', permissions: []},
	];
	const {params, errors} = prepareShare(settings, rows);
	assert.equal(errors.size, 0);
	assert.deepEqual(params.getAll('invite'), ['dev@ya.ru,edit', 'seo,analytics', 'pm@company.example,view']);
	assert.ok(!params.has('email') && !params.has('access'));
	const received = guideParams(new URLSearchParams(params.toString()));
	assert.deepEqual(yandexRecipients(received), rows);
	assert.equal(received.get('currency'), 'USD');
	assert.deepEqual([...prepareShare(received).params], [...params]);

	const legacy = guideParams(new URLSearchParams('email=dev@ya.ru&email=seo&access=view'));
	assert.deepEqual(yandexRecipients(legacy), rows.slice(0, 2).map(row => ({...row, role: 'view'})));
	const single = prepareShare(settings, [rows[1]]).params;
	assert.equal(single.get('email'), 'seo');
	assert.equal(single.get('access'), 'analytics');
	assert.equal(single.has('invite'), false);
});

test('only a single blank Metrika row can be omitted and a login cannot request conflicting roles', () => {
	const form = new URLSearchParams({...counterDefaults, domain: 'example.org'});
	const blank = {email: '', role: '', permissions: []};
	const first = {...blank, email: 'dev', role: 'edit'};
	assert.equal(prepareShare(form, [blank]).errors.size, 0);
	for (const [changes, field] of [
		[blank, 'email2'], [{email: 'DEV@yandex.ru'}, 'email2'], [{email: 'a,b'}, 'email2'],
		[{role: ''}, 'access2'], [{role: 'partial'}, 'access2'], [{permissions: ['feeds']}, 'access2'],
	]) {
		const {params, errors} = prepareShare(form, [first, {...blank, email: 'seo', role: 'view', ...changes}]);
		assert.ok(errors.has(field));
		assert.deepEqual(yandexRecipients(params), []);
	}
	for (const extra of ['email=seo', 'access=edit', 'invite=seo', 'invite=seo,owner', 'invite=dev@ya.ru,view']) {
		const {errors, params} = parseHandoff(new URLSearchParams('invite=dev,view&' + extra));
		assert.ok(errors.size);
		assert.deepEqual(yandexRecipients(params), []);
	}
});
