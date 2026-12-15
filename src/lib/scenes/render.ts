import common from './common.glsl?raw';
import iris from './iris.frag?raw';
import sky from './sky.frag?raw';
import cityVertex from './city.vert?raw';
import city from './city.frag?raw';
import night from './night.frag?raw';
import flight from './flight.glsl?raw';
import eagleVertex from './eagle.vert?raw';
import eagle from './eagle.frag?raw';
import birdsVertex from './birds.vert?raw';
import birds from './birds.frag?raw';
import figure from './foreground.frag?raw';

const screen = `
void main() {
	vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.);
	gl_Position = vec4(p, 0., 1.);
}`;

export function createStage(canvas: HTMLCanvasElement) {
	const gl = canvas.getContext('webgl2', {antialias: false, depth: false, powerPreference: 'low-power'});
	if (!gl) return;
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
	gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);

	const layer = (fragment: string, vertex = screen, count = 3, instances = 1) => {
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
		if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
			const message = gl.getAttachedShaders(program)?.map(shader => gl.getShaderInfoLog(shader)).join(' ');
			gl.deleteProgram(program);
			throw new Error(message || 'Could not link scene');
		}
		gl.useProgram(program);
		gl.uniform1i(gl.getUniformLocation(program, 'field'), 1);
		const clock = gl.getUniformLocation(program, 'time');
		const gaze = gl.getUniformLocation(program, 'look');
		const belt = gl.getUniformLocation(program, 'belt');
		return (time: number, x: number, y: number, pin: number[]) => {
			gl.useProgram(program);
			gl.uniform1f(clock, time);
			gl.uniform2f(gaze, x, y);
			gl.uniform2fv(belt, pin);
			gl.drawArraysInstanced(gl.TRIANGLES, 0, count, instances);
		};
	};

	const foreground = layer(figure);
	const passes = [
		() => [layer(iris)],
		() => [layer(sky), layer(city, cityVertex, 18, 5)],
		() => [
			layer(night), layer(flight + eagle, flight + eagleVertex, 70 * 36 * 6),
			layer(birds, flight + birdsVertex, 2400 * 12),
		],
	];
	const programs: ReturnType<typeof layer>[][] = [];
	let current = -1;
	return (scene: number, image: HTMLImageElement, pin: number[]) => {
		if (current !== scene) {
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
			gl.generateMipmap(gl.TEXTURE_2D);
			current = scene;
		}
		const layers = programs[scene] ??= passes[scene]();
		return (time: number, x: number, y: number) => {
			gl.clear(gl.COLOR_BUFFER_BIT);
			gl.enable(gl.SCISSOR_TEST);
			if (scene !== 2) gl.scissor(320, 0, 1024, 736);
			else gl.scissor(0, 0, 1536, 736);
			for (const draw of layers) draw(time, x, y, pin);
			gl.scissor(pin[0] - 196 - 24, 736 - pin[1] - 99, 48, 151);
			foreground(time, x, y, pin);
			gl.disable(gl.SCISSOR_TEST);
		};
	};
}
