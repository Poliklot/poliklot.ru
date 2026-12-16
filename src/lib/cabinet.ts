// The portal returns to whichever invitation the reader used.
export function connectCabinet(dialog: HTMLDialogElement, reduced: MediaQueryList) {
	const shortcut = document.querySelector<HTMLAnchorElement>('.work-actions a[href="#cabinet"]')!;
	const tablet = document.querySelector<HTMLAnchorElement>('.handoff')!;
	const close = dialog.querySelector<HTMLAnchorElement>('.close')!;
	const finale = tablet.closest<HTMLElement>('.finale')!;
	const surface = dialog.querySelector<HTMLElement>('.surface')!;
	const restoration = history.scrollRestoration;
	let launcher = shortcut;
	let flight: Animation | undefined;
	let pressedBackdrop = false;

	// Without JS the #cabinet fragment reveals the same form in the page.
	dialog.removeAttribute('open');
	dialog.querySelector<HTMLElement>('.bezel')!.autofocus = true;

	// A reader can scroll past the ending. Never darken a page after the
	// invitation has left the viewport, or after the demo has been tried.
	const spotlight = new IntersectionObserver(([entry]) => {
		finale.toggleAttribute('data-spot', entry.intersectionRatio >= .9);
	}, {threshold: .9, rootMargin: '-68px 0px 0px'});
	spotlight.observe(finale);
	finale.addEventListener('animationstart', event => {
		if (!event.animationName.startsWith('close-up')) return;
		const box = finale.getBoundingClientRect();
		const rise = (innerHeight - box.height) / 2 + 34 - box.top;
		finale.style.setProperty('--rise', Math.max(-box.height * 2, Math.min(box.height * 2, rise)) + 'px');
	});
	finale.addEventListener('animationend', event => {
		if (event.animationName.startsWith('close-up')) {
			spotlight.disconnect();
			delete finale.dataset.spot;
		}
	});

	function transition(entering: boolean) {
		const interrupted = flight?.playState === 'running' ? getComputedStyle(dialog).transform : undefined;
		flight?.cancel();
		delete dialog.dataset.opening;
		dialog.toggleAttribute('data-closing', !entering);
		const start = launcher.getBoundingClientRect();
		const end = dialog.getBoundingClientRect();
		function finish() {
			delete dialog.dataset.opening;
			if (!entering) {
				dialog.close();
				delete dialog.dataset.closing;
				history.scrollRestoration = restoration;
				launcher.focus({preventScroll: true});
			}
		}

		if (reduced.matches || start.bottom <= 0 || start.top >= innerHeight) return finish();

		const x = start.left + start.width / 2 - end.left - end.width / 2;
		const y = start.top + start.height / 2 - end.top - end.height / 2;
		const folded = `translate(${x}px, ${y}px) rotate(${launcher === tablet ? -5 : 0}deg) scale(${start.width / end.width}, ${start.height / end.height})`;
		if (entering) dialog.dataset.opening = '';
		flight = dialog.animate(
			[{transform: interrupted ?? (entering ? folded : 'none')}, {transform: entering ? 'none' : folded}],
			entering
				? {duration: 510, easing: 'cubic-bezier(.28,.65,.25,1)'}
				: {duration: 320, easing: 'cubic-bezier(.39,.02,.37,1)'},
		);
		flight.onfinish = finish;
	}

	function open(from: HTMLAnchorElement) {
		launcher = from;
		if (!dialog.open) {
			dialog.showModal();
			surface.scrollTop = 0;
		}
		transition(true);
		spotlight.disconnect();
		delete finale.dataset.spot;
		tablet.dataset.visited = '';
	}

	function dismiss() {
		if (dialog.hasAttribute('data-closing')) return;
		dialog.dataset.closing = '';
		if (history.state?.cabinetSource) {
			history.back();
		} else {
			history.replaceState(history.state, '', close.hash);
			transition(false);
		}
	}

	for (const link of [shortcut, tablet]) {
		link.addEventListener('click', (event) => {
			if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
			event.preventDefault();
			// WebKit otherwise scrolls to the old fragment during the return flight.
			history.scrollRestoration = 'manual';
			history.pushState({cabinetSource: link === tablet ? 'panel' : 'cover'}, '', link.hash);
			open(link);
		});
	}
	close.addEventListener('click', (event) => {
		event.preventDefault();
		dismiss();
	});
	dialog.addEventListener('cancel', (event) => {
		event.preventDefault();
		dismiss();
	});
	function onBackdrop(event: MouseEvent) {
		if (event.target !== dialog) return false;
		const box = dialog.getBoundingClientRect();
		return event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom;
	}
	dialog.addEventListener('pointerdown', (event) => {
		pressedBackdrop = onBackdrop(event);
	});
	dialog.addEventListener('click', (event) => {
		if (pressedBackdrop && onBackdrop(event)) dismiss();
	});

	function navigate() {
		if (location.hash === tablet.hash) {
			const link = history.state?.cabinetSource === 'panel' && tablet.getClientRects().length ? tablet : shortcut;
			link.scrollIntoView({block: 'center', behavior: 'instant'});
			open(link);
		} else if (dialog.open) {
			transition(false);
		}
	}
	window.addEventListener('hashchange', navigate);
	if (location.hash === tablet.hash) window.addEventListener('pageshow', navigate, {once: true});
}
