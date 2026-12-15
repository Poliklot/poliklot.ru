import type {Locale} from './site';

const stations = ['request', 'clarify', 'build', 'review', 'accept', 'finish'] as const;
export const route = [
	'request',
	'clarify',
	'reply',
	'assign',
	'build',
	'connector',
	'archive',
	'tests',
	'merge',
	'review',
	'fix',
	'recheck',
	'accept',
	'finish',
	'pilot',
	'delivered',
] as const;
export type Step = (typeof route)[number];

// Preserve the original six links as the story grows.
export function stepId(step: Step) {
	const index = stations.findIndex((name) => name === step);
	return 'scope-' + (index < 0 ? step : index + 1);
}

type Story = {
	scene: Record<Step, [speaker: string, line: string]>;
	briefs: Partial<Record<Step, string>>;
	orders: [string, string];
	results: [string, string];
	verified: string;
};

export const workflow: Record<Locale, Story> = {
	ru: {
		scene: {
			request: ['Лена · владелица сети', 'Игорь, уже полночь! А я всё шлю чеки за 12 кофеен вручную…'],
			clarify: ['Игорь', 'А если гости сами скачают их из кабинета?'],
			reply: ['Лена', 'Так и было! Кассы обновили, а поддержка отказалась чинить старый модуль.'],
			assign: ['Игорь', 'В кассе чек есть. В кабинете пусто. Заменю модуль.'],
			build: ['Игорь', 'Данные гостей убрал. Параллельно запускаю трёх ИИ‑агентов.'],
			connector: ['ИИ-агент · кассы', 'Связал кассы с кабинетом.'],
			archive: ['ИИ-агент · архив', 'Собрал 1 842 чека за три дня сбоя.'],
			tests: ['ИИ-агент · тесты', 'Написал тесты на покупку и возврат.'],
			merge: ['Игорь', 'Собрал. Четвёртому агенту даю только задачу и сборку.'],
			review: ['ИИ-агент · ревью', 'В двух кофейнях есть заказ № 42. Один чек затёр другой!'],
			fix: ['Игорь', 'Вернул агентам. Ищем по кофейне и номеру заказа. На совпадение нужен тест.'],
			recheck: ['ИИ-агент · ревью', 'Оба чека на месте. Загрузил архив ещё раз — дублей нет.'],
			accept: ['Игорь', 'Проверю сам. Открою оба чека как покупатель.'],
			finish: ['Игорь', 'Кнопку — в заказ. Лене — короткую инструкцию.'],
			pilot: ['Игорь', 'На одной точке всё сошлось. Подключаю остальные!'],
			delivered: ['Лена · владелица сети', 'Сегодня все скачали чеки сами. Я домой!'],
		},
		briefs: {
			connector: 'Замени модуль кассы. Кабинет не трогай.',
			archive: 'Загрузи пропуски. При повторе не создавай дубли.',
			tests: 'Пиши тесты по правилам кассы. Код модуля не смотри.',
			review: 'Сверь заказы с чеками всех 12 кофеен.',
		},
		orders: ['Заказ № 42', 'Заказ № 79'],
		results: ['Старый чек совпал с кассой. Теперь новый.', 'Новый чек совпал с кассой. А старый?'],
		verified: 'Оба чека совпали с кассой. Выпускаю!',
	},
	en: {
		scene: {
			request: ['Lena · café owner', 'Igor, it’s almost midnight. I’m still emailing receipts for all 12 cafés!'],
			clarify: ['Igor', 'Could customers download them from their accounts?'],
			reply: ['Lena', 'They used to! The tills got an update and support won’t fix the old connector.'],
			assign: ['Igor', 'On the till, missing online. I’ll replace the connector.'],
			build: ['Igor', 'I give three AI agents separate jobs. They work in parallel on an anonymized copy.'],
			connector: ['AI agent · tills', 'Linked the tills to customer accounts.'],
			archive: ['AI agent · archive', 'Found 1,842 receipts from the three-day outage.'],
			tests: ['AI agent · tests', 'Wrote tests for purchases and refunds.'],
			merge: ['Igor', 'I give a fourth agent just the brief and the merged build for review.'],
			review: ['AI agent · review', 'Two cafés have an order #42. One receipt overwrote the other!'],
			fix: ['Igor', 'Back to the agents. Match by café AND order number. Add a test for this case.'],
			recheck: ['AI agent · review', 'Both receipts are there. A second import made no duplicates.'],
			accept: ['Igor', 'My turn. I’ll open an old and a new receipt as a customer.'],
			finish: ['Igor', 'A download button on the order and a quick guide for Lena.'],
			pilot: ['Igor', 'Receipts match at the pilot café. Time for the other eleven!'],
			delivered: ['Lena · café owner', 'Everyone got their own receipt today. I’m off!'],
		},
		briefs: {
			connector: 'Replace the connector. Leave the portal alone.',
			archive: 'Fill only the gaps. A second run must add nothing.',
			tests: 'Write tests from the brief without looking at the code.',
			review: 'Here’s the brief and build. Check every order against the till.',
		},
		orders: ['Order #42', 'Order #79'],
		results: [
			'The old receipt matches the till. Now the new one.',
			'The new receipt matches the till. What about the old one?',
		],
		verified: 'Both match the till. Ready to ship!',
	},
};
