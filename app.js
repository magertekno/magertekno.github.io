{
const $ = id => document.getElementById(id);

// Hammock: makin mager, makin melengkung dan makin banyak mesin bekerja.
const lv = $('lv');
const speeds = [...document.querySelectorAll('.m, .m *')].flatMap(el => el.getAnimations());
function draw() {
  const v = lv.value / 100, top = 92, c = top + 120 + v * 230;
  const y = t => 3 * t * (1 - t) * c + (1 - 3 * t * (1 - t)) * top;
  const x = t => 368 * (1 - t) ** 3 + 3 * 470 * t * (1 - t) ** 2 + 3 * 730 * t * t * (1 - t) + 832 * t ** 3;
  const d = `M368 ${top}C470 ${c} 730 ${c} 832 ${top}`;
  $('ham').setAttribute('d', d);
  $('stripe').setAttribute('d', d);
  const hx = x(.36), hy = y(.36) - 74;
  $('head').setAttribute('cx', hx); $('head').setAttribute('cy', hy);
  $('face').setAttribute('transform', `translate(${hx} ${hy}) rotate(-8)`);
  $('legs').setAttribute('d', `M${x(.48)} ${y(.48) - 34}L${x(.62)} ${y(.62) - 78}L${x(.74)} ${y(.74) - 40}L${x(.8) + 6} ${y(.8) - 74}`);
  $('zzz').setAttribute('transform', `translate(${hx + 62} ${hy - 48})`);
  $('zzz').style.opacity = v < .3 ? 0 : 1;
  const n = v < .3 ? 1 : v < .6 ? 2 : 3;
  [1, 2, 3].forEach(i => document.querySelector('.m' + i).classList.toggle('off', i > n));
  speeds.forEach(a => { a.playbackRate = .6 + v * 1.2; });
  $('say').textContent = v < .3 ? 'Baru bersandar. Satu mesin bekerja.' : v < .6 ? 'Mulai merem. Dua mesin bekerja.' : v < .95 ? 'Rebahan. Tiga mesin bekerja.' : 'Mager total. Semua mesin ngebut.';
}
lv.addEventListener('input', draw);
draw();

// Pemangkas langkah
const jobs = {
  'Rekap laporan': ['Buka semua berkas', 'Salin angkanya', 'Samakan formatnya', 'Hitung total', 'Buat grafik', 'Periksa dan setujui'],
  'Balas pertanyaan': ['Baca pesan masuk', 'Cari jawaban lama', 'Salin jawabannya', 'Sesuaikan nama dan detail', 'Periksa dan kirim'],
  'Rilis aplikasi': ['Jalankan pengujian', 'Naikkan nomor versi', 'Susun catatan rilis', 'Bangun aplikasinya', 'Unggah ke server', 'Cek hasilnya', 'Tekan tombol rilis']
};
let job = Object.keys(jobs)[0], done = false;
function render() {
  const s = jobs[job];
  $('num').textContent = done ? 1 : s.length;
  $('go').textContent = done ? 'Ulangi' : 'Serahkan ke mesin';
  $('steps').replaceChildren(...s.map((t, i) => {
    const li = document.createElement('li'), a = document.createElement('span'), b = document.createElement('i');
    const mine = i === s.length - 1;
    a.textContent = t;
    b.textContent = done && !mine ? 'mesin' : 'kamu';
    if (done) li.className = mine ? 'mine' : 'auto';
    li.append(a, b);
    return li;
  }));
  [...$('pick').children].forEach(b => b.setAttribute('aria-pressed', b.textContent === job));
}
$('pick').append(...Object.keys(jobs).map(k => {
  const b = document.createElement('button');
  b.type = 'button'; b.textContent = k;
  b.onclick = () => { job = k; done = false; render(); };
  return b;
}));
$('go').onclick = () => { done = !done; render(); };
render();

// Daftar repo; kalau gagal, daftar statis di HTML tetap tampil.
fetch('https://api.github.com/orgs/magertekno/repos?sort=pushed&per_page=30')
  .then(r => r.ok ? r.json() : Promise.reject(r.status))
  .then(rs => {
    const items = rs.filter(r => !r.fork && !r.archived && r.name !== '.github').map(r => {
      const li = document.createElement('li'), a = document.createElement('a'), b = document.createElement('b'), s = document.createElement('span'), l = document.createElement('span');
      a.href = r.html_url; b.textContent = r.name; s.textContent = r.description || 'Belum ada deskripsi.'; l.textContent = r.language || '';
      a.append(b, s, l); li.append(a);
      return li;
    });
    if (items.length) $('list').replaceChildren(...items);
  })
  .catch(() => {});
}
