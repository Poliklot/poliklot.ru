import common from './common.glsl?raw';
import ember from './ember.glsl?raw';
import iris from './iris.frag?raw';
import beam from './beam.glsl?raw';
import sky from './sky.frag?raw';
import cityVertex from './city.vert?raw';
import city from './city.frag?raw';
import night from './night.frag?raw';
import flight from './flight.glsl?raw';
import eagleVertex from './eagle.vert?raw';
import eagle from './eagle.frag?raw';
import birdsVertex from './birds.vert?raw';
import birds from './birds.frag?raw';
import sortie from './sortie.glsl?raw';
import sparksVertex from './sparks.vert?raw';
import sparks from './sparks.frag?raw';
import figure from './foreground.frag?raw';
import {flockSize, type Flock, type Iris, type Tower} from './interaction';

export interface Motion {
	time: number;
	x: number;
	y: number;
	nearX: number;
	nearY: number;
	iris: Iris;
	flock: Flock;
	tower: Tower;
}

const screen = `
void main() {
	vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.);
	gl_Position = vec4(p, 0., 1.);
}`;

export function createStage(canvas: HTMLCanvasElement, images: NodeListOf<HTMLImageElement>, ready: (scene: number) => void) {
	// Match the small phone plates at about two samples per CSS pixel.
	// Geometry, gestures and material coordinates stay in painting space.
	const density = matchMedia('(pointer: coarse) and (max-width: 47rem)').matches ? .75 : 1;
	canvas.width = 1536 * density;
	canvas.height = 908 * density;
	const gl = canvas.getContext('webgl2', {antialias: false, depth: false, powerPreference: 'low-power'});
	if (!gl) return;
	const parallel = gl.getExtension('KHR_parallel_shader_compile');
	gl.enable(gl.BLEND);
	gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

	// A single volume of repeatable noise. The GPU interpolates between slices.
	const noise = new Uint8Array(64 ** 3 * 2);
	for (let i = 0; i < noise.length; i += 65536) crypto.getRandomValues(noise.subarray(i, i + 65536));
	gl.activeTexture(gl.TEXTURE1);
	gl.bindTexture(gl.TEXTURE_3D, gl.createTexture());
	gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
	gl.texImage3D(gl.TEXTURE_3D, 0, gl.RG8, 64, 64, 64, 0, gl.RG, gl.UNSIGNED_BYTE, noise);
	gl.activeTexture(gl.TEXTURE0);

	// Each painting is immutable. Replacing the pixels in a texture still
	// used by the last frame stalls the GPU on every turn, even on a revisit.
	const textures: WebGLTexture[] = [];
	const upload = (index: number) => {
		const texture = gl.createTexture();
		gl.bindTexture(gl.TEXTURE_2D, texture);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, images[index]);
		gl.generateMipmap(gl.TEXTURE_2D);
		textures[index] = texture;
	};

	const compile = (fragment: string, vertex = screen, count = 3, instances = 1, mode: number = gl.TRIANGLES) => {
		const program = gl.createProgram();
		for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
			const shader = gl.createShader(type);
			if (!shader) throw new Error('Shader unavailable');
			gl.shaderSource(shader, common + source);
			gl.compileShader(shader);
			gl.attachShader(program, shader);
			gl.deleteShader(shader);
		}
		gl.linkProgram(program);
		return {program, count, instances, mode};
	};

	const layer = ({program, count, instances, mode}: ReturnType<typeof compile>) => {
		if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
			const message = gl.getAttachedShaders(program)?.map(shader => gl.getShaderInfoLog(shader)).join(' ');
			const reason = message?.trim() || gl.getProgramInfoLog(program);
			gl.deleteProgram(program);
			throw new Error(reason || 'Could not link scene');
		}
		gl.useProgram(program);
		gl.uniform1i(gl.getUniformLocation(program, 'field'), 1);
		gl.uniform1f(gl.getUniformLocation(program, 'density'), density);
		const clock = gl.getUniformLocation(program, 'time');
		const gaze = gl.getUniformLocation(program, 'look');
		const belt = gl.getUniformLocation(program, 'belt');
		const offset = gl.getUniformLocation(program, 'offset');
		const repair = gl.getUniformLocation(program, 'repair');
		const attention = gl.getUniformLocation(program, 'attention');
		const ignition = gl.getUniformLocation(program, 'ignition');
		const pulse = gl.getUniformLocation(program, 'beam');
		const spin = gl.getUniformLocation(program, 'spin');
		const swarm = gl.getUniformLocation(program, 'swarm');
		const progress = gl.getUniformLocation(program, 'progress[0]');
		const origins = gl.getUniformLocation(program, 'origins[0]');
		return (m: Motion, pin: number[], fill = false) => {
			gl.useProgram(program);
			gl.uniform1f(clock, m.time);
			if (gaze) gl.uniform2f(gaze, m.x, m.y);
			if (belt) {
				gl.uniform2fv(belt, pin);
				gl.uniform2f(offset, m.nearX, m.nearY);
				gl.uniform1i(repair, Number(fill));
			}
			if (attention) gl.uniform3f(attention, m.iris.x, m.iris.y, m.iris.lock);
			if (ignition) gl.uniform2f(ignition, m.iris.fire, m.iris.pulse);
			if (pulse) gl.uniform2f(pulse, m.tower.shot, m.tower.charge);
			if (spin) gl.uniform4f(spin, m.tower.angle, m.tower.pull, m.tower.lift, m.tower.tier);
			if (swarm) gl.uniform3f(swarm, m.flock.jaw, m.flock.power, m.flock.flash);
			if (progress) {
				if (!m.flock.jaw) return;
				gl.uniform1fv(progress, m.flock.progress);
				gl.uniform2fv(origins, m.flock.origins);
			}
			gl.drawArraysInstanced(mode, 0, count, instances);
		};
	};

	const actor = compile(ember + figure);
	let front: ReturnType<typeof layer> | undefined;
	const path = flight + `uniform float progress[${flockSize}]; uniform vec2 origins[${flockSize}];\n` + sortie;
	const passes = [
		[compile(ember + iris)],
		[compile(beam + sky), compile(beam + city, cityVertex, 30, 5)],
		[
			compile(night), compile(flight + eagle, flight + eagleVertex, 70 * 36 * 6),
			compile(sparks, path + sparksVertex, 80, flockSize, gl.POINTS),
			compile(birds, path + birdsVertex, 6, flockSize),
		],
	];
	// Keep the painting and 2D cloak live while the driver compiles.
	// Reading LINK_STATUS or uniforms before completion blocks the UI.
	const programs: ReturnType<typeof layer>[][] = [];
	const prepare = async (scene: number) => {
		await images[scene].decode();
		const pending = [actor, ...passes[scene]];
		do {
			await new Promise<number>(requestAnimationFrame);
			if (gl.isContextLost()) return;
		} while (parallel && pending.some(({program}) => !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)));
		front ??= layer(actor);
		programs[scene] = passes[scene].map(layer);
		upload(scene);
		ready(scene);
	};
	// Upload at most one full-size texture per frame.
	const warm = async () => {
		for (let scene = 0; scene < passes.length; scene++) {
			await prepare(scene).catch(error => console.warn('Hero scene unavailable', error));
			if (gl.isContextLost()) break;
		}
	};
	void warm();
	const clip = (x: number, y: number, width: number, height: number) =>
		gl.scissor(x * density, y * density, width * density, height * density);
	return (scene: number, pin: number[]) => {
		const foreground = front;
		const layers = programs[scene];
		const texture = textures[scene];
		if (!foreground || !layers || !texture) return;
		return (m: Motion) => {
			gl.bindTexture(gl.TEXTURE_2D, texture);
			gl.clear(gl.COLOR_BUFFER_BIT);
			gl.enable(gl.SCISSOR_TEST);
			clip(0, 0, 944, 484);
			foreground(m, pin, true);
			if (scene === 1) clip(128, 48, 1408, 860);
			else if (scene === 0) clip(0, 0, 1536, 908);
			else clip(0, 140, 1536, 768);
			for (const draw of layers) draw(m, pin);
			clip(0, 0, 944, 608);
			foreground(m, pin);
			gl.disable(gl.SCISSOR_TEST);
		};
	};
}
