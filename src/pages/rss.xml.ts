import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { publishedArticles } from '../data/articles';
import {person} from '../data/site';

export function GET({ site }: APIContext) {
	if (!site) throw new Error('RSS requires the canonical site URL in astro.config.');
	return rss({
		title: `Материалы и инструкции — ${person.name} / ${person.alias}`,
		description: 'Статьи о разработке и выпуске продуктов, инструкции по настройке сервисов и выдаче доступа.',
		site,
		items: publishedArticles.map((article) => ({
			title: article.title,
			description: article.description,
			link: `/articles/${article.slug}/`,
			pubDate: new Date(`${article.publishedAt}T00:00:00+03:00`),
		})),
		customData: '<language>ru</language>',
	});
}
