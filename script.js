{
const $ = id => document.getElementById(id);
const root = document.documentElement;
const MAIL = 'proffesorerlangga@gmail.com';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = { get(k) { try { return localStorage.getItem(k) } catch { return null } }, set(k, v) { try { localStorage.setItem(k, v) } catch {} } };
let lang = 'en';
const t = pair => pair[lang === 'id' ? 1 : 0];   // every text below is [English, Indonesian]

/* ---------- Content: edit here ---------- */
const projects = [
  { name: ['IT engineer salary prediction', 'Prediksi gaji IT engineer'], img: 'project-salary.jpg',
    about: ['A web app that predicts the salary of IT engineers in Indonesia.', 'Aplikasi web yang memprediksi gaji IT engineer di Indonesia.'],
    dots: [
      [13, 24, ['Switch between exploring the data and making a prediction.', 'Pindah antara menjelajahi data dan membuat prediksi.']],
      [72, 54, ['Choose a province, such as DKI Jakarta.', 'Pilih provinsi, misalnya DKI Jakarta.']],
      [58, 84, ['Drag the years of experience, from 0 to 30.', 'Geser lama pengalaman kerja, dari 0 sampai 30 tahun.']]] },
  { name: ['University website', 'Website universitas'], img: 'project-university.jpg', url: 'https://erlangga-stonks.github.io/MetaSchoolCB/',
    about: ['A university home page with a class schedule, registration and login.', 'Halaman utama universitas dengan jadwal kuliah, pendaftaran, dan login.'],
    dots: [
      [49, 9, ['The menu leads to the class schedule and the about page.', 'Menu menuju jadwal kuliah dan halaman tentang kami.']],
      [66, 25, ['A notice links students to the even semester schedule.', 'Pengumuman berisi tautan ke jadwal semester genap.']],
      [94, 88, ['A chat button stays in the corner.', 'Tombol chat selalu ada di pojok layar.']]] },
  { name: ['Animation class project', 'Proyek kelas animasi'], img: 'project-animation.jpg',
    about: ['A multimedia class website that reviews an animation project.', 'Website kelas multimedia yang mengulas proyek animasi.'],
    dots: [
      [42, 13, ['Watch the trailer from the top menu.', 'Tonton trailer dari menu atas.']],
      [82, 82, ['The bird character greets visitors on the first screen.', 'Karakter burung menyambut pengunjung di layar pertama.']]] },
];
const skills = [['HTML', 94], ['CSS', 84], ['C', 80], ['JavaScript', 74], ['Laravel', 60]];
const certs = [
  { img: 'cert-japanese.jpg', w: 1300, h: 919, pos: [4, 7, 44, -5], name: ['Japanese language, level N5.1', 'Bahasa Jepang, level N5.1'], info: ['One Third Consulting & Abroad, September 2022. Result: excellent.', 'One Third Consulting & Abroad, September 2022. Hasil: excellent.'] },
  { img: 'cert-icontine.jpg', w: 1241, h: 1755, pos: [39, 9, 27, 3], name: ['Chatbot Helper for Pet Owner', 'Chatbot Helper for Pet Owner'], info: ['Co-authored paper presented at ICon-TINE, Malang, August 2022.', 'Makalah bersama yang dipresentasikan di ICon-TINE, Malang, Agustus 2022.'] },
  { img: 'cert-binus.jpg', w: 1300, h: 919, pos: [55, 38, 42, -3], name: ['Freshmen Partner appreciation', 'Penghargaan Freshmen Partner'], info: ['BINUS University, June 2022. For excellent achievement.', 'BINUS University, Juni 2022. Untuk pencapaian yang sangat baik.'] },
];
const services = [
  { name: ['Web development', 'Pengembangan web'], icon: 'M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16' },
  { name: ['Backend development', 'Pengembangan backend'], icon: 'M4 4h16v6H4zM4 14h16v6H4zM8 7h.01M8 17h.01' },
  { name: ['UI/UX design', 'Desain UI/UX'], icon: 'M4 20l1-5L16 4l4 4L9 19zM13 7l4 4' },
];

/* ---------- Helpers ---------- */
let timer;
const say = pair => { $('toast').textContent = t(pair); $('toast').classList.add('show'); clearTimeout(timer); timer = setTimeout(() => $('toast').classList.remove('show'), 2200) };
const copy = async text => {
  try { await navigator.clipboard.writeText(text); say(['Copied', 'Tersalin']) }
  catch { say(['Copying is blocked here. Select the text instead.', 'Tidak bisa menyalin di sini. Pilih teksnya secara manual.']) }
};

/* ---------- Header ---------- */
const header = document.querySelector('header');
const links = [...document.querySelectorAll('nav a')];
const spots = links.map(a => document.querySelector(a.hash));
const onScroll = () => {
  header.classList.toggle('solid', scrollY > 30);
  let now = -1;
  spots.forEach((s, i) => { const r = s.getBoundingClientRect(); if (r.top < innerHeight * .4 && r.bottom > innerHeight * .4) now = i });
  links.forEach((a, i) => a.classList.toggle('on', i === now));
};
addEventListener('scroll', onScroll, { passive: true });
const openMenu = on => { header.classList.toggle('open', on); $('menu').setAttribute('aria-expanded', on) };
$('menu').onclick = () => openMenu(!header.classList.contains('open'));
$('nav').onclick = () => openMenu(false);
addEventListener('keydown', e => e.key === 'Escape' && openMenu(false));

const saved = store.get('porto-theme');
if (saved) root.dataset.theme = saved;
$('theme').onclick = () => {
  const dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  root.dataset.theme = dark ? 'light' : 'dark';
  store.set('porto-theme', root.dataset.theme);
};

/* ---------- Hero light ---------- */
const photo = $('photo'), lit = photo.querySelector('.lit');
photo.addEventListener('pointermove', e => {
  const r = photo.getBoundingClientRect();
  lit.style.setProperty('--x', e.clientX - r.left + 'px');
  lit.style.setProperty('--y', e.clientY - r.top + 'px');
});
const lightText = () => { $('lights').textContent = photo.classList.contains('all') ? t(['Back to night', 'Kembali ke malam']) : t(['Light up the city', 'Nyalakan kotanya']) };
$('lights').onclick = () => { $('lights').setAttribute('aria-pressed', photo.classList.toggle('all')); lightText() };

/* ---------- Projects on the laptop ---------- */
let cur = 0, dot = -1;
const note = () => {
  const p = projects[cur];
  $('note').innerHTML = `<h3>${t(p.name)}</h3><p>${t(dot < 0 ? p.about : p.dots[dot][2])}</p>` +
    (p.url ? `<a class="btn small" href="${p.url}" target="_blank" rel="noopener">${t(['Open the live site', 'Buka situsnya'])}</a>` : '');
  document.querySelectorAll('.dot').forEach((d, i) => d.classList.toggle('on', i === dot));
};
const show = i => {
  cur = i; dot = -1;
  const p = projects[i];
  $('screen').innerHTML = `<img src="Img/${p.img}" alt="${t(p.name)}">` +
    p.dots.map((d, n) => `<button class="dot" type="button" data-n="${n}" style="left:${d[0]}%;top:${d[1]}%" aria-label="${t(d[2])}"></button>`).join('');
  [...$('tabs').children].forEach((b, n) => { b.setAttribute('aria-selected', n === i); b.tabIndex = n === i ? 0 : -1 });
  note();
};
const drawTabs = () => { $('tabs').innerHTML = projects.map((p, i) => `<button type="button" role="tab" aria-controls="screen" data-i="${i}">${t(p.name)}</button>`).join('') };
$('tabs').onclick = e => { const b = e.target.closest('button'); if (b) show(+b.dataset.i) };
$('tabs').onkeydown = e => {
  const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
  if (step) { e.preventDefault(); show((cur + step + projects.length) % projects.length); $('tabs').children[cur].focus() }
};
const pick = e => { const d = e.target.closest('.dot'); if (d && dot !== +d.dataset.n) { dot = +d.dataset.n; note() } };
$('screen').onclick = pick;
$('screen').onpointerover = pick;
const laptop = $('laptop');
if (!calm && matchMedia('(hover: hover)').matches) {
  laptop.onpointermove = e => {
    const r = laptop.getBoundingClientRect();
    laptop.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 7 + 'deg');
    laptop.style.setProperty('--rx', (.5 - (e.clientY - r.top) / r.height) * 5 + 'deg');
  };
  laptop.onpointerleave = () => { laptop.style.setProperty('--ry', '0deg'); laptop.style.setProperty('--rx', '0deg') };
}

/* ---------- Skills ---------- */
$('bars').innerHTML = skills.map(([n, v]) => `<li><div><span>${n}</span><span>${v}%</span></div><i style="--v:${v}%"></i></li>`).join('');
const barWatch = new IntersectionObserver(([e]) => { if (e.isIntersecting) { $('bars').classList.add('run'); barWatch.disconnect() } }, { threshold: .3 });
barWatch.observe($('bars'));
const knobs = ['round', 'turn', 'shade', 'hue'].map(k => $('k-' + k));
const style = () => {
  const [r, a, s, h] = knobs.map(k => +k.value);
  const css = { 'border-radius': `${r}px`, rotate: `${a}deg`, 'box-shadow': `0 ${Math.round(s / 2)}px ${s}px rgb(0 0 0 / .45)`, background: `hsl(${h} 80% 28%)` };
  for (const k in css) $('card').style.setProperty(k, css[k]);
  $('css').textContent = '.card {\n' + Object.entries(css).map(([k, v]) => `  ${k}: ${v};`).join('\n') + '\n}';
};
knobs.forEach(k => k.oninput = style);
style();
$('shuffle').onclick = () => { knobs.forEach(k => k.value = +k.min + Math.random() * (k.max - k.min)); style() };
$('copycss').onclick = () => copy($('css').textContent);

/* ---------- Certificates on the desk ---------- */
let top = 3;
const open = i => { const c = certs[i]; $('zimg').src = 'Img/' + c.img; $('zimg').alt = t(c.name); $('zcap').textContent = `${t(c.name)}. ${t(c.info)}`; $('zoom').showModal() };
$('close').onclick = () => $('zoom').close();
$('zoom').onclick = e => e.target === $('zoom') && $('zoom').close();
$('desk').innerHTML = certs.map((c, i) => `<button class="paper" type="button" data-i="${i}" style="--l:${c.pos[0]}%;--t:${c.pos[1]}%;--w:${c.pos[2]}%;--a:${c.pos[3]}deg"><img src="Img/${c.img}" width="${c.w}" height="${c.h}" loading="lazy" alt=""></button>`).join('');
document.querySelectorAll('.paper').forEach((p, i) => {
  let x = 0, y = 0, from = null, moved = false;
  const put = () => { p.style.setProperty('--dx', x + 'px'); p.style.setProperty('--dy', y + 'px') };
  p.onpointerdown = e => { from = [e.clientX - x, e.clientY - y, e.clientX, e.clientY]; moved = false; p.setPointerCapture(e.pointerId); p.style.zIndex = ++top; p.classList.add('held') };
  p.onpointermove = e => {
    if (!from) return;
    if (Math.hypot(e.clientX - from[2], e.clientY - from[3]) > 6) moved = true;
    if (!moved) return;
    const d = $('desk'), keep = 60;   // at least this much paper stays on the desk
    x = Math.max(keep - p.offsetLeft - p.offsetWidth, Math.min(d.clientWidth - keep - p.offsetLeft, e.clientX - from[0]));
    y = Math.max(keep - p.offsetTop - p.offsetHeight, Math.min(d.clientHeight - keep - p.offsetTop, e.clientY - from[1]));
    put();
  };
  p.onpointerup = p.onpointercancel = () => { from = null; p.classList.remove('held') };
  p.onclick = () => { if (!moved) open(i); moved = false };
});
$('certlist').onclick = e => { const b = e.target.closest('button'); if (b) open(+b.dataset.i) };

/* ---------- Services and message ---------- */
const chosen = new Set([0]);
let typed = false;
const mail = () => { $('send').href = `mailto:${MAIL}?subject=${encodeURIComponent(t(['Project for Erlangga', 'Proyek untuk Erlangga']))}&body=${encodeURIComponent($('msg').value)}` };
const write = () => {
  if (!typed) {
    const what = [...chosen].sort().map(i => t(services[i].name)).join(', '), who = $('who').value.trim();
    $('msg').value = t([
      `Hi Erlangga,\n\n${who ? `My name is ${who}. ` : ''}I saw your portfolio and I need help with: ${what || '...'}.\n\nCan we talk about it?`,
      `Halo Erlangga,\n\n${who ? `Nama saya ${who}. ` : ''}Saya melihat portofolio Anda dan butuh bantuan untuk: ${what || '...'}.\n\nBisa kita bicarakan?`]);
  }
  mail();
};
const drawPicks = () => { $('picks').innerHTML = services.map((s, i) => `<button type="button" data-i="${i}" aria-pressed="${chosen.has(i)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${s.icon}"/></svg>${t(s.name)}</button>`).join('') };
$('picks').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  const i = +b.dataset.i;
  chosen.has(i) ? chosen.delete(i) : chosen.add(i);
  b.setAttribute('aria-pressed', chosen.has(i));
  write();
};
$('who').oninput = write;
$('msg').oninput = () => { typed = $('msg').value.trim() !== ''; mail() };   // once edited by hand, the text is left alone
$('copymsg').onclick = () => copy($('msg').value);
document.querySelectorAll('[data-copy]').forEach(b => b.onclick = () => copy(b.dataset.copy));

/* ---------- Language ---------- */
document.querySelectorAll('[data-id]').forEach(e => e.dataset.en = e.textContent);
const speak = l => {
  lang = l; root.lang = l;
  document.querySelectorAll('[data-id]').forEach(e => e.textContent = e.dataset[l]);
  $('lang').textContent = l === 'en' ? 'ID' : 'EN';
  $('lang').setAttribute('aria-label', l === 'en' ? 'Ganti ke Bahasa Indonesia' : 'Switch to English');
  lightText(); drawTabs(); show(cur); drawPicks(); write();
  document.querySelectorAll('.paper').forEach((p, i) => p.setAttribute('aria-label', t(certs[i].name)));
  $('certlist').innerHTML = certs.map((c, i) => `<li><h3>${t(c.name)}</h3><p>${t(c.info)}</p><button class="copy" type="button" data-i="${i}">${t(['Read certificate', 'Baca sertifikat'])}</button></li>`).join('');
};
$('lang').onclick = () => { speak(lang === 'en' ? 'id' : 'en'); store.set('porto-lang', lang) };
speak(store.get('porto-lang') === 'id' ? 'id' : 'en');
$('year').textContent = new Date().getFullYear();
onScroll();
}
