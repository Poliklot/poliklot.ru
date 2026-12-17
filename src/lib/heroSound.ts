import soundtrack from '../assets/audio/hero.mp3?url';

// One audio sprite. The first seven seconds hold the individual notes from
// the film (A3, D4, E4, F#4, A4, B4, D5). The surname has the same melody in RU and EN.
const givenName = [6, 4, 3, 1, 0];
const surname = [0, 2, 3, 4, 5, 6, 4];
const cues = {
	impact: [7, 1.5], release: [8.5, .5], sweep: [9, 1],
	beam: [10, 1.5], wings: [11.5, .75], spark: [12.25, .75],
} as const;

async function load(context: AudioContext) {
	const response = await fetch(soundtrack);
	if (!response.ok) throw new Error('Soundtrack unavailable');
	return context.decodeAudioData(await response.arrayBuffer());
}

export function heroSound(button: HTMLButtonElement) {
	const label = button.ariaLabel;
	let context: AudioContext | undefined;
	let loading: Promise<AudioBuffer> | undefined;
	let buffer: AudioBuffer | undefined;
	let output: GainNode | undefined;
	let air: AudioBufferSourceNode | undefined;
	let enabled = false, running = false;
	let lastNote = -1;
	const last = new Map<string, number>();
	button.title = button.dataset.on!;

	function play(start: number, duration: number, volume: number, rate = 1) {
		if (!output || !context || !buffer) return;
		const source = context.createBufferSource();
		source.buffer = buffer;
		source.playbackRate.value = rate;
		const gain = context.createGain();
		gain.gain.value = volume;
		source.connect(gain).connect(output);
		source.start(0, start, duration);
	}

	function cue(key: keyof typeof cues, volume = 1, rate = 1) {
		if (!output || !context) return;
		const now = context.currentTime;
		const cooldown = key === 'sweep' ? .42 : key === 'wings' ? .22 : .1;
		if (now - (last.get(key) ?? -1) < cooldown) return;
		last.set(key, now);
		const [start, duration] = cues[key];
		play(start, duration, volume, rate);
	}

	function letter(row: number, index: number, manual: boolean) {
		if (!output || !context || context.currentTime - lastNote < .055) return;
		lastNote = context.currentTime;
		play((row ? surname : givenName)[index], 1, manual ? .96 : .35);
	}

	function sync(active: boolean) {
		running = active;
		if (!context || !buffer) return;
		const now = context.currentTime;
		if (enabled && running) {
			if (output) return;
			if (context.state !== 'running') void context.resume();
			output = context.createGain();
			output.gain.value = .72;
			output.connect(context.destination);
			air = context.createBufferSource();
			air.buffer = buffer;
			air.loop = true;
			air.loopStart = 13;
			air.loopEnd = 19;
			air.onended = () => {
				if (!output) void context?.suspend();
			};
			air.connect(output);
			air.start(0, air.loopStart);
			last.clear();
		} else if (output) {
			// Retire the entire mix, including the tails of overlapping notes.
			output.gain.setTargetAtTime(0, now, .009);
			air?.stop(now + .06);
			air = undefined;
			output = undefined;
		} else {
			void context.suspend();
		}
	}

	button.addEventListener('click', async () => {
		enabled = !enabled;
		button.ariaPressed = String(enabled);
		button.title = enabled ? button.dataset.off! : button.dataset.on!;
		button.ariaLabel = label;
		if (!enabled) {
			sync(running);
			return;
		}
		try {
			// Unlock Web Audio in the user gesture, before awaiting the asset.
			context ??= new AudioContext();
			button.ariaBusy = 'true';
			const [decoded] = await Promise.all([loading ??= load(context), context.resume()]);
			buffer = decoded;
			sync(running);
			cue('beam', .44);
		} catch {
			loading = undefined;
			enabled = false;
			button.ariaPressed = 'false';
			button.ariaLabel = button.title = button.dataset.retry!;
			void context?.suspend();
		} finally {
			button.ariaBusy = 'false';
		}
	});
	return {sync, cue, letter};
}
