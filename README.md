# FlowState website

Open `index.html` in a browser, or upload this whole folder to your web host.

## What's in here
- `index.html`: the page.
- `css/style.css`: the look (the app's own colours: #141415 background, #4F7BFF accent, and the logo's cyan → violet → pink).
- `js/main.js`: smooth scrolling, scroll reveals, the hero window that flattens as you scroll, the tour's changing screen, the phones that fan out, the menu.
- `js/hero3d.js`: the 3D flowing waves in the hero (three.js).
- `assets/`: the logo and real screenshots of FlowState (PC and phone).
- `downloads/`: put the installers here (see below).

Libraries load from jsDelivr: three.js 0.160, GSAP 3.12.5 with ScrollTrigger, and Lenis 1.1.13. If they can't load, the page still works; it's just stiller.

## Before you publish
1. **Downloads:** nothing to copy. The buttons download straight from the latest GitHub release (FlowState-Setup.exe for Windows, FlowState.apk for Android), and the page puts the visitor's own device first.
2. **Digital Rewired link:** the footer links to `https://digitalrewired.com`. If the address is different, change the `href` of `id="rewiredLink"` in `index.html`.

## Tips
- Add `?still` to the address to see every section without animations (handy for screenshots).
- Everything respects the system's Reduce Motion setting.
