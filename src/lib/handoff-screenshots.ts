// Text, copy buttons and arrows share the same CSS pixel coordinates,
// independent of the capture's pixel density.
type Box = [x: number, y: number, width: number, height: number];
export type Value = {box: Box; value: string};
export function text(value: string, x: number, baseline: number, width: number, size = 14, color = '#1c212b') {
	const node = document.createElementNS('http://www.w3.org/2000/svg', 'text');
	node.setAttribute('x', String(x));
	node.setAttribute('y', String(baseline));
	node.setAttribute('fill', color);
	node.setAttribute('font-size', String(size));
	node.textContent = value;
	// Keep long values inside the single-line control, just as in the actual
	// form. The button copies the full string, also available in the article.
	return `<svg x="${x}" y="${baseline - size}" width="${width}" height="${size + 5}" viewBox="${x} ${baseline - size} ${width} ${size + 5}" overflow="hidden">${new XMLSerializer().serializeToString(node)}</svg>`;
}

function copyAreas(figure: HTMLElement, values: Value[], width: number, height: number) {
	const fields = figure.querySelector('[data-shot-fields]')!;
	for (const {box: [x, y, w, h], value} of values) {
		const button = document.createElement('button');
		button.type = 'button';
		button.dataset.shotCopy = value;
		button.title = `Скопировать «${value}»`;
		button.setAttribute('aria-label', button.title);
		Object.assign(button.style, {
			left: `${100 * x / width}%`, top: `${100 * y / height}%`,
			width: `${100 * w / width}%`, height: `${100 * h / height}%`,
		});
		fields.append(button);
	}
}

// All dialogs for the same role share a single download and PNG conversion.
const pending = new Map<string, Promise<string>>();
export function background(src: string) {
	const capture = pending.get(src) ?? loadBackground(src).finally(() => pending.delete(src));
	pending.set(src, capture);
	return capture;
}

async function loadBackground(src: string) {
	const response = await fetch(src);
	if (!response.ok) throw new Error('Screenshot unavailable');
	const png = await response.blob();
	const reader = new FileReader();
	return new Promise<string>((resolve, reject) => {
		reader.onload = () => resolve(reader.result as string);
		reader.onerror = () => reject(reader.error);
		reader.readAsDataURL(png);
	});
}

export async function personalize(figure: HTMLElement, overlay: string, values: Value[], alt: string) {
	const image = figure.querySelector('img')!;
	figure.style.visibility = 'hidden';
	try {
		const png = await background(image.src);
		show(figure, values, {png, overlay, alt: image.alt + ' ' + alt});
		figure.style.removeProperty('visibility');
	} catch {
		figure.remove();
	}
}

export function show(figure: HTMLElement, values: Value[], custom: {png?: string; overlay: string; alt: string; extraHeight?: number}) {
	const link = figure.querySelector('a')!;
	const image = link.querySelector('img')!;
	const viewBox = figure.querySelector<SVGSVGElement>('[data-shot-fields] > svg')!.viewBox.baseVal;
	const {width, height: originalHeight} = viewBox;
	const {png, overlay, alt, extraHeight = 0} = custom;
	const height = originalHeight + extraHeight;
	if (extraHeight) {
		// Additional table rows push the footer and its arrow down together.
		viewBox.y = -extraHeight;
		viewBox.height = height;
		const pixels = Math.round(height * Number(link.dataset.pswpWidth) / width);
		link.dataset.pswpHeight = String(pixels);
		image.height = pixels;
	}
	copyAreas(figure, values, width, height);
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${link.dataset.pswpWidth}" height="${link.dataset.pswpHeight}" viewBox="0 0 ${width} ${height}" font-family="Arial,sans-serif">
		${png ? `<image id="screen" href="${png}" width="${width}" height="${originalHeight}"/>` : ''}${overlay}</svg>`;

	// CSP allows data: images. A blob URL also works for opening a new tab.
	image.src = link.dataset.pswpSrc = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
	link.href = URL.createObjectURL(new Blob([svg], {type: 'image/svg+xml'}));
	image.alt = alt;
	link.setAttribute('aria-label', `Увеличить скриншот. ${alt}`);
}

// Copy one row per recipient from the original capture. The last row
// also includes the rest of the table and any controls below it.
export function tableRow(rowTop: number, rowHeight: number, index: number, count: number) {
	const y = rowTop + index * rowHeight;
	const clip = index === count - 1 ? '100%' : rowHeight;
	return `<svg y="${y}" height="${clip}" overflow="hidden"><use href="#screen" y="-${rowTop}"/></svg>`;
}
