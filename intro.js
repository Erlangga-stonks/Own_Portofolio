/* Loading screen: a night train in space. Click it and it departs for the portfolio.
   train() builds the 3D scene with three.js; the rest loads files and runs the gate. */
{
const $ = id => document.getElementById(id);
const gate = $('gate'), root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const behind = [...document.body.children].filter(e => e !== gate && e.tagName !== 'SCRIPT');
const FILES = [['three.min.js', 600], ['Img/hero-night.jpg', 344], ['Img/hero-lit.jpg', 272], ['Img/about.jpg', 168]];  // name, KB
let scene = null, state = 'loading';

/* ---------- Gate ---------- */
const lock = on => { root.classList.toggle('locked', on); behind.forEach(e => e.inert = on) };
const enter = () => {
  if (state === 'done') return;
  state = 'done';
  lock(false); scrollTo({ top: 0, behavior: 'instant' });
  gate.classList.add('out');
  document.body.classList.add('arrive');
  setTimeout(() => { gate.hidden = true; $('flash').style.opacity = 0; scene?.stop() }, 1150);
  setTimeout(() => document.body.classList.remove('arrive'), 2600);
};
const ready = () => { if (state === 'loading') { state = 'ready'; gate.classList.add('ready'); $('go').focus({ preventScroll: true, focusVisible: false }) } };
const depart = () => {
  if (state !== 'ready') return;
  state = 'leaving'; gate.classList.add('leaving');
  if (scene && !calm) { scene.go(); setTimeout(() => state === 'leaving' && enter(), 8000) } else enter();   // 8 s at most, even on a slow device
};
gate.onclick = depart;
$('skip').onclick = e => { e.stopPropagation(); enter() };
$('again').onclick = () => {
  gate.classList.remove('out', 'leaving', 'ready'); gate.hidden = false; lock(true);
  state = 'loading'; scene?.start(); setTimeout(ready, 500);
};

/* ---------- Loading, with real progress ---------- */
const load = name => new Promise(done => {
  const e = name.endsWith('.js') ? document.createElement('script') : new Image();
  e.onload = e.onerror = done; e.src = name;
  if (name.endsWith('.js')) document.head.append(e);
});
const begin = () => {
  lock(true);
  const total = FILES.reduce((n, f) => n + f[1], 0);
  let got = 0, shown = 0, built = false;
  const late = setTimeout(() => { got = total; built = true }, 15000);   // never trap a visitor on a slow line
  const jobs = FILES.map(([n, kb]) => load(n).then(() => {
    got += kb;
    if (n.startsWith('three')) setTimeout(() => {
      try { if (window.THREE) { scene = train(window.THREE); scene.start(); $('space').classList.add('in') } }
      catch (err) { scene = null; console.warn('3D scene unavailable', err) }
      built = true;
    }, 30);
  }));
  Promise.all(jobs).then(() => clearTimeout(late));
  const tick = () => {
    if (state !== 'loading') return;
    const goal = Math.min(1, got / total) * (built ? 1 : .92);
    shown = Math.min(goal, shown + .014);
    $('bar').style.setProperty('--p', shown); $('pct').textContent = Math.round(shown * 100);
    shown >= 1 ? setTimeout(ready, 250) : setTimeout(tick, 16);
  };
  tick();
};

/* ---------- The scene ---------- */
function train(T) {
  const canvas = $('space');
  T.ColorManagement.legacyMode = false;
  const gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  gl.outputEncoding = T.sRGBEncoding;
  gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.1;
  const world = new T.Scene(), cam = new T.PerspectiveCamera(38, 1, .1, 1200);
  world.fog = new T.FogExp2(0x14233b, .0042);
  const V = (x, y, z) => new T.Vector3(x, y, z);
  const mix = (a, b, t) => a + (b - a) * t;
  const ease = (a, b, t) => { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t) };
  let seed = 7;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;

  /* The line: u = 0 is the engine's nose at rest, negative is behind it */
  const P = (u, o = V(0, 0, 0)) => u < 0 ? o.set(.0016 * u * u, .0042 * u * u, u) : o.set(-.0012 * u * u, .0011 * u * u, u);

  /* Seamless noise for the nebula and the planet */
  const grid = Float32Array.from({ length: 4096 }, rnd);
  const g = (x, y, z) => grid[((x & 15) << 8) | ((y & 15) << 4) | (z & 15)];
  const s3 = t => t * t * (3 - 2 * t);
  const noise = (x, y, z) => {
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), a = s3(x - X), b = s3(y - Y), c = s3(z - Z);
    const q = k => mix(mix(g(X, Y, Z + k), g(X + 1, Y, Z + k), a), mix(g(X, Y + 1, Z + k), g(X + 1, Y + 1, Z + k), a), b);
    return mix(q(0), q(1), c);
  };
  const fbm = (x, y, z, n) => { let v = 0, a = .5; while (n--) { v += a * noise(x, y, z); x = x * 2.03 + 3; y = y * 2.03 + 5; z = z * 2.03 + 7; a *= .5 } return v };
  const paint = (w, h, f) => {
    const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
    f(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t;
  };
  const globe = (w, h, color) => paint(w, h, c => {
    const im = c.createImageData(w, h);
    for (let j = 0, i = 0; j < h; j++) for (let k = 0; k < w; k++, i += 4) {
      const p = k / w * Math.PI * 2, t = j / h * Math.PI, r = Math.sin(t);
      const rgb = color(r * Math.cos(p), Math.cos(t), r * Math.sin(p));
      im.data[i] = rgb[0]; im.data[i + 1] = rgb[1]; im.data[i + 2] = rgb[2]; im.data[i + 3] = 255;
    }
    c.putImageData(im, 0, 0);
  });
  const blend = (a, b, t) => a.map((v, i) => mix(v, b[i], t));

  /* Sky */
  const sky = new T.Mesh(new T.SphereGeometry(600, 48, 32), new T.MeshBasicMaterial({ side: T.BackSide, fog: false, toneMapped: false, map: globe(640, 320, (x, y, z) => {
    const n = fbm(x * 2 + 5, y * 3 + 5, z * 2 + 5, 5), m = fbm(x * 3 + 20, y * 4 + 9, z * 3 + 2, 4);
    let c = blend([8, 14, 32], [24, 46, 92], ease(.25, .7, n));
    c = blend(c, [84, 78, 164], ease(.5, .8, n) * .75);
    c = blend(c, [70, 160, 205], ease(.52, .78, m) * ease(.4, .7, n) * .65);
    return blend(c, [232, 170, 150], ease(.62, .85, m) * ease(.5, .75, n) * .5);
  }) }));
  world.add(sky);
  const glowTex = paint(128, 128, c => { const r = c.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, '#fff'); r.addColorStop(.18, '#ffffffb0'); r.addColorStop(.45, '#ffffff30'); r.addColorStop(1, '#fff0'); c.fillStyle = r; c.fillRect(0, 0, 128, 128) });
  const glow = (color, size, parent, opacity = 1) => {
    const s = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity, fog: false, toneMapped: false }));
    s.scale.setScalar(size); parent.add(s); return s;
  };
  for (const [n, size] of [[1500, 1.7], [260, 3.4]]) {
    const at = [], col = [];
    for (let i = 0; i < n; i++) {
      const v = V(rnd() - .5, rnd() - .5, rnd() - .5).normalize().multiplyScalar(560), w = .35 + rnd() * .65, warm = rnd();
      at.push(v.x, v.y, v.z); col.push(w, w * mix(.82, .95, warm), w * mix(.65, 1, warm));
    }
    const b = new T.BufferGeometry();
    b.setAttribute('position', new T.Float32BufferAttribute(at, 3)); b.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    world.add(new T.Points(b, new T.PointsMaterial({ size: size * Math.min(devicePixelRatio, 2) * 1.5, sizeAttenuation: false, map: glowTex, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })));
  }

  /* Planet with rings */
  const planet = new T.Group();
  const ball = new T.Mesh(new T.SphereGeometry(46, 64, 48), new T.MeshStandardMaterial({ roughness: 1, envMapIntensity: .15, color: 0xb4b4c4, fog: false, map: globe(768, 384, (x, y, z) => {
    const w = fbm(x * 3 + 4, y * 3 + 4, z * 3 + 4, 4), b = fbm(w * 2 + 3, y * 9 + w * 3 + 20, 4, 4);
    return blend(blend([52, 92, 150], [150, 190, 216], ease(.3, .62, b)), [240, 214, 190], ease(.52, .75, b));
  }) }));
  const air = new T.Mesh(new T.SphereGeometry(49, 64, 48), new T.ShaderMaterial({ transparent: true, side: T.BackSide, blending: T.AdditiveBlending, depthWrite: false,
    vertexShader: 'varying vec3 n,v;void main(){n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);v=normalize(p.xyz);gl_Position=projectionMatrix*p;}',
    fragmentShader: 'varying vec3 n,v;void main(){float f=pow(clamp(dot(n,v)*2.4,0.,1.),2.2);gl_FragColor=vec4(.45,.72,1.,1.)*f*.75;}' }));
  const ringTex = paint(256, 4, c => { for (let i = 0; i < 256; i++) { const a = ease(0, 20, i) * ease(256, 200, i) * (.25 + .75 * noise(i / 9, 3, 1)) * (i > 150 && i < 162 ? .1 : 1); c.fillStyle = `rgba(226,214,206,${a * .8})`; c.fillRect(i, 0, 1, 4) } });
  const ringGeo = new T.RingGeometry(58, 96, 128, 1), rp = ringGeo.attributes.position, ruv = ringGeo.attributes.uv;
  for (let i = 0; i < rp.count; i++) ruv.setXY(i, (Math.hypot(rp.getX(i), rp.getY(i)) - 58) / 38, .5);
  const ring = new T.Mesh(ringGeo, new T.MeshBasicMaterial({ map: ringTex, side: T.DoubleSide, transparent: true, depthWrite: false, fog: false }));
  ring.rotation.set(1.35, .28, 0);
  planet.add(ball, air, ring); world.add(planet);

  /* Light */
  const sun = new T.DirectionalLight(0xffe2bd, 3.2); sun.position.set(14, 16, 22);
  const rim = new T.DirectionalLight(0x6fb6ff, 2.6); rim.position.set(-16, 9, -14);
  world.add(sun, rim, new T.HemisphereLight(0x7fa4e0, 0x1a1430, .7));
  const studio = new T.Scene();   // what the metal reflects
  studio.background = new T.Color(0x101c36);
  for (const [c, x, y, z, w, h] of [[0xffdfb0, 8, 6, 8, 5, 9], [0x5aa8ff, -9, 4, -3, 4, 12], [0xbfd8ff, 0, 11, 0, 14, 3], [0x8a6cff, 2, -3, -11, 14, 3]]) {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(4), side: T.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); studio.add(m);
  }
  const pm = new T.PMREMGenerator(gl); world.environment = pm.fromScene(studio, .03).texture; pm.dispose();

  /* Materials */
  const metal = (color, rough, met) => new T.MeshStandardMaterial({ color, roughness: rough, metalness: met });
  const navy = metal(0x1c3f86, .3, .55), dark = metal(0x141a28, .45, .8), gold = metal(0xe8b45a, .22, 1), cream = metal(0xe9e4d8, .4, .2), steel = metal(0x9aa6b8, .3, .9);
  const lamp = new T.MeshBasicMaterial({ color: 0xfff3d0, toneMapped: false });
  const pane = new T.MeshBasicMaterial({ toneMapped: false, map: paint(128, 128, c => {
    const r = c.createLinearGradient(0, 0, 0, 128); r.addColorStop(0, '#ffe9b8'); r.addColorStop(.55, '#ffc766'); r.addColorStop(1, '#c9762f');
    c.fillStyle = r; c.fillRect(0, 0, 128, 128);
    c.fillStyle = '#8c2f3c'; for (const x of [0, 102]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 26, 0); c.quadraticCurveTo(x ? 108 : 20, 70, x ? 122 : 6, 128); c.lineTo(x ? 128 : 0, 128); c.lineTo(x ? 128 : 0, 0); c.fill() }
    c.fillStyle = '#5a3420'; c.fillRect(34, 104, 60, 7); c.fillRect(60, 110, 8, 18);
    c.fillStyle = '#fff6dc'; c.beginPath(); c.arc(64, 92, 9, 0, 7); c.fill();
  }) });
  const add = (parent, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); parent.add(m); return m };
  const box = (w, h, d) => new T.BoxGeometry(w, h, d), cyl = (a, b, h, n = 32) => new T.CylinderGeometry(a, b, h, n), H = Math.PI / 2;
  const hull = (w, h, r, d) => {   // rounded roof section, pulled along the track
    const s = new T.Shape(), x = w / 2;
    s.moveTo(-x + .15, 0); s.lineTo(x - .15, 0); s.quadraticCurveTo(x, 0, x, .15); s.lineTo(x, h - r); s.bezierCurveTo(x, h - r * .3, x * .6, h, 0, h); s.bezierCurveTo(-x * .6, h, -x, h - r * .3, -x, h - r); s.lineTo(-x, .15); s.quadraticCurveTo(-x, 0, -x + .15, 0);
    const e = new T.ExtrudeGeometry(s, { depth: d - .16, bevelThickness: .08, bevelSize: .06, bevelSegments: 3, curveSegments: 14 }); e.translate(0, 0, -d / 2 + .08); return e;
  };
  const spin = [];
  const wheel = (parent, r, x, z, spokes) => {
    const w = new T.Group(); w.position.set(x, r, z); parent.add(w);
    add(w, new T.TorusGeometry(r - .07, .08, 10, 36), steel, 0, 0, 0, 0, H);
    add(w, new T.TorusGeometry(r - .2, .045, 8, 32), gold, 0, 0, 0, 0, H);
    add(w, cyl(.15, .15, .3, 16), gold, 0, 0, 0, 0, 0, H);
    for (let i = 0; i < spokes; i++) add(w, box(.07, (r - .1) * 2, .07), dark, 0, 0, 0, i * Math.PI / spokes);
    spin.push([w, r]); return w;
  };

  /* Engine, nose at z = 0, facing +z */
  const engine = new T.Group(), rods = [];
  add(engine, cyl(1.02, 1.02, 5.2, 48), navy, 0, 2.15, -3.5, H);
  add(engine, cyl(1.06, 1.06, .9, 48), dark, 0, 2.15, -.85, H);
  for (const z of [-.42, -1.3, -2.7, -4.1, -5.5]) add(engine, new T.TorusGeometry(1.05, .06, 10, 48), gold, 0, 2.15, z);
  add(engine, new T.SphereGeometry(1, 40, 20, 0, 7, 0, H), navy, 0, 2.15, -.42, H).scale.set(1, .38, 1);
  add(engine, new T.TorusGeometry(.5, .07, 12, 40), gold, 0, 2.15, -.06);
  const head = add(engine, new T.SphereGeometry(.42, 28, 16), lamp, 0, 2.15, -.12); head.scale.z = .5;
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.PI / 8; add(engine, new T.ConeGeometry(.07, i % 2 ? .34 : .5, 4), gold, Math.cos(a) * .76, 2.15 + Math.sin(a) * .76, -.16, 0, 0, a - H) }
  add(engine, new T.LatheGeometry([[.34, 0], [.27, .15], [.24, .75], [.42, 1.05], [.46, 1.2], [.34, 1.2]].map(p => new T.Vector2(...p)), 32), gold, 0, 3.05, -1);
  add(engine, new T.SphereGeometry(.42, 28, 16), gold, 0, 3.12, -2.7).scale.y = .95;
  add(engine, cyl(.3, .38, .5), navy, 0, 3.25, -4.1); add(engine, new T.SphereGeometry(.3, 24, 12), gold, 0, 3.5, -4.1);
  add(engine, hull(2.5, 3.1, .9, 2.5), navy, 0, 1, -7.05); add(engine, hull(2.75, .55, .5, 2.9), gold, 0, 3.66, -7.05);
  for (const s of [-1, 1]) {
    add(engine, new T.PlaneGeometry(.8, 1), pane, s * 1.32, 2.95, -6.55, 0, s * H); add(engine, new T.PlaneGeometry(.8, 1), pane, s * 1.32, 2.95, -7.55, 0, s * H);
    add(engine, box(.06, .09, 2.5), gold, s * 1.3, 2.3, -7.05);
    add(engine, box(.5, .12, 6.1), cream, s * 1.12, 1.62, -3); add(engine, box(.06, .1, 6.1), gold, s * 1.38, 1.62, -3);
    add(engine, cyl(.045, .045, 5, 10), gold, s * 1.1, 2.6, -3.1, H);
    add(engine, cyl(.34, .34, 1.1, 24), navy, s * 1.12, .95, -1.1, H); add(engine, new T.TorusGeometry(.34, .05, 8, 28), gold, s * 1.12, .95, -.55);
    wheel(engine, .42, s * .95, -.55, 4);
    for (const z of [-2.6, -4.25, -5.9]) wheel(engine, .76, s * .98, z, 6);
    rods.push(add(engine, box(.08, .14, 3.9), gold, s * 1.16, .76, -4.25));
  }
  add(engine, box(2.1, .3, 7.8), dark, 0, 1.15, -4.2); add(engine, box(2.4, .24, .22), gold, 0, .98, -.05);
  const bar = (x1, y1, z1, x2, y2, z2, r) => { const p = V(x1, y1, z1), d = V(x2, y2, z2).sub(p), m = add(engine, cyl(r, r, d.length(), 10), gold); m.position.copy(p).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()) };
  for (let i = -4; i <= 4; i++) bar(i * .2, .92, .02, i * .27, .12, 1.15 - Math.abs(i) * .22, .045);
  for (const k of [-1, 1]) bar(0, .12, 1.15, k * 1.08, .12, .27, .06);
  const flare = glow(0xffdf9e, 5, engine, .85); flare.position.set(0, 2.15, .5);
  const beam = new T.Mesh(new T.ConeGeometry(4.2, 26, 32, 1, true).translate(0, -13, 0), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { k: { value: .2 } },
    vertexShader: 'varying float h;varying vec3 n,v;void main(){h=uv.y;n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);v=normalize(p.xyz);gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform float k;varying float h;varying vec3 n,v;void main(){float e=abs(dot(normalize(n),v));gl_FragColor=vec4(1.,.82,.5,1.)*h*h*e*e*k;}' }));
  beam.rotation.x = -H; beam.position.set(0, 2.15, 0); engine.add(beam);

  /* Carriages */
  const coach = new T.Group(), L = 8.6;
  add(coach, hull(2.5, 2.95, .95, L), navy, 0, .95, 0);
  add(coach, hull(2.66, .6, .55, L + .1), dark, 0, 3.4, 0);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) { const z = (i - 2) * 1.56; add(coach, box(.05, 1.2, 1.18), gold, s * 1.3, 2.5, z); add(coach, new T.PlaneGeometry(1.02, 1.04), pane, s * 1.335, 2.5, z, 0, s * H) }
    add(coach, box(.06, .42, L - .1), cream, s * 1.3, 1.42, 0);
    for (const y of [1.17, 1.67, 3.28]) add(coach, box(.08, .07, L), gold, s * 1.3, y, 0);
    for (const z of [-3.1, -2.1, 2.1, 3.1]) wheel(coach, .42, s * .95, z, 4);
  }
  add(coach, box(1.7, .4, L - 1), dark, 0, .78, 0); add(coach, box(1.5, 2.3, .8), dark, 0, 2.1, L / 2 + .2);
  for (const z of [-2.4, 0, 2.4]) add(coach, cyl(.2, .28, .24, 16), gold, 0, 4.06, z);
  const cars = [engine];
  for (let i = 0; i < 6; i++) {
    const c = i ? coach.clone() : coach; c.userData.u = -13.1 - i * 9.3; cars.push(c);
  }
  engine.userData.u = 0;
  // clones carry their own wheels
  cars.slice(2).forEach(c => c.children.filter(k => k.isGroup).forEach(w => spin.push([w, .42])));
  for (const x of [-.8, .8]) { const end = cars[cars.length - 1]; add(end, new T.SphereGeometry(.14, 16, 10), new T.MeshBasicMaterial({ color: 0xff3b30, toneMapped: false }), x, 1.5, -L / 2 - .1); glow(0xff3b30, 1.8, end, .9).position.set(x, 1.5, -L / 2 - .3) }
  world.add(...cars);

  /* Rails of light and sleepers */
  const pts = []; for (let u = -130; u <= 330; u += 5) pts.push(P(u));
  const line = new T.CatmullRomCurve3(pts);
  for (const [x, r, c] of [[-.95, .07, 0xbfe6ff], [.95, .07, 0xbfe6ff]]) {
    const rail = new T.CatmullRomCurve3(pts.map(p => V(p.x + x, p.y - .05, p.z)));
    world.add(new T.Mesh(new T.TubeGeometry(rail, 400, r, 6), new T.MeshBasicMaterial({ color: c })));
    world.add(new T.Mesh(new T.TubeGeometry(rail, 400, .24, 8), new T.MeshBasicMaterial({ color: 0x3f8fff, transparent: true, opacity: .2, blending: T.AdditiveBlending, depthWrite: false })));
  }
  const N = 300, GAP = 1.5, ties = new T.InstancedMesh(box(2.9, .1, .42), new T.MeshStandardMaterial({ color: 0x2b5fae, emissive: 0x2a6fd0, emissiveIntensity: .55, metalness: .6, roughness: .35 }), N);
  ties.frustumCulled = false; world.add(ties);

  /* Star dust from the chimney */
  const M = 170, dust = Array.from({ length: M }, () => ({ p: V(0, -999, 0), v: V(0, 0, 0), life: 0 })), dustAt = new Float32Array(M * 3), dustCol = new Float32Array(M * 3);
  const dustGeo = new T.BufferGeometry(); dustGeo.setAttribute('position', new T.BufferAttribute(dustAt, 3)); dustGeo.setAttribute('color', new T.BufferAttribute(dustCol, 3));
  const puffs = new T.Points(dustGeo, new T.PointsMaterial({ size: 1.5, map: glowTex, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false }));
  puffs.frustumCulled = false; world.add(puffs);

  /* Speed lines, fixed to the camera */
  const W = 420, warpAt = new Float32Array(W * 6), warp = Array.from({ length: W }, () => [rnd() * 6.283, 3 + rnd() * 34, rnd() * 200]);
  const warpGeo = new T.BufferGeometry(); warpGeo.setAttribute('position', new T.BufferAttribute(warpAt, 3));
  const lines = new T.LineSegments(warpGeo, new T.LineBasicMaterial({ color: 0xbfe0ff, transparent: true, opacity: 0, blending: T.AdditiveBlending, fog: false, depthWrite: false }));
  lines.frustumCulled = false; cam.add(lines); world.add(cam);
  const star = glow(0xe8f3ff, 1, world, 0); P(300, star.position);

  /* Camera and motion */
  let frames = 0, began = 0, tall = false, mx = 0, my = 0, cx = 0, cy = 0, gone = -1, roll = 0, scroll = 0, next = 0, last = 0, id = 0, clock = 0;
  const size = () => {
    const w = innerWidth, h = innerHeight; tall = w < h;
    gl.setPixelRatio(Math.min(devicePixelRatio, 1.75)); gl.setSize(w, h, false); if (calm && last) setTimeout(() => frame(0)); cam.aspect = w / h;
    planet.position.set(tall ? -62 : -176, tall ? 52 : 34, tall ? -270 : -300);
  };
  addEventListener('resize', size);
  addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5 }, { passive: true });
  const m4 = new T.Matrix4(), q = new T.Quaternion(), one = V(1, 1, 1), up = V(0, 1, 0), a = V(0, 0, 0), b = V(0, 0, 0), look = V(0, 0, 0), chase = V(0, 0, 0);

  const frame = dt => {
    clock += dt;
    if (gone >= 0) gone += dt;
    const t = Math.max(0, gone), k = Math.max(0, t - .45);
    const pull = gone >= 0 ? -.5 * ease(0, .45, t) : 0;               // takes up the slack, then goes
    const s = pull + 9 * k * k + 2.2 * k * k * k, speed = 9 + 18 * k + 6.6 * k * k;
    // train
    for (const c of cars) {
      const u = c.userData.u + s;
      P(u, a); P(u + (c === engine ? -6 : 1), b);
      c.position.copy(a);
      if (c === engine) b.copy(a).multiplyScalar(2).sub(P(u - 6));
      c.up.copy(up); c.lookAt(b);
      c.position.y += Math.sin(clock * 9 + c.userData.u) * .012 * Math.min(3, speed / 9);
    }
    roll += speed * dt;
    for (const [w, r] of spin) w.rotation.x = roll / r;
    for (const r of rods) { r.position.y = .76 + Math.cos(roll / .76) * .3; r.position.z = -4.25 + Math.sin(roll / .76) * .3 }
    const burst = ease(0, .5, t);
    flare.scale.setScalar(5 + burst * 7 + Math.sin(clock * 7) * .15); beam.material.uniforms.k.value = .2 + burst * .5;
    pane.color.setScalar(1 + burst * .5);
    // sleepers run past even while the camera rides along
    scroll = (scroll + 9 * dt) % GAP;
    for (let i = 0; i < N; i++) { const u = -120 + i * GAP - scroll; P(u, a); P(u + .5, b); m4.lookAt(b, a, up); q.setFromRotationMatrix(m4); a.y -= .18; m4.compose(a, q, one); ties.setMatrixAt(i, m4) }
    ties.instanceMatrix.needsUpdate = true;
    // dust
    next -= dt;
    while (next <= 0) {
      next += gone >= 0 ? .008 : .022;
      const d = dust.reduce((m, x) => x.life < m.life ? x : m);
      d.p.copy(engine.localToWorld(V((Math.random() - .5) * .3, 4.3, -1 - Math.random() * speed * dt * (k > 0)))); d.v.set((Math.random() - .5) * .9, 1.3 + Math.random() * .9, -8 - Math.random() * 2); d.life = 1;
    }
    dust.forEach((d, i) => {
      d.life -= dt * .42; d.p.addScaledVector(d.v, dt); d.v.y *= 1 - dt * .5; d.p.y += Math.max(0, -d.p.z) * dt * .07;
      const l = Math.max(0, d.life) ** 1.6 * .5, w = i % 3;
      dustAt.set([d.p.x, d.p.y, d.p.z], i * 3); dustCol.set(w ? [l, l * .78, l * .45] : [l * .5, l * .75, l], i * 3);
    });
    dustGeo.attributes.position.needsUpdate = dustGeo.attributes.color.needsUpdate = true;
    planet.rotation.y += dt * .01;

    // camera: beside the engine, then pans with the passing train and chases it
    cx += (mx - cx) * Math.min(1, dt * 3); cy += (my - cy) * Math.min(1, dt * 3);
    const sway = Math.sin(clock * .35) * .5, home = 1 - ease(.3, 1.5, t);
    cam.position.set((tall ? 11 : 8.6) + (sway - cx * 5) * home, (tall ? 3.4 : 2.5) + (cy * 2.2 + sway * .3) * home, tall ? 23 : 13.5);
    look.set(tall ? 1.6 : 1.4, tall ? .6 : 1.3, -5);
    const follow = ease(.45, 1.5, t), run = ease(1.5, 3.3, t);
    P(Math.max(0, s - 18), a); a.y += 2; look.lerp(a, follow);
    P(Math.max(0, s - 88), chase); chase.y += 6; chase.x += 5; cam.position.lerp(chase, run);
    if (k > 0) { const j = Math.min(.1, k * .05) * (1 - run * .6); cam.position.x += (Math.random() - .5) * j; cam.position.y += (Math.random() - .5) * j }
    cam.up.set(Math.sin(run * .16), 1, 0); cam.lookAt(look);
    cam.fov = (tall ? 50 : 38) + ease(.5, 3.4, t) * 38; cam.updateProjectionMatrix();
    // speed lines and arrival light
    const fast = ease(1.5, 2.9, t); lines.material.opacity = fast * .7; lines.visible = fast > 0;
    if (fast) warp.forEach((w, i) => { w[2] = (w[2] - dt * 260 + 200) % 200; const x = Math.cos(w[0]) * w[1], y = Math.sin(w[0]) * w[1]; warpAt.set([x, y, -w[2] - 2, x, y, -w[2] - 2 - 26 * fast], i * 6) });
    warpGeo.attributes.position.needsUpdate = true;
    star.material.opacity = ease(1.6, 3, t); star.scale.setScalar(20 + ease(1.8, 3.9, t) * 420);
    if (gone >= 0) { $('flash').style.opacity = ease(3.1, 3.85, t); if (t > 3.95) { enter() } }
    gl.render(world, cam);
  };
  const loop = now => { id = requestAnimationFrame(loop); const dt = Math.min(.12, (now - last) / 1000 || .016); last = now;
    if (++frames === 40 && now - began > 1400) gl.setPixelRatio(1), gl.setSize(innerWidth, innerHeight, false);   // under 30 fps: draw fewer pixels
    frame(dt) };
  size();
  return {
    start() { gone = -1; dust.forEach(d => d.life = 0); cancelAnimationFrame(id); last = began = performance.now(); frames = 0;
      if (calm) { for (let i = 0; i < 20; i++) frame(.05) } else id = requestAnimationFrame(loop) /* reduced motion: one still picture */ },
    stop() { cancelAnimationFrame(id) },
    go() { gone = 0 },
    at(t) { cancelAnimationFrame(id); gone = -1; for (let i = 0; i < 24; i++) frame(.05); if (t >= 0) { gone = 0; while (gone < t) frame(.03) } }   // for checking single moments
  };
}

/* A link straight to a section (…/#portfolio) skips the train */
if (location.hash.length > 1 && location.hash !== '#home') { state = 'done'; gate.hidden = true } else begin();
window.nightTrain = { at: t => scene?.at(t) };
}
