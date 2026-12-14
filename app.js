{
const $ = id => document.getElementById(id);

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
