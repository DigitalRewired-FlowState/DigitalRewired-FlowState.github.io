// FlowState website: smooth scrolling, scroll reveals, the scroll-linked hero and phones, the tour's changing
// screen, the menu, and the cards that tilt toward the pointer. Every effect is optional: without the libraries
// (or with Reduce Motion on) the page is simply still and fully readable.
(() => {
	document.documentElement.classList.add('js');
	// ?still shows everything at once, without smooth scrolling (handy for screenshots and printing)
	const still = new URLSearchParams(location.search).has('still');
	const reduce = still || matchMedia('(prefers-reduced-motion: reduce)').matches;
	// every demo plays at this pace (0.5 = twice as fast as they were first made)
	const PACE = .5;
	const $ = (s, r = document) => r.querySelector(s);
	const $$ = (s, r = document) => [...r.querySelectorAll(s)];

	// ---------- PROTO's face: the same drawing as in the app (eyes that blink, and his smile) ----------
	const faces = new Map();
	if (window.FS?.ProtoFace) {
		$$('[data-protoface]').forEach(c => {
			const opts = { style: 'desktop', size: c.clientWidth || 160 };
			faces.set(c, { face: FS.ProtoFace(c, opts), opts });
		});
		addEventListener('resize', () => faces.forEach(({ opts }, c) => { c.style.width = ''; c.style.height = ''; opts.size = c.clientWidth || opts.size; }));
	}
	/** Makes PROTO's mouth move for a moment, as if he's talking. */
	const talk = (canvas, ms = 1600) => {
		const f = faces.get(canvas)?.face;
		if (!f) return;
		f.set({ speaking: true });
		setTimeout(() => f.set({ speaking: false }), ms);
	};

	// ---------- the page's own background: when a demo changes a project's background, the whole page takes it on ----------
	const pageBg = (() => {
		const layer = document.getElementById('pageBg');
		let stop = null, key = '', live = false;
		return {
			/** Show this background (one of FlowState's own) in this colour behind the whole page, fading over. */
			set(id, colour) {
				if (!layer || !window.FS?.Backgrounds || reduce) return;
				live = true;
				layer.classList.add('on');
				if (key === id + colour) return;
				key = id + colour;
				const c = document.createElement('canvas');
				layer.appendChild(c);
				const prev = stop, olds = [...layer.children].filter(x => x !== c);
				stop = FS.Backgrounds.run(c, id, colour);
				requestAnimationFrame(() => requestAnimationFrame(() => c.classList.add('in')));
				setTimeout(() => { prev?.(); olds.forEach(o => o.remove()); }, 1300);
			},
			/** Back to the normal page, slowly. */
			off() {
				if (!layer || !live) return;
				live = false;
				layer.classList.remove('on');
				setTimeout(() => { if (live) return; stop?.(); stop = null; key = ''; layer.replaceChildren(); }, 1600);
			},
		};
	})();

	// ---------- nothing on the page can be selected or dragged out (text, pictures or animations) ----------
	document.addEventListener('selectstart', (e) => e.preventDefault());
	document.addEventListener('dragstart', (e) => { if (e.target.closest?.('img, svg, canvas, a')) e.preventDefault(); });

	// ---------- footer year ----------
	const year = $('#year');
	if (year) year.textContent = String(new Date().getFullYear());

	// ---------- smooth scroll (Lenis), tied to GSAP's ticker when both are here ----------
	let lenis = null;
	if (!reduce && window.Lenis) {
		lenis = new Lenis({ duration: 1.15, smoothWheel: true });
		const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
		requestAnimationFrame(raf);
		$$('a[href^="#"]').forEach(a => a.addEventListener('click', (e) => {
			const id = a.getAttribute('href');
			if (id.length < 2) return;
			const target = $(id);
			if (!target) return;
			e.preventDefault();
			closeMenu();
			lenis.scrollTo(target, { offset: -70 });
		}));
	}

	// ---------- nav: glass once you scroll; the menu on phones ----------
	const nav = $('#nav'), menuBtn = $('#navMenu');
	const closeMenu = () => { nav.classList.remove('open'); menuBtn?.setAttribute('aria-expanded', 'false'); };
	menuBtn?.addEventListener('click', () => {
		const open = !nav.classList.contains('open');
		nav.classList.toggle('open', open);
		menuBtn.setAttribute('aria-expanded', String(open));
	});
	$$('.nav-links a').forEach(a => a.addEventListener('click', closeMenu));
	addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });

	// ---------- headlines that write themselves: words rise in one by one, the coloured part sweeps on ----------
	if (!reduce) $$('.section .h2').forEach(h => {
		let n = 0;
		const split = (node) => {
			[...node.childNodes].forEach(ch => {
				if (ch.nodeType === 3) {
					const parts = ch.textContent.split(/(\s+)/);
					const frag = document.createDocumentFragment();
					parts.forEach(t => {
						if (!t) return;
						if (/^\s+$/.test(t)) { frag.append(' '); return; }
						const w = document.createElement('span'); w.className = 'w';
						const i = document.createElement('span'); i.textContent = t; i.style.setProperty('--i', n++);
						w.append(i); frag.append(w);
					});
					ch.replaceWith(frag);
				} else if (ch.nodeType === 1 && (ch.classList.contains('grad') || ch.tagName === 'EM')) {
					ch.classList.add('sweep'); ch.style.setProperty('--i', n); n += 2;
				} else if (ch.nodeType === 1 && ch.tagName !== 'BR') split(ch);
			});
		};
		split(h);
		h.classList.add('split');
		if (!h.hasAttribute('data-reveal')) h.setAttribute('data-reveal', '');
	});

	// ---------- statements that fill with colour as you scroll through them, word by word ----------
	const statements = $$('[data-statement] p').map(p => {
		const words = p.textContent.trim().split(/\s+/);
		p.innerHTML = words.map(w => `<span>${w}</span>`).join(' ');
		return { p, spans: [...p.children] };
	});
	const paintStatements = () => statements.forEach(({ p, spans }) => {
		const r = p.getBoundingClientRect();
		// from when the line comes up from the bottom until it reaches the upper third, the words light up in turn
		const k = reduce ? 1 : Math.max(0, Math.min(1, (innerHeight * .85 - r.top) / (innerHeight * .55)));
		const lit = k * spans.length;
		spans.forEach((s, i) => s.style.setProperty('--lit', Math.max(0, Math.min(1, lit - i)).toFixed(3)));
	});
	if (statements.length) { addEventListener('scroll', paintStatements, { passive: true }); addEventListener('resize', paintStatements); paintStatements(); }

	// ---------- the questions: the first is open, the rest open smoothly with a click ----------
	const faq = $('.mb-faq');
	if (faq) {
		const qs = $$('.mb-q', faq).map(d => {
			const p = $('p', d), text = p.textContent;
			// the answer sits in a box that can glide open (a details element can't animate on its own)
			const box = document.createElement('div'); box.className = 'mb-a';
			p.replaceWith(box); box.appendChild(p);
			d.open = true;
			return { d, p };
		});
		const openQ = (q) => { q.d.classList.add('shown'); };
		const closeQ = (q) => { q.d.classList.remove('shown'); };
		// the first answer is open to begin with; the rest open with a click and glide smoothly
		if (qs[0]) openQ(qs[0]);
		qs.forEach(q => $('summary', q.d).addEventListener('click', (e) => {
			e.preventDefault();
			faq.classList.add('used');
			q.d.classList.contains('shown') ? closeQ(q) : openQ(q);
		}));
		// when you reach the questions, a soft circle fades in around the second one's button to show you can open it
		if (qs[1] && !reduce) new IntersectionObserver(([en]) => faq.classList.toggle('hint', en.isIntersecting), { threshold: .35 }).observe(faq);
	}

	// ---------- buttons lean toward your pointer and catch a shine ----------
	if (!reduce && matchMedia('(hover: hover)').matches) $$('.btn').forEach(b => {
		b.classList.add('magnet');
		b.addEventListener('pointermove', (e) => {
			const r = b.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
			b.style.setProperty('--mx', x + 'px'); b.style.setProperty('--my', y + 'px');
			b.style.transform = `translate(${((x / r.width) - .5) * 10}px, ${((y / r.height) - .5) * 8}px)`;
		});
		b.addEventListener('pointerleave', () => { b.style.transform = ''; });
	});

	// ---------- entrances and exits: things glide, zoom or slide in as they scroll into view, and back out as they leave ----------
	// Most of the page joins in: headings, words, pictures, demos and every group of cards, each in its own way, with
	// cards in a row arriving one after another.
	const ENTER = [
		['.section .lead, .section .eyebrow', 'up'],
		['.window:not(.wide), .hero-device, #protoReel, #reel, .pres, .mb-hero, .mb-compare-scroll', 'zoom'],
		['.cards3 > *, .sf, .pf-card, .pf, .mb-card, .mb-pcard, .mb-panel, .dl-card', 'rise'],
		['.ticks li, .mb-free, .fx-pick, .reel-nav', 'left'],
		['.mb-faq, .marquee, .sync-facts, .pres-feats', 'right'],
	];
	if (!reduce) ENTER.forEach(([sel, fx]) => $$(sel).forEach(el => {
		if (el.closest('.hero')) return;
		if (!el.hasAttribute('data-reveal')) el.setAttribute('data-reveal', '');
		if (!el.dataset.fx) el.dataset.fx = fx;
		// cards side by side come in one after another
		if (fx === 'rise' && !el.style.getPropertyValue('--d')) el.style.setProperty('--d', ([...el.parentElement.children].indexOf(el) % 6) * .07 + 's');
	}));
	const reveal = new IntersectionObserver((list) => {
		list.forEach(en => en.target.classList.toggle('in', en.isIntersecting));
	}, { threshold: .12, rootMargin: '-4% 0px -6% 0px' });
	$$('[data-reveal]').forEach(el => still ? el.classList.add('in') : reveal.observe(el));
	// the hero's words come in on load
	requestAnimationFrame(() => $$('.hero [data-reveal]').forEach(el => el.classList.add('in')));

	// ---------- scroll-linked: progress bar, nav, hero window flattening, phones fanning out ----------
	const bar = $('.progress');
	const hero = $('#heroDevice');
	const phones = $('#phones');
	const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
	function onScroll() {
		const y = scrollY, h = document.documentElement.scrollHeight - innerHeight;
		bar?.style.setProperty('--p', h > 0 ? (y / h).toFixed(4) : 0);
		nav.classList.toggle('scrolled', y > 20);
		if (reduce) return;
		if (hero) {
			const r = hero.getBoundingClientRect();
			const k = clamp(1 - (r.top - innerHeight * .25) / (innerHeight * .7));
			hero.style.setProperty('--tilt', (22 * (1 - k)).toFixed(2) + 'deg');
			hero.style.setProperty('--hs', (.92 + .08 * k).toFixed(4));
			hero.style.setProperty('--py', (40 - 80 * k).toFixed(1) + 'px');
		}
		if (phones && innerWidth > 720) {
			const r = phones.getBoundingClientRect();
			const k = clamp((innerHeight - r.top) / (innerHeight * .9));
			phones.style.setProperty('--f', (1 - k).toFixed(3));
		}
	}
	addEventListener('scroll', onScroll, { passive: true });
	addEventListener('resize', onScroll);
	onScroll();

	// ---------- the tour: the screen on the right follows the step you're reading ----------
	const steps = $$('.step'), shots = $$('.tour-imgs img'), label = $('#tourLabel');
	const names = { home: 'Home', kanban: 'Kanban', widgets: 'Widgets', market: 'Marketplace', settings: 'Settings' };
	const pick = (step) => {
		steps.forEach(s => s.classList.toggle('on', s === step));
		shots.forEach(img => img.classList.toggle('on', img.dataset.shot === step.dataset.shot));
		if (label) label.textContent = names[step.dataset.shot] || '';
	};
	if (steps.length) {
		pick(steps[0]);
		const tour = new IntersectionObserver((list) => {
			list.filter(en => en.isIntersecting).forEach(en => pick(en.target));
		}, { rootMargin: '-45% 0px -45% 0px' });
		steps.forEach(s => tour.observe(s));
	}

	// ---------- cards lean toward the pointer, and a soft light follows it ----------
	if (!reduce && matchMedia('(hover: hover)').matches) {
		$$('.tilt').forEach(card => {
			card.addEventListener('pointermove', (e) => {
				const r = card.getBoundingClientRect();
				const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
				card.style.setProperty('--mx', (x * 100) + '%');
				card.style.setProperty('--my', (y * 100) + '%');
				card.style.transform = `perspective(900px) rotateX(${(.5 - y) * 6}deg) rotateY(${(x - .5) * 8}deg) translateY(-4px)`;
			});
			card.addEventListener('pointerleave', () => { card.style.transform = ''; });
		});
	}

	// ---------- live app reflection: three demos, played one after another like an album ----------
	const reel = $('#reel');
	if (reel) {
		const track = $('.reel-track', reel), slides = $$('.reel-slide', reel), dots = $$('.reel-dot', reel), cap = $('[data-reel-cap]', reel);
		const STOP = Symbol('stop');
		let token = 0, current = 0, visible = false;
		// a wait that gives up as soon as another demo takes over (a dot was pressed, or the section left the screen)
		const waiter = (my) => (ms) => new Promise((res, rej) => setTimeout(() => my === token ? res() : rej(STOP), ms * PACE));
		const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };

		// FlowState's own sync popup, the same look as in the app
		const POP = `<div class="sp-head"><span class="sp-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 0 1-15.4 6.4L3 16"/><path d="M3 21v-5h5"/><path d="M3 12a9 9 0 0 1 15.4-6.4L21 8"/><path d="M21 3v5h-5"/></svg></span><div class="sp-txt"><b data-sp-title></b><small data-sp-sub></small></div><span class="sp-pct" data-sp-pct>0%</span></div><div class="sp-bar"><i data-sp-bar></i></div>`;
		slides.forEach(s => { const p = $('[data-syncpop]', s); if (p) p.innerHTML = POP; });
		function popDone(slide, text) {
			const pop = $('[data-syncpop]', slide);
			pop.classList.add('show', 'done');
			$('[data-sp-title]', pop).textContent = 'Sync Complete!'; $('[data-sp-sub]', pop).textContent = text;
			$('[data-sp-pct]', pop).textContent = '100%'; $('[data-sp-bar]', pop).style.width = '100%';
		}
		async function syncPop(slide, wait, to, what, changes = 1) {
			const pop = $('[data-syncpop]', slide), title = $('[data-sp-title]', pop), sub = $('[data-sp-sub]', pop), pct = $('[data-sp-pct]', pop), bar = $('[data-sp-bar]', pop);
			pop.classList.remove('done');
			title.textContent = `Syncing with your ${to}`;
			pop.classList.add('show');
			const t0 = performance.now();
			for (let p = 0; p <= 100; p += 20) {
				pct.textContent = p + '%'; bar.style.width = p + '%';
				sub.textContent = `${Math.round(changes * p / 100)} of ${changes} change${changes > 1 ? 's' : ''} · ${((performance.now() - t0) / 1000).toFixed(1)}s`;
				await wait(45);
			}
			popDone(slide, what);
			await wait(1300);
			pop.classList.remove('show');
		}
		const hidePop = (slide) => $('[data-syncpop]', slide)?.classList.remove('show', 'done');
		const send = (slide, back = false) => {
			const p = $('[data-packet]', slide);
			p.classList.remove('go', 'rev'); void p.offsetWidth; p.classList.add('go'); p.classList.toggle('rev', back);
		};
		// move a pointer (or finger) to a spot on something inside the same screen
		const pointAt = (ptr, target, dx = .5, dy = .5) => {
			const box = ptr.parentElement, s = box.getBoundingClientRect(), r = target.getBoundingClientRect();
			ptr.style.left = (r.left - s.left - box.clientLeft + r.width * dx) + 'px';
			ptr.style.top = (r.top - s.top - box.clientTop + r.height * dy) + 'px';
		};
		const press = async (ptr, wait, cls = 'click') => { ptr.classList.add(cls); await wait(150); ptr.classList.remove(cls); };

		// ===== 1. a card added and ticked on the PC, mirrored on the phone =====
		const kanban = (() => {
			const s = slides[0], cursor = $('[data-cursor]', s), input = $('[data-pc-input]', s), pcList = $('[data-pc-list]', s), phoneList = $('[data-phone-list]', s);
			const ideas = ['Launch party', 'Thank-you video', 'Merch designs', 'Live Q&A'];
			let n = 0;
			const card = (text) => el(`<div class="mr-card"></div>`), make = (t) => { const c = card(); c.textContent = t; return c; };
			// the "Working on" lists on the PC and the phone, where the new card gets dragged to
			const pcDoing = $$('.mr-pc .mr-list', s)[1].querySelector('.mr-cards'), phoneDoing = $$('.mr-phone .mr-list', s)[1].querySelector('.mr-cards');
			const screen = $('.mr-pc-screen', s);
			const reset = () => {
				hidePop(s); input.textContent = ''; input.classList.remove('typing');
				for (const l of [pcList, phoneList]) l.replaceChildren(make('Teaser trailer'), make('Press kit'));
				pcDoing.replaceChildren(make('Landing page'), make('App store pictures'));
				phoneDoing.replaceChildren(make('Landing page'));
				$$('.mr-ghost', s).forEach(g => g.remove());
			};
			return {
				reset, still() { pcDoing.prepend(make(ideas[0])); phoneDoing.prepend(make(ideas[0])); popDone(s, `“${ideas[0]}” moved to Working on`); cursor.style.display = 'none'; },
				async play(wait) {
					const text = ideas[n++ % ideas.length];
					pointAt(cursor, input.parentElement, .35, .55); await wait(1000);
					await press(cursor, wait);
					input.classList.add('typing');
					for (const ch of text) { input.textContent += ch; await wait(55 + Math.random() * 50); }
					await wait(250);
					pointAt(cursor, input.parentElement.querySelector('b')); await wait(700);
					await press(cursor, wait);
					input.classList.remove('typing'); input.textContent = '';
					const pcCard = make(text); pcCard.classList.add('new'); pcList.prepend(pcCard);
					send(s);
					const popping = syncPop(s, wait, 'phone', `“${text}” is on your phone`);
					await wait(380);
					const phoneCard = make(text); phoneCard.classList.add('flash'); phoneList.prepend(phoneCard);
					await wait(1300);
					await popping;
					// then drag it from Ideas into Working on: it moves on the phone too
					pointAt(cursor, pcCard, .3, .5); await wait(900);
					cursor.classList.add('click');
					const box = screen.getBoundingClientRect(), from = pcCard.getBoundingClientRect();
					const ghost = make(text); ghost.className = 'mr-card mr-ghost';
					Object.assign(ghost.style, { left: (from.left - box.left - screen.clientLeft) + 'px', top: (from.top - box.top - screen.clientTop) + 'px', width: from.width + 'px' });
					screen.appendChild(ghost);
					pcCard.classList.add('lifted');
					await wait(200);
					const to = pcDoing.getBoundingClientRect();
					const dx = to.left - from.left, dy = to.top - from.top;
					ghost.style.transform = `translate(${dx}px, ${dy}px) rotate(-2deg)`;
					cursor.style.left = (parseFloat(cursor.style.left) + dx) + 'px';
					cursor.style.top = (parseFloat(cursor.style.top) + dy) + 'px';
					await wait(950);
					cursor.classList.remove('click');
					ghost.remove();
					pcCard.classList.remove('lifted', 'new'); void pcCard.offsetWidth; pcCard.classList.add('new');
					pcDoing.prepend(pcCard);
					send(s);
					const moving = syncPop(s, wait, 'phone', `“${text}” moved to Working on`);
					await wait(380);
					phoneCard.classList.remove('flash'); void phoneCard.offsetWidth; phoneCard.classList.add('flash');
					phoneDoing.prepend(phoneCard);
					await moving;
					await wait(900);
				},
			};
		})();

		// ===== 2. pictures picked on the phone, uploaded, and there on the PC =====
		const PICS = [
			'radial-gradient(circle at 50% 66%, #ffe29a 0 11%, transparent 12%), linear-gradient(#ff7e5f, #feb47b 62%, #3a1f45 63%)',
			'radial-gradient(ellipse at 30% 20%, #fff 0 6%, transparent 7%), linear-gradient(#7fd3ff, #c9efff 48%, #1d79b0 49%, #0d3b66)',
			'radial-gradient(ellipse 70% 45% at 25% 100%, #2f7a45 0 98%, transparent 100%), radial-gradient(ellipse 80% 55% at 85% 100%, #3f9a58 0 98%, transparent 100%), radial-gradient(circle at 70% 28%, #fff7d6 0 8%, transparent 9%), linear-gradient(#8fd0ff, #e3f4ff)',
			'radial-gradient(circle at 75% 25%, #fff6d0 0 6%, transparent 7%), linear-gradient(transparent 62%, #121a3a 63%), linear-gradient(#0b1026, #3b2a7a)',
			'radial-gradient(circle at 50% 45%, #ffe066 0 9%, #ff4fd8 10% 24%, #ffb3ec 25% 34%, transparent 35%), linear-gradient(#2f6b3a, #4c9a5c)',
			'radial-gradient(circle at 70% 30%, #fff1c1 0 8%, transparent 9%), linear-gradient(#ffd89b 0 56%, #e08a35 57%, #b8641e)',
			'linear-gradient(160deg, #0b1026 25%, #2BD99B 48%, #7B5CFF 68%, #0b1026 88%)',
			'radial-gradient(circle at 30% 70%, #ffd1e8 0 14%, transparent 15%), radial-gradient(circle at 70% 60%, #c7f0ff 0 12%, transparent 13%), linear-gradient(135deg, #ff9a9e, #fad0c4)',
			'linear-gradient(transparent 58%, #b88b4a 59%), radial-gradient(circle at 50% 40%, #ff6b5c 0 14%, transparent 15%), linear-gradient(#4fb3ff, #a8e0ff)',
		];
		const pic = (i, extra = '') => el(`<div class="pic ${extra}" style="--p:${PICS[i]}"></div>`);
		const photos = (() => {
			const s = slides[1], pcGrid = $('[data-pc-grid]', s), phoneGrid = $('[data-phone-grid]', s), addBtn = $('[data-ip-add]', s);
			const sheet = $('[data-sheet]', s), pick = $('[data-pick]', s), count = $('[data-sheet-count]', s), go = $('[data-sheet-btn]', s), touch = $('[data-touch]', s);
			const HAVE = [0, 1, 2], NEW = [3, 4, 5, 6];
			const reset = () => {
				hidePop(s); sheet.classList.remove('open'); touch.classList.remove('show');
				pcGrid.replaceChildren(...HAVE.map(i => pic(i))); phoneGrid.replaceChildren(...HAVE.map(i => pic(i)));
				pick.replaceChildren(...[3, 7, 4, 5, 8, 6].map(i => { const p = pic(i, 'pickable'); p.dataset.i = i; return p; }));
				count.textContent = '0 chosen'; go.textContent = 'Add';
			};
			return {
				reset, still() { NEW.forEach(i => { pcGrid.append(pic(i)); phoneGrid.append(pic(i)); }); popDone(s, '4 pictures are on your PC'); },
				async play(wait) {
					touch.classList.add('show');
					pointAt(touch, addBtn); await wait(900);
					await press(touch, wait, 'tap'); addBtn.classList.add('press'); await wait(120); addBtn.classList.remove('press');
					sheet.classList.add('open'); await wait(650);
					let chosen = 0;
					for (const i of NEW) {
						const cell = $(`[data-i="${i}"]`, pick);
						pointAt(touch, cell); await wait(560);
						await press(touch, wait, 'tap');
						cell.classList.add('picked'); chosen++;
						count.textContent = `${chosen} chosen`; go.textContent = `Add ${chosen}`;
					}
					pointAt(touch, go); await wait(650);
					await press(touch, wait, 'tap'); go.classList.add('press'); await wait(120); go.classList.remove('press');
					sheet.classList.remove('open');
					touch.classList.remove('show');
					// each one uploads on the phone...
					const cells = NEW.map(i => { const c = pic(i, 'new'); c.append(el('<span class="up"><i></i></span>')); phoneGrid.append(c); return c; });
					await wait(60);
					cells.forEach((c, k) => setTimeout(() => { const b = c.querySelector('.up i'); if (b) b.style.width = '100%'; }, k * 160));
					await wait(500);
					// ...and lands on the PC
					send(s, true);
					const popping = syncPop(s, wait, 'PC', '4 pictures are on your PC', 4);
					await wait(420);
					for (const i of NEW) { pcGrid.append(pic(i, 'flash')); await wait(120); }
					await wait(500);
					cells.forEach(c => c.querySelector('.up')?.remove());
					await popping;
					await wait(1100);
				},
			};
		})();

		// ===== 3. the project's background, colour and icon, changed on the PC, live on the phone =====
		const ICON = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
		const ICONS = {
			rocket: ICON('<path d="M4.5 16.5c-1.5 1.3-2 5-2 5s3.7-.5 5-2c.7-.8.7-2.1-.1-2.9a2.2 2.2 0 0 0-2.9-.1z"/><path d="M12 15 9 12a22 22 0 0 1 2-4A13 13 0 0 1 22 2c0 2.7-.8 7.5-6 11a22 22 0 0 1-4 2z"/><path d="M9 12H4s.6-3 2-4c1.6-1.1 5 0 5 0M12 15v5s3-.6 4-2c1.1-1.6 0-5 0-5"/>'),
			star: ICON('<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9z"/>'),
			heart: ICON('<path d="M20.8 5.6a5 5 0 0 0-7.1 0L12 7.3l-1.7-1.7a5 5 0 0 0-7.1 7.1L12 21.5l8.8-8.8a5 5 0 0 0 0-7.1z"/>'),
			music: ICON('<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>'),
			camera: ICON('<path d="M14.5 4h-5L7.5 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3.5z"/><circle cx="12" cy="13" r="3"/>'),
			code: ICON('<path d="m16 18 6-6-6-6M8 6l-6 6 6 6"/>'),
		};
		const COLOURS = ['#4F7BFF', '#22D3EE', '#D33CF5', '#8B5CF6', '#2BD99B', '#FFB547', '#FF6B5C'];
		const BGS = [['stars', 'Solar system'], ['rays', 'Light rays'], ['aurora', 'Aurora']];
		const look = (() => {
			const s = slides[2], mirrorEl = $('.mirror', s), cursor = $('[data-cursor]', s);
			const sw = $('[data-swatches]', s), icons = $('[data-icons]', s), bgs = $('[data-bgs]', s);
			const homeBg = $('[data-home-bg]', s), homeIco = $('[data-home-ico]', s);
			sw.replaceChildren(...COLOURS.map(c => el(`<i data-c="${c}" style="--c:${c}"></i>`)));
			icons.replaceChildren(...Object.keys(ICONS).map(k => el(`<i data-k="${k}">${ICONS[k]}</i>`)));
			bgs.replaceChildren(...BGS.map(([id, name]) => el(`<span class="ps-bg" data-bg="${id}"><canvas></canvas>${name}</span>`)));
			const state = { colour: '', icon: '', bg: '' };
			let stops = [];
			const B = () => window.FS?.Backgrounds;
			// the tiles show each background live, in the project's colour, just like the app
			const runTiles = () => {
				stops.forEach(f => f()); stops = [];
				if (!B()) return;
				$$('.ps-bg', bgs).forEach(t => {
					const old = t.querySelector('canvas'), c = document.createElement('canvas'); old.replaceWith(c);
					stops.push(B().run(c, t.dataset.bg, state.colour));
				});
			};
			let homeStop = null;
			const runHome = (fade) => {
				if (!B()) return;
				const c = document.createElement('canvas');
				if (fade) c.style.opacity = '0';
				homeBg.append(c);
				const stop = B().run(c, state.bg, state.colour), prev = homeStop, olds = [...homeBg.children].filter(x => x !== c);
				homeStop = stop;
				// the page behind follows what the phone shows, while this demo is on screen
				if (visible && current === 2) pageBg.set(state.bg, state.colour);
				if (fade) {
					requestAnimationFrame(() => requestAnimationFrame(() => { c.style.opacity = '1'; }));
					setTimeout(() => { prev?.(); olds.forEach(o => o.remove()); }, 850);
				} else { prev?.(); olds.forEach(o => o.remove()); }
			};
			const setColour = (c, sync) => {
				state.colour = c;
				$$('i', sw).forEach(x => x.classList.toggle('on', x.dataset.c === c));
				mirrorEl.style.setProperty('--pc', c);
				runTiles(); if (sync !== false) runHome(true);
			};
			const setIcon = (k) => { state.icon = k; $$('i', icons).forEach(x => x.classList.toggle('on', x.dataset.k === k)); };
			const showIcon = () => { homeIco.innerHTML = ICONS[state.icon]; homeIco.classList.remove('pop'); void homeIco.offsetWidth; homeIco.classList.add('pop'); };
			const setBg = (id) => { state.bg = id; $$('.ps-bg', bgs).forEach(x => x.classList.toggle('on', x.dataset.bg === id)); };
			const reset = () => {
				hidePop(s);
				setBg('stars'); setIcon('rocket'); setColour('#4F7BFF', false); homeIco.innerHTML = ICONS.rocket; runHome(false);
			};
			// a change made on the PC: the pointer clicks it, it travels over, and the phone follows
			async function change(wait, target, apply, onPhone, what) {
				pointAt(cursor, target); await wait(850);
				await press(cursor, wait);
				apply();
				send(s);
				const popping = syncPop(s, wait, 'phone', what);
				await wait(380);
				onPhone();
				await popping;
				await wait(250);
			}
			return {
				reset,
				stop() { stops.forEach(f => f()); stops = []; homeStop?.(); homeStop = null; },
				still() { setBg('aurora'); setIcon('heart'); setColour('#D33CF5', false); homeIco.innerHTML = ICONS.heart; runHome(false); popDone(s, 'Background: Aurora'); cursor.style.display = 'none'; },
				async play(wait) {
					const tile = (id) => $(`[data-bg="${id}"] canvas`, bgs), swatch = (c) => $(`[data-c="${c}"]`, sw), icon = (k) => $(`[data-k="${k}"]`, icons);
					await wait(400);
					await change(wait, tile('rays'), () => setBg('rays'), () => runHome(true), 'Background: Light rays');
					await change(wait, swatch('#D33CF5'), () => { state.colour = '#D33CF5'; $$('i', sw).forEach(x => x.classList.toggle('on', x.dataset.c === '#D33CF5')); }, () => setColour('#D33CF5'), 'Colour: Pink');
					await change(wait, icon('heart'), () => setIcon('heart'), showIcon, 'Icon: Heart');
					await change(wait, tile('aurora'), () => setBg('aurora'), () => runHome(true), 'Background: Aurora');
					await change(wait, swatch('#2BD99B'), () => { $$('i', sw).forEach(x => x.classList.toggle('on', x.dataset.c === '#2BD99B')); }, () => setColour('#2BD99B'), 'Colour: Green');
					await wait(1000);
				},
			};
		})();

		const demos = [kanban, photos, look];
		const CAPS = ['Add a card on your PC', 'Upload pictures from your phone', 'Change the project’s look on your PC'];

		function show(i, auto) {
			current = (i + demos.length) % demos.length;
			const my = ++token;
			track.style.transform = `translateX(${-100 * current}%)`;
			slides.forEach((s, k) => { s.classList.toggle('on', k === current); s.setAttribute('aria-hidden', String(k !== current)); s.inert = k !== current; });
			dots.forEach((d, k) => { d.classList.toggle('on', k === current); d.setAttribute('aria-selected', String(k === current)); });
			cap.classList.add('swap');
			setTimeout(() => { cap.textContent = CAPS[current]; cap.classList.remove('swap'); }, 250);
			if (reduce) return;
			demos.forEach((d, k) => { if (k !== current) d.stop?.(); });
			if (current !== 2) pageBg.off();
			demos[current].reset();
			if (!visible) return;
			const wait = waiter(my);
			(async () => {
				try {
					await wait(auto ? 900 : 700);
					await demos[current].play(wait);
					await wait(600);
					// the whole album has played through (the tour waits for this before moving on)
					if (current === demos.length - 1) reel.dataset.cycles = String(+(reel.dataset.cycles || 0) + 1);
					show(current + 1, true);
				} catch (e) { if (e !== STOP) console.error(e); }
			})();
		}
		dots.forEach((d, k) => d.addEventListener('click', () => show(k)));
		// swipe between demos on touch screens
		let sx = null;
		track.addEventListener('pointerdown', (e) => { sx = e.clientX; });
		track.addEventListener('pointerup', (e) => { if (sx !== null && Math.abs(e.clientX - sx) > 50) show(current + (e.clientX < sx ? 1 : -1)); sx = null; });

		if (reduce) {
			// a still picture of each one, at the moment it synced
			demos.forEach(d => { d.reset(); d.still(); });
			slides.forEach(s => s.querySelector('[data-touch]')?.remove());
			show(0);
		} else {
			show(0);
			// wait for the backgrounds script, then play whenever the demos are on screen
			const begin = () => {
				new IntersectionObserver(([en]) => {
					const was = visible;
					visible = en.isIntersecting;
					if (visible && !was) show(current);
					if (!visible && was) { token++; look.stop(); pageBg.off(); }
				}, { threshold: .35 }).observe(reel);
			};
			if (document.readyState === 'complete') begin(); else addEventListener('load', begin);
		}
	}

	// ---------- presentations: the same show playing on the PC and the phone, with all five transitions ----------
	const pres = $('#pres');
	if (pres) {
		const stages = $$('[data-stage]', pres).map(st => ({ box: $('.pres-slides', st), imgs: $$('.pres-slides img', st), wave: $('.pres-wave', st), count: $('[data-count]', st), ring: $('.pres-ring rect', st), i: 0 }));
		const fxBtns = $$('.fx-pick .fx');
		const ORDER = ['crossfade', 'slide', 'wipe', 'zoom', 'circle'];
		const MS = { crossfade: 500, slide: 450, wipe: 650, zoom: 520, circle: 620 }; // each one's own speed, as in the app
		const SLIDE = 2800;
		let chosen = 'auto', k = 0, token = 0, seen = false;
		const STOP = Symbol('stop');
		const waiter = (my) => (ms) => new Promise((res, rej) => setTimeout(() => my === token ? res() : rej(STOP), ms * PACE));

		const ringGo = (s, from = 0) => { s.ring.getAnimations().forEach(a => a.cancel()); s.ring.animate([{ strokeDashoffset: 100 * (1 - from) }, { strokeDashoffset: 0 }], { duration: SLIDE * PACE * (1 - from), easing: 'linear', fill: 'forwards' }); };
		const paint = (s) => { s.count.textContent = `${s.i + 1} / ${s.imgs.length}`; };
		function reset() {
			pres.classList.remove('playing', 'pressing');
			stages.forEach(s => {
				s.i = 0; s.box.classList.remove('under');
				s.imgs.forEach((im, n) => { im.getAnimations().forEach(a => a.cancel()); im.className = n ? '' : 'cur'; });
				s.ring.getAnimations().forEach(a => a.cancel());
				paint(s);
			});
		}
		function transition(s, fx) {
			const old = s.imgs[s.i];
			s.i = (s.i + 1) % s.imgs.length;
			const now = s.imgs[s.i], ms = MS[fx], ease = 'cubic-bezier(.65, 0, .35, 1)', o = { duration: ms, easing: ease, fill: 'forwards' };
			s.imgs.forEach(im => { if (im !== old && im !== now) { im.getAnimations().forEach(a => a.cancel()); im.className = ''; } });
			old.className = 'leaving'; now.className = 'entering';
			// the leaving slide stays on top for the effects that take it away; the others draw the next one over it
			s.box.classList.toggle('under', fx === 'crossfade' || fx === 'zoom');
			if (fx === 'crossfade') old.animate([{ opacity: 1 }, { opacity: 0 }], { ...o, easing: 'ease' });
			if (fx === 'slide') { old.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-100%)' }], o); now.animate([{ transform: 'translateX(100%)' }, { transform: 'translateX(0)' }], o); }
			if (fx === 'wipe') now.animate([{ clipPath: 'inset(0 0 0 100%)' }, { clipPath: 'inset(0 0 0 0)' }], o);
			if (fx === 'zoom') { old.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.45)', opacity: 0 }], o); now.animate([{ transform: 'scale(.82)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], o); }
			if (fx === 'circle') now.animate([{ clipPath: 'circle(0% at 50% 50%)' }, { clipPath: 'circle(75% at 50% 50%)' }], o);
			paint(s);
			setTimeout(() => {
				if (now.className !== 'entering') return;
				old.getAnimations().forEach(a => a.cancel()); now.getAnimations().forEach(a => a.cancel());
				old.className = ''; now.className = 'cur'; s.box.classList.remove('under');
			}, ms + 30);
		}
		const markNow = (fx) => fxBtns.forEach(b => b.classList.toggle('now', b.dataset.fx === fx));
		const waveGo = (cls) => stages.forEach(s => { s.wave.classList.remove('start', 'stop'); void s.wave.offsetWidth; s.wave.classList.add(cls); });

		async function show() {
			const my = ++token, wait = waiter(my);
			try {
				while (true) {
					reset();
					await wait(800);
					// Ctrl+Shift+P on the PC, a long-press on the phone: the wave sweeps in and the show begins
					pres.classList.add('pressing'); await wait(380); pres.classList.remove('pressing');
					waveGo('start'); await wait(420);
					pres.classList.add('playing'); stages.forEach(s => ringGo(s));
					for (let n = 0; n < 5; n++) {
						await wait(SLIDE);
						const fx = chosen === 'auto' ? ORDER[k++ % ORDER.length] : chosen;
						markNow(fx);
						stages.forEach(s => { transition(s, fx); ringGo(s); });
					}
					await wait(SLIDE);
					// and it ends with the wave going back the other way
					pres.classList.add('pressing'); await wait(300); pres.classList.remove('pressing');
					waveGo('stop'); markNow('');
					await wait(350); pres.classList.remove('playing');
					pres.dataset.cycles = String(+(pres.dataset.cycles || 0) + 1);
					await wait(1400);
				}
			} catch (e) { if (e !== STOP) console.error(e); }
		}
		fxBtns.forEach(b => b.addEventListener('click', () => {
			chosen = b.dataset.fx;
			fxBtns.forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', String(x === b)); });
			// with motion off, a press shows that effect once
			if (reduce && chosen !== 'auto') stages.forEach(s => transition(s, chosen));
		}));
		if (reduce) {
			reset();
			pres.classList.add('playing');
			stages.forEach(s => { s.imgs[0].className = ''; s.i = 1; s.imgs[1].className = 'cur'; paint(s); s.ring.style.strokeDashoffset = '40'; });
		} else {
			new IntersectionObserver(([en]) => {
				if (en.isIntersecting && !seen) { seen = true; show(); }
				else if (!en.isIntersecting && seen) { seen = false; token++; }
			}, { threshold: .3 }).observe(pres);
		}
	}

	// ---------- membership: monthly or yearly prices ----------
	const mbSec = $('#membership');
	if (mbSec) {
		const bills = $$('[data-bill]', mbSec);
		bills.forEach(b => b.addEventListener('click', () => {
			const y = b.dataset.bill === 'y';
			bills.forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', String(x === b)); });
			mbSec.classList.toggle('yearly', y);
			$$('[data-m]', mbSec).forEach(el => { el.textContent = y ? el.dataset.y : el.dataset.m; });
		}));
		// buying isn't open yet: the buttons say so, like in the app
		const toast = $('.mb-toast', mbSec);
		let toastTimer = 0;
		$$('[data-join]', mbSec).forEach(b => b.addEventListener('click', () => {
			toast.textContent = `${b.dataset.join} is coming soon. We’ll let you know the moment Membership opens.`;
			toast.hidden = false; toast.style.animation = 'none'; void toast.offsetWidth; toast.style.animation = '';
			clearTimeout(toastTimer); toastTimer = setTimeout(() => { toast.hidden = true; }, 3200);
			const card = b.closest('.mb-card');
			card.classList.remove('picked'); void card.offsetWidth; card.classList.add('picked');
		}));
	}

	// ---------- PROTO at work: a timer, a new Kanban board, and his brain, played like an album ----------
	const pReel = $('#protoReel');
	if (pReel) {
		const track = $('.reel-track', pReel), slides = $$('.reel-slide', pReel), dots = $$('.reel-dot', pReel), cap = $('[data-reel-cap]', pReel);
		const CAPS = ['“Start a 10 minute timer”', '“Make me a new Kanban board”', '“Show me your brain”', '“Imagine a drawing of the galaxy”'];
		const STOP = Symbol('stop');
		let token = 0, current = 0, visible = false;
		const waiter = (my) => (ms) => new Promise((res, rej) => setTimeout(() => my === token ? res() : rej(STOP), ms * PACE));
		const kit = (s) => ({
			s, home: $('.pd-home-view', s), orb: $('.pd-orb', s), chat: $('[data-chat]', s), typed: $('[data-typed]', s), send: $('[data-send]', s),
			toast: $('[data-toast]', s), cursor: $('[data-cursor]', s), newTab: $('[data-newtab]', s), stage: $('.pd-stage', s),
		});
		const K = slides.map(kit);
		const pointAt = (k, target, dx = .5, dy = .5) => {
			const box = k.stage.getBoundingClientRect(), r = target.getBoundingClientRect();
			k.cursor.style.left = (r.left - box.left + r.width * dx) + 'px';
			k.cursor.style.top = (r.top - box.top + r.height * dy) + 'px';
		};
		const click = async (k, wait) => { k.cursor.classList.add('click'); await wait(150); k.cursor.classList.remove('click'); };
		const say = (k, who, text) => { const m = document.createElement('div'); m.className = 'pd-msg ' + who; m.textContent = text; k.chat.append(m); };
		function baseReset(k) {
			k.home.classList.remove('away'); k.chat.replaceChildren(); k.typed.textContent = ''; k.typed.classList.remove('typing');
			k.orb.classList.remove('think'); if (k.toast) k.toast.hidden = true;
			k.newTab.hidden = true; k.newTab.classList.remove('new', 'on'); $('[data-newtab-name]', k.newTab).textContent = '';
			$$('.pd-view', k.s).forEach(v => { v.hidden = true; });
			k.cursor.style.left = '80%'; k.cursor.style.top = '75%'; k.cursor.style.opacity = '1';
		}
		// type a request, send it, and PROTO answers
		async function ask(k, wait, text, reply) {
			await wait(500);
			k.typed.classList.add('typing');
			for (const ch of text) { k.typed.textContent += ch; await wait(45 + Math.random() * 45); }
			pointAt(k, k.send); await wait(750);
			await click(k, wait); k.send.classList.add('press'); await wait(140); k.send.classList.remove('press');
			k.typed.classList.remove('typing'); k.typed.textContent = '';
			say(k, 'me', text);
			k.orb.classList.add('think'); await wait(1100); k.orb.classList.remove('think');
			if (!reply) return;
			say(k, 'him', reply);
			talk($('canvas', k.orb), 1800);
		}
		const showTab = (k, name) => { $('[data-newtab-name]', k.newTab).textContent = name; k.newTab.hidden = false; k.newTab.classList.add('new'); };
		const open = (k, view) => { k.home.classList.add('away'); $(`[data-view="${view}"]`, k.s).hidden = false; if (!k.newTab.hidden) k.newTab.classList.add('on'); };

		// 1. a 10 minute timer: PROTO starts it, the pop-up appears, and a click opens the timer
		const timerSet = (k, secs) => {
			$('[data-clock]', k.s).textContent = `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;
			$('[data-ring]', k.s).style.width = ((600 - secs) / 6) + '%';
		};
		const timer = {
			reset() { baseReset(K[0]); timerSet(K[0], 600); },
			still() { const k = K[0]; showTab(k, 'Focus Timer'); open(k, 'timer'); timerSet(k, 596); k.cursor.style.opacity = '0'; },
			async play(wait) {
				const k = K[0];
				await ask(k, wait, 'Start a 10 minute timer', 'Done! Your 10 minute timer is running in Focus Timer.');
				await wait(400);
				k.toast.hidden = false; showTab(k, 'Focus Timer');
				await wait(900);
				pointAt(k, $('i', k.toast)); await wait(950);
				await click(k, wait); k.toast.classList.add('press'); await wait(180); k.toast.classList.remove('press');
				k.toast.hidden = true; open(k, 'timer');
				pointAt(k, k.stage, .9, .9);
				for (let s = 600; s >= 596; s--) { timerSet(k, s); await wait(2000); } // real seconds
			},
		};
		// 2. a new Kanban board: PROTO makes it, its tab appears, and a click opens it
		const kanban = {
			reset() { baseReset(K[1]); },
			still() { const k = K[1]; showTab(k, 'Launch plan'); open(k, 'kanban'); k.cursor.style.opacity = '0'; },
			async play(wait) {
				const k = K[1];
				await ask(k, wait, 'Make me a new Kanban board for the launch', 'Here it is: a new, empty Kanban board called Launch plan, in Launch Week.');
				await wait(400);
				k.toast.hidden = false; showTab(k, 'Launch plan');
				await wait(1100);
				pointAt(k, k.newTab, .5, .6); await wait(1000);
				await click(k, wait);
				k.toast.hidden = true; open(k, 'kanban');
				pointAt(k, k.stage, .9, .9);
				await wait(4200);
			},
		};
		// 3. his brain: memories appear and join up, and a brand-new one links in
		const ORDER = ['you', 'dog', 'colour', 'launch', 'pta', 'walks', 'synth', 'weather', 'party'];
		const brain = (() => {
			const k = K[2], nodes = $$('[data-node]', k.s), lines = $$('[data-link]', k.s), count = $('[data-brain-count]', k.s);
			const lit = new Set();
			const paint = () => {
				let n = 0;
				lines.forEach(l => { const [a, b] = l.dataset.link.split('-'); const on = lit.has(a) && lit.has(b); l.classList.toggle('on', on); if (on) n++; });
				count.textContent = `${lit.size} memories · ${n} connections · stored offline on your PC`;
			};
			const light = (id) => { lit.add(id); $(`[data-node="${id}"]`, k.s).classList.add('on'); paint(); };
			return {
				reset() { baseReset(k); lit.clear(); nodes.forEach(n => n.classList.remove('on', 'fresh')); paint(); },
				still() { open(k, 'brain'); ORDER.forEach(light); k.cursor.style.opacity = '0'; },
				async play(wait) {
					await ask(k, wait, 'Show me your brain', 'Here’s my brain! I keep learning on my own, from our chats and from whatever you ask me to research.');
					await wait(900);
					k.cursor.style.opacity = '0';
					open(k, 'brain');
					await wait(500);
					for (const id of ORDER.slice(0, -1)) { light(id); await wait(420); }
					await wait(900);
					// something new: it joins in and links to what it belongs with
					light('party'); $('[data-node="party"]', k.s).classList.add('fresh');
					await wait(3800);
				},
			};
		})();
		// 4. imagining a picture: PROTO draws a galaxy, right there in the chat, offline on your PC
		const galaxy = (c) => {
			const w = c.width = 640, h = c.height = 400, g = c.getContext('2d');
			let seed = 7;
			const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
			g.fillStyle = '#05010d'; g.fillRect(0, 0, w, h);
			const neb = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w * .55);
			neb.addColorStop(0, 'rgba(120,60,255,.35)'); neb.addColorStop(.5, 'rgba(255,79,216,.08)'); neb.addColorStop(1, 'rgba(0,0,0,0)');
			g.fillStyle = neb; g.fillRect(0, 0, w, h);
			for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,255,255,${.2 + rnd() * .6})`; g.fillRect(rnd() * w, rnd() * h, 1.2, 1.2); }
			const cx = w / 2, cy = h / 2, R = h * .62;
			g.globalCompositeOperation = 'lighter';
			for (let i = 0; i < 5200; i++) {
				const arm = i % 2, t = Math.pow(rnd(), .7), r = t * R;
				const a = r * .028 + arm * Math.PI + (rnd() - .5) * (.55 - t * .25) + .3;
				const x = cx + Math.cos(a) * r * 1.25, y = cy + Math.sin(a) * r * .55;
				const col = t < .15 ? [255, 236, 200] : t < .45 ? [210, 140, 255] : rnd() < .5 ? [120, 170, 255] : [255, 110, 220];
				g.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${.18 + (1 - t) * .4})`;
				const s = rnd() * 1.8 + .4; g.fillRect(x, y, s, s);
			}
			const core = g.createRadialGradient(cx, cy, 0, cx, cy, 70);
			core.addColorStop(0, 'rgba(255,245,225,.95)'); core.addColorStop(.3, 'rgba(230,170,255,.45)'); core.addColorStop(1, 'rgba(0,0,0,0)');
			g.fillStyle = core; g.fillRect(cx - 80, cy - 80, 160, 160);
			g.globalCompositeOperation = 'source-over';
		};
		const imagine = (() => {
			const k = K[3];
			const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
			const finish = () => {
				$('.pd-imagining', k.chat)?.remove();
				const fig = el(`<figure class="pd-pic"><canvas></canvas><figcaption>A spiral galaxy, imagined by PROTO <small>· made offline on your PC</small></figcaption></figure>`);
				galaxy($('canvas', fig));
				k.chat.append(fig);
			};
			return {
				reset() { baseReset(k); k.chat.classList.remove('tall'); },
				still() { k.chat.classList.add('tall'); say(k, 'me', 'Imagine a drawing of the galaxy'); finish(); say(k, 'him', 'Here’s the galaxy I imagined for you!'); k.cursor.style.opacity = '0'; },
				async play(wait) {
					await ask(k, wait, 'Imagine a drawing of the galaxy', null);
					k.chat.classList.add('tall');
					const bubble = el('<div class="pd-imagining"><i class="pd-sphere"></i><span>Imagining… 0%</span></div>');
					k.chat.append(bubble);
					k.cursor.style.opacity = '0';
					for (let p = 0; p <= 100; p += 4) { $('span', bubble).textContent = p < 100 ? `Imagining… ${p}%` : 'Almost there…'; await wait(110); }
					finish();
					await wait(500);
					say(k, 'him', 'Here’s the galaxy I imagined for you!');
					talk($('canvas', k.orb), 1600);
					await wait(4600);
				},
			};
		})();
		const demos = [timer, kanban, brain, imagine];
		function show(i, auto) {
			current = (i + demos.length) % demos.length;
			const my = ++token;
			track.style.transform = `translateX(${-100 * current}%)`;
			slides.forEach((s, n) => { s.classList.toggle('on', n === current); s.setAttribute('aria-hidden', String(n !== current)); s.inert = n !== current; });
			dots.forEach((d, n) => { d.classList.toggle('on', n === current); d.setAttribute('aria-selected', String(n === current)); });
			cap.classList.add('swap');
			setTimeout(() => { cap.textContent = CAPS[current]; cap.classList.remove('swap'); }, 250);
			if (reduce) return;
			demos[current].reset();
			if (!visible) return;
			const wait = waiter(my);
			(async () => {
				try {
					await wait(auto ? 900 : 600); await demos[current].play(wait); await wait(700);
					if (current === demos.length - 1) pReel.dataset.cycles = String(+(pReel.dataset.cycles || 0) + 1);
					show(current + 1, true);
				}
				catch (e) { if (e !== STOP) console.error(e); }
			})();
		}
		dots.forEach((d, n) => d.addEventListener('click', () => show(n)));
		let sx = null;
		track.addEventListener('pointerdown', (e) => { sx = e.clientX; });
		track.addEventListener('pointerup', (e) => { if (sx !== null && Math.abs(e.clientX - sx) > 50) show(current + (e.clientX < sx ? 1 : -1)); sx = null; });
		if (reduce) { demos.forEach(d => { d.reset(); d.still(); }); show(0); }
		else {
			demos.forEach(d => d.reset());
			show(0);
			new IntersectionObserver(([en]) => {
				const was = visible; visible = en.isIntersecting;
				if (visible && !was) show(current);
				if (!visible && was) token++;
			}, { threshold: .35 }).observe(pReel);
		}
	}

	// ---------- up and down between the points of interest, with a gentle snap to the nearest one ----------
	// The stops are the places worth looking at: every section's start, and inside them each demo, each group of
	// cards, each step of the tour and each part of Membership. A stop shorter than the screen is centred under the
	// menu; a taller one starts just under it.
	const secNav = $('#secNav');
	const STOP_AT = ['.hero', '#heroDevice', 'section', '.cards3', '.step', '#protoReel', '.pf-grid', '.marquee', '.duo',
		'#phones', '#reel', '.sync-facts', '#pres', '.pres-feats', '.big3', '.mb-hero', '.mb-free', '#mbGrid', '.mb-show', '.mb-promises',
		'.mb-compare-scroll', '.mb-faq', '.dl-cards'].join(', ');
	const stops = $$(STOP_AT).filter(el => el.offsetParent !== null && !(el.matches('section') && el.querySelector('.mb-hero')))
		.map(el => ({ el, top: el.matches('section') }));
	let stopTour = () => { }, forgetGlide = () => { };
	if (secNav && stops.length > 1) {
		const pageNo = $('.sec-page b', secNav), pageAll = $('.sec-page i', secNav);
		const [upBtn, downBtn] = $$('.sec-step', secNav);
		pageAll.textContent = String(stops.length);
		let auto = false, idle = 0, shown = -1;
		const maxY = () => document.documentElement.scrollHeight - innerHeight;
		// where the page scrolls to for a stop
		const posOf = (st) => {
			// measured from the page's layout, not from the screen, so the scroll-linked tilts and drifts never move a stop
			let top = 0;
			for (let e = st.el; e; e = e.offsetParent) top += e.offsetTop;
			const h = st.el.offsetHeight, nav = 90;
			const y = st.top ? top
				: h < innerHeight - nav - 40 ? top + h / 2 - (innerHeight + nav) / 2
				: top - nav;
			return Math.max(0, Math.min(maxY(), Math.round(y)));
		};
		// the stop you're at: the last one the page has reached
		const currentIndex = () => {
			let at = 0;
			stops.forEach((st, i) => { if (posOf(st) <= scrollY + 8) at = i; });
			return at;
		};
		// while the page is still gliding, presses count from where it's heading, so you can tap quickly either way
		let heading = -1, glides = 0;
		const goTo = (i) => {
			auto = true;
			heading = i;
			const mine = ++glides, y = posOf(stops[i]);
			const done = () => { if (mine !== glides) return; auto = false; heading = -1; paintNav(); };
			if (lenis) lenis.scrollTo(y, { duration: .7, onComplete: done });
			else scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
			// a glide that something else interrupted (the timeline, a link, your own scrolling) never reports back,
			// so it's always forgotten shortly after it should have finished
			setTimeout(done, reduce ? 50 : 1000);
			paintNav();
		};
		// anything else that moves the page takes over from a glide in progress, so the buttons go by where you
		// really are, never by where an old glide was heading
		forgetGlide = () => { glides++; auto = false; heading = -1; paintNav(); };
		function paintNav() {
			const i = auto && heading >= 0 ? heading : currentIndex();
			if (i !== shown) { shown = i; pageNo.textContent = String(i + 1); pageNo.classList.remove('tick'); void pageNo.offsetWidth; pageNo.classList.add('tick'); }
			upBtn.disabled = !auto && scrollY < 4;
			downBtn.disabled = !auto && i >= stops.length - 1 && scrollY >= maxY() - 4;
		}
		const step = (dir, btn) => {
			btn.classList.remove('pressed'); void btn.offsetWidth; btn.classList.add('pressed');
			const gliding = auto && heading >= 0;
			const i = gliding ? heading : currentIndex();
			// going up from partway past a stop goes back to that stop first
			if (!gliding && dir < 0 && posOf(stops[i]) < scrollY - innerHeight * .25) return goTo(i);
			const to = Math.max(0, Math.min(stops.length - 1, i + dir));
			if (to === i && dir > 0) return goTo(i) || scrollTo({ top: maxY(), behavior: 'smooth' });
			goTo(to);
		};
		upBtn.addEventListener('click', () => { stopTour(); step(-1, upBtn); });
		downBtn.addEventListener('click', () => { stopTour(); step(1, downBtn); });

		// ---- "Take the tour": the page plays itself, pressing Next every 3 seconds, until you take over ----
		const playBtn = document.createElement('button');
		playBtn.type = 'button'; playBtn.className = 'sec-play'; playBtn.setAttribute('aria-label', 'Playing the tour. Press to stop');
		playBtn.innerHTML = '<i class="sp-ring"></i><svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg><span class="sp-bars"><b></b><b></b><b></b></span>';
		$('.sec-page', secNav).after(playBtn);
		let touring = 0;
		stopTour = () => { if (!touring) return; touring = 0; secNav.classList.remove('playing'); document.documentElement.classList.remove('touring'); };
		const nap = (ms) => new Promise(r => setTimeout(r, ms));
		// the demos: when the tour reaches one, it plays from its first part and the tour waits until it has played through
		const DEMOS = '#reel, #protoReel, #pres';
		const startTour = async () => {
			stopTour();
			const my = touring = Date.now();
			secNav.classList.add('playing');
			document.documentElement.classList.add('touring');
			// it always starts right at the top of the page, then goes down one point at a time
			// (if you're already at the top, the first move happens the moment you press the button)
			let first = scrollY <= 4;
			if (!first) goTo(0);
			while (touring === my) {
				if (!first) await nap(3000);
				first = false;
				if (touring !== my) return;
				const i = auto && heading >= 0 ? heading : currentIndex();
				const demo = stops[i]?.el.matches(DEMOS) ? stops[i].el : null;
				if (demo) {
					// start the demo from the beginning and wait for its whole sequence to finish
					const before = +(demo.dataset.cycles || 0);
					$('.reel-dot', demo)?.click();
					const giveUp = Date.now() + 120000; // never wait forever
					while (touring === my && +(demo.dataset.cycles || 0) === before && Date.now() < giveUp) await nap(250);
					if (touring !== my) return;
					await nap(400);
				}
				if (i >= stops.length - 1) { stopTour(); return; }
				step(1, downBtn);
			}
		};
		playBtn.addEventListener('click', stopTour);
		$$('[data-play-tour]').forEach(a => a.addEventListener('click', (e) => { e.preventDefault(); startTour(); }));
		// scrolling yourself (wheel, touch, keys) hands control back to you
		// the menu links and other in-page links move the page too
		$$('a[href^="#"]:not([data-play-tour])').forEach(a => a.addEventListener('click', () => { stopTour(); forgetGlide(); }));
		addEventListener('wheel', () => { stopTour(); forgetGlide(); }, { passive: true });
		addEventListener('touchstart', () => { stopTour(); forgetGlide(); }, { passive: true });
		addEventListener('keydown', (e) => { if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ', 'Escape'].includes(e.key)) stopTour(); });
		// scroll snapping: when the wheel (or a swipe) stops, the page settles onto the nearest point of interest, leaning
		// the way you were scrolling. Deep inside something taller than the screen, it leaves you where you are.
		let lastY = scrollY, travel = 0;
		// phones and touch screens scroll freely: snapping is only for the wheel on a computer (the tour still glides)
		const touchy = matchMedia('(pointer: coarse)').matches || innerWidth < 820;
		const snap = () => {
			if (auto || reduce || touchy) return;
			// the next point the way you were scrolling pulls you on to it (up to most of a screen away); one behind you
			// only takes you back if you've barely passed it
			const ahead = innerHeight * .8, behind = innerHeight * .2;
			let best = -1, bestD = Infinity;
			stops.forEach((st, i) => {
				const off = posOf(st) - scrollY, d = Math.abs(off);
				const onward = !travel || Math.sign(off) === travel;
				if ((onward ? d < ahead : d < behind) && d < bestD) { bestD = d; best = i; }
			});
			if (best >= 0 && Math.abs(posOf(stops[best]) - scrollY) > 2) goTo(best);
		};
		// two stops that land in (nearly) the same place are one stop
		const merge = () => {
			for (let i = stops.length - 2; i >= 0; i--) if (Math.abs(posOf(stops[i + 1]) - posOf(stops[i])) < 160) stops.splice(i, 1);
			pageAll.textContent = String(stops.length);
			shown = -1; paintNav();
		};
		if (document.readyState === 'complete') merge(); else addEventListener('load', merge);
		addEventListener('scroll', () => {
			if (!auto && Math.abs(scrollY - lastY) > 1) travel = Math.sign(scrollY - lastY);
			lastY = scrollY;
			paintNav(); clearTimeout(idle); idle = setTimeout(snap, 180);
		}, { passive: true });
		addEventListener('resize', paintNav);
		paintNav();
	}

	// ---------- the timeline on the right: a dot for each part of the page, filling up as you go ----------
	// When you reach a part with points of interest inside it, its dot opens into a column of smaller dots (one for each
	// point) that you can hover and click; when you move on to the next part, it folds back up.
	const line = $('#secLine');
	if (line) {
		const PARTS = [['.hero', 'Welcome'], ['#why', 'Why FlowState'], ['#tour', 'The tour'], ['#proto', 'PROTO'], ['#plugins', 'Plugins'], ['#phone', 'On your phone'],
			['#sync', 'Live sync'], ['#present', 'Presentations'], ['#meaning', 'What is FlowState?'], ['#membership', 'Membership'], ['#privacy', 'Privacy'], ['#download', 'Download']]
			.map(([sel, name]) => ({ el: $(sel), name })).filter(p => p.el);
		// the points of interest inside each part, and what to call them
		const SUBS = [['#heroDevice', 'The app'], ['.cards3', 'Why it works'], ['.step', null], ['#protoReel', 'PROTO at work'], ['.pf-grid', 'What PROTO can do'],
			['.marquee', 'All the plugins'], ['.duo', 'Plugins up close'], ['#phones', 'Phone screens'], ['#reel', 'Live sync demos'], ['.sync-facts', 'Offline, private, encrypted'],
			['#pres', 'Slideshow demo'], ['.pres-feats', 'Slideshow features'], ['.mb-free', 'Free forever'], ['#mbGrid', 'Plans'], ['.mb-show', 'Cloud and teamwork'],
			['.mb-promises', 'Our promises'], ['.mb-compare-scroll', 'Compare plans'], ['.mb-faq', 'Questions'], ['.big3', 'No ads, no tracking, no cloud'], ['.dl-cards', 'Downloads']];
		const list = $('ol', line), fill = $('.sl-fill', line), track = $('.sl-track', line);
		const topOf = (el) => { let t = 0; for (let e = el; e; e = e.offsetParent) t += e.offsetTop; return t; };
		// where the page stops for a point: centred under the menu if it fits on screen, else just under the menu
		const posOf = (el, isTop) => {
			const top = topOf(el), h = el.offsetHeight, nav = 90;
			const y = isTop ? top : h < innerHeight - nav - 40 ? top + h / 2 - (innerHeight + nav) / 2 : top - nav;
			return Math.max(0, Math.min(document.documentElement.scrollHeight - innerHeight, Math.round(y)));
		};
		const go = (y) => {
			stopTour(); forgetGlide();
			if (lenis) lenis.scrollTo(y, { duration: .9 });
			else scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
		};
		PARTS.forEach(p => {
			const li = document.createElement('li');
			li.innerHTML = `<button type="button" class="sl-main" aria-label="Go to ${p.name}"><span class="sl-dot"></span><span class="sl-name">${p.name}</span></button><div class="sl-sub"><div></div></div>`;
			$('.sl-main', li).addEventListener('click', () => go(posOf(p.el, true)));
			// this part's own points of interest, in page order
			p.subs = SUBS.flatMap(([sel, name]) => $$(sel, p.el).map(el => ({ el, name: name || $('h3', el)?.textContent.trim() || 'More' })))
				.filter(s => s.el.offsetParent !== null && !(s.el.matches('.mb-hero')))
				.sort((a, b) => topOf(a.el) - topOf(b.el));
			const box = $('.sl-sub > div', li);
			p.subs.forEach(s => {
				const b = document.createElement('button');
				b.type = 'button'; b.className = 'sl-mini'; b.setAttribute('aria-label', `Go to ${s.name}`);
				b.innerHTML = `<span class="sl-dot"></span><span class="sl-name">${s.name}</span>`;
				b.addEventListener('click', () => go(posOf(s.el, false)));
				box.appendChild(b);
				s.btn = b;
			});
			li.classList.toggle('has-subs', p.subs.length > 0);
			list.appendChild(li);
			p.li = li;
		});
		const centre = (el) => { const r = el.getBoundingClientRect(); return r.top + r.height / 2; };
		// the colour of the FlowState gradient (cyan → violet → pink) at a point 0…1 down the line
		const STOPS = [[0, [31, 224, 255]], [.5, [123, 92, 255]], [1, [255, 79, 216]]];
		const gradAt = (t) => {
			t = Math.max(0, Math.min(1, t));
			const i = t <= .5 ? 0 : 1, [a, ca] = STOPS[i], [b, cb] = STOPS[i + 1], k = (t - a) / (b - a);
			return `rgb(${ca.map((v, j) => Math.round(v + (cb[j] - v) * k)).join(',')})`;
		};
		let lastOn = -1, settleUntil = 0;
		const paintLine = () => {
			const y = scrollY + innerHeight * .4;
			let on = 0;
			PARTS.forEach((p, i) => { if (topOf(p.el) <= y) on = i; });
			if (on !== lastOn) {
				lastOn = on;
				PARTS.forEach((p, i) => { p.li.classList.toggle('on', i === on); p.li.classList.toggle('past', i < on); p.li.classList.toggle('open', i === on && p.subs.length > 0); });
				// the dots move while a part opens or folds: keep the line in step until they've settled
				settleUntil = performance.now() + 650;
				requestAnimationFrame(settle);
			}
			// every point the line can reach right now, in page order: each part, and the inside of the open one
			const marks = [];
			PARTS.forEach((p, i) => {
				marks.push({ y: topOf(p.el), dot: $('.sl-main .sl-dot', p.li) });
				if (i === on) p.subs.forEach(s => marks.push({ y: posOf(s.el, false), dot: $('.sl-dot', s.btn), sub: s }));
			});
			marks.sort((a, b) => a.y - b.y);
			const at = scrollY + 8;
			let k = 0;
			marks.forEach((m, i) => { if (m.y <= at) k = i; });
			PARTS[on].subs.forEach(s => s.btn.classList.toggle('on', marks[k]?.sub === s));
			PARTS[on].subs.forEach(s => s.btn.classList.toggle('past', marks.findIndex(m => m.sub === s) < k));
			// the coloured line runs from the first dot to where you are, between the dot you've passed and the next
			const a = marks[k], b = marks[k + 1];
			const t = b ? Math.max(0, Math.min(1, (at - a.y) / Math.max(1, b.y - a.y))) : 0;
			const top = track.getBoundingClientRect().top;
			const yPx = centre(a.dot) + (b ? (centre(b.dot) - centre(a.dot)) * t : 0);
			fill.style.height = Math.max(0, yPx - top) + 'px';
			// the gradient is laid along the whole line (it doesn't stretch as it fills), and every dot the line has
			// reached takes the colour of the gradient right where it sits
			const tr = track.getBoundingClientRect();
			track.style.setProperty('--trackH', tr.height + 'px');
			PARTS.forEach(p => {
				const d = $('.sl-main .sl-dot', p.li);
				p.li.style.setProperty('--dc', gradAt((centre(d) - tr.top) / tr.height));
			});
		};
		const settle = () => { paintLine(); if (performance.now() < settleUntil) requestAnimationFrame(settle); };
		addEventListener('scroll', paintLine, { passive: true });
		addEventListener('resize', paintLine);
		addEventListener('load', paintLine);
		paintLine();
	}

	// ---------- GSAP extras: section headings drift in with a little parallax ----------
	window.addEventListener('load', () => {
		if (reduce || !window.gsap || !window.ScrollTrigger) return;
		gsap.registerPlugin(ScrollTrigger);
		if (lenis) lenis.on('scroll', ScrollTrigger.update);
		gsap.utils.toArray('.window.wide, .duo .window').forEach(el => {
			gsap.fromTo(el, { y: 60, rotateX: 8 }, { y: 0, rotateX: 0, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'top 35%', scrub: true } });
		});
		gsap.utils.toArray('.proto-orb-wrap, .dl-logo').forEach(el => {
			gsap.fromTo(el, { scale: .8 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'center center', scrub: true } });
		});
		gsap.utils.toArray('.big').forEach((el, i) => {
			gsap.fromTo(el, { y: 40 + i * 20 }, { y: 0, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'top 50%', scrub: true } });
		});
	});
})();


// Downloads: the visitor's own device comes first (Android phone or Windows PC), everything else below.
(() => {
	const ua = navigator.userAgent || '';
	const os = /Android/i.test(ua) ? 'android' : /Windows/i.test(ua) ? 'windows' : '';
	const cards = document.getElementById('dlCards');
	if (!os || !cards) return;
	const mine = cards.querySelector(`[data-os="${os}"]`);
	if (!mine) return;
	cards.prepend(mine);
	cards.classList.add('has-main');
	mine.classList.add('dl-main');
	const hero = document.getElementById('heroDl');
	if (hero) { hero.href = mine.href; hero.textContent = os === 'android' ? 'Download for Android' : 'Download for Windows'; }
})();
