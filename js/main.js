/* MUSEVERSE — scroll-driven museum walk
   1. Entrance: the doors open, then you walk through the doorway.
   2. Hall: a 3D corridor; scrolling moves you forward past framed works.
   3. Rooms: gallery lights come on as you enter; an audio guide can narrate.
*/
(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

  /* ---------- exhibit data (from the plain list in the HTML) ---------- */
  const items = $$('#exhibits li').map(li => ({
    art: li.dataset.art,
    place: li.dataset.place,
    tag: li.dataset.tag,
    title: $('h3', li).textContent,
    text: $('p', li).textContent,
    li
  }));
  // the list doubles as the reduced-motion gallery, so give it pictures
  items.forEach(it => {
    const img = new Image();
    img.src = `assets/exhibits/${it.art}.svg`;
    img.alt = `Painting: ${it.title}`;
    img.loading = 'lazy';
    const fig = document.createElement('figure');
    fig.className = 'frame sm';
    fig.appendChild(img);
    it.li.prepend(fig);
  });

  /* ---------- 1. entrance ---------- */
  const facade = $('#entrance');
  const wallLayer = $('.facade-wall', facade);
  const doorway = $('.doorway', facade);
  const plaques = $$('.plaque, .scroll-cue', facade);
  const ENTRY = .17;    // share of the hall's scroll spent opening the doors

  // cut an arch-shaped hole in the stone wall so the real corridor shows through
  function cutDoorway() {
    const f = facade.getBoundingClientRect();
    const r = doorway.getBoundingClientRect();
    const x = r.left - f.left, y = r.top - f.top, w = r.width, h = r.height, rad = w / 2;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${f.width}" height="${f.height}">` +
      `<path fill-rule="evenodd" d="M0 0H${f.width}V${f.height}H0Z M${x} ${y + h}V${y + rad}A${rad} ${rad} 0 0 1 ${x + w} ${y + rad}V${y + h}Z"/></svg>`;
    const url = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
    wallLayer.style.webkitMaskImage = url;
    wallLayer.style.maskImage = url;
    facade.style.transformOrigin = `${x + w / 2}px ${y + h * .55}px`;
  }

  function updateEntrance(p) {
    const q = clamp(p / ENTRY);
    const open = ease(clamp((q - .04) / .45));
    const walk = clamp((q - .45) / .55);
    facade.style.setProperty('--open', open.toFixed(3));
    facade.style.transform = `scale(${(1 + Math.pow(walk, 2) * 7).toFixed(3)})`;
    facade.style.opacity = (1 - clamp((walk - .6) / .4)).toFixed(3);
    facade.style.visibility = q >= 1 ? 'hidden' : '';
    plaques.forEach(el => { el.style.opacity = (1 - clamp(q / .3)).toFixed(3); });
    hud.style.opacity = clamp((q - .85) / .15).toFixed(3);
  }

  /* ---------- 2. the hall ---------- */
  const hall = $('#hall');
  const view = $('.hall-view', hall);
  const world = $('#world');
  const hud = $('#hud');
  const hudCount = $('#hudCount'), hudTitle = $('#hudTitle'), hudText = $('#hudText'), hudBar = $('#hudBar');

  const D = {           // corridor dimensions in px
    W: 1400, H: 1000, seg: 1000,
    start: 900, step: 780, fw: 560, end: 950
  };
  let parts = [];       // every 3D piece with its depth range, for culling
  let frames = [];

  function buildHall() {
    const vw = innerWidth;
    D.W = vw < 700 ? 660 : vw < 1100 ? 1100 : 1400;
    D.fw = vw < 700 ? 380 : vw < 1100 ? 460 : 560;
    D.step = vw < 700 ? 620 : 780;
    D.L = D.start + D.step * (items.length - 1) + D.fw + D.end + 600;
    D.L = Math.ceil(D.L / D.seg) * D.seg;

    world.innerHTML = '';
    parts = []; frames = [];
    world.style.setProperty('--W', D.W + 'px');
    world.style.setProperty('--H', D.H + 'px');
    world.style.setProperty('--L', D.seg + 'px');
    world.style.setProperty('--gap', '250px');

    const n = D.L / D.seg;
    const make = (cls, transform, a, b) => {
      const el = document.createElement('div');
      el.className = cls;
      el.style.transform = transform;
      world.appendChild(el);
      parts.push({ el, a, b });
      return el;
    };
    for (let k = 0; k < n; k++) {
      const a = k * D.seg, b = a + D.seg;
      make('wall wall-left', `rotateY(90deg) translateX(${a}px)`, a, b);
      make('wall wall-right', `rotateY(-90deg) translateX(${-a}px)`, a, b);
      const fl = make('floor', `rotateX(-90deg) translateY(${a}px)`, a, b);
      fl.innerHTML = '<div class="runner"></div>';
      make('ceiling', `rotateX(90deg) translateY(${-a}px)`, a, b);
    }
    const endWall = document.createElement('div');
    endWall.className = 'end-wall';
    endWall.style.setProperty('--L', D.L + 'px');
    endWall.innerHTML = '<div class="end-arch"><p>The galleries continue below</p></div>';
    world.appendChild(endWall);

    items.forEach((it, i) => {
      const d = D.start + i * D.step;
      const left = i % 2 === 0;
      const ex = document.createElement('div');
      ex.className = 'ex';
      ex.style.setProperty('--fw', D.fw + 'px');
      ex.style.top = (-D.H / 2 + D.H * .17) + 'px';
      if (left) {
        ex.style.left = (-D.W / 2) + 'px';
        ex.style.transformOrigin = '0 0';
        ex.style.transform = `rotateY(90deg) translateX(${d}px) translateZ(3px)`;
      } else {
        ex.style.left = (D.W / 2 - D.fw) + 'px';
        ex.style.transformOrigin = '100% 0';
        ex.style.transform = `rotateY(-90deg) translateX(${-d}px) translateZ(3px)`;
      }
      ex.innerHTML = `
        <div class="light"></div>
        <figure class="frame"><img src="assets/exhibits/${it.art}.svg" alt="Painting: ${it.title}"></figure>
        <p class="label"><strong>${it.title}</strong><span>${it.place}. ${it.tag}.</span></p>`;
      world.appendChild(ex);
      frames.push({ el: ex, d, it, i });
    });
  }

  let lastHud = -1;
  function updateHall() {
    const r = hall.getBoundingClientRect();
    const span = hall.offsetHeight - innerHeight;
    const p = clamp(-r.top / span);
    hallP = p;
    updateEntrance(p);
    const t = clamp((p - ENTRY * .7) / (1 - ENTRY * .7)) * (D.L - D.end - 200);
    const bob = Math.sin(t / 230) * 5;          // the gentle rhythm of walking
    const sway = Math.sin(t / 460) * .35;
    world.style.transform = `translate3d(0, ${bob.toFixed(2)}px, ${t.toFixed(1)}px) rotateY(${sway.toFixed(3)}deg)`;

    // hide pieces that are behind you, so nothing clips through the camera
    for (const part of parts) {
      const hidden = t - part.b > 650 || part.a - t > 7000;
      part.el.style.visibility = hidden ? 'hidden' : '';
    }
    let best = 0, bestDist = Infinity;
    for (const f of frames) {
      const ahead = f.d - t;
      f.el.style.visibility = ahead < -450 ? 'hidden' : '';
      const dist = Math.abs(ahead + D.fw / 2 - 800);
      if (dist < bestDist) { bestDist = dist; best = f.i; }
    }
    if (best !== lastHud) {
      lastHud = best;
      const it = items[best];
      hudCount.textContent = `Gallery ${best + 1} of ${items.length}`;
      hudTitle.textContent = `${it.title}, ${it.place}`;
      hudText.textContent = it.text;
      if (guideOn && inHall) speak(`${it.title}, ${it.place}. ${it.text}`);
    }
    hudBar.style.width = (p * 100).toFixed(1) + '%';
  }

  /* ---------- 3. rooms: lights, floor plan, audio guide ---------- */
  const rooms = $$('.room');
  rooms.forEach(room => {
    const target = room.children[1];
    if (target) target.classList.add('lit-target');
  });

  const minimapItems = $$('#minimap li');
  const hereLabel = $('#hereLabel');
  const sections = minimapItems.filter(li => li.dataset.for !== 'entrance').map(li => document.getElementById(li.dataset.for));
  const names = {
    entrance: 'the entrance', hall: 'the hall of destinations', exit: 'the exit'
  };
  let current = null, inHall = false, hallP = 0;

  function updateHere() {
    const mid = innerHeight * .5;
    let found = sections[0];
    for (const s of sections) {
      const r = s.getBoundingClientRect();
      if (r.top <= mid && r.bottom > mid) { found = s; break; }
    }
    if (found.id === 'hall' && hallP < ENTRY * .8) found = facade;
    inHall = found.id === 'hall';
    if (found === current) return;
    current = found;
    minimapItems.forEach(li => li.classList.toggle('here', li.dataset.for === found.id));
    const nm = names[found.id] || `Room ${found.id.split('-')[1]}, ${found.dataset.name.toLowerCase()}`;
    hereLabel.textContent = `You are in ${nm}`;
    if (guideOn && found.dataset.guide) speak(found.dataset.guide);
    else if (guideOn && inHall) speak(`${hudTitle.textContent}. ${hudText.textContent}`);
  }

  if (!reduce && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('lit'); });
    }, { threshold: .2 });
    rooms.forEach(r => io.observe(r));
  } else {
    rooms.forEach(r => r.classList.add('lit'));
  }

  /* audio guide (browser speech, no files needed) */
  const synth = window.speechSynthesis;
  const guideToggle = $('#guideToggle');
  let guideOn = false, playingBtn = null;

  function pickVoice() {
    const v = synth.getVoices();
    return v.find(x => /en-IN/i.test(x.lang)) || v.find(x => /Samantha|Daniel|Google UK English/i.test(x.name)) || v.find(x => /^en/i.test(x.lang));
  }
  function stopSpeech() {
    if (!synth) return;
    synth.cancel();
    if (playingBtn) { playingBtn.classList.remove('playing'); $('span', playingBtn).textContent = 'Listen'; playingBtn = null; }
  }
  function speak(text, btn) {
    if (!synth) return;
    stopSpeech();
    const u = new SpeechSynthesisUtterance(text);
    const v = pickVoice();
    if (v) u.voice = v;
    u.rate = 1; u.pitch = 1;
    if (btn) {
      playingBtn = btn;
      btn.classList.add('playing');
      $('span', btn).textContent = 'Stop';
      u.onend = () => { if (playingBtn === btn) stopSpeech(); };
    }
    synth.speak(u);
  }

  if (!synth) {
    $$('.listen').forEach(b => b.hidden = true);
    guideToggle.hidden = true;
  } else {
    $$('.listen').forEach(btn => btn.addEventListener('click', () => {
      if (playingBtn === btn) return stopSpeech();
      speak(btn.closest('[data-guide]').dataset.guide, btn);
    }));
    guideToggle.addEventListener('click', () => {
      guideOn = !guideOn;
      guideToggle.setAttribute('aria-pressed', guideOn);
      $('span', guideToggle).textContent = guideOn ? 'Guide on' : 'Audio guide';
      $('use', guideToggle).setAttribute('href', guideOn ? '#i-stop' : '#i-speaker');
      if (guideOn) {
        const text = current && current.dataset.guide
          ? current.dataset.guide
          : inHall ? `${hudTitle.textContent}. ${hudText.textContent}`
          : 'Welcome to MUSEVERSE. Scroll to open the doors and step inside. I will describe each room as you enter.';
        speak(text);
      } else stopSpeech();
    });
  }

  /* ---------- run ---------- */
  let ticking = false;
  function frame() {
    ticking = false;
    if (!reduce) updateHall();
    updateHere();
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }

  function setup() {
    if (!reduce) { buildHall(); cutDoorway(); lastHud = -1; }
    frame();
  }
  addEventListener('scroll', onScroll, { passive: true });
  let rt;
  addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(setup, 150); });
  setup();
})();
