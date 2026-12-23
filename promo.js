// Motion for index.html: gold dust that turns the things you see into numbers, the way the app does.
// No libraries. Raw WebGL draws the dust; if it is missing the page still works.
(function () {
  'use strict';
  const root = document.documentElement, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const calm = !root.classList.contains('cine');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ramp = (v, a, b) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

  // Write a CSS variable only when it changed, so a scroll that changes nothing repaints nothing
  const kept = new WeakMap();
  const put = (el, k, v) => {
    let m = kept.get(el); if (!m) kept.set(el, m = {});
    v = String(v); if (m[k] !== v) { m[k] = v; el.style.setProperty(k, v); }
  };

  /* ---------- screen height that ignores the browser toolbar ---------- */
  const touch = matchMedia('(pointer:coarse)');
  let VH = innerHeight, lockedW = 0;
  function lockHeight() {
    const w = innerWidth, now = innerHeight;
    // only the height moved, and by no more than a toolbar: keep the layout still
    // (at the very top a smaller value is safe to take, nothing above can push the page)
    if (touch.matches && w === lockedW && Math.abs(now - VH) < 160 && !(scrollY < 2 && now < VH)) return;
    lockedW = w;
    root.style.removeProperty('--vh');
    const probe = document.createElement('div');
    probe.style.cssText = 'position:absolute;visibility:hidden;height:calc(var(--vh)*100)';
    document.body.append(probe); VH = probe.getBoundingClientRect().height || now; probe.remove();
    if (touch.matches) root.style.setProperty('--vh', VH / 100 + 'px');
  }
  lockHeight();

  /* ---------- shapes: drawn once on a small canvas, then sampled into points ---------- */
  const S = 320;
  const digits = (g, list) => {
    g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    for (const [text, x, y, size, a] of list) {
      g.globalAlpha = a || 1; g.font = `700 ${size}px Prompt, sans-serif`;
      const m = g.measureText(text); // centre on the ink, not the line box
      g.fillText(text, x + (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
    }
  };
  // Opaque-looking part: hides what is behind it, soft inside, bright outline
  const part = (g, path, fill = .16, line = 5) => {
    g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 1; g.fill(path);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = fill; g.fill(path);
    g.globalAlpha = 1; g.lineWidth = line; g.stroke(path);
  };
  const DRAW = {
    lotus(g) { // exactly five petals: the caption counts them
      for (const [deg, len, w] of [[-74, 138, 34], [74, 138, 34], [-38, 176, 42], [38, 176, 42], [0, 200, 46]]) {
        const p = new Path2D(), q = new Path2D();
        p.moveTo(0, 0); p.bezierCurveTo(-w * 1.5, -len * .35, -w, -len * .75, 0, -len); p.bezierCurveTo(w, -len * .75, w * 1.5, -len * .35, 0, 0);
        q.addPath(p, new DOMMatrix().translate(160, 246).rotate(deg)); part(g, q);
      }
      g.globalAlpha = .8; g.lineWidth = 4;
      for (const [y, r] of [[262, 104], [280, 62]]) { g.beginPath(); g.ellipse(160, y, r, 7, 0, 0, 7); g.stroke(); }
    },
    swan(g) { // long neck and flat body read as a 2
      const body = new Path2D('M118 236C128 196 176 176 214 184C244 190 268 176 292 146C294 206 276 254 214 262C168 268 122 262 118 236Z');
      part(g, body);
      part(g, new Path2D('M168 226C190 200 226 204 262 188C250 222 212 240 168 226Z'), .3, 4);
      g.globalAlpha = 1; g.lineWidth = 24; g.lineCap = 'round';
      g.stroke(new Path2D('M88 98C92 56 154 44 168 88C180 130 128 164 124 220'));
      g.fill(new Path2D('M98 84L44 112L92 114Z'));
      g.globalAlpha = .8; g.lineWidth = 4;
      for (const [y, r] of [[276, 118], [292, 70]]) { g.beginPath(); g.ellipse(196, y, r, 6, 0, 0, 7); g.stroke(); }
    },
    chedi(g) { // a single upright spire reads as a 1
      part(g, new Path2D('M160 14L170 128H150Z'), .7, 4);
      for (const [y, w] of [[128, 13], [142, 17], [156, 22]]) part(g, new Path2D(`M${160 - w} ${y}h${w * 2}v11h${-w * 2}z`), .4, 4);
      part(g, new Path2D('M134 170H186C188 208 196 226 212 240H108C124 226 132 208 134 170Z'));
      for (const [y, w] of [[240, 60], [258, 78], [276, 96]]) part(g, new Path2D(`M${160 - w} ${y}h${w * 2}v17h${-w * 2}z`), .3, 4);
    },
    frame(g) {
      g.lineWidth = 9; g.lineCap = 'round';
      for (const [x, y, a, b] of [[8, 8, 1, 1], [312, 8, -1, 1], [312, 312, -1, -1], [8, 312, 1, -1]]) { g.beginPath(); g.moveTo(x + a * 58, y); g.lineTo(x, y); g.lineTo(x, y + b * 84); g.stroke(); }
    },
    maybe(g) { digits(g, [['7', 84, 70, 120], ['3', 222, 60, 78, .5], ['1', 272, 150, 116], ['9', 140, 168, 74, .5], ['0', 48, 190, 62, .4], ['5', 218, 240, 84, .5], ['2', 104, 268, 88, .5], ['8', 286, 284, 56, .4]]); },
    n5(g) { digits(g, [['5', 160, 160, 310]]); },
    n2(g) { digits(g, [['2', 160, 160, 310]]); },
    n1(g) { digits(g, [['1', 160, 160, 310]]); },
    n71(g) { digits(g, [['71', 160, 160, 270]]); },
  };
  const N = innerWidth <= 920 ? 6000 : matchMedia('(pointer:coarse)').matches ? 7000 : 11000, cache = {};
  function points(name) {
    if (cache[name]) return cache[name];
    const c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = g.strokeStyle = '#fff'; g.lineJoin = 'round';
    DRAW[name](g);
    const d = g.getImageData(0, 0, S, S).data, sum = new Float64Array(S * S); let total = 0;
    for (let i = 0; i < S * S; i++) sum[i] = total += d[i * 4 + 3];
    const out = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const v = Math.random() * total; let a = 0, b = S * S - 1;
      while (a < b) { const m = (a + b) >> 1; if (sum[m] < v) a = m + 1; else b = m; }
      out[i * 3] = ((a % S) + Math.random()) / S * 2 - 1;
      out[i * 3 + 1] = (Math.floor(a / S) + Math.random()) / S * 2 - 1;
      out[i * 3 + 2] = (Math.random() - .5) * .16;
    }
    return cache[name] = out;
  }

  /* ---------- the dust ---------- */
  const VERT = `
attribute vec3 a,b;attribute vec4 r;
uniform float t,time,night,spin,dpr,stir;uniform vec2 res,c,s,ptr;
varying vec4 col;varying float dark;
void main(){
  dark=night;
  float k=smoothstep(r.x*.45,r.x*.45+.55,t),arc=sin(k*3.14159);
  vec3 p=mix(a,b,k);
  float ang=r.y*6.2832+k*2.6;
  p+=vec3(cos(ang),sin(ang),sin(ang*2.))*arc*(.1+.42*r.z);
  p.xy+=vec2(sin(time*.8+r.y*40.),cos(time*.7+r.z*40.))*.008;
  float cs=cos(spin),sn=sin(spin);
  vec3 q=vec3(p.x*cs+p.z*sn,p.y,p.z*cs-p.x*sn);
  vec2 px=c+q.xy*s/(1.-q.z*.22);
  float size=1.+r.w*r.w*1.9,glint=pow(.5+.5*sin(time*(1.+r.y*2.)+r.x*50.),8.);
  float alpha=.55+.45*glint;
  if(r.w>.93){ // a few grains wander the whole sky
    vec2 w=fract(vec2(r.x+sin(time*.05+r.y*9.)*.05,r.y-time*.006*(1.+r.z*2.)-stir*.05*r.z));
    px=w*res;size=1.2+r.z*2.4;alpha=(.25+.6*glint)*(1.-smoothstep(.55,.95,w.y)*.5);
  }
  vec2 d=px-ptr;float near=exp(-dot(d,d)/5200.);
  px+=normalize(d+.01)*near*30.;size+=near*1.2;
  gl_Position=vec4(px.x/res.x*2.-1.,1.-px.y/res.y*2.,0.,1.);
  gl_PointSize=size*dpr*1.7;
  vec3 dusk=mix(vec3(.29,.10,.62),vec3(.80,.47,.08),step(.55,r.z)),gold=mix(vec3(1.,.76,.28),vec3(1.,.94,.68),glint);
  if(r.w<=.93)alpha*=mix(1.,clamp(min(s.x,s.y)/190.,.3,1.),night); // small shapes would burn out to white
  col=vec4(mix(dusk,gold,night),alpha);
}`, FRAG = `
precision mediump float;varying vec4 col;varying float dark;
void main(){float d=length(gl_PointCoord-.5)*2.;float a=col.a*mix(1.-smoothstep(.55,1.,d),pow(max(0.,1.-d),1.4)*1.25,dark);
gl_FragColor=vec4(col.rgb*a,a*(1.-dark*.3));}`;

  const stage = $('.stage'), canvas = $('.stage canvas');
  let gl = null, U = {}, bufA, bufB, from, to, rnd, dirty = true, lost = false;
  function initGL() {
    if (start()) return true;
    gl = null; return false;
  }
  // Phones may drop the WebGL context in the background: rebuild it on return
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; });
  canvas.addEventListener('webglcontextrestored', () => { lost = !start(); if (!lost) { gl.viewport(0, 0, canvas.width, canvas.height); dirty = true; } });
  function start() {
    gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) return false;
    const prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
      const sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(sh)); return false; }
      gl.attachShader(prog, sh);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(prog)); return false; }
    gl.useProgram(prog);
    for (const u of ['t', 'time', 'night', 'spin', 'dpr', 'stir', 'res', 'c', 's', 'ptr']) U[u] = gl.getUniformLocation(prog, u);
    const buffer = (name, size, data) => {
      const b = gl.createBuffer(), loc = gl.getAttribLocation(prog, name);
      gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0); return b;
    };
    if (!rnd) {
      rnd = Float32Array.from({ length: N * 4 }, Math.random);
      from = Float32Array.from({ length: N * 3 }, () => (Math.random() - .5) * 5); to = from.slice();
    }
    bufA = buffer('a', 3, from); bufB = buffer('b', 3, to); buffer('r', 4, rnd);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    return true;
  }
  const upload = (b, d) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d); };

  let shape = '', t = 1, time = 0, night = 0;
  function morph(name) {
    if (name === shape) return;
    shape = name;
    if (!gl) return sketch(name);
    for (let i = 0; i < N; i++) { // where every grain is right now (same maths as the shader)
      const x = rnd[i * 4], k = ramp(t, x * .45, x * .45 + .55), arc = Math.sin(k * Math.PI) * (.1 + .42 * rnd[i * 4 + 2]), a = rnd[i * 4 + 1] * 6.2832 + k * 2.6, j = i * 3;
      from[j] += (to[j] - from[j]) * k + Math.cos(a) * arc;
      from[j + 1] += (to[j + 1] - from[j + 1]) * k + Math.sin(a) * arc;
      from[j + 2] += (to[j + 2] - from[j + 2]) * k + Math.sin(a * 2) * arc;
    }
    to = points(name); upload(bufA, from); upload(bufB, to);
    t = calm ? 1 : 0; dirty = true;
  }

  // No WebGL: the same grains, drawn still inside the viewfinder, so the shutter keeps working
  let pad = null;
  function sketch(name) {
    if (where !== 'hero') return;
    if (!pad) { pad = document.createElement('canvas'); pad.width = pad.height = 640; glass.append(pad); }
    const g = pad.getContext('2d'), p = points(name); g.clearRect(0, 0, 640, 640);
    for (let i = 0; i < N; i++) { g.fillStyle = i % 2 ? '#4B1FA0' : '#C9780F'; g.fillRect((p[i * 3] + 1) * 320, (p[i * 3 + 1] + 1) * 320, 2.4, 2.4); }
  }

  /* The cloud sits on a page element; when it changes element it glides over. */
  let anchor = null; const off = [0, 0, 0, 0], box = [0, 0, 1, 1];
  function measure(el, stretch) {
    const r = el.getBoundingClientRect(), m = Math.min(r.width, r.height) / 2;
    return [r.left + r.width / 2, r.top + r.height / 2, stretch ? r.width / 2 : m, stretch ? r.height / 2 : m];
  }
  function settle(name, el) {
    if (el !== anchor) {
      const now = measure(el, name === 'frame');
      if (anchor && !calm) for (let i = 0; i < 4; i++) off[i] = box[i] - now[i];
      anchor = el; dirty = true;
    }
    morph(name);
  }

  /* ---------- hero: press the shutter, get a number and its reason ---------- */
  const SUBJECTS = [
    { see: 'lotus', num: 'n5', n: '5', what: 'ดอกบัวบาน ลองกดส่องดู', why: 'นับกลีบบัวได้ 5 กลีบ' },
    { see: 'swan', num: 'n2', n: '2', what: 'หงส์ลอยน้ำ กำลังอ่านรูปทรง', why: 'คอหงส์โค้งลงมาคล้ายเลข 2' },
    { see: 'chedi', num: 'n1', n: '1', what: 'เจดีย์ กำลังอ่านรูปทรง', why: 'ยอดเจดีย์ตั้งตรงคล้ายเลข 1' },
  ];
  const glass = $('.glass'), shutter = $('.shutter'), read = $('.read');
  let turn = 0, seen = false, heroShape = 'lotus', busy = false, where = '';
  const wait = ms => new Promise(r => setTimeout(r, calm ? 0 : ms));
  function show(s) { heroShape = s; if (where === 'hero') morph(s); }
  function say(n, text) {
    const span = document.createElement('span'); span.textContent = text;
    if (n) { const b = document.createElement('b'); b.textContent = n; read.replaceChildren(b, span); } else read.replaceChildren(span);
  }
  async function snap() {
    if (busy) return;
    busy = true; shutter.setAttribute('aria-disabled', 'true');
    if (seen) {
      turn = (turn + 1) % SUBJECTS.length; glass.classList.remove('lock');
      show(SUBJECTS[turn].see); say('', SUBJECTS[turn].what); await wait(2100);
    }
    const s = SUBJECTS[turn]; seen = true;
    glass.classList.add('lock'); await wait(140);
    show(s.num); await wait(850); say(s.n, s.why);
    shutter.setAttribute('aria-label', 'ส่องภาพตัวอย่างถัดไป');
    await wait(500); busy = false; shutter.removeAttribute('aria-disabled');
  }
  // Announce results only to people who asked for one, not the automatic first run
  shutter.addEventListener('click', () => { read.setAttribute('aria-live', 'polite'); snap(); });

  /* ---------- scroll ---------- */
  const hero = $('.hero'), how = $('#how'), get = $('#get'), bloom = $('.bloom');
  const head = $('#how .center'), steps = $$('#how .step'), copies = $$('#how .copy'), shots = $$('#how .shot'), scan = $('.scan');
  const spotHead = $('.spot.head'), spotDust = $('.spot.dust'), whyShot = $('.why .shot'), mark = $('.mark'), notes = $$('.why .notes li');
  const CUT = [.17, .43, .69, 1.1];
  // Boxes on step3-result.webp, in percent of the picture
  const MARKS = [
    { l: 45.4, t: 30.6, w: 5.6, h: 15.4, s: 'คล้ายเลข 1 · 35%' },
    { l: 31, t: 15.6, w: 8.5, h: 8.4, s: 'คล้ายเลข 7 · 30%' },
    { l: 33, t: 54, w: 34, h: 8, s: 'คล้ายจากภาพ 28%' },
  ];
  let marked = -1, held = false;
  function setMark(i) {
    if (i === marked) return; marked = i; const m = MARKS[i];
    for (const k of ['l', 't', 'w', 'h']) mark.style.setProperty('--' + k, m[k] + '%');
    mark.firstElementChild.textContent = m.s;
    notes.forEach((n, j) => n.classList.toggle('on', j === i));
  }
  notes.forEach((n, i) => { n.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { held = true; setMark(i); } }); n.addEventListener('pointerleave', () => { held = false; }); });
  const fade = (el, o) => { put(el, '--o', o.toFixed(3)); put(el, '--v', o > .01 ? 'visible' : 'hidden'); };

  // Tabbing to a link inside a step brings that step on screen
  copies.forEach((c, i) => c.addEventListener('focusin', () => {
    if (!calm && +c.style.getPropertyValue('--o') < .9) scrollTo({ top: how.offsetTop + (how.offsetHeight - VH) * (CUT[i] + .13), behavior: 'instant' });
  }));

  let live = true;
  function onScroll() {
    const vh = VH, gone = clamp(1 - hero.getBoundingClientRect().bottom / vh), g = get.getBoundingClientRect(), closing = g.top < vh && g.bottom > 0;
    const y = whyShot.getBoundingClientRect(), h = how.getBoundingClientRect(), q = calm ? 0 : clamp(-h.top / Math.max(1, h.height - vh));
    night = closing ? 1 : calm ? 0 : ramp(gone, .15, .8);
    put(stage, '--dusk', ramp(night, .35, 1).toFixed(3));
    put(stage, '--ember', ramp(night, 0, .5).toFixed(3));
    put(hero, '--hero', calm ? 1 : (1 - ramp(gone, .15, .5)).toFixed(3));
    hero.classList.toggle('gone', !calm && gone > .5);
    if (!calm) {
      fade(head, ramp(gone, .55, .85) * (1 - ramp(q, .1, .15)));
      copies.forEach((c, i) => {
        const a = CUT[i], b = CUT[i + 1], o = ramp(q, a, a + .04) * (1 - ramp(q, b - .05, b - .01));
        fade(c, o); put(c, '--y', `${(1 - o) * (q < (a + b) / 2 ? 40 : -40)}px`);
      });
      const w2 = ramp(q, .38, .49), w3 = ramp(q, .64, .75), w = w3 > 0 ? w3 : w2;
      put(shots[1], '--w', w2); put(shots[2], '--w', w3);
      put(scan, '--w', w); put(scan, '--on', w > 0 && w < 1 ? 1 : 0);
      put(how, '--py', `${(1 - ramp(q, .11, .22)) * 100}vh`);
      put(how, '--ry', `${(-17 + 32 * ramp(q, .15, .8)).toFixed(2)}deg`);
      put(how, '--rx', `${(4 * Math.sin(q * 7)).toFixed(2)}deg`);
    }
    live = closing || (calm ? gone < 1 : h.bottom > 0);
    stage.classList.toggle('off', !live);
    if (!calm) followCards(vh);
    if (closing) { where = 'end'; settle('lotus', bloom); }
    else if (calm || gone < .5) { where = 'hero'; settle(heroShape, glass); }
    else if (live) {
      where = 'story';
      if (q < .13) settle('frame', spotHead);
      else settle(q < .43 ? 'chedi' : q < .69 ? 'maybe' : 'n71', spotDust);
    }
    if (!held) { const p = (vh * .62 - y.top) / y.height; setMark(p < .6 ? 0 : p < .85 ? 1 : 2); }
    dirty = true;
  }

  /* ---------- draw ---------- */
  const ptr = [-999, -999]; let last = performance.now(), stir = 0, lastY = scrollY, W = 0, H = 0, dpr = 1;
  function resize() {
    if (!gl) return;
    W = canvas.clientWidth; H = canvas.clientHeight;
    dpr = Math.min(devicePixelRatio || 1, 2, Math.max(1, Math.sqrt(2.6e6 / (W * H)))); // cap the pixels on big Retina screens
    const w = Math.round(W * dpr), h = Math.round(H * dpr);
    if (canvas.width === w && canvas.height === h) return; // phones fire resize whenever the address bar moves
    canvas.width = w; canvas.height = h; gl.viewport(0, 0, canvas.width, canvas.height); dirty = true;
  }
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (lost || !live || document.hidden || !anchor || (calm && !dirty)) return;
    dirty = false;
    if (!calm) { time += dt; t = Math.min(1, t + dt / 1.7); stir += (scrollY - lastY) * .004; }
    lastY = scrollY;
    const at = measure(anchor, shape === 'frame'), keep = calm ? 0 : Math.exp(-dt * 4.2);
    for (let i = 0; i < 4; i++) { off[i] *= keep; box[i] = at[i] + off[i]; }
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(U.t, t); gl.uniform1f(U.time, time); gl.uniform1f(U.night, night); gl.uniform1f(U.dpr, dpr); gl.uniform1f(U.stir, stir);
    gl.uniform1f(U.spin, calm ? 0 : shape === 'frame' ? 0 : Math.sin(time * .55) * .32);
    gl.uniform2f(U.res, W, H); gl.uniform2f(U.c, box[0], box[1]); gl.uniform2f(U.s, box[2], box[3]); gl.uniform2f(U.ptr, ptr[0], ptr[1]);
    gl.drawArrays(gl.POINTS, 0, N);
  }
  if (!calm) {
    addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { ptr[0] = e.clientX; ptr[1] = e.clientY; } }, { passive: true });
    root.addEventListener('mouseleave', () => { ptr[0] = ptr[1] = -999; });
  }

  /* ---------- features: the autofocus frame ---------- */
  const cards = $$('.cards .fc'), grid = $('.cards'), af = $('.af');
  let focused = null, hovering = false;
  function focusCard(c) {
    if (!c || focused === c) return;
    if (focused) focused.classList.remove('focus');
    focused = c; c.classList.add('focus');
    Object.assign(af.style, { transform: `translate3d(${c.offsetLeft}px,${c.offsetTop}px,0)`, width: c.offsetWidth + 'px', height: c.offsetHeight + 'px' });
    af.classList.add('on');
  }
  // Scrolling walks through the six cards in order, on any screen; a mouse can still point at one
  function followCards(vh) {
    const g = grid.getBoundingClientRect();
    if (g.bottom < 0 || g.top > vh || hovering) return;
    const oneColumn = cards[1].offsetTop > cards[0].offsetTop;
    const at = clamp(((oneColumn ? .5 : .72) * vh - g.top) / (g.height * (oneColumn ? 1 : .92)), 0, .999) * cards.length;
    const now = cards.indexOf(focused);
    // a finger resting on a boundary must not flip the frame back and forth
    if (now >= 0 && at > now - .25 && at < now + 1.25) return;
    focusCard(cards[Math.floor(at)]);
  }
  if (!calm) {
    cards.forEach(c => {
      c.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { hovering = true; focusCard(c); } });
      c.addEventListener('pointerleave', () => { hovering = false; });
    });
    const dev = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); dev.unobserve(e.target); } }), { threshold: .3 });
    $$('.shot.dev').forEach(s => dev.observe(s));
  }

  let queued = false;
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; onScroll(); }); } }, { passive: true });
  addEventListener('resize', () => { lockHeight(); resize(); onScroll(); const c = focused; focused = null; focusCard(c); });
  (async () => {
    try { await Promise.race([document.fonts.load('700 40px Prompt', '0123456789'), new Promise(r => setTimeout(r, 2500))]); } catch (e) { /* system digits */ }
    if (initGL()) { resize(); requestAnimationFrame(frame); }
    onScroll();
    // Show the trick once by itself, unless the visitor is quicker or already scrolling
    if (!calm) setTimeout(() => { if (!seen && where === 'hero' && scrollY < innerHeight * .3) snap(); }, 3600);
  })();
})();
