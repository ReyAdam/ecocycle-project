import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';
const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const $ = s => document.querySelector(s), app = $('#app'), dlg = $('#dlg');
const esc = v => String(v ?? '-').replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
const rp = v => 'Rp' + Number(v || 0).toLocaleString('id-ID');
const rpShort = v => {
  const n = Number(v || 0);
  if (n >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, '') + ' jt';
  if (n >= 1e3) return Math.round(n / 1e3) + ' rb';
  return String(n);
};
const tgl = v => v ? new Date(v).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-';
const tglHariIni = () => new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const initials = name => String(name || 'EC').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();
let me, recovering = false, H = [], range = {};

// Inline Lucide-style icons
const ICONS = {
  leaf: '<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>',
  dashboard: '<rect width="7" height="9" x="3" y="3" rx="1.5"/><rect width="7" height="5" x="14" y="3" rx="1.5"/><rect width="7" height="9" x="14" y="12" rx="1.5"/><rect width="7" height="5" x="3" y="16" rx="1.5"/>',
  setoran: '<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/>',
  pickup: '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>',
  wallet: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
  master: '<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5" fill="currentColor"/>',
  stok: '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
  penjualan: '<path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/>',
  aduan: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  notifikasi: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  audit: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="m9 12 2 2 4-4"/>',
  profil: '<circle cx="12" cy="8" r="4"/><path d="M20 21a8 8 0 0 0-16 0"/>',
  menu: '<line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/>',
  plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  copy: '<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  scale: '<path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10"/><path d="M12 3v18"/><path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/>',
  clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  calendar: '<rect width="18" height="18" x="3" y="4" rx="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>',
  printer: '<polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect width="12" height="8" x="6" y="14"/>',
  inbox: '<polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
  arrowRight: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
};
const ic = (name, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;

const CAT_COLORS = ['#1b6b4d', '#e09a2b', '#2b6f8c', '#c2573d', '#5d8a4b', '#7b5ea7'];

const toast = (m, icon = 'check') => {
  const el = $('#toast');
  el.innerHTML = `<div class="toast-pill">${ic(icon, 'ic-sm')}<span>${esc(m)}</span></div>`;
  el.classList.add('show');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => el.classList.remove('show'), 4200);
};
const run = async p => { const { data, error } = await p; if (error) throw error; return data; };
const all = (t, s = '*', order = 'id') => run(sb.from(t).select(s).order(order, { ascending: false }).limit(500));
const opts = async (t, label, f = q => q, s = '*') => (await run(f(sb.from(t).select(s)))).map(r => [r.id, label(r)]);
const jenis = () => opts('jenis_sampah', r => r.nama_jenis, q => q.eq('status', 'aktif'));
const gudang = () => opts('gudang', r => r.nama_gudang);

// field: [nama, label, tipe|opsi, nilai]
const input = ([n, l, t = 'text', v = '']) => `<label>${l}${Array.isArray(t)
  ? `<select name="${n}" required>${t.map(([k, x]) => `<option value="${esc(k)}" ${k == v ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>`
  : `<input name="${n}" type="${t}" value="${esc(v ?? '')}" ${t === 'number' ? 'step="0.01"' : ''} ${n.endsWith('?') ? '' : 'required'}>`}</label>`;

function form(title, fields, submit, items) {
  const row = () => `<div class="item">${items.map(input).join('')}<button type="button" class="btn-danger item-remove" data-rm>${ic('trash', 'ic-sm')} Hapus</button></div>`;
  dlg.innerHTML = `<form>
    <div class="dlg-head">
      <h1>${title}</h1>
      <button type="button" class="dlg-close" id="x" aria-label="Tutup">${ic('x', 'ic-sm')}</button>
    </div>
    ${fields.map(input).join('')}
    ${items ? `<div class="item-list" id="items">${row()}</div><button type="button" class="btn-soft btn-sm" id="add">${ic('plus', 'ic-sm')} Tambah jenis</button>` : ''}
    <p role="alert"></p>
    <div class="dlg-actions">
      <button type="button" id="cancel">Batal</button>
      <button class="primary">${ic('check', 'ic-sm')} Simpan</button>
    </div>
  </form>`;
  $('#x').onclick = () => dlg.close();
  $('#cancel').onclick = () => dlg.close();
  if (items) {
    const syncRemove = () => {
      const list = dlg.querySelectorAll('.item');
      list.forEach(el => { el.querySelector('[data-rm]').style.display = list.length > 1 ? 'inline-flex' : 'none'; });
    };
    syncRemove();
    $('#add').onclick = () => { $('#items').insertAdjacentHTML('beforeend', row()); syncRemove(); };
    $('#items').onclick = e => {
      const rm = e.target.closest('[data-rm]');
      if (rm && dlg.querySelectorAll('.item').length > 1) { rm.closest('.item').remove(); syncRemove(); }
    };
  }
  dlg.querySelector('form').onsubmit = async e => {
    e.preventDefault(); const b = e.submitter; b.disabled = true;
    const val = el => Object.fromEntries([...el.querySelectorAll('[name]')].map(i => [i.name.replace('?', ''), i.value === '' ? null : i.value]));
    const d = val(e.target); if (items) { items.forEach(f => delete d[f[0]]); d.items = [...dlg.querySelectorAll('.item')].map(val); }
    try { await submit(d); dlg.close(); toast('Berhasil disimpan'); route(); }
    catch (err) { dlg.querySelector('[role=alert]').textContent = err.message; b.disabled = false; }
  };
  dlg.showModal();
}
const rpc = (fn, args) => run(sb.rpc(fn, args));

const actionClass = label => {
  const l = label.toLowerCase();
  if (l.includes('tolak') || l.includes('batal')) return 'btn-danger btn-sm';
  if (l.includes('setujui') || l.includes('lunas') || l.includes('timbang') || l.includes('dijemput')) return 'primary btn-sm';
  return 'btn-soft btn-sm';
};

const isMoneyCol = l => ['Nilai', 'Nominal', 'Total', 'Harga/kg', 'Omzet'].includes(l);
const isCodeCol = l => l === 'Kode';
const isStatusCol = l => l === 'Status' || l === 'Bayar';

// cols: [judul, fn]; acts: [label, syarat, handler]
function table(rows, cols, acts = [], optsTbl = {}) {
  if (!rows.length) {
    return `<div class="table-card"><div class="empty-state">
      <div class="empty-icon">${ic('inbox', 'ic-lg')}</div>
      <h3>Belum ada catatan</h3>
      <p>Daftar ini akan terisi otomatis setelah data pertama dibuat.</p>
    </div></div>`;
  }
  const searchable = optsTbl.search !== false && rows.length > 3;
  const tid = 'tbl_' + Math.random().toString(36).slice(2, 8);
  const body = rows.map(r => {
    const searchBlob = cols.map(([, f]) => String(f(r) ?? '')).join(' ').toLowerCase();
    return `<tr data-s="${esc(searchBlob)}">${cols.map(([l, f]) => {
      const val = f(r);
      const cls = isMoneyCol(l) ? ' class="num"' : '';
      let inner = esc(val);
      if (isStatusCol(l)) inner = `<span class="s s-${esc(val)}">${esc(String(val ?? '-').replace(/_/g, ' '))}</span>`;
      else if (isCodeCol(l)) inner = `<span class="mono-code">${esc(val)}</span>`;
      else inner = `<span>${esc(val)}</span>`;
      return `<td data-l="${l}"${cls}>${inner}</td>`;
    }).join('')}${acts.length ? `<td data-l="Aksi"><span class="row-acts">${acts.filter(a => !a[1] || a[1](r)).map(([l, , h]) => `<button type="button" class="${actionClass(l)}" data-i="${H.push(() => h(r)) - 1}">${l}</button>`).join('')}</span></td>` : ''}</tr>`;
  }).join('');
  return `<div class="table-card" id="${tid}">
    ${searchable ? `<div class="table-toolbar">
      <div class="table-search">${ic('search', 'ic-sm')}<input type="search" placeholder="Cari data…" data-filter="${tid}"></div>
      <span class="table-count" data-count="${tid}">${rows.length} data</span>
    </div>` : ''}
    <div class="scroll"><table><thead><tr>${cols.map(([c]) => `<th${isMoneyCol(c) ? ' class="num"' : ''}>${c}</th>`).join('')}${acts.length ? '<th>Aksi</th>' : ''}</tr></thead><tbody>${body}</tbody></table></div>
  </div>`;
}

function btnIcon(label) {
  const l = label.toLowerCase();
  if (l.includes('unduh') || l.includes('csv')) return 'download';
  if (l.includes('cetak') || l.includes('pdf')) return 'printer';
  if (l.includes('filter')) return 'calendar';
  if (l.includes('ajukan') || l.includes('minta') || l.includes('tambah') || l.includes('buat') || l.includes('catat') || l.includes('tarik')) return 'plus';
  return '';
}

function view(title, buttons, html, meta = {}) {
  const bs = buttons.filter(Boolean);
  const headHtml = `<div class="page-head">
    <div class="page-title-group">
      ${meta.eyebrow ? `<span class="eyebrow">${esc(meta.eyebrow)}</span>` : ''}
      <h1>${title}</h1>
      ${meta.subtitle ? `<p class="page-subtitle">${meta.subtitle}</p>` : ''}
    </div>
    <div class="bar">${bs.map((b, i) => {
      const ico = btnIcon(b[0]);
      const cls = i === 0 && !b[2] ? 'primary' : b[2] || '';
      return `<button type="button" class="${cls}" data-b="${i}">${ico ? ic(ico, 'ic-sm') : ''}<span>${b[0]}</span></button>`;
    }).join('')}</div>
  </div>`;
  const main = $('main');
  main.className = 'view-enter';
  main.innerHTML = `${headHtml}${html}`;
  main.onclick = async e => {
    const btnB = e.target.closest('[data-b]');
    const btnI = e.target.closest('[data-i]');
    const btnCopy = e.target.closest('[data-copy]');
    const btnNav = e.target.closest('[data-go]');
    try {
      if (btnCopy) {
        await navigator.clipboard?.writeText(btnCopy.dataset.copy);
        toast('Nomor rekening disalin');
        return;
      }
      if (btnNav) { location.hash = btnNav.dataset.go; return; }
      if (btnB) await bs[btnB.dataset.b][1]();
      if (btnI) await H[btnI.dataset.i]();
    } catch (err) { toast(err.message, 'x'); }
  };
  main.oninput = e => {
    const tid = e.target.dataset?.filter;
    if (!tid) return;
    const q = e.target.value.trim().toLowerCase();
    let vis = 0;
    document.querySelectorAll(`#${tid} tbody tr`).forEach(tr => {
      const match = !q || tr.dataset.s.includes(q);
      tr.style.display = match ? '' : 'none';
      if (match) vis++;
    });
    const cnt = document.querySelector(`[data-count="${tid}"]`);
    if (cnt) cnt.textContent = `${vis} data`;
  };
}

const act = async (msg, fn, args) => { if (confirm(msg)) { await rpc(fn, args); toast('Berhasil diperbarui'); route(); } };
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

const renderSkeleton = () => `<div class="skeleton-grid">
  <div class="skel skel-hero"></div>
  <div class="skel-row"><div class="skel skel-card"></div><div class="skel skel-card"></div><div class="skel skel-card"></div></div>
  <div class="skel skel-table"></div>
</div>`;

const pages = {
  async dashboard() {
    const [s, w, j] = await Promise.all([
      all('setoran', '*,nasabah(users(name)),detail_setoran(berat_kg,jenis_sampah(kategori_sampah(nama_kategori)))'),
      all('wallets', '*,nasabah(nomor_rekening)'),
      staff() ? all('transaksi_pengepul') : []
    ]);
    const inRange = d => (!range.dari || d.slice(0, 10) >= range.dari) && (!range.sampai || d.slice(0, 10) <= range.sampai);
    const done = s.filter(x => x.status === 'selesai' && inRange(x.tgl_setoran));
    const menunggu = s.filter(x => x.status === 'menunggu').length;
    const totalKg = done.reduce((a, b) => a + +b.total_berat_kg, 0);
    const totalSaldo = w.reduce((a, b) => a + +b.saldo_rp, 0);
    const kat = {};
    done.forEach(x => x.detail_setoran.forEach(d => {
      const k = d.jenis_sampah.kategori_sampah.nama_kategori;
      kat[k] = (kat[k] || 0) + +d.berat_kg;
    }));
    const katEntries = Object.entries(kat).sort((a, b) => b[1] - a[1]);
    const maxKat = katEntries.length ? Math.max(...katEntries.map(x => x[1])) : 1;
    const totalKat = katEntries.reduce((a, b) => a + b[1], 0) || 1;

    const omzet = {};
    j.filter(x => inRange(x.tgl_transaksi)).forEach(x => {
      const m = x.tgl_transaksi.slice(0, 7);
      omzet[m] = (omzet[m] || 0) + +x.total_penjualan_rp;
    });
    const omzetEntries = Object.entries(omzet).sort((a, b) => a[0].localeCompare(b[0]));
    const totalOmzet = omzetEntries.reduce((a, b) => a + b[1], 0);
    const maxOmzet = omzetEntries.length ? Math.max(...omzetEntries.map(x => x[1])) : 1;

    const csv = () => {
      const q = v => `"${String(v).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
      const rows = [['Kode', 'Tanggal', 'Nasabah', 'Kg', 'Rp'], ...done.map(x => [x.kode_setoran, tgl(x.tgl_setoran), x.nasabah?.users?.name, x.total_berat_kg, x.total_rp]), [], ['Total saldo nasabah', totalSaldo], ...Object.entries(omzet).map(([m, v]) => ['Omzet ' + m, v])];
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.map(q).join(';')).join('\n')])); a.download = 'laporan.csv'; a.click();
    };

    const rangeText = range.dari || range.sampai
      ? `Rentang: ${range.dari || 'awal'} s.d. ${range.sampai || 'sekarang'}`
      : tglHariIni();

    const katPanel = katEntries.length
      ? `<section class="panel">
          <div class="panel-head"><h2>Sebaran Kategori Sampah</h2><span>${totalKg.toLocaleString('id-ID')} kg</span></div>
          <div class="cat-list">
            ${katEntries.map(([k, v], idx) => {
              const color = CAT_COLORS[idx % CAT_COLORS.length];
              const pct = Math.round((v / totalKat) * 100);
              return `<div>
                <div class="cat-item-top">
                  <span class="cat-name"><span class="cat-dot" style="background:${color}"></span>${esc(k)}</span>
                  <span class="cat-val">${v.toFixed(2)} kg · ${pct}%</span>
                </div>
                <div class="cat-track"><div class="cat-fill" style="width:${Math.max(4, Math.round((v / maxKat) * 100))}%;background:${color}"></div></div>
              </div>`;
            }).join('')}
          </div>
        </section>`
      : `<section class="panel">
          <div class="panel-head"><h2>Sebaran Kategori Sampah</h2><span>0 kg</span></div>
          <div class="empty-state" style="padding:1.5rem 0.5rem">
            <div class="empty-icon">${ic('scale')}</div>
            <p>Belum ada setoran selesai pada rentang tanggal ini.</p>
          </div>
        </section>`;

    const omzetPanel = staff()
      ? `<section class="panel">
          <div class="panel-head"><h2>Omzet Penjualan Bulanan</h2><span>${rp(totalOmzet)}</span></div>
          ${omzetEntries.length ? `
            <div class="chart-wrap"><div class="bar-chart">
              ${omzetEntries.slice(-8).map(([m, v]) => `
                <div class="bar-col" title="${esc(m)}: ${rp(v)}">
                  <span class="bar-val">${rpShort(v)}</span>
                  <div class="bar-fill" style="height:${Math.max(8, Math.round((v / maxOmzet) * 100))}%"></div>
                  <span class="bar-lbl">${esc(m.slice(2))}</span>
                </div>`).join('')}
            </div></div>
            ${table(omzetEntries.slice().reverse(), [['Bulan', r => r[0]], ['Omzet', r => rp(r[1])]], [], { search: false })}
          ` : `<div class="empty-state" style="padding:1.5rem 0.5rem"><div class="empty-icon">${ic('penjualan')}</div><p>Belum ada transaksi penjualan ke pengepul.</p></div>`}
        </section>`
      : '';

    const passbookHtml = is('pengepul')
      ? `<section class="callout-card">
          <div><h2>Ringkasan Akun Pengepul</h2><p>Buka menu Penjualan untuk memantau riwayat dan status pembayaran pembelian sampah.</p></div>
          <button type="button" class="primary" data-go="#penjualan">Buka Penjualan ${ic('arrowRight', 'ic-sm')}</button>
        </section>`
      : `<section class="passbook">
          <div class="passbook-top">
            <span class="passbook-label">${ic('wallet', 'ic-sm')} ${is('nasabah') ? 'Saldo Tabungan Anda' : 'Total Saldo Nasabah'}</span>
            ${is('nasabah') && w[0]?.nasabah?.nomor_rekening ? `<button type="button" class="acct-chip" data-copy="${esc(w[0].nasabah.nomor_rekening)}" title="Salin nomor rekening">${esc(w[0].nasabah.nomor_rekening)} ${ic('copy', 'ic-sm')}</button>` : ''}
          </div>
          <p class="saldo">${rp(totalSaldo)}</p>
          <div class="passbook-foot">
            <span class="passbook-meta">${is('nasabah') ? 'Siap ditarik atau ditabung terus untuk dampak lebih besar' : `${w.length} rekening nasabah aktif tercatat`}</span>
            ${is('nasabah') ? `<div class="quick-actions">
              <button type="button" class="quick-btn quick-btn-gold" data-go="#setoran">${ic('plus', 'ic-sm')} Setor Sampah</button>
              <button type="button" class="quick-btn" data-go="#pickup">${ic('pickup', 'ic-sm')} Minta Jemput</button>
              <button type="button" class="quick-btn" data-go="#wallet">Tarik Saldo</button>
            </div>` : `<div class="quick-actions">
              <button type="button" class="quick-btn quick-btn-gold" data-go="#setoran">Kelola Setoran</button>
              <button type="button" class="quick-btn" data-go="#pickup">Jadwal Jemput</button>
            </div>`}
          </div>
        </section>
        <div class="kpi-grid">
          <div class="kpi-card">
            <div class="kpi-icon green">${ic('check')}</div>
            <div><div class="kpi-label">Setoran Selesai</div><div class="kpi-value">${done.length}</div><div class="kpi-note">Tercatat & ditimbang</div></div>
          </div>
          <div class="kpi-card">
            <div class="kpi-icon sky">${ic('scale')}</div>
            <div><div class="kpi-label">Total Berat</div><div class="kpi-value">${totalKg.toLocaleString('id-ID')} <span style="font-size:1rem;font-family:var(--font-sans);color:var(--mute)">kg</span></div><div class="kpi-note">Sampah berhasil terpilah</div></div>
          </div>
          <div class="kpi-card">
            <div class="kpi-icon ${menunggu > 0 ? 'amber' : 'green'}">${ic('clock')}</div>
            <div><div class="kpi-label">Menunggu Proses</div><div class="kpi-value">${menunggu}</div><div class="kpi-note">Perlu verifikasi petugas</div></div>
          </div>
          ${staff() ? `<div class="kpi-card">
            <div class="kpi-icon amber">${ic('penjualan')}</div>
            <div><div class="kpi-label">Total Omzet</div><div class="kpi-value" style="font-size:1.35rem">${rp(totalOmzet)}</div><div class="kpi-note">${omzetEntries.length} bulan aktif</div></div>
          </div>` : ''}
        </div>
        <div class="analytics-grid ${staff() ? 'two-col' : ''}">
          ${katPanel}
          ${omzetPanel}
        </div>
        ${s.length ? `<div><h2 style="margin-top:0.5rem">Aktivitas Setoran Terbaru</h2>${table(s.slice(0, 5), [
          ['Kode', x => x.kode_setoran],
          ['Tanggal', x => tgl(x.tgl_setoran)],
          ['Nasabah', x => x.nasabah?.users?.name],
          ['Nilai', x => rp(x.total_rp)],
          ['Status', x => x.status],
        ], [], { search: false })}</div>` : ''}`;

    view(`Halo, ${esc(me.name)}`, [
      ['Filter tanggal', () => form('Rentang Tanggal', [['dari?', 'Dari', 'date', range.dari], ['sampai?', 'Sampai', 'date', range.sampai]], async d => { if (d.dari && d.sampai && d.dari > d.sampai) throw Error('Tanggal awal melewati akhir'); range = d; })],
      is('admin') && ['Unduh CSV', csv, 'btn-soft'],
      is('admin') && ['Cetak / PDF', () => print(), 'btn-soft']
    ], `<div class="dash-grid">${passbookHtml}</div>`, {
      eyebrow: `Peran: ${me.role}`,
      subtitle: rangeText
    });
  },
  async setoran() {
    const r = await all('setoran', '*,nasabah(users(name)),riwayat_setoran(catatan_petugas),detail_setoran(berat_kg,subtotal_rp,jenis_sampah(nama_jenis))');
    const nm = Object.fromEntries((await all('jenis_sampah')).map(j => [j.id, j.nama_jenis]));
    view('Setoran Sampah', [is('nasabah') && ['Ajukan setoran', async () => form('Ajukan setoran', [], d => rpc('ajukan_setoran', d), [['jenis_id', 'Jenis', await jenis()], ['berat', 'Estimasi kg', 'number']])]],
      table(r, [['Kode', x => x.kode_setoran], ['Tanggal', x => tgl(x.tgl_setoran)], ['Nasabah', x => x.nasabah?.users?.name], ['Rincian', x => x.detail_setoran.map(d => `${d.jenis_sampah.nama_jenis} ${d.berat_kg} kg`).join(', ') || (x.estimasi || []).map(e => `${nm[e.jenis_id]} ${e.berat} kg (estimasi)`).join(', ') || x.riwayat_setoran.map(h => h.catatan_petugas).filter(Boolean).join('; ')], ['Nilai', x => rp(x.total_rp)], ['Status', x => x.status]], [
        ['Timbang', x => is('petugas') && x.status === 'menunggu', async x => form('Timbang ' + x.kode_setoran, [['gudang', 'Gudang', await gudang()]], d => rpc('timbang_setoran', { sid: x.id, gid: d.gudang, items: d.items }), [['jenis_id', 'Jenis', await jenis()], ['berat', 'Berat kg', 'number']])],
        [is('nasabah') ? 'Batalkan' : 'Tolak', x => x.status === 'menunggu' && !(is('nasabah') && x.pickup_id), x => alasan('batal_setoran', 'sid', x)]]),
      { eyebrow: 'Transaksi', subtitle: 'Pantau pengajuan, penimbangan, dan nilai setoran sampah Anda.' });
  },
  async pickup() {
    const r = await all('pickup', '*,nasabah(users(name)),detail_pickup(estimasi_berat_kg,jenis_sampah(nama_jenis)),penjadwalan_pickup(jam_jemput_mulai,jam_jemput_selesai,nama_petugas)');
    view('Jemput Sampah', [is('nasabah') && ['Minta jemput', async () => form('Minta jemput (min. 5 kg)', [['alamat', 'Alamat'], ['tanggal', 'Tanggal', 'date']], d => rpc('ajukan_pickup', d), [['jenis_id', 'Jenis', await jenis()], ['berat', 'Estimasi kg', 'number']])]],
      table(r, [['Kode', x => x.kode_pickup], ['Nasabah', x => x.nasabah?.users?.name], ['Alamat', x => x.alamat_jemput], ['Tanggal', x => tgl(x.tgl_penjemputan)], ['Isi', x => x.detail_pickup.map(d => `${d.jenis_sampah.nama_jenis} ${d.estimasi_berat_kg} kg`).join(', ')], ['Jadwal', x => x.penjadwalan_pickup.map(p => `${p.nama_petugas} ${p.jam_jemput_mulai.slice(0, 5)} sampai ${p.jam_jemput_selesai.slice(0, 5)}`).join() || '-'], ['Status', x => x.status_pickup]], [
        ['Jadwalkan', x => staff() && x.status_pickup === 'menunggu', async x => form('Jadwalkan', [['petugas', 'Petugas', await opts('petugas', p => p.users.name, q => q, 'id,users(name)')], ['mulai', 'Mulai', 'time'], ['selesai', 'Selesai', 'time']], d => rpc('plot_pickup', { pid: x.id, ...d }))],
        ['Sudah dijemput', x => is('petugas') && x.status_pickup === 'terjadwal', x => act('Tandai dijemput?', 'eksekusi_pickup', { pid: x.id })],
        [is('nasabah') ? 'Batalkan' : 'Tolak', x => ['menunggu', 'terjadwal'].includes(x.status_pickup), x => alasan('batal_pickup', 'pid', x)]]),
      { eyebrow: 'Layanan', subtitle: 'Penjemputan langsung ke rumah untuk setoran minimal 5 kg.' });
  },
  async wallet() {
    const [w, m, p] = await Promise.all([all('wallets', '*,nasabah(nomor_rekening,users(name))'), all('mutasi_wallets', '*,wallets(nasabah(users(name)))'), all('penarikan_saldo', '*,nasabah(users(name))')]);
    view('Saldo & Penarikan', [is('nasabah') && ['Tarik saldo', () => form('Tarik saldo', [['nominal', 'Nominal (Rp)', 'number']], d => rpc('ajukan_penarikan', d))]],
      `${is('nasabah') ? `<div class="wallet-banner"><div><span class="label">Saldo Tersedia</span><p class="saldo">${rp(w[0]?.saldo_rp)}</p></div>${w[0]?.nasabah?.nomor_rekening ? `<button type="button" class="acct-chip" data-copy="${esc(w[0].nasabah.nomor_rekening)}">${esc(w[0].nasabah.nomor_rekening)} ${ic('copy', 'ic-sm')}</button>` : ''}</div>` : ''}
      <h2>Riwayat Penarikan</h2>${table(p, [['Nasabah', x => x.nasabah?.users?.name], ['Diajukan', x => tgl(x.waktu_pengajuan)], ['Nominal', x => rp(x.nominal_tarik)], ['Status', x => x.status], ['Alasan', x => x.alasan_penolakan]], [
        ['Setujui', x => staff() && x.status === 'pending', x => act(`Setujui ${rp(x.nominal_tarik)}?`, 'verifikasi_penarikan', { pid: x.id, setuju: true, alasan: '' })],
        ['Tolak', x => staff() && x.status === 'pending', x => form('Tolak penarikan', [['alasan', 'Alasan']], d => rpc('verifikasi_penarikan', { pid: x.id, setuju: false, ...d }))]])}
      <h2>Mutasi Saldo</h2><div id="mutasi"></div>`,
      { eyebrow: 'Keuangan', subtitle: 'Riwayat keluar-masuk tabungan dan pengajuan penarikan saldo.' });
    $('#mutasi').innerHTML = table(m, [['Nasabah', x => x.wallets?.nasabah?.users?.name], ['Tanggal', x => tgl(x.timestamp)], ['Jenis', x => x.jenis_mutasi], ['Nominal', x => rp(x.nominal)], ['Ket.', x => x.keterangan]],
      [['Koreksi', x => is('admin') && !x.mutasi_asal_id && !m.some(y => y.mutasi_asal_id === x.id), x => form('Transaksi pembalik', [['alasan', 'Alasan']], d => rpc('koreksi_mutasi', { mid: x.id, ...d }))]]);
  },
  async master() {
    const [j, k] = await Promise.all([all('jenis_sampah', '*,kategori_sampah(nama_kategori),harga_sampah(harga_per_kg,tgl_mulai_berlaku,tgl_selesai_berlaku)'), all('kategori_sampah')]);
    const now = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });
    const save = (t, d, id) => run(id ? sb.from(t).update(d).eq('id', id) : sb.from(t).insert(d));
    const fj = (x = {}) => form('Jenis sampah', [['kategori_id', 'Kategori', k.map(c => [c.id, c.nama_kategori]), x.kategori_id], ['nama_jenis', 'Nama', 'text', x.nama_jenis], ['kode_jenis', 'Kode', 'text', x.kode_jenis], ['status', 'Status', [['aktif', 'aktif'], ['nonaktif', 'nonaktif']], x.status]], d => save('jenis_sampah', d, x.id));
    view('Harga Sampah', [is('admin') && ['Tambah kategori', () => form('Kategori', [['nama_kategori', 'Nama'], ['deskripsi?', 'Deskripsi']], d => save('kategori_sampah', d))], is('admin') && ['Tambah jenis', () => fj(), 'btn-soft']],
      table(j.filter(x => is('admin') || x.status === 'aktif'), [['Kategori', x => x.kategori_sampah.nama_kategori], ['Jenis', x => x.nama_jenis], ['Harga/kg', x => { const h = x.harga_sampah.find(h => h.tgl_mulai_berlaku <= now && (!h.tgl_selesai_berlaku || h.tgl_selesai_berlaku >= now)); return h ? rp(h.harga_per_kg) : 'tarif belum tersedia'; }], ['Status', x => x.status]],
        is('admin') ? [['Ubah', null, fj], ['Atur tarif', null, x => form('Tarif ' + esc(x.nama_jenis), [['harga', 'Harga per kg', 'number'], ['mulai', 'Berlaku mulai', 'date', now], ['selesai?', 'Sampai (opsional)', 'date']], d => setTarif(x.id, d))]] : []),
      { eyebrow: 'Katalog', subtitle: 'Daftar harga beli per kilogram berdasarkan kategori dan jenis sampah.' });
  },
  async stok() {
    const [r, g] = await Promise.all([all('inventaris_gudang', '*,gudang(nama_gudang,kapasitas_kg),jenis_sampah(nama_jenis)'), all('gudang')]);
    const isi = id => r.filter(x => x.gudang_id === id).reduce((a, b) => a + +b.stok_tersedia_kg, 0);
    const fg = (x = {}) => form('Gudang', [['nama_gudang', 'Nama', 'text', x.nama_gudang], ['lokasi_gudang', 'Lokasi', 'text', x.lokasi_gudang], ['kapasitas_kg', 'Kapasitas kg', 'number', x.kapasitas_kg]], d => run(x.id ? sb.from('gudang').update(d).eq('id', x.id) : sb.from('gudang').insert(d)));
    view('Gudang & Stok', [['Tambah gudang', () => fg()], ['Sesuaikan stok', async () => form('Sesuaikan stok', [['gudang', 'Gudang', await gudang()], ['jenis', 'Jenis', await jenis()], ['selisih', 'Selisih kg (+/-)', 'number'], ['alasan', 'Alasan']], async d => { const m = await rpc('sesuaikan_stok', { gid: d.gudang, jid: d.jenis, selisih: d.selisih, alasan: d.alasan }); if (m) setTimeout(toast, 0, m); }), 'btn-soft']],
      table(g, [['Gudang', x => x.nama_gudang], ['Lokasi', x => x.lokasi_gudang], ['Terisi', x => `${isi(x.id)} / ${x.kapasitas_kg} kg${isi(x.id) > x.kapasitas_kg ? ' (melebihi kapasitas)' : ''}`]], [['Ubah', null, fg]]) + '<h2>Rincian Stok</h2>' +
      table(r, [['Gudang', x => x.gudang.nama_gudang], ['Jenis', x => x.jenis_sampah.nama_jenis], ['Stok kg', x => x.stok_tersedia_kg], ['Diperbarui', x => tgl(x.tgl_update_terakhir)]]),
      { eyebrow: 'Inventaris', subtitle: 'Pantau kapasitas gudang dan ketersediaan stok per jenis sampah.' });
  },
  async penjualan() {
    const r = await all('transaksi_pengepul', '*,pengepul(nama_perusahaan),detail_trans_pengepul(berat_dijual_kg,harga_grosir_per_kg,jenis_sampah(nama_jenis))');
    view('Penjualan', [staff() && ['Catat penjualan', async () => form('Penjualan', [['pengepul', 'Pengepul', await opts('pengepul', p => p.nama_perusahaan)], ['gudang', 'Gudang', await gudang()], ['bayar', 'Pembayaran', [['belum_dibayar', 'Belum dibayar'], ['lunas', 'Lunas']]]], d => rpc('jual', { pengepul: d.pengepul, gid: d.gudang, bayar: d.bayar, items: d.items }), [['jenis_id', 'Jenis', await jenis()], ['berat', 'Berat kg', 'number'], ['harga', 'Harga/kg', 'number']])]],
      table(r, [['Kode', x => x.kode_transaksi], ['Tanggal', x => tgl(x.tgl_transaksi)], ['Pengepul', x => x.pengepul?.nama_perusahaan], ['Rincian', x => x.detail_trans_pengepul.map(d => `${d.jenis_sampah.nama_jenis} ${d.berat_dijual_kg} kg × ${rp(d.harga_grosir_per_kg)}`).join(', ')], ['Total', x => rp(x.total_penjualan_rp)], ['Bayar', x => x.status_pembayaran]],
        [['Tandai lunas', x => staff() && x.status_pembayaran !== 'lunas', x => act('Tandai lunas?', 'tandai_lunas', { tid: x.id })]]),
      { eyebrow: 'Distribusi', subtitle: 'Transaksi penjualan sampah terpilah ke mitra pengepul.' });
  },
  async aduan() {
    const r = await all('pengaduan', '*,nasabah(users(name))');
    view('Pengaduan', [is('nasabah') && ['Buat aduan', () => form('Aduan', [['subjek', 'Subjek'], ['isi', 'Keluhan']], d => rpc('ajukan_pengaduan', d))]],
      table(r, [['Nasabah', x => x.nasabah?.users?.name], ['Subjek', x => x.subjek], ['Keluhan', x => x.isi_keluhan], ['Tanggapan', x => x.tanggapan_admin], ['Status', x => x.status_aduan]],
        [['Tanggapi', () => is('admin'), x => form('Tanggapi', [['tanggapan', 'Tanggapan'], ['status_baru', 'Status', [['ditanggapi', 'ditanggapi'], ['selesai', 'selesai']]]], d => rpc('tanggapi_pengaduan', { aid: x.id, ...d }))]]),
      { eyebrow: 'Bantuan', subtitle: 'Sampaikan kendala layanan atau pantau tanggapan tim admin.' });
  },
  async notifikasi() {
    view('Notifikasi', [], table(await all('notifikasi'), [['Judul', x => x.judul], ['Pesan', x => x.pesan], ['Tanggal', x => tgl(x.timestamp)], ['Status', x => x.status_baca ? 'dibaca' : 'baru']],
      [['Tandai dibaca', x => !x.status_baca, async x => { await run(sb.from('notifikasi').update({ status_baca: true }).eq('id', x.id)); route(); }]]),
      { eyebrow: 'Pesan', subtitle: 'Pembaruan terbaru terkait setoran, penjemputan, dan saldo.' });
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
    view('Pengguna', ['admin', 'nasabah', 'petugas', 'pengepul'].map((v, i) => ['Tambah ' + v, () => buat(v), i === 0 ? 'primary' : 'btn-soft']),
      table(u, [['Nama', x => x.name], ['Email', x => x.email], ['Peran', x => x.role], ['Status', x => x.status]], [['Atur', null, atur]]),
      { eyebrow: 'Administrasi', subtitle: 'Kelola akun admin, nasabah, petugas, dan mitra pengepul.' });
  },
  async audit() {
    view('Audit Log', [], table(await all('audit_logs', '*,users(name)'), [['Waktu', x => new Date(x.waktu).toLocaleString('id-ID')], ['Pengguna', x => x.users?.name], ['Aksi', x => x.aksi], ['Modul', x => x.modul], ['Data lama', x => x.data_lama && JSON.stringify(x.data_lama)], ['Data baru', x => JSON.stringify(x.data_baru)], ['IP', x => x.ip_address]]),
      { eyebrow: 'Keamanan', subtitle: 'Rekam jejak seluruh perubahan data pada sistem EcoCycle.' });
  },
  async profil() {
    const p = is('admin') ? {} : (await run(sb.from(me.role).select('*').eq('user_id', me.id)))[0] || {};
    const extra = [
      ['Peran', me.role],
      ...(p.nomor_rekening ? [['Nomor Rekening', p.nomor_rekening]] : []),
      ...(p.no_hp ? [['No. HP', p.no_hp]] : []),
      ...(p.alamat ? [['Alamat', p.alamat]] : []),
      ...(p.nip ? [['NIP', p.nip]] : []),
      ...(p.nomor_telepon ? [['Telepon', p.nomor_telepon]] : []),
      ...(p.area_tugas ? [['Area Tugas', p.area_tugas]] : []),
      ...(p.nama_perusahaan ? [['Perusahaan', p.nama_perusahaan]] : []),
      ...(p.alamat_kantor ? [['Alamat Kantor', p.alamat_kantor]] : []),
      ...(p.kontak_person ? [['Kontak Person', p.kontak_person]] : []),
    ];
    view('Profil Saya', [['Ubah profil', () => form('Profil', [['name', 'Nama', 'text', me.name], ...profil(me.role, p)], async d => { await rpc('ubah_profil', { d }); me.name = d.name; })]],
      `<div class="profile-card">
        <div class="profile-cover"></div>
        <div class="profile-body">
          <div class="profile-avatar-row">
            <div class="profile-avatar">${esc(initials(me.name))}</div>
            <span class="s s-aktif">${esc(me.status || 'aktif')}</span>
          </div>
          <div class="profile-name">${esc(me.name)}</div>
          <div class="profile-email">${esc(me.email)}</div>
          <div class="info-grid">
            ${extra.map(([k, v]) => `<div class="info-tile"><small>${esc(k)}</small><strong>${esc(v)}</strong></div>`).join('')}
          </div>
        </div>
      </div>`,
      { eyebrow: 'Akun', subtitle: 'Informasi identitas dan data kontak akun EcoCycle Anda.' });
  },
};

const menu = {
  dashboard: ['Beranda', 'admin nasabah petugas pengepul'],
  setoran: ['Setoran', 'admin nasabah petugas'],
  pickup: ['Jemput', 'admin nasabah petugas'],
  wallet: ['Saldo', 'admin nasabah petugas'],
  master: ['Harga', 'admin nasabah petugas'],
  stok: ['Gudang', 'admin petugas'],
  penjualan: ['Penjualan', 'admin petugas pengepul'],
  aduan: ['Aduan', 'admin nasabah'],
  notifikasi: ['Notifikasi', 'admin nasabah petugas pengepul'],
  users: ['Pengguna', 'admin'],
  audit: ['Audit', 'admin'],
  profil: ['Profil', 'admin nasabah petugas pengepul']
};

async function route() {
  if (!me) return;
  let p = location.hash.slice(1); if (!menu[p]?.[1].includes(me.role)) p = 'dashboard';
  const navItems = Object.entries(menu).filter(([, v]) => v[1].includes(me.role));
  app.innerHTML = `<div class="shell">
    <nav aria-label="Menu utama">
      <div class="brand-wrap">
        <div class="brand-badge">${ic('leaf')}</div>
        <div class="brand-text">
          <span class="brand-name">EcoCycle</span>
          <span class="brand-sub">Bank Sampah</span>
        </div>
      </div>
      <span class="nav-section-label">Menu</span>
      ${navItems.map(([k, v], i) => `<a href="#${k}" class="${i > 3 && k !== p ? 'lain' : ''}" ${k === p ? 'aria-current="page"' : ''}>${ic(k)}<span>${v[0]}</span></a>`).join('')}
      <button type="button" id="menu" aria-expanded="false">${ic('menu')}<span>Lainnya</span></button>
      <div class="user-chip">
        <div class="user-avatar">${esc(initials(me.name))}</div>
        <div class="user-meta"><strong>${esc(me.name)}</strong><span>${esc(me.role)}</span></div>
      </div>
      <button type="button" id="out" class="lain">${ic('logout')}<span>Keluar</span></button>
    </nav>
    <main>${renderSkeleton()}</main>
  </div>`;
  H = [];
  $('#menu').onclick = e => e.currentTarget.setAttribute('aria-expanded', $('nav').classList.toggle('open'));
  $('#out').onclick = () => sb.auth.signOut();
  try { await pages[p](); } catch (e) { $('main').innerHTML = `<div class="panel"><p role="alert">Gagal memuat: ${esc(e.message)}</p><button type="button" class="primary" style="margin-top:1rem" onclick="location.reload()">Coba lagi</button></div>`; }
}

function auth(mode = 'masuk') {
  const f = {
    masuk: [['email', 'Email', 'email'], ['password', 'Password', 'password']],
    daftar: [['name', 'Nama lengkap'], ['email', 'Email', 'email'], ['password', 'Password (min. 8 karakter)', 'password'], ['no_hp', 'No. HP', 'tel'], ['alamat', 'Alamat rumah']],
    lupa: [['email', 'Email terdaftar', 'email']],
    baru: [['password', 'Password baru (min. 8 karakter)', 'password']]
  };
  const title = { masuk: 'Masuk', daftar: 'Daftar nasabah', lupa: 'Kirim tautan reset', baru: 'Simpan password' };
  const subtitle = {
    masuk: 'Masuk untuk memantau saldo, setoran, dan jadwal penjemputan Anda.',
    daftar: 'Buat akun nasabah baru dalam kurang dari satu menit.',
    lupa: 'Kami akan mengirimkan tautan pemulihan ke email Anda.',
    baru: 'Atur kata sandi baru untuk mengamankan akun Anda.'
  };
  app.innerHTML = `<main class="auth-page">
    <div class="auth-shell">
      <section class="auth-visual">
        <div class="auth-brand">
          <div class="auth-brand-icon">${ic('leaf')}</div>
          <span>EcoCycle</span>
        </div>
        <div class="auth-copy">
          <h1>Ubah sampah terpilah jadi <em>tabungan nyata.</em></h1>
          <p>Catat setoran, jadwalkan penjemputan dari rumah, dan pantau saldo buku tabungan Anda secara transparan dalam satu tempat.</p>
        </div>
        <div class="auth-steps">
          <div class="auth-step"><span class="auth-step-num">01</span><span>Pilah sampah dari rumah & ajukan setoran</span></div>
          <div class="auth-step"><span class="auth-step-num">02</span><span>Ditimbang transparan oleh petugas EcoCycle</span></div>
          <div class="auth-step"><span class="auth-step-num">03</span><span>Saldo langsung masuk ke rekening tabungan</span></div>
        </div>
      </section>
      <section class="auth-card">
        <div class="auth-card-head">
          <h2>${title[mode]}</h2>
          <p>${subtitle[mode]}</p>
        </div>
        <form>
          ${f[mode].map(input).join('')}
          <button class="btn-accent">${title[mode]} ${ic('arrowRight', 'ic-sm')}</button>
          <p role="alert"></p>
        </form>
        ${mode === 'baru' ? '' : `<div class="auth-switch">${['masuk', 'daftar', 'lupa'].filter(m => m !== mode).map(m => `<button type="button" class="auth-link" data-m="${m}">${m === 'lupa' ? 'Lupa password?' : m === 'daftar' ? 'Belum punya akun? Daftar' : 'Sudah punya akun? Masuk'}</button>`).join('')}</div>`}
      </section>
    </div>
  </main>`;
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
  if (error || data.status !== 'aktif') { await sb.auth.signOut(); return toast(error ? error.message : 'Akun nonaktif', 'x'); }
  me = data; route();
}
window.onhashchange = route;
sb.auth.onAuthStateChange((event, session) => {
  if (event === 'PASSWORD_RECOVERY') recovering = true;
  if (event === 'SIGNED_IN' && me?.id === session.user.id) return;
  if (['INITIAL_SESSION', 'SIGNED_IN', 'SIGNED_OUT', 'PASSWORD_RECOVERY'].includes(event)) setTimeout(start, 0, session);
});
