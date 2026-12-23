// PROTO's face, drawn exactly like the PROTO app's OrbDrawable: a soft purple orb with two dark eyes and a small
// smile, that blinks naturally and turns its eyes into wifi icons while it's online. Nothing else about the face
// changes: no mood faces. While PROTO talks, its mouth moves between its smile and a small mouth, and that's all.
// The blinks are timed organically: uneven gaps, now and then a double or a slow blink, never a steady beat.
//
//   const face = FS.ProtoFace(canvas, { style: 'desktop' | 'mobile', size: 300 });
//   face.set({ speaking: true, online: false, pulse: 0.4 });
//   face.destroy();
(() => {
	// The two looks from the PROTO app (Graphics/ProtoLayout.cs). Colours are #AARRGGBB there.
	const argb = (h) => { h = h.replace('#', ''); if (h.length === 6) return `#${h}`; const a = parseInt(h.slice(0, 2), 16) / 255; const r = parseInt(h.slice(2, 4), 16), g = parseInt(h.slice(4, 6), 16), b = parseInt(h.slice(6, 8), 16); return `rgba(${r},${g},${b},${a.toFixed(3)})`; };
	const STYLES = {
		desktop: { r: 150, colors: ['#9400EE', '#8601F1', '#6E01E3', '#4D02B2', '#330268', '#1E0039', '#D0170029', '#00160028'], offsets: [0, .2, .33, .47, .6, .73, .87, 1], eyeX: 24, eyeY: -12, eyeW: 21.4, eyeH: 29, smileHW: 7.5, smileY: -2.5, smileD: 4.5, smileT: 2.6 },
		mobile: { r: 200, colors: ['#9201E6', '#8801E3', '#8401D8', '#7801C8', '#5E03AC', '#430A93', '#320E7E', '#28055B', '#21023E', '#991C0133', '#001A012F'], offsets: [0, .1, .2, .27, .37, .47, .57, .67, .77, .9, 1], eyeX: 38, eyeY: -14, eyeW: 36, eyeH: 50, smileHW: 10, smileY: 3, smileD: 6.5, smileT: 4 },
	};
	const lerp = (a, b, t) => a + (b - a) * t;

	FS.ProtoFace = function (canvas, opts = {}) {
		const st = STYLES[opts.style] || STYLES.desktop;
		const g = canvas.getContext('2d');
		const state = { online: false, speaking: false, pulse: 0, ...opts };
		let blink = 0, blinkAt = performance.now() + 900 + Math.random() * 2600, blinkLen = 190, doubles = 0, wifi = 0, raf = 0, last = performance.now(), dead = false;
		let mouth = 0, mouthTarget = 0, mouthT = 0;
		const dpr = () => window.devicePixelRatio || 1;
		function fit() {
			const size = opts.size || canvas.clientWidth || 300;
			if (canvas.width !== Math.round(size * dpr())) { canvas.width = canvas.height = Math.round(size * dpr()); canvas.style.width = canvas.style.height = size + 'px'; }
			return size;
		}
		// The next blink, timed like a person's: mostly 2 to 6 seconds apart but uneven (a long-tailed spread, so
		// sometimes quick, sometimes a long stare), now and then a double or triple, and once in a while a slow one.
		const nextBlink = (now) => {
			if (doubles > 0) { doubles--; blinkLen = 130 + Math.random() * 60; return now + 110 + Math.random() * 140; }
			const r = Math.random();
			doubles = r < .14 ? 1 : r < .17 ? 2 : 0;
			blinkLen = Math.random() < .08 ? 300 + Math.random() * 160 : 140 + Math.random() * 110;
			const gap = 1300 + Math.min(8500, -Math.log(1 - Math.random()) * 2700); // exponential tail
			return now + gap * (0.85 + Math.random() * .3);
		};
		// the lid closes quickly and opens a little slower, like a real blink
		const lid = (t) => t < .38 ? Math.sin(t / .38 * Math.PI / 2) : Math.cos((t - .38) / .62 * Math.PI / 2);
		function draw(now) {
			if (dead) return;
			const dt = Math.max(0, Math.min(64, now - last)); last = Math.max(last, now);
			const size = fit();
			const s = size / (st.r * 2) * (opts.scale || 1); // the orb fills the canvas
			if (!state.online && now >= blinkAt) { const t = (now - blinkAt) / blinkLen; blink = t >= 1 ? 0 : lid(t); if (t >= 1) blinkAt = nextBlink(now); }
			if (state.blink != null) blink = state.blink;
			if (state.online) wifi += dt / 1000 * 2.5;
			// talking: the mouth moves between its smile (0) and the small mouth (1), at an uneven, speech-like pace
			if (state.speaking) { mouthT -= dt; if (mouthT <= 0) { mouthTarget = mouthTarget > .5 ? Math.random() * .15 : .85 + Math.random() * .15; mouthT = 85 + Math.random() * 150 + (Math.random() < .12 ? 180 : 0); } }
			else mouthTarget = state.mouthSmall ? 1 : 0;
			mouth = lerp(mouth, mouthTarget, Math.min(1, dt / 55));

			g.setTransform(dpr(), 0, 0, dpr(), 0, 0);
			g.clearRect(0, 0, size, size);
			const cx = size / 2, cy = size / 2;
			const r = st.r * s * (.92 + .08 * (state.pulse || 0));
			const grad = g.createRadialGradient(cx, cy, 0, cx, cy, r);
			st.colors.forEach((c, i) => grad.addColorStop(st.offsets[i], argb(c)));
			g.fillStyle = grad; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
			if (state.online) { drawWifi(cx, cy, s); return; }
			// the eyes, exactly as in the app, squashed by the blink
			const ew = st.eyeW * s, fullH = st.eyeH * s, eh = fullH * Math.max(.08, 1 - blink), ey = cy + st.eyeY * s;
			for (const side of [-1, 1]) {
				const ex = cx + side * st.eyeX * s;
				const eg = g.createLinearGradient(0, ey - eh / 2, 0, ey + eh / 2);
				eg.addColorStop(0, '#08001A'); eg.addColorStop(.7, '#0B001E'); eg.addColorStop(1, '#24074A');
				g.fillStyle = eg; g.beginPath(); g.ellipse(ex, ey, ew / 2, Math.max(.5, eh / 2), 0, 0, Math.PI * 2); g.fill();
			}
			// the app's smile, or the small mouth (narrower and shallower, a touch lower)
			const hw = st.smileHW * s * lerp(1, .42, mouth), sy = cy + st.smileY * s + st.smileD * s * .35 * mouth;
			g.strokeStyle = '#09001A'; g.lineWidth = st.smileT * s * lerp(1, .9, mouth); g.lineCap = 'round';
			g.beginPath(); g.moveTo(cx - hw, sy); g.quadraticCurveTo(cx, sy + st.smileD * s * 2 * lerp(1, .55, mouth), cx + hw, sy); g.stroke();
		}
		function drawWifi(cx, cy, s) {
			const ew = st.eyeW * s, eh = st.eyeH * s, ey = cy + st.eyeY * s;
			const size = Math.max(ew, eh) * 1.25;
			const lit = Math.floor(wifi * 4) % 5;
			for (const side of [-1, 1]) {
				const ex = cx + side * st.eyeX * s * 1.15, baseY = ey + size * .42;
				g.fillStyle = '#08001A'; g.beginPath(); g.arc(ex, baseY, size * .08, 0, Math.PI * 2); g.fill();
				g.lineWidth = size * .11; g.lineCap = 'round';
				for (let arc = 1; arc <= 3; arc++) {
					g.strokeStyle = arc <= Math.min(lit, 3) ? '#08001A' : 'rgba(8,0,26,.33)';
					g.beginPath(); g.arc(ex, baseY, size * (.22 + .22 * arc), Math.PI * 1.25, Math.PI * 1.75); g.stroke();
				}
			}
		}
		let gone = 0;
		// stops by itself once its canvas has left the page for a couple of seconds
		const loop = (t) => { if (!canvas.isConnected) { if (++gone > 120) { dead = true; return; } } else gone = 0; draw(t); if (!dead) raf = requestAnimationFrame(loop); };
		raf = requestAnimationFrame(loop);
		return {
			set(p) { Object.assign(state, p); },
			get state() { return state; },
			/** Draw one still frame now (for pictures and tests). */
			frame(t = performance.now()) { draw(t); },
			destroy() { dead = true; cancelAnimationFrame(raf); },
		};
	};
})();
