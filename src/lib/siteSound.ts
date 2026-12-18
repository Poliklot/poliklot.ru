import soundtrack from '../assets/audio/hero.mp3?url';

// Short gestures occupy 0–13 s. The rotor and four 24 s scores have
// identical audio on both sides of their loop points for gapless decoding.
const givenName = [6, 4, 3, 1, 0];
const surname = [0, 2, 3, 4, 5, 6, 4];
const cues = {
	impact: [7, 1.5], release: [8.5, .5], sweep: [9, 1],
	beam: [10, 1.5], wings: [11.5, .75], spark: [12.25, .75],
} as const;
const themes = [16, 41, 66, 91];
const period = 24;
const rotorStart = 13.25;
const rotorPeriod = 2;
const page = themes.length - 1;
const levels = {music: .8, effects: .8};
type Channel = keyof typeof levels;
let theme = page;
let enabled = false;
let mix: ReturnType<typeof createMix> | undefined;

// Even identical source material can differ slightly after MP3 compression.
// Blend the last 30 ms into the pre-roll before Web Audio acquires the buffer.
function joinLoops(buffer: AudioBuffer) {
	const frames = Math.round(.03 * buffer.sampleRate);
	for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
		const data = buffer.getChannelData(channel);
		for (const at of [...themes, rotorStart]) {
			const start = Math.round(at * buffer.sampleRate);
			const end = start + (at === rotorStart ? rotorPeriod : period) * buffer.sampleRate;
			for (let i = 1; i < frames; i++) {
				data[end - i] += (data[start - i] - data[end - i]) * (1 - i / frames);
			}
		}
	}
}

function createMix(context: AudioContext, buffer: AudioBuffer, phase: number) {
	joinLoops(buffer);
	const output = context.createGain();
	output.gain.value = 0;
	output.connect(context.destination);
	const channels = {music: context.createGain(), effects: context.createGain()};
	for (const channel of ['music', 'effects'] as const) {
		channels[channel].gain.value = levels[channel];
		channels[channel].connect(output);
	}
	function setVolume(channel: Channel, level: number) {
		channels[channel].gain.setTargetAtTime(level, context.currentTime, .02);
	}
	const last = new Map<string, number>();
	const start = context.currentTime + .012;

	function voice(volume: number, rate = 1, channel: Channel = 'effects') {
		const source = context.createBufferSource();
		source.buffer = buffer;
		source.playbackRate.value = rate;
		const gain = context.createGain();
		gain.gain.value = volume;
		source.connect(gain).connect(channels[channel]);
		return {source, gain: gain.gain};
	}

	function loop(at: number, length: number, level: number, offset = 0) {
		const {source, gain} = voice(level, 1, at === rotorStart ? 'effects' : 'music');
		source.loop = true;
		source.loopStart = at;
		source.loopEnd = at + length;
		source.start(start, at + offset);
		return {gain, rate: source.playbackRate};
	}

	// All stems follow one audio clock, independent of RAF, scrolling and
	// the animation pause button. Retargeting a fade preserves its level.
	const music = themes.map((at, i) => loop(at, period, Number(i === theme), phase));
	const rotor = loop(rotorStart, rotorPeriod, 0);
	function fade() {
		const now = context.currentTime;
		music.forEach(({gain}, i) => gain.setTargetAtTime(Number(i === theme), now, .24));
	}
	let spinning = false;
	function spin(velocity: number) {
		const speed = Math.min(1, Math.abs(velocity) / 7);
		if (!spinning && speed < .003) return;
		spinning = speed >= .003;
		const now = context.currentTime;
		rotor.gain.setTargetAtTime(spinning ? .84 * Math.sqrt(speed) : 0, now, .055);
		rotor.rate.setTargetAtTime(.64 + 1.4 * speed, now, .06);
	}

	function sound(key: string, offset: number, length: number, level: number, rate: number, cooldown: number) {
		if (!enabled || document.hidden || context.state !== 'running') return;
		const now = context.currentTime;
		if (now - (last.get(key) ?? -1) < cooldown) return;
		last.set(key, now);
		const {source, gain} = voice(0, rate);
		const end = now + length / rate;
		gain.linearRampToValueAtTime(level, now + .012);
		gain.setValueAtTime(level, end - .05);
		gain.linearRampToValueAtTime(0, end);
		source.start(now, offset, length);
	}
	const position = () => (phase + Math.max(0, context.currentTime - start)) % period;
	return {output: output.gain, sound, fade, spin, position, setVolume};
}

export function setTheme(scene = page) {
	if (theme === scene) return;
	theme = scene;
	mix?.spin(0);
	mix?.fade();
}

export function spin(velocity: number) {
	if (enabled && theme === 1) mix?.spin(velocity);
}

export function cue(key: keyof typeof cues, volume = 1, rate = 1) {
	const [at, duration] = cues[key];
	const wait = key === 'sweep' ? .42 : key === 'wings' ? .22 : .1;
	mix?.sound(key, at, duration, volume, rate, wait);
}

export function letter(row: number, index: number) {
	mix?.sound('letter', (row ? surname : givenName)[index], 1, .84, 1, .055);
}

async function load(context: AudioContext, phase: number) {
	const response = await fetch(soundtrack);
	if (!response.ok) throw new Error('Soundtrack unavailable');
	return createMix(context, await context.decodeAudioData(await response.arrayBuffer()), phase);
}

export function mountSound(controls: HTMLElement) {
	if (!window.AudioContext) return;
	// On iOS, explicitly requested music belongs to the media playback session.
	const {audioSession} = navigator as Navigator & {audioSession?: {type: string}};
	function playback(active: boolean) {
		if (!audioSession) return;
		try { audioSession.type = active ? 'playback' : 'auto'; } catch { /* Optional browser hint. */ }
	}
	const button = controls.querySelector<HTMLButtonElement>('.sound')!;
	const label = button.ariaLabel;
	let context: AudioContext | undefined;
	let loading: ReturnType<typeof load> | undefined;
	let timer: number | undefined;
	button.title = button.dataset.on!;
	for (const channel of ['music', 'effects'] as const) {
		const input = controls.querySelector<HTMLInputElement>('#' + channel)!;
		const value = input.previousElementSibling!;
		const key = 'poliklot:volume:' + channel;
		function update() {
			levels[channel] = input.valueAsNumber / 100;
			value.textContent = input.value + '%';
			input.setAttribute('aria-valuetext', input.value + '%');
			mix?.setVolume(channel, levels[channel]);
		}
		try {
			const stored = localStorage.getItem(key);
			if (stored !== null && /^([0-9]{1,2}|100)$/.test(stored)) input.value = stored;
		} catch { /* Storage is optional in private tabs. */ }
		update();
		input.addEventListener('input', update);
		input.addEventListener('change', () => {
			try { localStorage.setItem(key, input.value); } catch { /* Session only. */ }
		});
	}
	controls.hidden = false;

	function sync() {
		if (!context) return;
		window.clearTimeout(timer);
		const now = context.currentTime;
		if (enabled && !document.hidden) {
			playback(true);
			mix?.output.setTargetAtTime(.925, now, .045);
			if (context.state !== 'running') void context.resume();
		} else {
			mix?.spin(0);
			mix?.output.setTargetAtTime(0, now, .012);
			timer = window.setTimeout(() => {
				void context?.suspend();
				playback(false);
			}, 100);
		}
	}
	document.addEventListener('visibilitychange', sync);
	// WebKit can require a new gesture after a full document navigation.
	// Only resume a session that the listener already turned on in this tab.
	function wake(event: Event) {
		if (enabled && context && context.state !== 'running' && !document.hidden && !button.contains(event.target as Node)) {
			void context.resume();
		}
	}
	document.addEventListener('click', wake, true);
	document.addEventListener('touchend', wake, {capture: true, passive: true});
	document.addEventListener('keydown', wake, true);

	async function toggle(on: boolean, phase = 0) {
		enabled = on;
		button.ariaPressed = String(enabled);
		button.title = enabled ? button.dataset.off! : button.dataset.on!;
		button.ariaLabel = label;
		if (!enabled) return sync();
		try {
			// Unlock inside the gesture. No request or audio graph before opt-in.
			context ??= new AudioContext();
			sync();
			if (mix) return;
			button.ariaBusy = 'true';
			mix = await (loading ??= load(context, phase));
			sync();
		} catch {
			loading = undefined;
			enabled = false;
			button.ariaPressed = 'false';
			button.ariaLabel = button.title = button.dataset.retry!;
			sync();
		} finally {
			button.ariaBusy = 'false';
		}
	}
	button.addEventListener('click', () => void toggle(!enabled));

	// Carry an explicit opt-in across internal links in this tab only.
	// An unrelated visit still opens silently, even after a previous session.
	const key = 'poliklot:score';
	window.addEventListener('pagehide', () => {
		try {
			if (enabled && mix) sessionStorage.setItem(key, String(mix.position()));
			else sessionStorage.removeItem(key);
		} catch { /* Private browsing may disable storage. */ }
	});
	window.addEventListener('pageshow', event => {
		let position;
		try {
			position = sessionStorage.getItem(key);
			sessionStorage.removeItem(key);
		} catch { return; }
		if (event.persisted) {
			void toggle(position !== null);
		} else if (position !== null && document.referrer.startsWith(location.origin + '/') && !context) {
			const phase = Number(position);
			if (phase >= 0 && phase < period) void toggle(true, phase);
		}
	});
}
