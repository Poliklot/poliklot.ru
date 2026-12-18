import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {copy, person, TELEGRAM_URL} from '../src/data/site.ts';
import {projects} from '../src/data/projects.ts';
import {publishedArticles} from '../src/data/articles.ts';

const coverPath = '/og-poliklot-2026-12-eclipse.jpg';
const videoPath = '/share/poliklot-eye-v3.mp4';

function schemas(html) {
	return [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
		.flatMap(([, json]) => JSON.parse(json));
}

for (const locale of ['ru', 'en']) {
	const html = await readFile(new URL(`../dist/${locale === 'ru' ? '' : 'en/'}index.html`, import.meta.url), 'utf8');
	const graph = schemas(html);
	const people = graph.filter(entry => entry['@type'] === 'Person');
	assert.equal(people.length, 1, `${locale}: one person, not parallel identities`);
	assert.equal(people[0]['@id'], 'https://poliklot.ru/#igor-poliklot');
	assert.equal(people[0].name, person.fullName);
	assert.equal(people[0].description, copy[locale].lead);
	assert.equal(people[0].additionalName, person.additionalName);
	assert.ok(people[0].alternateName.includes(person.alias));
	assert.ok(people[0].sameAs.includes(TELEGRAM_URL));
	assert.ok(html.includes(`href="${TELEGRAM_URL}"`), `${locale}: visible Telegram contact link`);
	assert.ok(!people[0].image, 'The brand logo is not a portrait of the person');
	assert.equal(graph.find(entry => entry['@type'] === 'ProfilePage').mainEntity['@id'], people[0]['@id']);
	assert.ok(html.includes(`<title>${copy[locale].pageTitle}</title>`));
	assert.ok(html.indexOf('id="scope"') < html.indexOf('id="ai-team"'), `${locale}: preserve the original opening sequence`);
	assert.ok(html.indexOf('id="experience"') < html.indexOf('id="projects"'), `${locale}: the compact project selection follows the original story`);
	assert.ok(!html.includes('class="agent-roles"'), `${locale}: do not duplicate the existing agent responsibilities`);
	const visibleText = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ');
	assert.ok(visibleText.includes(person.fullName), `${locale}: visible full name, not only metadata`);
	for (const id of ['projects', 'ai-team', 'about', 'contact', 'scope', 'velocity', 'stack', 'experience']) {
		assert.ok(html.includes(`id="${id}"`), `${locale}: missing section ${id}`);
	}
	for (const project of projects) {
		assert.ok(html.includes(`id="project-${project.id}"`));
		assert.ok(html.includes(`href="${project.url}"`));
	}
	assert.ok(html.includes(`property="og:image" content="https://poliklot.ru${coverPath}"`));
	assert.ok(html.includes(`property="og:video" content="https://poliklot.ru${videoPath}"`));
	assert.ok(html.includes('property="og:video:type" content="video/mp4"'));
	assert.ok(html.includes('property="og:video:width" content="1200"'));
	assert.ok(html.includes('property="og:video:height" content="630"'));
	assert.ok(html.includes('name="twitter:card" content="summary_large_image"'));
	assert.ok(html.includes(`name="twitter:image" content="https://poliklot.ru${coverPath}"`));
	assert.ok(!('jobTitle' in people[0]), 'Do not invent a job title for the personal profile');
}

for (const article of publishedArticles) {
	const html = await readFile(new URL(`../dist/articles/${article.slug}/index.html`, import.meta.url), 'utf8');
	assert.ok(!html.includes('property="og:video'), `${article.slug}: unexpected profile video`);
	const graph = schemas(html);
	assert.equal(graph.find(entry => entry['@type'] === 'Person').description, copy.ru.lead, 'An article topic must not become the author biography');
	assert.equal(graph.find(entry => entry['@type'] === 'TechArticle').author['@id'], 'https://poliklot.ru/#igor-poliklot');
	assert.ok(html.includes('href="/#about"'), `${article.slug}: visible author link`);
}

for (const asset of [coverPath, videoPath]) {
	const built = await readFile(new URL(`../dist${asset}`, import.meta.url));
	assert.deepEqual(built, await readFile(new URL(`../public${asset}`, import.meta.url)));
	if (asset === videoPath) {
		// Telegram treats a video-only MP4 as a narrower GIF. Keep the silent AAC track.
		const media = built.indexOf('mdat');
		assert.ok(media > 0);
		const header = built.subarray(0, media);
		assert.ok(header.includes('moov') && header.includes('avc1') && header.includes('mp4a'));
	}
}
console.log(`Personal brand checked: RU/EN identity, ${projects.length} projects, AI team, author links and social previews.`);
