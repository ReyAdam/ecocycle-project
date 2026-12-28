// Data simulasi untuk Mode Testing (3 peran: Nasabah, Pengepul, Admin)
// Data ini hanya berjalan di memori browser dan TIDAK mengubah database Supabase asli.

export const DEMO_ACCOUNTS = {
  nasabah: {
    id: 'demo-nasabah',
    name: 'Siti Rahma',
    email: 'nasabah.demo@ecocycle.id',
    role: 'nasabah',
    status: 'aktif',
    label: 'Nasabah',
    desc: 'Setor, jemput otomatis & saldo',
  },
  pengepul: {
    id: 'demo-pengepul',
    name: 'Budi Santoso',
    email: 'pengepul.demo@ecocycle.id',
    role: 'pengepul',
    status: 'aktif',
    label: 'Pengepul',
    desc: 'Jemput & beli sampah',
  },
  admin: {
    id: 'demo-admin',
    name: 'Rey Adam',
    email: 'admin.demo@ecocycle.id',
    role: 'admin',
    status: 'aktif',
    label: 'Admin',
    desc: 'Kelola seluruh sistem',
  },
};

export function createDemoState() {
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });
  const daysAgo = n => new Date(Date.now() - n * 864e5).toISOString();
  const daysAhead = n => new Date(Date.now() + n * 864e5).toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });

  const kategori = [
    { id: 1, nama_kategori: 'Plastik', deskripsi: 'Botol PET, gelas plastik, HDPE' },
    { id: 2, nama_kategori: 'Kertas', deskripsi: 'Kardus, koran, kertas HVS' },
    { id: 3, nama_kategori: 'Logam', deskripsi: 'Kaleng aluminium, besi ringan' },
    { id: 4, nama_kategori: 'Kaca', deskripsi: 'Botol kaca bersih' },
  ];

  const jenis = [
    { id: 1, kategori_id: 1, nama_jenis: 'Botol Plastik PET', kode_jenis: 'PLS-01', status: 'aktif', harga: 3500 },
    { id: 2, kategori_id: 1, nama_jenis: 'Ember / HDPE', kode_jenis: 'PLS-02', status: 'aktif', harga: 2800 },
    { id: 3, kategori_id: 2, nama_jenis: 'Kardus Bekas', kode_jenis: 'KRT-01', status: 'aktif', harga: 2200 },
    { id: 4, kategori_id: 2, nama_jenis: 'Kertas HVS / Buku', kode_jenis: 'KRT-02', status: 'aktif', harga: 2500 },
    { id: 5, kategori_id: 3, nama_jenis: 'Kaleng Aluminium', kode_jenis: 'LGM-01', status: 'aktif', harga: 14000 },
    { id: 6, kategori_id: 4, nama_jenis: 'Botol Kaca', kode_jenis: 'KCA-01', status: 'aktif', harga: 1200 },
  ].map(j => ({
    ...j,
    kategori_sampah: kategori.find(k => k.id === j.kategori_id),
    harga_sampah: [{ harga_per_kg: j.harga, tgl_mulai_berlaku: '2026-01-01', tgl_selesai_berlaku: null }],
  }));

  const gudang = [
    { id: 1, nama_gudang: 'Gudang Utama Kedaton', lokasi_gudang: 'Jl. Teuku Umar No. 18, Bandar Lampung', kapasitas_kg: 1000 },
    { id: 2, nama_gudang: 'Gudang Rajabasa', lokasi_gudang: 'Jl. ZA Pagar Alam No. 90, Bandar Lampung', kapasitas_kg: 600 },
  ];

  const inventaris = [
    { id: 1, gudang_id: 1, jenis_sampah_id: 1, stok_tersedia_kg: 145, tgl_update_terakhir: daysAgo(1) },
    { id: 2, gudang_id: 1, jenis_sampah_id: 3, stok_tersedia_kg: 210, tgl_update_terakhir: daysAgo(2) },
    { id: 3, gudang_id: 1, jenis_sampah_id: 5, stok_tersedia_kg: 38, tgl_update_terakhir: daysAgo(3) },
    { id: 4, gudang_id: 2, jenis_sampah_id: 2, stok_tersedia_kg: 82, tgl_update_terakhir: daysAgo(1) },
  ].map(i => ({
    ...i,
    gudang: gudang.find(g => g.id === i.gudang_id),
    jenis_sampah: jenis.find(j => j.id === i.jenis_sampah_id),
  }));

  const users = [
    {
      id: 'demo-nasabah', name: 'Siti Rahma', email: 'nasabah.demo@ecocycle.id', role: 'nasabah', status: 'aktif',
      nasabah: { alamat: 'Jl. Kartini No. 12, Bandar Lampung', no_hp: '081234567890', nomor_rekening: 'EC-2026-0042', wallets: { status_wallet: 'active' } },
    },
    {
      id: 'demo-nasabah-2', name: 'Andi Wijaya', email: 'andi.wijaya@example.com', role: 'nasabah', status: 'aktif',
      nasabah: { alamat: 'Jl. Diponegoro No. 45, Bandar Lampung', no_hp: '081298765432', nomor_rekening: 'EC-2026-0043', wallets: { status_wallet: 'active' } },
    },
    {
      id: 'demo-pengepul', name: 'Budi Santoso', email: 'pengepul.demo@ecocycle.id', role: 'pengepul', status: 'aktif',
      pengepul: { nama_perusahaan: 'CV Hijau Lestari', alamat_kantor: 'Jl. Soekarno Hatta No. 77', kontak_person: 'Budi Santoso' },
    },
    {
      id: 'demo-admin', name: 'Rey Adam', email: 'admin.demo@ecocycle.id', role: 'admin', status: 'aktif',
    },
  ];

  const wallets = [
    { id: 1, saldo_rp: 142500, nasabah: { nomor_rekening: 'EC-2026-0042', users: { name: 'Siti Rahma' } } },
    { id: 2, saldo_rp: 87000, nasabah: { nomor_rekening: 'EC-2026-0043', users: { name: 'Andi Wijaya' } } },
  ];

  const setoran = [
    {
      id: 103, kode_setoran: 'STR-2026-103', tgl_setoran: daysAgo(1), status: 'menunggu',
      total_berat_kg: 0, total_rp: 0, pickup_id: 202,
      nasabah: { users: { name: 'Siti Rahma' } },
      estimasi: [{ jenis_id: 1, berat: 6 }, { jenis_id: 3, berat: 4 }],
      riwayat_setoran: [], detail_setoran: [],
    },
    {
      id: 102, kode_setoran: 'STR-2026-102', tgl_setoran: daysAgo(4), status: 'selesai',
      total_berat_kg: 12.5, total_rp: 56000,
      nasabah: { users: { name: 'Siti Rahma' } },
      riwayat_setoran: [{ catatan_petugas: 'Sampah bersih & terpilah rapi' }],
      detail_setoran: [
        { berat_kg: 8, subtotal_rp: 28000, jenis_sampah: jenis[0] },
        { berat_kg: 2, subtotal_rp: 28000, jenis_sampah: jenis[4] },
      ],
    },
    {
      id: 101, kode_setoran: 'STR-2026-101', tgl_setoran: daysAgo(11), status: 'selesai',
      total_berat_kg: 19, total_rp: 44800,
      nasabah: { users: { name: 'Andi Wijaya' } },
      riwayat_setoran: [],
      detail_setoran: [
        { berat_kg: 12, subtotal_rp: 26400, jenis_sampah: jenis[2] },
        { berat_kg: 7, subtotal_rp: 18400, jenis_sampah: jenis[1] },
      ],
    },
  ];

  const pickup = [
    {
      id: 202, kode_pickup: 'JMP-2026-202', alamat_jemput: 'Jl. Kartini No. 12, Bandar Lampung',
      tgl_penjemputan: daysAhead(1), status_pickup: 'terjadwal',
      nasabah: { users: { name: 'Siti Rahma' } },
      detail_pickup: [
        { estimasi_berat_kg: 6, jenis_sampah: { nama_jenis: 'Botol Plastik PET' } },
        { estimasi_berat_kg: 4, jenis_sampah: { nama_jenis: 'Kardus Bekas' } },
      ],
      penjadwalan_pickup: [{ nama_petugas: 'Budi Santoso (Otomatis)', jam_jemput_mulai: '09:00:00', jam_jemput_selesai: '12:00:00' }],
    },
    {
      id: 201, kode_pickup: 'JMP-2026-201', alamat_jemput: 'Jl. Diponegoro No. 45, Bandar Lampung',
      tgl_penjemputan: today, status_pickup: 'menunggu',
      nasabah: { users: { name: 'Andi Wijaya' } },
      detail_pickup: [{ estimasi_berat_kg: 8, jenis_sampah: { nama_jenis: 'Kardus Bekas' } }],
      penjadwalan_pickup: [],
    },
  ];

  const penarikan = [
    { id: 301, waktu_pengajuan: daysAgo(2), nominal_tarik: 50000, status: 'pending', alasan_penolakan: '', nasabah: { users: { name: 'Siti Rahma' } } },
    { id: 300, waktu_pengajuan: daysAgo(14), nominal_tarik: 75000, status: 'approved', alasan_penolakan: '', nasabah: { users: { name: 'Andi Wijaya' } } },
  ];

  const mutasi = [
    { id: 402, timestamp: daysAgo(4), jenis_mutasi: 'setoran', nominal: 56000, keterangan: 'Setoran STR-2026-102', wallets: { nasabah: { users: { name: 'Siti Rahma' } } } },
    { id: 401, timestamp: daysAgo(11), jenis_mutasi: 'setoran', nominal: 44800, keterangan: 'Setoran STR-2026-101', wallets: { nasabah: { users: { name: 'Andi Wijaya' } } } },
  ];

  const penjualan = [
    {
      id: 503, kode_transaksi: 'PNJ-2026-503', tgl_transaksi: daysAgo(2), status_pembayaran: 'belum_dibayar',
      total_penjualan_rp: 685000, pengepul: { nama_perusahaan: 'CV Hijau Lestari' },
      detail_trans_pengepul: [{ berat_dijual_kg: 100, harga_grosir_per_kg: 4500, jenis_sampah: { nama_jenis: 'Botol Plastik PET' } }, { berat_dijual_kg: 15, harga_grosir_per_kg: 15666, jenis_sampah: { nama_jenis: 'Kaleng Aluminium' } }],
    },
    {
      id: 502, kode_transaksi: 'PNJ-2026-502', tgl_transaksi: daysAgo(35), status_pembayaran: 'lunas',
      total_penjualan_rp: 920000, pengepul: { nama_perusahaan: 'CV Hijau Lestari' },
      detail_trans_pengepul: [{ berat_dijual_kg: 230, harga_grosir_per_kg: 4000, jenis_sampah: { nama_jenis: 'Kardus Bekas' } }],
    },
    {
      id: 501, kode_transaksi: 'PNJ-2026-501', tgl_transaksi: daysAgo(65), status_pembayaran: 'lunas',
      total_penjualan_rp: 540000, pengepul: { nama_perusahaan: 'CV Hijau Lestari' },
      detail_trans_pengepul: [{ berat_dijual_kg: 120, harga_grosir_per_kg: 4500, jenis_sampah: { nama_jenis: 'Botol Plastik PET' } }],
    },
  ];

  const aduan = [
    { id: 601, subjek: 'Jadwal jemput pagi', isi_keluhan: 'Apakah penjemputan bisa dimulai pukul 09:00?', tanggapan_admin: 'Bisa, jadwal otomatis pagi tersedia 09:00–12:00 WIB.', status_aduan: 'ditanggapi', nasabah: { users: { name: 'Siti Rahma' } } },
  ];

  const notifikasi = [
    { id: 702, judul: 'Penjemputan Terjadwal Otomatis', pesan: 'Setoran STR-2026-103 sudah dijadwalkan untuk dijemput otomatis pukul 09:00–12:00 WIB.', timestamp: daysAgo(1), status_baca: false },
    { id: 701, judul: 'Saldo Masuk', pesan: 'Rp56.000 dari setoran STR-2026-102 sudah masuk ke tabungan Anda.', timestamp: daysAgo(4), status_baca: true },
  ];

  const audit = [
    { id: 801, waktu: daysAgo(1), users: { name: 'Siti Rahma' }, aksi: 'AJUKAN_SETORAN', modul: 'setoran', data_lama: null, data_baru: { kode: 'STR-2026-103', auto_pickup: true }, ip_address: 'demo' },
  ];

  const tables = {
    kategori_sampah: kategori,
    jenis_sampah: jenis,
    gudang,
    inventaris_gudang: inventaris,
    users,
    wallets,
    setoran,
    pickup,
    penarikan_saldo: penarikan,
    mutasi_wallets: mutasi,
    transaksi_pengepul: penjualan,
    pengaduan: aduan,
    notifikasi,
    audit_logs: audit,
    pengepul: [{ id: 1, nama_perusahaan: 'CV Hijau Lestari', alamat_kantor: 'Jl. Soekarno Hatta No. 77', kontak_person: 'Budi Santoso', user_id: 'demo-pengepul' }],
    nasabah: [{ id: 1, user_id: 'demo-nasabah', alamat: 'Jl. Kartini No. 12, Bandar Lampung', no_hp: '081234567890', nomor_rekening: 'EC-2026-0042' }],
    petugas: [{ id: 1, user_id: 'demo-pengepul', users: { name: 'Budi Santoso' } }],
  };

  let seq = 900;
  const nextId = () => ++seq;

  return {
    tables,
    getTable(name) {
      return [...(tables[name] || [])];
    },
    rpc(fn, args = {}, me) {
      if (fn === 'ajukan_setoran') {
        const id = nextId();
        tables.setoran.unshift({
          id,
          kode_setoran: `STR-DEMO-${id}`,
          tgl_setoran: new Date().toISOString(),
          status: 'menunggu',
          total_berat_kg: 0,
          total_rp: 0,
          nasabah: { users: { name: me.name } },
          estimasi: args.items || [],
          riwayat_setoran: [],
          detail_setoran: [],
        });
        return { ok: true, id };
      }
      if (fn === 'ajukan_pickup') {
        const id = nextId();
        tables.pickup.unshift({
          id,
          kode_pickup: `JMP-DEMO-${id}`,
          alamat_jemput: args.alamat || 'Alamat nasabah',
          tgl_penjemputan: args.tanggal || daysAhead(1),
          status_pickup: 'terjadwal',
          nasabah: { users: { name: me.name } },
          detail_pickup: (args.items || []).map(it => ({
            estimasi_berat_kg: it.berat,
            jenis_sampah: { nama_jenis: jenis.find(j => String(j.id) === String(it.jenis_id))?.nama_jenis || 'Sampah' },
          })),
          penjadwalan_pickup: [{ nama_petugas: 'Budi Santoso (Otomatis)', jam_jemput_mulai: '09:00:00', jam_jemput_selesai: '12:00:00' }],
        });
        return { ok: true, id };
      }
      if (fn === 'eksekusi_pickup') {
        const row = tables.pickup.find(x => x.id === args.pid);
        if (row) row.status_pickup = 'selesai';
        return { ok: true };
      }
      if (fn === 'tandai_lunas') {
        const row = tables.transaksi_pengepul.find(x => x.id === args.tid);
        if (row) row.status_pembayaran = 'lunas';
        return { ok: true };
      }
      if (fn === 'verifikasi_penarikan') {
        const row = tables.penarikan_saldo.find(x => x.id === args.pid);
        if (row) {
          row.status = args.setuju ? 'approved' : 'rejected';
          row.alasan_penolakan = args.alasan || '';
        }
        return { ok: true };
      }
      if (fn === 'ajukan_penarikan') {
        const id = nextId();
        tables.penarikan_saldo.unshift({
          id, waktu_pengajuan: new Date().toISOString(), nominal_tarik: Number(args.nominal || 0),
          status: 'pending', alasan_penolakan: '', nasabah: { users: { name: me.name } },
        });
        return { ok: true };
      }
      if (fn === 'ajukan_pengaduan') {
        const id = nextId();
        tables.pengaduan.unshift({
          id, subjek: args.subjek, isi_keluhan: args.isi, tanggapan_admin: '',
          status_aduan: 'baru', nasabah: { users: { name: me.name } },
        });
        return { ok: true };
      }
      if (fn === 'tanggapi_pengaduan') {
        const row = tables.pengaduan.find(x => x.id === args.aid);
        if (row) { row.tanggapan_admin = args.tanggapan; row.status_aduan = args.status_baru; }
        return { ok: true };
      }
      if (fn === 'batal_setoran') {
        const row = tables.setoran.find(x => x.id === args.sid);
        if (row) row.status = 'dibatalkan';
        return { ok: true };
      }
      if (fn === 'batal_pickup') {
        const row = tables.pickup.find(x => x.id === args.pid);
        if (row) row.status_pickup = 'dibatalkan';
        return { ok: true };
      }
      if (fn === 'timbang_setoran') {
        const row = tables.setoran.find(x => x.id === args.sid);
        if (row) {
          row.status = 'selesai';
          const items = (args.items || []).map(it => {
            const j = jenis.find(x => String(x.id) === String(it.jenis_id)) || jenis[0];
            const berat = Number(it.berat || 0);
            return { berat_kg: berat, subtotal_rp: Math.round(berat * j.harga), jenis_sampah: j };
          });
          row.detail_setoran = items;
          row.total_berat_kg = items.reduce((a, b) => a + b.berat_kg, 0);
          row.total_rp = items.reduce((a, b) => a + b.subtotal_rp, 0);
        }
        return { ok: true };
      }
      return { ok: true };
    },
  };
}
