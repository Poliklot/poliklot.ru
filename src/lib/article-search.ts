import Fuse from 'fuse.js';

export interface SearchArticle {
	url: string;
	title: string;
	description: string;
	accessService?: string;
	body?: string;
}

const normalize = (value: string) => value.normalize('NFKC').toLowerCase().replaceAll('ё', 'е');

export function searchArticles(articles: readonly SearchArticle[], query: string): string[] {
	const terms = normalize(query).match(/[\p{L}\p{N}]+/gu) ?? [];
	if (!terms.length) return articles.map((article) => article.url);
	const phrase = terms.join(' ');
	// Section names should lead to that section even when other texts mention access.
	if (phrase === 'статьи') return articles.filter(article => !article.accessService).map(article => article.url);
	if (['инструкции', 'доступ', 'доступы', 'выдать доступ', 'как выдать доступ', 'выдача доступа', 'передача доступов'].includes(phrase)) {
		return articles.filter(article => article.accessService).map(article => article.url);
	}
	const index = new Fuse(articles.map((article) => ({
		url: article.url,
		title: normalize(article.accessService ? `Как выдать доступ ${article.accessService} ${article.title}` : article.title),
		description: normalize(article.description),
		body: normalize(article.body ?? ''),
	})), { keys: ['title', 'description', 'body'], threshold: .2, ignoreLocation: true, ignoreFieldNorm: true, useTokenSearch: true, tokenMatch: 'all' });
	return index.search(phrase)
		.map(({ item }) => item.url);
}
