// The hero's living background: three glowing ribbons in the logo's colours (cyan → violet → pink) flowing like
// the FlowState waves, a bright orb riding the middle one, and a field of drifting light specks. It leans a little
// toward the pointer and fades as you scroll away. Skipped with Reduce Motion, on tiny screens, or without WebGL.
import * as THREE from 'three';

const canvas = document.getElementById('hero3d');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (canvas && !reduce && !(innerWidth > 0 && innerWidth <= 300)) start();

function start() {
	let renderer;
	try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); }
	catch { return; }
	renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
	const scene = new THREE.Scene();
	const camera = new THREE.PerspectiveCamera(45, 1, .1, 100);
	camera.position.set(0, 0, 11);

	// ---------- the ribbons ----------
	const ribbonVert = /* glsl */`
		uniform float uTime; uniform float uAmp; uniform float uPhase;
		varying vec2 vUv; varying float vWave;
		void main() {
			vUv = uv;
			vec3 p = position;
			float x = p.x;
			float w = sin(x * .42 + uTime * .55 + uPhase) * 1.25 + sin(x * .9 - uTime * .35 + uPhase * 2.) * .42;
			p.y += w * uAmp;
			p.z += cos(x * .35 + uTime * .4 + uPhase) * 1.2;
			vWave = w;
			gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
		}`;
	const ribbonFrag = /* glsl */`
		uniform float uAlpha; uniform float uTime;
		varying vec2 vUv; varying float vWave;
		vec3 grad(float t) {
			vec3 a = vec3(.122, .878, 1.), b = vec3(.482, .361, 1.), c = vec3(1., .31, .847);
			return t < .5 ? mix(a, b, t * 2.) : mix(b, c, (t - .5) * 2.);
		}
		void main() {
			float edge = smoothstep(0., .5, vUv.y) * smoothstep(1., .5, vUv.y);
			float ends = smoothstep(0., .12, vUv.x) * smoothstep(1., .82, vUv.x);
			float shimmer = .75 + .25 * sin(vUv.x * 30. - uTime * 2.);
			vec3 col = grad(clamp(vUv.x + vWave * .05, 0., 1.)) * (1.15 + .25 * shimmer);
			gl_FragColor = vec4(col, pow(edge, 1.6) * ends * uAlpha);
		}`;
	const ribbons = [
		{ h: .34, amp: 1.0, phase: 0., alpha: .5, y: 1.6, z: -1 },
		{ h: .85, amp: 1.0, phase: .9, alpha: .95, y: 0, z: 0 },
		{ h: .28, amp: 1.0, phase: 1.9, alpha: .4, y: -1.7, z: -1.5 },
	].map(r => {
		const mat = new THREE.ShaderMaterial({
			vertexShader: ribbonVert, fragmentShader: ribbonFrag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
			uniforms: { uTime: { value: 0 }, uAmp: { value: r.amp }, uPhase: { value: r.phase }, uAlpha: { value: r.alpha } },
		});
		const mesh = new THREE.Mesh(new THREE.PlaneGeometry(22, r.h, 260, 1), mat);
		mesh.position.set(0, r.y - .9, r.z);
		scene.add(mesh);
		return { mesh, mat, r };
	});

	// ---------- the orb, riding the middle wave ----------
	const glowTex = (() => {
		const c = document.createElement('canvas'); c.width = c.height = 128;
		const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
		gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.25, 'rgba(230,220,255,.9)'); gr.addColorStop(.5, 'rgba(160,120,255,.35)'); gr.addColorStop(1, 'rgba(120,90,255,0)');
		g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
		return new THREE.CanvasTexture(c);
	})();
	const orb = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
	orb.scale.set(1.5, 1.5, 1);
	scene.add(orb);

	// ---------- drifting specks ----------
	const N = innerWidth < 700 ? 260 : 600;
	const pos = new Float32Array(N * 3), seed = new Float32Array(N);
	for (let i = 0; i < N; i++) {
		pos[i * 3] = (Math.random() - .5) * 26; pos[i * 3 + 1] = (Math.random() - .5) * 14; pos[i * 3 + 2] = (Math.random() - .5) * 10 - 2;
		seed[i] = Math.random() * 10;
	}
	const pg = new THREE.BufferGeometry();
	pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
	pg.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
	const pmat = new THREE.ShaderMaterial({
		transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
		uniforms: { uTime: { value: 0 }, uPx: { value: renderer.getPixelRatio() } },
		vertexShader: `uniform float uTime; uniform float uPx; attribute float aSeed; varying float vA;
			void main(){ vec3 p = position; p.y += sin(uTime*.3 + aSeed)*.4; p.x += cos(uTime*.2 + aSeed)*.3;
			vec4 mv = modelViewMatrix * vec4(p,1.); gl_Position = projectionMatrix * mv;
			vA = .35 + .65 * (.5 + .5*sin(uTime*1.5 + aSeed*3.));
			gl_PointSize = (2.2 + mod(aSeed,1.)*2.5) * uPx * (8. / -mv.z); }`,
		fragmentShader: `varying float vA; void main(){ float d = length(gl_PointCoord - .5); if (d > .5) discard;
			gl_FragColor = vec4(vec3(.78,.82,1.), (1. - d*2.) * vA * .8); }`,
	});
	scene.add(new THREE.Points(pg, pmat));

	// ---------- size, pointer, visibility ----------
	const resize = () => {
		const w = canvas.clientWidth, h = canvas.clientHeight;
		renderer.setSize(w, h, false);
		camera.aspect = w / h;
		// narrow screens see the waves a little further away, so they still cross the whole width
		camera.position.z = w < h ? 15 : 11;
		camera.updateProjectionMatrix();
	};
	addEventListener('resize', resize);
	resize();
	const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
	addEventListener('pointermove', (e) => { mouse.tx = (e.clientX / innerWidth - .5); mouse.ty = (e.clientY / innerHeight - .5); }, { passive: true });
	let visible = true;
	new IntersectionObserver(([en]) => { visible = en.isIntersecting; }).observe(canvas);

	const clock = new THREE.Clock();
	const wave = (x, t, phase) => Math.sin(x * .42 + t * .55 + phase) * 1.25 + Math.sin(x * .9 - t * .35 + phase * 2) * .42;
	function frame() {
		requestAnimationFrame(frame);
		if (!visible || document.hidden) return;
		const t = clock.getElapsedTime();
		ribbons.forEach(({ mat }) => { mat.uniforms.uTime.value = t; });
		pmat.uniforms.uTime.value = t;
		// the orb travels along the middle ribbon and back
		const ox = Math.sin(t * .18) * 7.5;
		orb.position.set(ox, wave(ox, t, .9) - .9, Math.cos(ox * .35 + t * .4 + .9) * 1.2 + .1);
		const s = 1.35 + Math.sin(t * 2) * .12;
		orb.scale.set(s, s, 1);
		// lean toward the pointer, fade as the hero scrolls away
		mouse.x += (mouse.tx - mouse.x) * .04; mouse.y += (mouse.ty - mouse.y) * .04;
		scene.rotation.y = mouse.x * .25;
		scene.rotation.x = mouse.y * .15;
		const fade = Math.max(0, 1 - scrollY / (innerHeight * .9));
		canvas.style.opacity = fade.toFixed(3);
		renderer.render(scene, camera);
	}
	frame();
	canvas.classList.add('ready');
}
