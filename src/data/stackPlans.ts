import type {Locale} from './site';
import type {Tool} from './stack';

export type Stage = {
	side: 'left' | 'right';
	order: number;
	title: string;
	skill: string;
	detail: string;
	tools: [Tool] | [Tool, Tool];
};
export type Scope = {name: string; summary: string; tills?: number; routes: string[][]};
export type Plan = {
	kind: 'receipts' | 'editor' | 'delivery';
	name: string;
	title: string;
	hub: string;
	stages: Record<string, Stage>;
	scopes: Scope[];
};

// A route follows one real data flow. Shared stops and links are drawn only once.
export function network(scope: Scope) {
	const ids = new Set<string>();
	const links: [string, string][] = [];
	for (const route of scope.routes) {
		route.forEach((id, i) => {
			ids.add(id);
			if (i && !links.some(([a, b]) => a === route[i - 1] && b === id)) links.push([route[i - 1], id]);
		});
	}
	return {ids, links};
}

export function stackPlans(locale: Locale): Plan[] {
	const t = (ru: string, en: string) => locale === 'ru' ? ru : en;
	const stage = (side: Stage['side'], order: number, tools: Stage['tools'], title: string, skill: string, detail: string): Stage =>
		({side, order, tools, title, skill, detail});
	const receipts = ['till', 'queue', 'archive', 'dedupe', 'portal'];
	const recovery = ['till', 'replay', 'archive'];
	const mobile = ['archive', 'events', 'push', 'app'];
	const review = ['source', 'model', 'edits', 'approval', 'feedback', 'model'];
	const team = [['terms', 'model'], ['model', 'style', 'edits']];
	const publishing = [['glossary', 'terms'], ['policy', 'style'], ['approval', 'publish'], ['feedback', 'samples', 'model']];
	const local = ['cart', 'shop', 'stock', 'packing', 'rider', 'door'];
	const city = [['shop', 'west', 'hub'], ['stock', 'hub'], ['shop', 'east', 'hub'], ['hub', 'packing'], ['hub', 'dispatch', 'rider']];
	return [
		{
			kind: 'receipts', name: t('Кабинет', 'Portal'), title: t('Чеки в личном кабинете', 'Self-service receipts'), hub: 'archive',
			stages: {
				till: stage('left',3,['REST','Node.js'],t('Кассы','Tills'),t('Интеграции','Integration'),
					t('Свяжу кассу с заказом. После оплаты она передаст номер точки и чек.', 'I’ll link the till to the order and collect the café ID and receipt after payment.')),
				archive: stage('left',5,['PostgreSQL','SQL'],t('Архив','Archive'),t('Базы данных','Database design'),
					t('Сохраню чеки по точке и номеру заказа. Два заказа № 42 из разных кофеен не затрут друг друга.', 'I’ll key receipts by café and order so two orders numbered 42 can coexist.')),
				portal: stage('right',3,['React','TypeScript'],t('Кабинет','Portal'),t('Интерфейсы','Frontend'),
					t('Гость сможет скачать чек прямо из истории своих покупок.', 'Guests will be able to download a receipt from their purchase history.')),
				queue: stage('left',4,['Kafka'],t('Очередь','Queue'),t('Потоки событий','Event streaming'),
					t('Если архив недоступен, очередь удержит новые чеки до восстановления.', 'The queue will hold new receipts while the archive is unavailable.')),
				replay: stage('left',7,['NestJS'],t('Дозагрузка','Backfill'),t('Восстановление данных','Data recovery'),
					t('Найду пропуски в истории и заберу из касс только недостающие чеки.', 'I’ll detect gaps and retrieve only the missing receipts from each till.')),
				dedupe: stage('right',2,['Prisma','Vitest'],t('Сверка','Reconcile'),t('Целостность данных','Data integrity'),
					t('Проверю повторную загрузку и не пропущу дубли в историю покупок.', 'I’ll test replayed imports and keep duplicates out of the purchase history.')),
				partner: stage('left',6,['OpenAPI'],t('Партнёры','Partners'),t('Контракты API','API contracts'),
					t('Приведу выгрузки разных кассовых систем к единому формату.', 'I’ll map exports from different till systems to one receipt format.')),
				events: stage('right',4,['WebSockets'],t('События','Events'),t('Обновления в реальном времени','Live updates'),
					t('После сохранения чека отправлю событие только владельцу заказа.', 'I’ll send the receipt event to the order owner when the write completes.')),
				push: stage('right',5,['Firebase'],t('Уведомления','Notifications'),t('Push-уведомления','Push notifications'),
					t('Отправлю уведомление со ссылкой на покупку, когда чек готов.', 'I’ll send a link to the purchase when the receipt is ready.')),
				app: stage('right',6,['Flutter'],t('Приложение','App'),t('Мобильная разработка','Mobile development'),
					t('Соберу экран покупки для iOS и Android с быстрым доступом к чеку.', 'I’ll build an iOS and Android purchase screen with direct receipt access.')),
				online: stage('left',0,['Next.js'],t('Онлайн','Online'),t('Веб-заказы','Web orders'),
					t('Подключу предзаказы с сайта к тому же архиву, что и кассы.', 'I’ll connect online orders to the same archive as store purchases.')),
				gateway: stage('left',1,['Nginx','Kubernetes'],t('Шлюз','Gateway'),t('Распределение нагрузки','Load balancing'),
					t('Распределю запросы по нескольким обработчикам в часы пик.', 'I’ll distribute requests across workers as traffic peaks.')),
				metrics: stage('left',2,['Prometheus'],t('Метрики','Metrics'),t('Наблюдаемость','Observability'),
					t('Измерю задержку между оплатой и появлением чека в каждой сети.', 'I’ll track the delay from payment to receipt for each chain.')),
				alerts: stage('right',0,['Grafana'],t('Сбои','Alerts'),t('Мониторинг','Monitoring'),
					t('Покажу, в каком регионе растёт очередь и где перестали поступать чеки.', 'I’ll surface growing queues and identify regions that stopped sending receipts.')),
				support: stage('right',1,['Vue'],t('Поддержка','Support'),t('Внутренние сервисы','Internal tools'),
					t('Дам поддержке поиск по точке и повторную отправку зависшей партии.', 'I’ll let support find a café and replay a stalled batch.')),
			},
			scopes: [
				{tills: 1, name: t('1 кофейня','1 café'), summary: t('Гость сам скачивает чек после оплаты.', 'Guests download their own receipts after paying.'), routes: [['till','archive','portal']]},
				{tills: 12, name: t('12 кофеен','12 cafés'), summary: t('Кассы присылают новые чеки, пока я восстанавливаю архив без дублей.', 'New receipts keep coming in while I recover missing ones without duplicates.'), routes: [receipts, recovery]},
				{tills: 120, name: t('120 точек','120 stores'), summary: t('Подключу кассы партнёров. Чеки появятся и в приложении.', 'I’ll connect partner tills and deliver receipts to the app too.'), routes: [receipts,recovery,['partner','replay'],mobile]},
				{tills: 1200, name: t('1 200 точек','1,200 stores'), summary: t('Сведу онлайн-заказы и кассы в один поток. Поддержка увидит сбой до жалобы гостя.', 'I’ll unify online and till orders and flag delays before customers report them.'), routes: [receipts,recovery,['partner','replay'],mobile,['online','gateway','queue'],['till','gateway'],['gateway','metrics','alerts','support'],['archive','metrics'],['dedupe','alerts']]},
			],
		},
		{
			kind: 'editor', name: t('ИИ-редактор','AI editor'), title: t('Редактор с обратной связью','AI editing loop'), hub: 'model',
			stages: {
				source: stage('left',3,['TypeScript','HTML'],t('Текст','Text'),t('Браузерные API','Browser APIs'),
					t('Найду текст на странице и запомню позицию каждого слова.', 'I’ll map words to their positions on the page.')),
				model: stage('left',5,['OpenAI API'],t('ИИ-редактор','AI editor'),t('Работа с ИИ','AI integration'),
					t('Передам модели контекст и попрошу вернуть спорные фразы с объяснениями.', 'I’ll supply context and ask the model to explain each flagged phrase.')),
				edits: stage('right',3,['Vue','CSS'],t('Правки','Edits'),t('Интерфейсы','Frontend'),
					t('Подчеркну опечатку в исходном тексте и покажу варианты замены.', 'I’ll underline each typo in context and offer replacements.')),
				feedback: stage('right',4,['PostgreSQL'],t('Решения','Decisions'),t('Обратная связь','Feedback'),
					t('Запомню отклонённую подсказку и учту выбор автора при следующей проверке.', 'I’ll save dismissed suggestions and include that feedback in the next check.')),
				terms: stage('left',1,['pgvector'],t('Термины','Terms'),t('Семантический поиск','Semantic search'),
					t('Подберу подходящие примеры употребления из словаря редакции.', 'I’ll retrieve usage examples from the editorial glossary.')),
				style: stage('right',0,['Prompt engineering'],t('Стиль','Style'),t('Настройка модели','Prompt design'),
					t('Проверю варианты замены по правилам конкретного издания.', 'I’ll compare proposed edits with the publication’s style guide.')),
				approval: stage('right',5,['React'],t('Редактор','Reviewer'),t('Согласование','Review workflow'),
					t('Спорные изменения оставлю на решение редактора до публикации.', 'I’ll route disputed changes to an editor before publication.')),
				glossary: stage('left',0,['Embeddings'],t('Словари','Glossaries'),t('Индексация','Indexing'),
					t('Проиндексирую отдельные словари для каждого бренда.', 'I’ll index a separate glossary for each brand.')),
				policy: stage('left',2,['RAG'],t('Правила','Policy'),t('Поиск по документам','Document retrieval'),
					t('Найду нужный раздел редполитики и приложу ссылку к рекомендации.', 'I’ll cite the relevant section of the style guide alongside each suggestion.')),
				publish: stage('right',6,['REST'],t('Выпуск','Publish'),t('Интеграция с CMS','CMS integration'),
					t('Отправлю в CMS только согласованную версию материала.', 'I’ll send only the approved version to the CMS.')),
				samples: stage('left',7,['LLM evals'],t('Оценка','Evals'),t('Оценка ИИ','AI evaluation'),
					t('Проверю новую версию на реальных ошибках и отклонённых правках.', 'I’ll benchmark changes against real errors and rejected edits.')),
				api: stage('left',6,['OpenAPI'],t('API команд','Team API'),t('Подключение команд','Team integration'),
					t('Подключу внешние редакции через единый API с разными наборами правил.', 'I’ll give external teams one API with separate policies.')),
				agents: stage('left',4,['Agent workflows'],t('Агенты','Agents'),t('Оркестрация ИИ','AI orchestration'),
					t('Разделю длинный текст между агентами и сохраню контекст разделов.', 'I’ll split long documents between agents while keeping section context.')),
				quality: stage('right',2,['Vitest','Automation'],t('Фильтр','Filter'),t('Автопроверки','Automated checks'),
					t('Уберу повторы и отсеку правки, которые меняют ссылки или числа.', 'I’ll remove duplicates and reject edits that alter links or numbers.')),
				audit: stage('right',1,['Grafana'],t('Аналитика','Analytics'),t('Метрики качества','Quality metrics'),
					t('Сравню долю принятых подсказок между командами и версиями модели.', 'I’ll compare acceptance rates across teams and model versions.')),
			},
			scopes: [
				{name: t('Автор','Writer'),summary: t('Автор отклоняет подсказку. В следующей проверке учту его выбор.', 'I’ll feed the writer’s decisions back into the next check.'),routes: [['source','model','edits','feedback','model']]},
				{name: t('Редакция','Team'),summary: t('Подключу словарь команды, правила стиля и проверку редактором.', 'I’ll add shared terms, style checks and an editor’s review.'),routes: [review,...team]},
				{name: t('Издательство','Publisher'),summary: t('У каждого издания свои правила. Решения редакторов пополняют набор тестов.', 'Each title has its own policy. Editorial decisions become test cases.'),routes: [review,...team,...publishing]},
				{name: t('Платформа','Platform'),summary: t('Агенты проверяют текст параллельно. Сравню качество по командам и версиям ИИ.', 'Agents check sections in parallel. I’ll compare quality across teams and models.'),routes: [['source','agents','model','quality','edits','approval','feedback','model'],['api','agents'],['agents','samples'],...team,...publishing,['style','audit'],['quality','approval'],['edits','audit']]},
			],
		},
		{
			kind: 'delivery', name: t('Доставка','Delivery'), title: t('От корзины до двери','From cart to doorstep'), hub:'hub',
			stages: {
				cart: stage('left',3,['Flutter','Dart'],t('Корзина','Cart'),t('Мобильная разработка','Mobile development'),
					t('Сохраню адрес и корзину, даже если покупатель закроет приложение.', 'I’ll keep the cart and address when the app closes.')),
				stock: stage('left',2,['PostgreSQL'],t('Резерв','Reserve'),t('Транзакции','Transactions'),
					t('Зарезервирую товар одной операцией, чтобы не продать последнюю штуку дважды.', 'I’ll reserve the last item in a single transaction to avoid overselling.')),
				packing: stage('right',3,['React'],t('Сборка','Packing'),t('Интерфейс сборщика','Picking interface'),
					t('Соберу список товаров по порядку полок и отмечу замены.', 'I’ll order the pick list by aisle and flag substitutions.')),
				door: stage('right',5,['Firebase'],t('Получатель','Recipient'),t('Уведомления','Notifications'),
					t('Пришлю ссылку на заказ и сообщу о приближении курьера.', 'I’ll send the order link and notify the buyer as the courier approaches.')),
				shop: stage('left',4,['Redis'],t('Магазин','Store'),t('Поиск по адресу','Location search'),
					t('Подберу точку с нужными товарами в зоне доставки покупателя.', 'I’ll find a store that has the items and serves the buyer’s address.')),
				rider: stage('right',4,['WebSockets'],t('Курьер','Courier'),t('Геолокация','Location tracking'),
					t('Передам координаты курьера на карту без обновления страницы.', 'I’ll stream the courier’s location to the map.')),
				slot: stage('left',6,['REST'],t('Время','Time slot'),t('Интеграции','Integration'),
					t('Согласую свободное окно доставки при оформлении корзины.', 'I’ll reserve a delivery window during checkout.')),
				west: stage('left',1,['OpenAPI'],t('Склад А','Depot A'),t('Складские системы','Warehouse integration'),
					t('Подключу остатки первого склада и проверю время последней выгрузки.', 'I’ll integrate stock levels and check the timestamp of the last sync.')),
				east: stage('left',7,['Node.js'],t('Склад Б','Depot B'),t('Обмен данными','Data exchange'),
					t('Если в магазине не хватает товара, запрошу остатки со второго склада.', 'I’ll query the second depot when the store is short on stock.')),
				hub: stage('left',5,['NestJS'],t('Логистика','Routing'),t('Маршрутизация','Routing engine'),
					t('Сравню варианты по сроку и стоимости. При необходимости разделю заказ между складами.', 'I’ll compare cost and arrival times and split the order between depots if needed.')),
				dispatch: stage('right',6,['Kafka'],t('Диспетчер','Dispatch'),t('Обработка событий','Event processing'),
					t('Распределю доставки по свободным курьерам с учётом их текущих маршрутов.', 'I’ll assign deliveries based on courier availability and current routes.')),
				locker: stage('right',8,['Deep links'],t('Самовывоз','Pickup'),t('Выдача заказов','Order collection'),
					t('Дам покупателю ссылку на код получения заказа в выбранном пункте.', 'I’ll send a link to the pickup code for the selected location.')),
				sync: stage('left',0,['Automation'],t('Поставщики','Suppliers'),t('Автоматизация','Automation'),
					t('Настрою автоматическую загрузку новых партий от поставщиков.', 'I’ll automate shipment updates from suppliers.')),
				line: stage('right',0,['Kubernetes'],t('Межгород','Line haul'),t('Фоновые расчёты','Background jobs'),
					t('Вынесу в отдельные процессы расчёт рейсов между городами.', 'I’ll distribute intercity route planning across background workers.')),
				terminal: stage('right',1,['GraphQL'],t('Терминал','Terminal'),t('Агрегация данных','Data aggregation'),
					t('Объединю статусы перевозчиков и время прибытия на терминал.', 'I’ll combine carrier status and terminal arrival estimates.')),
				express: stage('right',2,['Push notifications'],t('Экспресс','Express'),t('Срочная доставка','Express delivery'),
					t('Сообщу о прибытии срочного заказа и передам его местному курьеру.', 'I’ll announce express arrivals and hand them to a local courier.')),
				returns: stage('left',8,['Prisma'],t('Возвраты','Returns'),t('Обратная логистика','Reverse logistics'),
					t('Отслежу возврат до склада. Верну товар в остатки только после приёмки.', 'I’ll track a return to the depot and restore stock only after inspection.')),
				pickup: stage('right',7,['Android'],t('Пункты','Pickup network'),t('Рабочее место оператора','Operator app'),
					t('Соберу приложение для сканирования посылок и передачи возвратов.', 'I’ll build an app for scanning parcels and processing returns.')),
			},
			scopes: [
				{name: t('Магазин','Store'), summary: t('Один магазин собирает заказ и отправляет его покупателю.', 'One store packs the order and sends it to the customer.'),routes: [['cart','stock','packing','door']]},
				{name: t('Район','District'), summary: t('Подберу магазин и свободное окно. Покупатель увидит курьера на карте.', 'I’ll find a store and a time slot. Customers can follow the courier on a map.'),routes: [local,['cart','slot','shop']]},
				{name: t('Город','City'), summary: t('Сравню склады и разделю заказ на посылки. Доступны курьер и самовывоз.', 'I’ll split orders across depots and offer courier delivery or pickup.'),routes: [local,['cart','slot','shop'],...city,['dispatch','locker']]},
				{name: t('Страна','Nationwide'), summary: t('Свяжу города, терминалы и пункты выдачи. Возвраты пойдут обратно на склад.', 'I’ll connect terminals and collection points across cities and route returns back to the depot.'), routes: [local,['cart','slot','shop'],...city,['sync','west','stock','line','terminal','express','door'],['terminal','rider'],['dispatch','pickup','locker'],['pickup','returns','east']]},
			],
		},
	];
}
