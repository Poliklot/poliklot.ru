import type { APIRoute } from 'astro';
import {articlesUpdatedAt, instructionsUpdatedAt, publishedArticles} from '../data/articles';
import {profileUpdatedAt} from '../data/site';

const staticPages = [
	{url: 'https://poliklot.ru/', language: 'ru', alternates: true, lastmod: [profileUpdatedAt, articlesUpdatedAt, instructionsUpdatedAt].sort().at(-1)},
	{url: 'https://poliklot.ru/en/', language: 'en', alternates: true, lastmod: profileUpdatedAt},
	{url: 'https://poliklot.ru/articles/', language: 'ru', alternates: false, lastmod: articlesUpdatedAt},
	{url: 'https://poliklot.ru/instructions/', language: 'ru', alternates: false, lastmod: instructionsUpdatedAt},
];

const pages = [
	...staticPages,
	...publishedArticles.map((article) => ({
		url: `https://poliklot.ru/articles/${article.slug}/`,
		language: 'ru',
		alternates: false,
		lastmod: article.updatedAt ?? article.publishedAt,
	})),
];

const alternates = pages
	.filter((page) => page.alternates)
	.map((page) => `<xhtml:link rel="alternate" hreflang="${page.language}" href="${page.url}" />`)
	.concat('<xhtml:link rel="alternate" hreflang="x-default" href="https://poliklot.ru/" />')
	.join('');

export const GET: APIRoute = () => {
	const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${pages.map((page) => `  <url><loc>${page.url}</loc><lastmod>${page.lastmod}</lastmod>${page.alternates ? alternates : ''}</url>`).join('\n')}\n</urlset>\n`;
	return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
