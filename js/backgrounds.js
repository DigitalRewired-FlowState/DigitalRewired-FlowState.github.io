// Home page backgrounds, chosen per project in Project Settings > Appearance: Fog (the soft light drifting along the
// bottom), Solar system, Light rays, Rain and Geometric. All of them take the project's colour.
// FS.Backgrounds.run(canvas, id, colour) draws one on a canvas until the canvas leaves the page (it's used both for
// the home page and for the little live previews in Project Settings).
(function () {
	const LIST = [
		{ id: 'fog', name: 'Fog', desc: 'Soft light drifting along the bottom' },
		{ id: 'stars', name: 'Solar system', desc: 'Stars turning slowly around a sun' },
		{ id: 'rays', name: 'Light rays', desc: 'Sunlight shining down through water' },
		{ id: 'rain', name: 'Rain', desc: 'A gentle rain falling past' },
		{ id: 'geo', name: 'Geometric', desc: 'Shapes and lines drifting slowly' },
		// Membership backgrounds (marked with the crown; open to everyone for now)
		{ id: 'blackhole', name: 'Black hole', desc: 'A galaxy spiralling into a black hole', member: true },
		{ id: 'snow', name: 'Snow', desc: 'Soft snow drifting down', member: true },
		{ id: 'river', name: 'River', desc: 'A glowing river splitting into streams', member: true },
		{ id: 'aurora', name: 'Aurora', desc: 'Northern lights rippling across the sky', member: true },
		{ id: 'lightning', name: 'Lightning clouds', desc: 'Storm clouds lit by flashes of lightning', member: true },
	];

	/** '#4F7BFF' or 'rgb(…)' to [r, g, b] (a colour the browser can read, so CSS colours work too). */
	function rgbOf(colour) {
		const probe = document.createElement('i');
		probe.style.color = colour || 'var(--accent)';
		document.body.appendChild(probe);
		const m = getComputedStyle(probe).color.match(/\d+(\.\d+)?/g) || [79, 123, 255];
		probe.remove();
		return m.slice(0, 3).map(Number);
	}
	const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
	const css = ([r, g, b], a = 1) => `rgba(${r},${g},${b},${a})`;
	const rnd = (a, b) => a + Math.random() * (b - a);

	// ---------- each background: setup(w, h) returns draw(t, dt) ----------
	const STYLES = {
		// soft pools of colour wandering along the bottom (the home page uses its own blurred lights for this one)
		fog: (g, w, h, c) => {
			const blobs = Array.from({ length: 4 }, (_, i) => ({ x: rnd(0, w), y: h * rnd(.75, 1.05), r: rnd(.35, .6) * Math.max(w, h), sp: rnd(.02, .06), ph: rnd(0, 6), col: [c, mix(c, [31, 224, 255], .35), mix(c, [255, 79, 216], .35), mix(c, [255, 255, 255], .25)][i] }));
			return (t) => {
				g.clearRect(0, 0, w, h);
				g.globalCompositeOperation = 'screen';
				for (const b of blobs) {
					const x = b.x + Math.sin(t * b.sp + b.ph) * w * .3, y = b.y + Math.cos(t * b.sp * .7 + b.ph) * h * .05;
					const gr = g.createRadialGradient(x, y, 0, x, y, b.r);
					gr.addColorStop(0, css(b.col, .38)); gr.addColorStop(.45, css(b.col, .14)); gr.addColorStop(1, css(b.col, 0));
					g.fillStyle = gr; g.fillRect(0, 0, w, h);
				}
				g.globalCompositeOperation = 'source-over';
			};
		},
		// a starfield turning slowly around a glowing sun, with a few planets on their orbits
		stars: (g, w, h, c) => {
			const cx = w * .5, cy = h * .62, far = Math.hypot(w, h);
			const stars = Array.from({ length: Math.round(w * h / 2600) + 40 }, () => ({ a: rnd(0, Math.PI * 2), d: Math.sqrt(Math.random()) * far * .75, s: rnd(.4, 1.6), tw: rnd(0, 6), sp: rnd(.6, 1.4) }));
			const scale = Math.min(w, h);
			const planets = [.16, .26, .37, .5].map((r, i) => ({ r: r * scale, a: rnd(0, 6), sp: .22 / (i + 1.4), size: [2.4, 3.6, 3, 4.6][i] * Math.max(.6, scale / 600), col: mix(c, [[255, 255, 255], [255, 190, 120], [120, 220, 255], [255, 140, 200]][i], .45) }));
			return (t) => {
				g.clearRect(0, 0, w, h);
				const turn = t * .012;
				for (const s of stars) {
					const a = s.a + turn * s.sp * .5;
					const x = cx + Math.cos(a) * s.d, y = cy + Math.sin(a) * s.d * .55;
					if (x < -2 || x > w + 2 || y < -2 || y > h + 2) continue;
					g.fillStyle = css(mix(c, [255, 255, 255], .7), .35 + .45 * (.5 + .5 * Math.sin(t * 1.3 + s.tw)));
					g.fillRect(x, y, s.s, s.s);
				}
				// the sun
				const sun = g.createRadialGradient(cx, cy, 0, cx, cy, scale * .13);
				sun.addColorStop(0, css(mix(c, [255, 255, 255], .75), .9)); sun.addColorStop(.25, css(c, .45)); sun.addColorStop(1, css(c, 0));
				g.fillStyle = sun; g.beginPath(); g.arc(cx, cy, scale * .13, 0, Math.PI * 2); g.fill();
				// orbits and planets
				for (const p of planets) {
					g.strokeStyle = css(c, .13); g.lineWidth = 1;
					g.beginPath(); g.ellipse(cx, cy, p.r, p.r * .42, 0, 0, Math.PI * 2); g.stroke();
					const a = p.a + t * p.sp;
					const x = cx + Math.cos(a) * p.r, y = cy + Math.sin(a) * p.r * .42;
					const glow = g.createRadialGradient(x, y, 0, x, y, p.size * 3.2);
					glow.addColorStop(0, css(p.col, .95)); glow.addColorStop(.35, css(p.col, .5)); glow.addColorStop(1, css(p.col, 0));
					g.fillStyle = glow; g.beginPath(); g.arc(x, y, p.size * 3.2, 0, Math.PI * 2); g.fill();
				}
			};
		},
		// shafts of light from the surface, swaying, with motes drifting up through them
		rays: (g, w, h, c) => {
			const rays = Array.from({ length: 7 }, () => ({ x: rnd(-.1, 1.1) * w, wid: rnd(.04, .12) * w, sp: rnd(.08, .2), ph: rnd(0, 6), a: rnd(.08, .2) }));
			const motes = Array.from({ length: Math.round(w * h / 9000) + 12 }, () => ({ x: rnd(0, w), y: rnd(0, h), r: rnd(.6, 2.2), sp: rnd(6, 20), ph: rnd(0, 6) }));
			const light = mix(c, [255, 255, 255], .55);
			return (t, dt) => {
				g.clearRect(0, 0, w, h);
				const sea = g.createLinearGradient(0, 0, 0, h);
				sea.addColorStop(0, css(c, .22)); sea.addColorStop(1, css(c, 0));
				g.fillStyle = sea; g.fillRect(0, 0, w, h);
				g.globalCompositeOperation = 'screen';
				for (const r of rays) {
					const sway = Math.sin(t * r.sp + r.ph) * w * .06, x = r.x + sway, a = r.a * (.6 + .4 * Math.sin(t * r.sp * 1.7 + r.ph));
					const gr = g.createLinearGradient(0, 0, 0, h * .95);
					gr.addColorStop(0, css(light, a)); gr.addColorStop(1, css(light, 0));
					g.fillStyle = gr;
					g.beginPath(); g.moveTo(x - r.wid * .3, 0); g.lineTo(x + r.wid * .3, 0); g.lineTo(x + r.wid * 1.6 + sway * 1.5, h); g.lineTo(x - r.wid * .6 + sway * 1.5, h); g.closePath(); g.fill();
				}
				g.globalCompositeOperation = 'source-over';
				for (const m of motes) {
					m.y -= m.sp * dt; if (m.y < -4) { m.y = h + 4; m.x = rnd(0, w); }
					g.fillStyle = css(light, .25 + .25 * Math.sin(t * 2 + m.ph));
					g.beginPath(); g.arc(m.x + Math.sin(t * .8 + m.ph) * 6, m.y, m.r, 0, Math.PI * 2); g.fill();
				}
			};
		},
		// rain falling at a slight slant, with small splashes at the bottom
		rain: (g, w, h, c) => {
			const drops = Array.from({ length: Math.round(w * h / 5000) + 30 }, () => ({ x: rnd(0, w), y: rnd(-h, h), len: rnd(10, 26), sp: rnd(380, 720), a: rnd(.25, .6) }));
			const splashes = [];
			const tint = mix(c, [210, 230, 255], .5), slant = .18;
			return (t, dt) => {
				g.clearRect(0, 0, w, h);
				const mistC = g.createLinearGradient(0, h * .6, 0, h);
				mistC.addColorStop(0, css(c, 0)); mistC.addColorStop(1, css(c, .16));
				g.fillStyle = mistC; g.fillRect(0, 0, w, h);
				g.lineCap = 'round';
				for (const d of drops) {
					d.y += d.sp * dt; d.x += d.sp * dt * slant;
					if (d.y > h) { if (Math.random() < .5) splashes.push({ x: d.x, y: h - rnd(2, 10), r: 0, a: .5 }); d.y = rnd(-60, -10); d.x = rnd(-w * .2, w); }
					g.strokeStyle = css(tint, d.a); g.lineWidth = 1.1;
					g.beginPath(); g.moveTo(d.x, d.y); g.lineTo(d.x - d.len * slant, d.y - d.len); g.stroke();
				}
				for (let i = splashes.length - 1; i >= 0; i--) {
					const s = splashes[i]; s.r += 26 * dt; s.a -= 1.4 * dt;
					if (s.a <= 0) { splashes.splice(i, 1); continue; }
					g.strokeStyle = css(tint, s.a); g.lineWidth = 1;
					g.beginPath(); g.ellipse(s.x, s.y, s.r, s.r * .3, 0, 0, Math.PI * 2); g.stroke();
				}
			};
		},
		// outlined shapes drifting and turning, joined by faint lines when they come close
		geo: (g, w, h, c) => {
			const shapes = Array.from({ length: Math.round(w * h / 38000) + 8 }, () => ({ x: rnd(0, w), y: rnd(0, h), vx: rnd(-8, 8), vy: rnd(-6, 6), r: rnd(10, 34), sides: [3, 4, 6][Math.floor(rnd(0, 3))], rot: rnd(0, 6), vr: rnd(-.25, .25) }));
			const near = Math.min(w, h) * .28;
			return (t, dt) => {
				g.clearRect(0, 0, w, h);
				for (const s of shapes) {
					s.x += s.vx * dt; s.y += s.vy * dt; s.rot += s.vr * dt;
					if (s.x < -40) s.x = w + 40; if (s.x > w + 40) s.x = -40; if (s.y < -40) s.y = h + 40; if (s.y > h + 40) s.y = -40;
				}
				g.lineWidth = 1;
				for (let i = 0; i < shapes.length; i++) for (let j = i + 1; j < shapes.length; j++) {
					const a = shapes[i], b = shapes[j], d = Math.hypot(a.x - b.x, a.y - b.y);
					if (d > near) continue;
					g.strokeStyle = css(c, .3 * (1 - d / near));
					g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
				}
				for (const s of shapes) {
					g.strokeStyle = css(mix(c, [255, 255, 255], .2), .38); g.lineWidth = 1.3;
					g.beginPath();
					for (let k = 0; k <= s.sides; k++) { const a = s.rot + k * Math.PI * 2 / s.sides; const x = s.x + Math.cos(a) * s.r, y = s.y + Math.sin(a) * s.r; k ? g.lineTo(x, y) : g.moveTo(x, y); }
					g.stroke();
					g.fillStyle = css(c, .05); g.fill();
				}
			};
		},
	};

	// ---------- the Membership backgrounds ----------
	Object.assign(STYLES, {
		// a black hole: a bright ring of hot gas (the accretion disk) and a galaxy's stars spiralling in and vanishing
		blackhole: (g, w, h, c) => {
			const cx = w * .5, cy = h * .55, R = Math.min(w, h) * .09;
			const hot = mix(c, [255, 210, 150], .45), white = mix(c, [255, 255, 255], .8);
			const spawn = (p = {}) => Object.assign(p, { a: rnd(0, Math.PI * 2), d: rnd(R * 3, Math.hypot(w, h) * .6), s: rnd(.5, 1.8), arm: Math.floor(rnd(0, 2)) });
			const stars = Array.from({ length: Math.round(w * h / 1800) + 60 }, () => spawn());
			return (t, dt) => {
				g.clearRect(0, 0, w, h);
				// the galaxy, falling in: the closer a star gets, the faster it goes round
				for (const s of stars) {
					s.a += dt * (14 * R / (s.d + R)) * .35;
					s.d -= dt * (R * 2.4 * R / (s.d * .6 + R * .2)) * .35;
					if (s.d < R * 1.05) spawn(s);
					const sw = s.arm * Math.PI + Math.log(s.d / R) * 1.4; // two spiral arms
					const x = cx + Math.cos(s.a + sw * .15) * s.d, y = cy + Math.sin(s.a + sw * .15) * s.d * .45;
					const near = Math.max(0, 1 - s.d / (R * 9));
					g.fillStyle = css(mix(white, hot, near), .35 + .55 * near);
					g.fillRect(x, y, s.s + near * 1.2, s.s + near * 1.2);
				}
				// the accretion disk, flattened, turning, brighter on one side
				g.save(); g.translate(cx, cy); g.scale(1, .32);
				for (let i = 0; i < 3; i++) {
					const r = R * (1.6 + i * .55);
					const gr = g.createRadialGradient(0, 0, R * 1.05, 0, 0, r * 1.25);
					gr.addColorStop(0, css(white, .0)); gr.addColorStop(.3, css(hot, .55 - i * .14)); gr.addColorStop(1, css(c, 0));
					g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r * 1.25, 0, Math.PI * 2); g.fill();
				}
				g.rotate(t * .4); g.strokeStyle = css(white, .25); g.lineWidth = 2; g.setLineDash([R * .5, R * .9]);
				g.beginPath(); g.arc(0, 0, R * 1.9, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
				g.restore();
				// the photon ring and the dark middle
				const ring = g.createRadialGradient(cx, cy, R * .9, cx, cy, R * 1.35);
				ring.addColorStop(0, css(white, .9)); ring.addColorStop(.35, css(hot, .55)); ring.addColorStop(1, css(c, 0));
				g.fillStyle = ring; g.beginPath(); g.arc(cx, cy, R * 1.35, 0, Math.PI * 2); g.fill();
				g.fillStyle = '#000'; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fill();
			};
		},
		// snowflakes of different sizes drifting down and swaying, the near ones bigger and faster
		snow: (g, w, h, c) => {
			const flakes = Array.from({ length: Math.round(w * h / 4500) + 30 }, () => ({ x: rnd(0, w), y: rnd(0, h), z: rnd(.3, 1), ph: rnd(0, 6) }));
			const white = mix(c, [255, 255, 255], .82);
			return (t, dt) => {
				g.clearRect(0, 0, w, h);
				const floor = g.createLinearGradient(0, h * .7, 0, h);
				floor.addColorStop(0, css(c, 0)); floor.addColorStop(1, css(white, .1));
				g.fillStyle = floor; g.fillRect(0, 0, w, h);
				for (const f of flakes) {
					f.y += (14 + 34 * f.z) * dt; f.x += Math.sin(t * .6 + f.ph) * 10 * f.z * dt + 4 * dt;
					if (f.y > h + 4) { f.y = -4; f.x = rnd(0, w); } if (f.x > w + 4) f.x = -4;
					const r = .7 + 2.2 * f.z;
					const gr = g.createRadialGradient(f.x, f.y, 0, f.x, f.y, r * 2);
					gr.addColorStop(0, css(white, .55 + .35 * f.z)); gr.addColorStop(1, css(white, 0));
					g.fillStyle = gr; g.beginPath(); g.arc(f.x, f.y, r * 2, 0, Math.PI * 2); g.fill();
				}
			};
		},
		// a river of light flowing down the page and branching again and again into a delta of streams, drawn once
		// (so it costs nothing to show), with light flowing along every stream
		river: (g, w, h, c) => {
			const paths = [];
			const grow = (x, y, ang, width, depth, len) => {
				const pts = [[x, y]];
				const segs = 18;
				let px = x, py = y, a = ang, bend = rnd(-.04, .04);
				for (let i = 0; i < segs; i++) { bend += rnd(-.03, .03); bend *= .92; a += bend + rnd(-.09, .09); px += Math.sin(a) * len / segs; py += Math.cos(a) * len / segs; pts.push([px, py]); }
				paths.push({ pts, width, depth });
				if (depth >= 5 || py > h * 1.08 || width < .7) return;
				// splits: usually two, sometimes three, and now and then a small stream peeling off part way
				const n = depth < 2 ? 2 : Math.random() < .65 ? 2 : 3;
				for (let k = 0; k < n; k++) grow(px, py, a + (k - (n - 1) / 2) * rnd(.3, .55), width * rnd(.55, .72), depth + 1, len * rnd(.7, .95));
				if (Math.random() < .5) { const m = pts[Math.floor(rnd(6, 13))]; grow(m[0], m[1], a + (Math.random() < .5 ? -1 : 1) * rnd(.6, 1), width * .4, depth + 2, len * .6); }
			};
			const roots = w > 500 ? 2 : 1;
			for (let r = 0; r < roots; r++) grow(w * (roots === 1 ? .5 : r ? rnd(.6, .75) : rnd(.25, .4)), -10, rnd(-.12, .12), Math.min(w, h) * .055, 0, h * .26);
			const light = mix(c, [255, 255, 255], .5), bright = mix(light, [255, 255, 255], .55);
			// the river itself, drawn once onto its own canvas
			const art = document.createElement('canvas'); art.width = w; art.height = h;
			const a2 = art.getContext('2d');
			a2.lineCap = 'round'; a2.lineJoin = 'round';
			const line = (p) => { a2.beginPath(); p.pts.forEach(([x, y], i) => i ? a2.lineTo(x, y) : a2.moveTo(x, y)); a2.stroke(); };
			for (const [k, col, al] of [[4, c, .06], [2.2, c, .12], [1.1, light, .3], [.45, bright, .55]]) for (const p of paths) {
				a2.strokeStyle = css(col, al * Math.max(.35, 1 - p.depth * .12)); a2.lineWidth = Math.max(.6, p.width * k * .5); line(p);
			}
			// little glints of water along the banks
			for (const p of paths) for (let i = 1; i < p.pts.length; i += 3) {
				const [x, y] = p.pts[i];
				a2.fillStyle = css(bright, rnd(.08, .25)); a2.beginPath(); a2.arc(x + rnd(-p.width, p.width), y + rnd(-3, 3), rnd(.5, 1.4), 0, Math.PI * 2); a2.fill();
			}
			const at = (pts, u) => { const f = Math.max(0, Math.min(1, u)) * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)), k = f - i; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k]; };
			const sparks = Array.from({ length: Math.min(260, paths.length * 3) }, () => ({ p: Math.floor(rnd(0, paths.length)), u: rnd(0, 1), sp: rnd(.07, .18) }));
			return (t, dt) => {
				g.clearRect(0, 0, w, h);
				g.drawImage(art, 0, 0);
				for (const s of sparks) {
					s.u += s.sp * dt; if (s.u > 1) { s.u = 0; s.p = Math.floor(rnd(0, paths.length)); }
					const [x, y] = at(paths[s.p].pts, s.u);
					g.fillStyle = css(bright, .45 + .45 * Math.sin(t * 4 + s.u * 20));
					g.fillRect(x - 1, y - 1, 2, 2);
				}
			};
		},
		// the northern lights: curtains of colour rippling across the sky over a few stars. Drawn small and blown up
		// (which makes them soft for free), from one ready-made strip of light, so it's light on the computer
		aurora: (g, w, h, c) => {
			const S = 4, sw = Math.ceil(w / S), sh = Math.ceil(h / S);
			const small = document.createElement('canvas'); small.width = sw; small.height = sh;
			const s2 = small.getContext('2d');
			const bands = [[mix(c, [60, 255, 170], .55), .2], [c, .32], [mix(c, [255, 80, 220], .45), .44]].map(([col, y], i) => {
				const tall = sh * rnd(.2, .3);
				const strip = document.createElement('canvas'); strip.width = 1; strip.height = Math.max(2, Math.ceil(tall + 3));
				const sg = strip.getContext('2d'), gr = sg.createLinearGradient(0, 0, 0, strip.height);
				gr.addColorStop(0, css(col, 0)); gr.addColorStop(.75, css(col, .5)); gr.addColorStop(1, css(col, .05));
				sg.fillStyle = gr; sg.fillRect(0, 0, 1, strip.height);
				return { strip, tall, y: sh * y, ph: rnd(0, 6), sp: .15 + i * .05, amp: sh * rnd(.05, .09) };
			});
			const stars = Array.from({ length: Math.round(w * h / 6000) + 20 }, () => ({ x: rnd(0, w), y: rnd(0, h * .8), s: rnd(.5, 1.4), tw: rnd(0, 6) }));
			let frame = 0;
			return (t) => {
				// the lights move slowly, so they're redrawn every other frame
				if (frame++ % 2 === 0) {
					s2.clearRect(0, 0, sw, sh);
					s2.globalCompositeOperation = 'lighter';
					for (const b of bands) for (let x = 0; x < sw; x++) {
						const y = b.y + Math.sin(x / sw * 5 + t * b.sp + b.ph) * b.amp + Math.sin(x / sw * 13 - t * b.sp * 1.7) * b.amp * .35;
						s2.globalAlpha = .25 + .45 * (.5 + .5 * Math.sin(x / sw * 9 + t * b.sp * 2.3 + b.ph));
						s2.drawImage(b.strip, x, y - b.tall);
					}
					s2.globalAlpha = 1; s2.globalCompositeOperation = 'source-over';
				}
				g.clearRect(0, 0, w, h);
				for (const s of stars) { g.fillStyle = `rgba(255,255,255,${.2 + .35 * (.5 + .5 * Math.sin(t * 1.5 + s.tw))})`; g.fillRect(s.x, s.y, s.s, s.s); }
				g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
				g.globalCompositeOperation = 'screen';
				g.drawImage(small, 0, 0, w, h);
				g.globalCompositeOperation = 'source-over';
			};
		},
		// storm clouds rolling slowly along the top. Lightning comes often and in many shapes (strikes down, crawlers
		// along the clouds, short forks), and each bolt lights only the clouds around it, softly, never the whole sky
		lightning: (g, w, h, c) => {
			const S = 4, sw = Math.ceil(w / S), sh = Math.ceil(h / S);
			const cloud = document.createElement('canvas'); cloud.width = sw; cloud.height = sh;
			const cg = cloud.getContext('2d');
			const puffs = Array.from({ length: 60 }, () => { const y = rnd(-.04, .34); return { x: rnd(-.1, 1.1) * sw, y: y * sh, r: rnd(.05, .13) * sw * (1.2 - y), sp: rnd(1, 3), shade: rnd(.55, 1) }; });
			const glow = mix(c, [255, 255, 255], .6), dark = mix(mix(c, [70, 74, 92], .6), [12, 12, 20], .35);
			const bolts = [];
			let next = rnd(.3, 1);
			const make = () => {
				const kind = Math.random(); // most strike down, some crawl sideways through the clouds, some are short forks
				const segs = [], x0 = rnd(.08, .92) * w, y0 = h * rnd(.08, .26);
				const strike = kind < .55, crawl = kind >= .55 && kind < .8;
				const walk = (x, y, ang, len, depth) => {
					const pts = [[x, y]], n = Math.max(3, Math.round(len / rnd(12, 22)));
					for (let i = 0; i < n; i++) {
						ang += rnd(-.55, .55) * (crawl ? .6 : 1); x += Math.sin(ang) * len / n; y += Math.cos(ang) * len / n * (crawl ? .35 : 1); pts.push([x, y]);
						if (depth < 3 && Math.random() < (strike ? .1 : .2)) walk(x, y, ang + rnd(-1, 1), len * rnd(.2, .45), depth + 1);
					}
					segs.push({ pts, depth });
				};
				const len = strike ? h * rnd(.45, .8) : crawl ? w * rnd(.18, .4) : h * rnd(.12, .25);
				walk(x0, y0, crawl ? (Math.random() < .5 ? 1.3 : -1.3) : rnd(-.35, .35), len, 0);
				const life = rnd(.18, .5);
				// a flicker pattern of its own: some flash once, some twice or three times
				const pulses = Array.from({ length: Math.floor(rnd(1, 4)) }, (_, i) => i * life / 3 + rnd(0, .05));
				return { segs, age: 0, life, x: x0 / S, y: y0 / S, power: rnd(.35, .8), width: rnd(.6, 1.4), pulses };
			};
			const lightOf = (b) => { const on = b.pulses.some(p => b.age >= p && b.age < p + .07); return (on ? 1 : .35) * (1 - b.age / b.life); };
			return (t, dt) => {
				next -= dt;
				if (next <= 0) { bolts.push(make()); if (Math.random() < .25) bolts.push(make()); next = rnd(.4, 2.2); }
				for (let i = bolts.length - 1; i >= 0; i--) { bolts[i].age += dt; if (bolts[i].age > bolts[i].life) bolts.splice(i, 1); }
				// the clouds (drawn small, then blown up so they're soft); a puff only glows when a bolt is near it
				cg.clearRect(0, 0, sw, sh);
				const reach = sw * .22;
				for (const p of puffs) {
					p.x += p.sp * dt; if (p.x - p.r > sw) p.x = -p.r;
					let lit = 0;
					for (const b of bolts) { const d = Math.hypot(p.x - b.x, p.y - b.y); if (d < reach) lit += b.power * lightOf(b) * (1 - d / reach); }
					lit = Math.min(.6, lit);
					const gr = cg.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
					gr.addColorStop(0, css(mix(dark, glow, lit), .6 * p.shade + lit * .35)); gr.addColorStop(.6, css(mix(dark, glow, lit * .6), .3 * p.shade + lit * .15)); gr.addColorStop(1, css(dark, 0));
					cg.fillStyle = gr; cg.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
				}
				g.clearRect(0, 0, w, h);
				g.imageSmoothingEnabled = true;
				g.drawImage(cloud, 0, 0, w, h);
				// the bolts themselves
				g.lineCap = 'round'; g.lineJoin = 'round';
				for (const b of bolts) {
					const l = lightOf(b);
					for (const [lw, col, al] of [[7, c, .16], [3, glow, .45], [1.2, [255, 255, 255], .9]]) for (const sgm of b.segs) {
						g.strokeStyle = css(col, al * l * (1 - sgm.depth * .22)); g.lineWidth = Math.max(.4, lw * b.width * (1 - sgm.depth * .28));
						g.beginPath(); sgm.pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke();
					}
				}
			};
		},
	});

	/** Draws a background on a canvas, following its size, until the canvas leaves the page. Returns a stop function. */
	function run(canvas, id, colour) {
		const make = STYLES[id] || STYLES.fog;
		const g = canvas.getContext('2d');
		const c = rgbOf(colour);
		const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
		let w = 0, h = 0, draw = null, last = performance.now(), t = rnd(0, 50), stopped = false;
		const size = () => {
			const r = canvas.getBoundingClientRect();
			const nw = Math.max(1, Math.round(r.width)), nh = Math.max(1, Math.round(r.height));
			if (nw === w && nh === h && draw) return;
			w = nw; h = nh; canvas.width = w; canvas.height = h;
			draw = make(g, w, h, c);
			draw(t, 0);
		};
		const ro = new ResizeObserver(size);
		ro.observe(canvas);
		size();
		const frame = (now) => {
			if (stopped) return;
			if (!canvas.isConnected) { ro.disconnect(); return; }
			const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); // a frame's time can be a hair before the start
			last = now;
			if (!document.hidden && canvas.offsetParent) { t += dt; draw?.(t, dt); }
			requestAnimationFrame(frame);
		};
		if (!still) requestAnimationFrame(frame);
		return () => { stopped = true; ro.disconnect(); };
	}

	FS.Backgrounds = {
		list: LIST,
		run,
		/** The background a project uses (Fog if it hasn't picked one). */
		of(pid) { const p = pid && FS.projects?.get(pid); return LIST.some(b => b.id === p?.bg) ? p.bg : 'fog'; },
	};
})();
