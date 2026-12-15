// A small public selection; project links lead to the product or its repository.
export const projects = [
	{
		id: 'orfoproverka',
		name: 'ОрфоПроверка',
		description: {ru: 'Проверка русского текста прямо на сайтах.', en: 'Russian spell checking directly on websites.'},
		url: 'https://orfoproverka.ru/',
	},
	{
		id: 'dfc-bridge',
		name: 'DFC Bridge',
		description: {ru: 'Передача дизайна в разработку. Методология и плагин Figma.', en: 'Design handoff methodology and a Figma plugin.'},
		url: 'https://poliklot.github.io/dfc-bridge/',
	},
	{
		id: 'poli3dklot',
		name: 'Poli3Dklot',
		description: {
			ru: 'Мастерская свечей. Формы для 3D-печати и пошаговые инструкции по отливке.',
			en: 'Candle workshop with 3D-printable molds and step-by-step casting guides.',
		},
		url: 'https://3d.poliklot.ru/',
	},
	{
		id: 'bitrix-agent-skill',
		name: 'Bitrix Agent Skill',
		description: {ru: 'Правила работы ИИ-агентов с 1С-Битрикс.', en: 'Guidelines for AI agents working with 1C-Bitrix.'},
		url: 'https://github.com/Poliklot/bitrix-agent-skill',
	},
	{
		id: 'hbs-master',
		name: 'HBS Master',
		description: {ru: 'Навигация и подсказки Handlebars в VS Code.', en: 'Handlebars navigation and completion in VS Code.'},
		url: 'https://github.com/Poliklot/hbs-master',
	},
	{
		id: 'macos-actions-runner-kit',
		name: 'macOS Actions Runner Kit',
		description: {ru: 'GitHub Actions runners на своём Mac для доверенных задач.', en: 'GitHub Actions runners on your Mac for trusted workloads.'},
		url: 'https://github.com/Poliklot/macos-actions-runner-kit',
	},
] as const;
