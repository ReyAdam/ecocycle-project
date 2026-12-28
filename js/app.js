import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';
const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const $ = s => document.querySelector(s), app = $('#app'), dlg = $('#dlg');
const esc = v => String(v ?? '-').replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
const rp = v => 'Rp' + Number(v || 0).toLocaleString('id-ID');
const tgl = v => v ? new Date(v).toLocaleDateString('id-ID') : '-';
let me, recovering = false, H = [], range = {};

const toast = m => { $('#toast').textContent = m; clearTimeout(toast.t); toast.t = setTimeout(() => $('#toast').textContent = '', 5000); };
const run = async p => { const { data, error } = await p; if (error) throw error; return data; };
const all = (t, s = '*', order = 'id') => run(sb.from(t).select(s).order(order, { ascending: false }).limit(500)); // shortcut: 500 baris, tambah paginasi bila lebih
const opts = async (t, label, f = q => q, s = '*') => (await run(f(sb.from(t).select(s)))).map(r => [r.id, label(r)]);
const jenis = () => opts('jenis_sampah', r => r.nama_jenis, q => q.eq('status', 'aktif'));
const gudang = () => opts('gudang', r => r.nama_gudang);

// field: [nama, label, tipe|opsi, nilai]
const input = ([n, l, t = 'text', v = '']) => `<label>${l}${Array.isArray(t)
  ? `<select name="${n}" required>${t.map(([k, x]) => `<option value="${esc(k)}" ${k == v ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>`
  : `<input name="${n}" type="${t}" value="${esc(v ?? '')}" ${t === 'number' ? 'step="0.01"' : ''} ${n.endsWith('?') ? '' : 'required'}>`}</label>`;

function form(title, fields, submit, items) {
  const row = () => `<div class="item">${items.map(input).join('')}</div>`;
  dlg.innerHTML = `<form><h1>${title}</h1>${fields.map(input).join('')}${items ? `<div id="items">${row()}</div><button type="button" id="add">Tambah jenis</button>` : ''}
    <div class="bar"><button class="primary">Simpan</button><button type="button" id="x">Batal</button></div><p role="alert"></p></form>`;
  $('#x').onclick = () => dlg.close();
  if (items) $('#add').onclick = () => $('#items').insertAdjacentHTML('beforeend', row());
  dlg.querySelector('form').onsubmit = async e => {
    e.preventDefault(); const b = e.submitter; b.disabled = true;
    const val = el => Object.fromEntries([...el.querySelectorAll('[name]')].map(i => [i.name.replace('?', ''), i.value === '' ? null : i.value]));
    const d = val(e.target); if (items) { items.forEach(f => delete d[f[0]]); d.items = [...dlg.querySelectorAll('.item')].map(val); }
    try { await submit(d); dlg.close(); toast('Tersimpan'); route(); }
    catch (err) { dlg.querySelector('[role=alert]').textContent = err.message; b.disabled = false; }
  };
  dlg.showModal();
}
const rpc = (fn, args) => run(sb.rpc(fn, args));

// cols: [judul, fn]; acts: [label, syarat, handler]
function table(rows, cols, acts = []) {
  if (!rows.length) return '<p>Belum ada catatan. Daftar ini terisi setelah data pertama dibuat.</p>';
  const body = rows.map(r => `<tr>${cols.map(([l, f]) => `<td data-l="${l}"><span${l === 'Status' || l === 'Bayar' ? ` class="s s-${esc(f(r))}"` : ''}>${esc(f(r))}</span></td>`).join('')}${acts.length ? `<td data-l="Aksi"><span>${acts.filter(a => !a[1] || a[1](r)).map(([l, , h]) => `<button data-i="${H.push(() => h(r)) - 1}">${l}</button>`).join('')}</span></td>` : ''}</tr>`).join('');
  return `<div class="scroll"><table><thead><tr>${cols.map(c => `<th>${c[0]}</th>`).join('')}${acts.length ? '<th>Aksi</th>' : ''}</tr></thead><tbody>${body}</tbody></table></div>`;
}
function view(title, buttons, html) {
  const bs = buttons.filter(Boolean);
  $('main').innerHTML = `<h1>${title}</h1><div class="bar">${bs.map((b, i) => `<button class="primary" data-b="${i}">${b[0]}</button>`).join('')}</div>${html}`;
  $('main').onclick = async e => {
    const { b, i } = e.target.dataset;
    try { if (b) await bs[b][1](); if (i) await H[i](); } catch (err) { toast(err.message); }
  };
}
const act = async (msg, fn, args) => { if (confirm(msg)) { await rpc(fn, args); route(); } };
const staff = () => ['admin', 'petugas'].includes(me.role), is = r => me.role === r;
const alasan = (fn, key, r) => form('Alasan', [['alasan', 'Alasan']], d => rpc(fn, { [key]: r.id, ...d }));
const profil = (role, p = {}) => ({
  nasabah: [['no_hp', 'No. HP', 'tel'], ['alamat', 'Alamat']],
  petugas: [['nip', 'NIP'], ['nomor_telepon', 'Telepon', 'tel'], ['area_tugas', 'Area tugas']],
  pengepul: [['nama_perusahaan', 'Nama perusahaan'], ['alamat_kantor', 'Alamat kantor'], ['kontak_person', 'Kontak person']],
}[role] || []).map(([n, l, t = 'text']) => [n, l, t, p[n]]);

// shortcut: dua request, tidak atomik; pindahkan ke RPC bila admin lebih dari satu
async function setTarif(id, { harga, mulai, selesai }) {
  const sebelum = new Date(Date.parse(mulai) - 864e5).toISOString().slice(0, 10);
  const lama = await run(sb.from('harga_sampah').update({ tgl_selesai_berlaku: sebelum }).eq('jenis_sampah_id', id).is('tgl_selesai_berlaku', null).lt('tgl_mulai_berlaku', mulai).select('id'));
  try {
    await run(sb.from('harga_sampah').insert({ jenis_sampah_id: id, harga_per_kg: harga, tgl_mulai_berlaku: mulai, tgl_selesai_berlaku: selesai }));
  } catch (e) {
    if (lama.length) await run(sb.from('harga_sampah').update({ tgl_selesai_berlaku: null }).in('id', lama.map(x => x.id)));
    throw e;
  }
}

const pages = {
  async dashboard() {
    const [s, w, j] = await Promise.all([all('setoran', '*,nasabah(users(name)),detail_setoran(berat_kg,jenis_sampah(kategori_sampah(nama_kategori)))'), all('wallets', '*,nasabah(nomor_rekening)'),
      staff() ? all('transaksi_pengepul') : []]);
    const inRange = d => (!range.dari || d.slice(0, 10) >= range.dari) && (!range.sampai || d.slice(0, 10) <= range.sampai);
    const done = s.filter(x => x.status === 'selesai' && inRange(x.tgl_setoran));
    const kat = {}; done.forEach(x => x.detail_setoran.forEach(d => { const k = d.jenis_sampah.kategori_sampah.nama_kategori; kat[k] = (kat[k] || 0) + +d.berat_kg; }));
    const omzet = {}; j.filter(x => inRange(x.tgl_transaksi)).forEach(x => { const m = x.tgl_transaksi.slice(0, 7); omzet[m] = (omzet[m] || 0) + +x.total_penjualan_rp; });
    const csv = () => { const q = v => `"${String(v).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
      const rows = [['Kode', 'Tanggal', 'Nasabah', 'Kg', 'Rp'], ...done.map(x => [x.kode_setoran, tgl(x.tgl_setoran), x.nasabah?.users?.name, x.total_berat_kg, x.total_rp]), [], ['Total saldo nasabah', w.reduce((a, b) => a + +b.saldo_rp, 0)], ...Object.entries(omzet).map(([m, v]) => ['Omzet ' + m, v])];
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.map(q).join(';')).join('\n')])); a.download = 'laporan.csv'; a.click(); };
    view(`Halo, ${esc(me.name)}`, [
      ['Filter tanggal', () => form('Rentang', [['dari?', 'Dari', 'date', range.dari], ['sampai?', 'Sampai', 'date', range.sampai]], async d => { if (d.dari && d.sampai && d.dari > d.sampai) throw Error('Tanggal awal melewati akhir'); range = d; })],
      is('admin') && ['Unduh Excel (CSV)', csv], is('admin') && ['Cetak / PDF', () => print()]],
      `${is('pengepul') ? '<p>Buka menu Penjualan untuk riwayat pembelian.</p>' : `<section class="passbook"><p>${is('nasabah') ? 'Saldo Anda' : 'Total saldo nasabah'}</p><p class="saldo">${rp(w.reduce((a, b) => a + +b.saldo_rp, 0))}</p>${is('nasabah') ? `<p>Rekening ${esc(w[0]?.nasabah?.nomor_rekening)}</p>` : ''}</section>
      <p>${done.length} setoran selesai, ${done.reduce((a, b) => a + +b.total_berat_kg, 0).toLocaleString('id-ID')} kg, ${s.filter(x => x.status === 'menunggu').length} menunggu.</p>`}
      ${Object.entries(kat).map(([k, v]) => `<label>${esc(k)}: ${v.toFixed(2)} kg<meter max="${Math.max(...Object.values(kat))}" value="${v}"></meter></label>`).join('')}
      ${staff() ? table(Object.entries(omzet), [['Bulan', r => r[0]], ['Omzet', r => rp(r[1])]]) : ''}`);
  },
  async setoran() {
    const r = await all('setoran', '*,nasabah(users(name)),riwayat_setoran(catatan_petugas),detail_setoran(berat_kg,subtotal_rp,jenis_sampah(nama_jenis))');
    const nm = Object.fromEntries((await all('jenis_sampah')).map(j => [j.id, j.nama_jenis]));
    view('Setoran', [is('nasabah') && ['Ajukan setoran', async () => form('Ajukan setoran', [], d => rpc('ajukan_setoran', d), [['jenis_id', 'Jenis', await jenis()], ['berat', 'Estimasi kg', 'number']])]],
      table(r, [['Kode', x => x.kode_setoran], ['Tanggal', x => tgl(x.tgl_setoran)], ['Nasabah', x => x.nasabah?.users?.name], ['Rincian', x => x.detail_setoran.map(d => `${d.jenis_sampah.nama_jenis} ${d.berat_kg} kg`).join(', ') || (x.estimasi || []).map(e => `${nm[e.jenis_id]} ${e.berat} kg (estimasi)`).join(', ') || x.riwayat_setoran.map(h => h.catatan_petugas).filter(Boolean).join('; ')], ['Nilai', x => rp(x.total_rp)], ['Status', x => x.status]], [
        ['Timbang', x => is('petugas') && x.status === 'menunggu', async x => form('Timbang ' + x.kode_setoran, [['gudang', 'Gudang', await gudang()]], d => rpc('timbang_setoran', { sid: x.id, gid: d.gudang, items: d.items }), [['jenis_id', 'Jenis', await jenis()], ['berat', 'Berat kg', 'number']])],
        [is('nasabah') ? 'Batalkan' : 'Tolak', x => x.status === 'menunggu' && !(is('nasabah') && x.pickup_id), x => alasan('batal_setoran', 'sid', x)]]));
  },
  async pickup() {
    const r = await all('pickup', '*,nasabah(users(name)),detail_pickup(estimasi_berat_kg,jenis_sampah(nama_jenis)),penjadwalan_pickup(jam_jemput_mulai,jam_jemput_selesai,nama_petugas)');
    view('Jemput sampah', [is('nasabah') && ['Minta jemput', async () => form('Minta jemput (min. 5 kg)', [['alamat', 'Alamat'], ['tanggal', 'Tanggal', 'date']], d => rpc('ajukan_pickup', d), [['jenis_id', 'Jenis', await jenis()], ['berat', 'Estimasi kg', 'number']])]],
      table(r, [['Kode', x => x.kode_pickup], ['Nasabah', x => x.nasabah?.users?.name], ['Alamat', x => x.alamat_jemput], ['Tanggal', x => tgl(x.tgl_penjemputan)], ['Isi', x => x.detail_pickup.map(d => `${d.jenis_sampah.nama_jenis} ${d.estimasi_berat_kg} kg`).join(', ')], ['Jadwal', x => x.penjadwalan_pickup.map(p => `${p.nama_petugas} ${p.jam_jemput_mulai.slice(0, 5)} sampai ${p.jam_jemput_selesai.slice(0, 5)}`).join() || '-'], ['Status', x => x.status_pickup]], [
        ['Jadwalkan', x => staff() && x.status_pickup === 'menunggu', async x => form('Jadwalkan', [['petugas', 'Petugas', await opts('petugas', p => p.users.name, q => q, 'id,users(name)')], ['mulai', 'Mulai', 'time'], ['selesai', 'Selesai', 'time']], d => rpc('plot_pickup', { pid: x.id, ...d }))],
        ['Sudah dijemput', x => is('petugas') && x.status_pickup === 'terjadwal', x => act('Tandai dijemput?', 'eksekusi_pickup', { pid: x.id })],
        [is('nasabah') ? 'Batalkan' : 'Tolak', x => ['menunggu', 'terjadwal'].includes(x.status_pickup), x => alasan('batal_pickup', 'pid', x)]]));
  },
  async wallet() {
    const [w, m, p] = await Promise.all([all('wallets', '*,nasabah(nomor_rekening,users(name))'), all('mutasi_wallets', '*,wallets(nasabah(users(name)))'), all('penarikan_saldo', '*,nasabah(users(name))')]);
    view('Saldo dan penarikan', [is('nasabah') && ['Tarik saldo', () => form('Tarik saldo', [['nominal', 'Nominal (Rp)', 'number']], d => rpc('ajukan_penarikan', d))]],
      `${is('nasabah') ? `<p class="saldo">${rp(w[0]?.saldo_rp)}</p>` : ''}<h2>Penarikan</h2>${table(p, [['Nasabah', x => x.nasabah?.users?.name], ['Diajukan', x => tgl(x.waktu_pengajuan)], ['Nominal', x => rp(x.nominal_tarik)], ['Status', x => x.status], ['Alasan', x => x.alasan_penolakan]], [
        ['Setujui', x => staff() && x.status === 'pending', x => act(`Setujui ${rp(x.nominal_tarik)}?`, 'verifikasi_penarikan', { pid: x.id, setuju: true, alasan: '' })],
        ['Tolak', x => staff() && x.status === 'pending', x => form('Tolak penarikan', [['alasan', 'Alasan']], d => rpc('verifikasi_penarikan', { pid: x.id, setuju: false, ...d }))]])}<h2>Mutasi</h2><div id="mutasi"></div>`);
    $('#mutasi').innerHTML = table(m, [['Nasabah', x => x.wallets?.nasabah?.users?.name], ['Tanggal', x => tgl(x.timestamp)], ['Jenis', x => x.jenis_mutasi], ['Nominal', x => rp(x.nominal)], ['Ket.', x => x.keterangan]],
      [['Koreksi', x => is('admin') && !x.mutasi_asal_id && !m.some(y => y.mutasi_asal_id === x.id), x => form('Transaksi pembalik', [['alasan', 'Alasan']], d => rpc('koreksi_mutasi', { mid: x.id, ...d }))]]);
  },
  async master() {
    const [j, k] = await Promise.all([all('jenis_sampah', '*,kategori_sampah(nama_kategori),harga_sampah(harga_per_kg,tgl_mulai_berlaku,tgl_selesai_berlaku)'), all('kategori_sampah')]);
    const now = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });
    const save = (t, d, id) => run(id ? sb.from(t).update(d).eq('id', id) : sb.from(t).insert(d));
    const fj = (x = {}) => form('Jenis sampah', [['kategori_id', 'Kategori', k.map(c => [c.id, c.nama_kategori]), x.kategori_id], ['nama_jenis', 'Nama', 'text', x.nama_jenis], ['kode_jenis', 'Kode', 'text', x.kode_jenis], ['status', 'Status', [['aktif', 'aktif'], ['nonaktif', 'nonaktif']], x.status]], d => save('jenis_sampah', d, x.id));
    view('Harga sampah', [is('admin') && ['Tambah kategori', () => form('Kategori', [['nama_kategori', 'Nama'], ['deskripsi?', 'Deskripsi']], d => save('kategori_sampah', d))], is('admin') && ['Tambah jenis', () => fj()]],
      table(j.filter(x => is('admin') || x.status === 'aktif'), [['Kategori', x => x.kategori_sampah.nama_kategori], ['Jenis', x => x.nama_jenis], ['Harga/kg', x => { const h = x.harga_sampah.find(h => h.tgl_mulai_berlaku <= now && (!h.tgl_selesai_berlaku || h.tgl_selesai_berlaku >= now)); return h ? rp(h.harga_per_kg) : 'tarif belum tersedia'; }], ['Status', x => x.status]],
        is('admin') ? [['Ubah', null, fj], ['Atur tarif', null, x => form('Tarif ' + esc(x.nama_jenis), [['harga', 'Harga per kg', 'number'], ['mulai', 'Berlaku mulai', 'date', now], ['selesai?', 'Sampai (opsional)', 'date']], d => setTarif(x.id, d))]] : []));
  },
  async stok() {
    const [r, g] = await Promise.all([all('inventaris_gudang', '*,gudang(nama_gudang,kapasitas_kg),jenis_sampah(nama_jenis)'), all('gudang')]);
    const isi = id => r.filter(x => x.gudang_id === id).reduce((a, b) => a + +b.stok_tersedia_kg, 0);
    const fg = (x = {}) => form('Gudang', [['nama_gudang', 'Nama', 'text', x.nama_gudang], ['lokasi_gudang', 'Lokasi', 'text', x.lokasi_gudang], ['kapasitas_kg', 'Kapasitas kg', 'number', x.kapasitas_kg]], d => run(x.id ? sb.from('gudang').update(d).eq('id', x.id) : sb.from('gudang').insert(d)));
    view('Gudang', [['Tambah gudang', () => fg()], ['Sesuaikan stok', async () => form('Sesuaikan stok', [['gudang', 'Gudang', await gudang()], ['jenis', 'Jenis', await jenis()], ['selisih', 'Selisih kg (+/-)', 'number'], ['alasan', 'Alasan']], async d => { const m = await rpc('sesuaikan_stok', { gid: d.gudang, jid: d.jenis, selisih: d.selisih, alasan: d.alasan }); if (m) setTimeout(toast, 0, m); })]],
      table(g, [['Gudang', x => x.nama_gudang], ['Lokasi', x => x.lokasi_gudang], ['Terisi', x => `${isi(x.id)} / ${x.kapasitas_kg} kg${isi(x.id) > x.kapasitas_kg ? ' (melebihi kapasitas)' : ''}`]]) + '<h2>Stok</h2>' +
      table(r, [['Gudang', x => x.gudang.nama_gudang], ['Jenis', x => x.jenis_sampah.nama_jenis], ['Stok kg', x => x.stok_tersedia_kg], ['Diperbarui', x => tgl(x.tgl_update_terakhir)]]));
    g.forEach(x => { const b = document.createElement('button'); b.textContent = 'Ubah ' + x.nama_gudang; b.onclick = () => fg(x); $('.bar').append(b); });
  },
  async penjualan() {
    const r = await all('transaksi_pengepul', '*,pengepul(nama_perusahaan),detail_trans_pengepul(berat_dijual_kg,harga_grosir_per_kg,jenis_sampah(nama_jenis))');
    view('Penjualan', [staff() && ['Catat penjualan', async () => form('Penjualan', [['pengepul', 'Pengepul', await opts('pengepul', p => p.nama_perusahaan)], ['gudang', 'Gudang', await gudang()], ['bayar', 'Pembayaran', [['belum_dibayar', 'Belum dibayar'], ['lunas', 'Lunas']]]], d => rpc('jual', { pengepul: d.pengepul, gid: d.gudang, bayar: d.bayar, items: d.items }), [['jenis_id', 'Jenis', await jenis()], ['berat', 'Berat kg', 'number'], ['harga', 'Harga/kg', 'number']])]],
      table(r, [['Kode', x => x.kode_transaksi], ['Tanggal', x => tgl(x.tgl_transaksi)], ['Pengepul', x => x.pengepul?.nama_perusahaan], ['Rincian', x => x.detail_trans_pengepul.map(d => `${d.jenis_sampah.nama_jenis} ${d.berat_dijual_kg} kg × ${rp(d.harga_grosir_per_kg)}`).join(', ')], ['Total', x => rp(x.total_penjualan_rp)], ['Bayar', x => x.status_pembayaran]],
        [['Tandai lunas', x => staff() && x.status_pembayaran !== 'lunas', x => act('Tandai lunas?', 'tandai_lunas', { tid: x.id })]]));
  },
  async aduan() {
    const r = await all('pengaduan', '*,nasabah(users(name))');
    view('Pengaduan', [is('nasabah') && ['Buat aduan', () => form('Aduan', [['subjek', 'Subjek'], ['isi', 'Keluhan']], d => rpc('ajukan_pengaduan', d))]],
      table(r, [['Nasabah', x => x.nasabah?.users?.name], ['Subjek', x => x.subjek], ['Keluhan', x => x.isi_keluhan], ['Tanggapan', x => x.tanggapan_admin], ['Status', x => x.status_aduan]],
        [['Tanggapi', () => is('admin'), x => form('Tanggapi', [['tanggapan', 'Tanggapan'], ['status_baru', 'Status', [['ditanggapi', 'ditanggapi'], ['selesai', 'selesai']]]], d => rpc('tanggapi_pengaduan', { aid: x.id, ...d }))]]));
  },
  async notifikasi() {
    view('Notifikasi', [], table(await all('notifikasi'), [['Judul', x => x.judul], ['Pesan', x => x.pesan], ['Tanggal', x => tgl(x.timestamp)], ['Status', x => x.status_baca ? 'dibaca' : 'baru']],
      [['Tandai dibaca', x => !x.status_baca, async x => { await run(sb.from('notifikasi').update({ status_baca: true }).eq('id', x.id)); route(); }]]));
  },
  async users() {
    const u = await all('users', '*,nasabah(alamat,no_hp,wallets(status_wallet)),petugas(nip,nomor_telepon,area_tugas),pengepul(nama_perusahaan,alamat_kantor,kontak_person)');
    const one = v => Array.isArray(v) ? v[0] : v;
    const atur = x => { const p = one(x[x.role]) || {}; form('Atur ' + esc(x.name), [['name', 'Nama', 'text', x.name], ['status', 'Status', [['aktif', 'aktif'], ['nonaktif', 'nonaktif']], x.status], ...profil(x.role, p),
      ...(x.role === 'nasabah' ? [['status_wallet', 'Wallet', [['active', 'aktif'], ['frozen', 'dibekukan']], one(p.wallets)?.status_wallet]] : [])], d => rpc('admin_ubah_akun', { uid: x.id, d })); };
    const buat = role => form('Akun ' + role, [['name', 'Nama'], ['email', 'Email', 'email'], ['password', 'Password (min. 8)', 'password'], ...profil(role)], async d => {
      const { error } = await sb.functions.invoke('admin-users', { body: { ...d, role } });
      if (error) throw Error((await error.context?.json?.().catch(() => null))?.error || error.message);
    });
    view('Pengguna', ['admin', 'nasabah', 'petugas', 'pengepul'].map(v => ['Tambah ' + v, () => buat(v)]),
      table(u, [['Nama', x => x.name], ['Email', x => x.email], ['Peran', x => x.role], ['Status', x => x.status]], [['Atur', null, atur]]));
  },
  async audit() {
    view('Audit log', [], table(await all('audit_logs', '*,users(name)'), [['Waktu', x => new Date(x.waktu).toLocaleString('id-ID')], ['Pengguna', x => x.users?.name], ['Aksi', x => x.aksi], ['Modul', x => x.modul], ['Data lama', x => x.data_lama && JSON.stringify(x.data_lama)], ['Data baru', x => JSON.stringify(x.data_baru)], ['IP', x => x.ip_address]]));
  },
  async profil() {
    const p = is('admin') ? {} : (await run(sb.from(me.role).select('*').eq('user_id', me.id)))[0] || {};
    view('Profil', [['Ubah profil', () => form('Profil', [['name', 'Nama', 'text', me.name], ...profil(me.role, p)], async d => { await rpc('ubah_profil', { d }); me.name = d.name; })]],
      `<p>${esc(me.name)}<br>${esc(me.email)}<br>${esc(me.role)}${p.nomor_rekening ? '<br>Rekening ' + esc(p.nomor_rekening) : ''}</p>`);
  },
};
const menu = { dashboard: ['Beranda', 'admin nasabah petugas pengepul'], setoran: ['Setoran', 'admin nasabah petugas'], pickup: ['Jemput', 'admin nasabah petugas'], wallet: ['Saldo', 'admin nasabah petugas'], master: ['Harga', 'admin nasabah petugas'], stok: ['Gudang', 'admin petugas'], penjualan: ['Penjualan', 'admin petugas pengepul'], aduan: ['Aduan', 'admin nasabah'], notifikasi: ['Notifikasi', 'admin nasabah petugas pengepul'], users: ['Pengguna', 'admin'], audit: ['Audit', 'admin'], profil: ['Profil', 'admin nasabah petugas pengepul'] };

async function route() {
  if (!me) return;
  let p = location.hash.slice(1); if (!menu[p]?.[1].includes(me.role)) p = 'dashboard';
  app.innerHTML = `<div class="shell"><nav aria-label="Menu"><span class="brand">EcoCycle</span>${Object.entries(menu).filter(([, v]) => v[1].includes(me.role)).map(([k, v], i) => `<a href="#${k}" class="${i > 3 && k !== p ? 'lain' : ''}" ${k === p ? 'aria-current="page"' : ''}>${v[0]}</a>`).join('')}<button id="menu" aria-expanded="false">Menu</button><button id="out" class="lain">Keluar</button></nav><main>Memuat ${menu[p][0].toLowerCase()}…</main></div>`;
  H = [];
  $('#menu').onclick = e => e.target.setAttribute('aria-expanded', $('nav').classList.toggle('open'));
  $('#out').onclick = () => sb.auth.signOut();
  try { await pages[p](); } catch (e) { $('main').innerHTML = `<p role="alert">Gagal memuat: ${esc(e.message)}</p><button onclick="location.reload()">Coba lagi</button>`; }
}

function auth(mode = 'masuk') {
  const f = { masuk: [['email', 'Email', 'email'], ['password', 'Password', 'password']], daftar: [['name', 'Nama'], ['email', 'Email', 'email'], ['password', 'Password (min. 8)', 'password'], ['no_hp', 'No. HP', 'tel'], ['alamat', 'Alamat']], lupa: [['email', 'Email', 'email']], baru: [['password', 'Password baru (min. 8)', 'password']] };
  const title = { masuk: 'Masuk', daftar: 'Daftar nasabah', lupa: 'Kirim tautan reset', baru: 'Simpan password' };
  app.innerHTML = `<main class="auth"><header class="cover"><h1>EcoCycle</h1><p>Tabung sampah terpilah, pantau saldonya.</p></header><form>${f[mode].map(input).join('')}<button class="primary">${title[mode]}</button><p role="alert"></p></form>${mode === 'baru' ? '' : ['masuk', 'daftar', 'lupa'].filter(m => m !== mode).map(m => `<button data-m="${m}">${m === 'lupa' ? 'Lupa password' : title[m]}</button> `).join('')}</main>`;
  app.querySelectorAll('[data-m]').forEach(b => b.onclick = () => auth(b.dataset.m));
  app.querySelector('form').onsubmit = async e => {
    e.preventDefault(); const d = Object.fromEntries(new FormData(e.target)), out = app.querySelector('[role=alert]');
    if (d.password && mode !== 'masuk' && d.password.length < 8) return out.textContent = 'Password minimal 8 karakter';
    const { email, password, ...data } = d;
    if (mode === 'daftar') data.daftar = 'nasabah';
    if (mode === 'daftar' && !/^[0-9+]{8,20}$/.test(data.no_hp)) return out.textContent = 'No. HP 8–20 digit';
    const { error } = await (mode === 'masuk' ? sb.auth.signInWithPassword({ email, password })
      : mode === 'daftar' ? sb.auth.signUp({ email, password, options: { data } })
      : mode === 'lupa' ? sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname })
      : sb.auth.updateUser({ password }));
    out.textContent = error ? error.message : mode === 'lupa' || mode === 'daftar' ? 'Berhasil. Periksa email bila diminta konfirmasi.' : '';
    if (!error && mode === 'baru') { recovering = false; start((await sb.auth.getSession()).data.session); }
  };
}

async function start(session) {
  if (recovering) return auth('baru');
  if (!session) { me = null; return auth(); }
  const { data, error } = await sb.from('users').select('*').eq('id', session.user.id).single();
  if (error || data.status !== 'aktif') { await sb.auth.signOut(); return toast(error ? error.message : 'Akun nonaktif'); }
  me = data; route();
}
window.onhashchange = route;
sb.auth.onAuthStateChange((event, session) => {
  if (event === 'PASSWORD_RECOVERY') recovering = true;
  if (event === 'SIGNED_IN' && me?.id === session.user.id) return;
  if (['INITIAL_SESSION', 'SIGNED_IN', 'SIGNED_OUT', 'PASSWORD_RECOVERY'].includes(event)) setTimeout(start, 0, session);
});
