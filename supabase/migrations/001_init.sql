create extension if not exists btree_gist;
create schema app;

-- tabel (23)
create table users(id bigint generated always as identity primary key, auth_id uuid unique not null references auth.users on delete restrict, name varchar not null, email varchar unique not null,
 role text not null default 'nasabah' check(role in('admin','nasabah','petugas','pengepul')), status text not null default 'aktif' check(status in('aktif','nonaktif')));
create table nasabah(id bigint generated always as identity primary key, user_id bigint unique not null references users, nomor_rekening varchar(30) unique not null, alamat text not null default '', no_hp varchar(20) not null default '');
create table petugas(id bigint generated always as identity primary key, user_id bigint unique not null references users, nip varchar(30) not null default '', nomor_telepon varchar(20) not null default '', area_tugas varchar(100) not null default '');
create table pengepul(id bigint generated always as identity primary key, user_id bigint unique not null references users, nama_perusahaan varchar(150) not null default '', alamat_kantor text not null default '', kontak_person varchar(100) not null default '');
create table wallets(id bigint generated always as identity primary key, nasabah_id bigint unique not null references nasabah, saldo_rp numeric(15,2) not null default 0 check(saldo_rp>=0), status_wallet text not null default 'active' check(status_wallet in('active','frozen')));
create table kategori_sampah(id bigint generated always as identity primary key, nama_kategori varchar(100) not null, deskripsi text);
create table jenis_sampah(id bigint generated always as identity primary key, kategori_id bigint not null references kategori_sampah, nama_jenis varchar(100) not null, kode_jenis varchar(30) unique not null, status text not null default 'aktif' check(status in('aktif','nonaktif')));
create table harga_sampah(id bigint generated always as identity primary key, jenis_sampah_id bigint not null references jenis_sampah, harga_per_kg numeric(15,2) not null check(harga_per_kg>0), tgl_mulai_berlaku date not null, tgl_selesai_berlaku date check(tgl_selesai_berlaku>=tgl_mulai_berlaku),
 exclude using gist(jenis_sampah_id with =, daterange(tgl_mulai_berlaku,tgl_selesai_berlaku,'[]') with &&));
create table gudang(id bigint generated always as identity primary key, nama_gudang varchar(100) not null, lokasi_gudang varchar(150) not null, kapasitas_kg numeric(10,2) not null check(kapasitas_kg>0));
create table pickup(id bigint generated always as identity primary key, nasabah_id bigint not null references nasabah, kode_pickup varchar(30) unique not null default 'PU-'||upper(substr(gen_random_uuid()::text,1,8)), alamat_jemput text not null check(alamat_jemput<>''), tgl_penjemputan date not null,
 status_pickup text not null default 'menunggu' check(status_pickup in('menunggu','terjadwal','dijemput','selesai','dibatalkan','ditolak')), alasan_batal text);
create table detail_pickup(id bigint generated always as identity primary key, pickup_id bigint not null references pickup, jenis_sampah_id bigint not null references jenis_sampah, estimasi_berat_kg numeric(10,2) not null check(estimasi_berat_kg>0), catatan_nasabah varchar(255));
create table penjadwalan_pickup(id bigint generated always as identity primary key, pickup_id bigint not null references pickup, petugas_id bigint not null references petugas, jam_jemput_mulai time not null, jam_jemput_selesai time not null check(jam_jemput_selesai>jam_jemput_mulai), status_tugas text not null default 'ditugaskan' check(status_tugas in('ditugaskan','selesai','dibatalkan')));
create table setoran(id bigint generated always as identity primary key, nasabah_id bigint not null references nasabah, petugas_id bigint references petugas, pickup_id bigint unique references pickup, gudang_id bigint references gudang, kode_setoran varchar(30) unique not null default 'ST-'||upper(substr(gen_random_uuid()::text,1,8)), tgl_setoran timestamptz not null default now(), total_berat_kg numeric(10,2) not null default 0, total_rp numeric(15,2) not null default 0,
 status text not null default 'menunggu' check(status in('menunggu','selesai','dibatalkan','ditolak')));
-- shortcut: SKPL tidak punya kolom estimasi setoran, jadi jenis/berat estimasi masuk riwayat sebagai catatan
create table detail_setoran(id bigint generated always as identity primary key, setoran_id bigint not null references setoran, jenis_sampah_id bigint not null references jenis_sampah, berat_kg numeric(10,2) not null check(berat_kg>0.01), harga_per_kg_saat_ini numeric(15,2) not null, subtotal_rp numeric(15,2) not null);
create table riwayat_setoran(id bigint generated always as identity primary key, setoran_id bigint not null references setoran, status_lama varchar(30) not null, status_baru varchar(30) not null, catatan_petugas text, tgl_perubahan timestamptz not null default now());
create table penarikan_saldo(id bigint generated always as identity primary key, nasabah_id bigint not null references nasabah, verifikator_id bigint references users, nominal_tarik numeric(15,2) not null check(nominal_tarik>0), status text not null default 'pending' check(status in('pending','approved','rejected')), alasan_penolakan text, waktu_pengajuan timestamptz not null default now(), waktu_verifikasi timestamptz);
create table mutasi_wallets(id bigint generated always as identity primary key, wallet_id bigint not null references wallets, setoran_id bigint unique references setoran, penarikan_id bigint unique references penarikan_saldo, mutasi_asal_id bigint unique references mutasi_wallets, jenis_mutasi text not null check(jenis_mutasi in('kredit','debet')), nominal numeric(15,2) not null check(nominal>0), keterangan text, "timestamp" timestamptz not null default now(), check(num_nonnulls(setoran_id,penarikan_id,mutasi_asal_id)=1));
create table inventaris_gudang(id bigint generated always as identity primary key, gudang_id bigint not null references gudang, jenis_sampah_id bigint not null references jenis_sampah, stok_tersedia_kg numeric(10,2) not null default 0 check(stok_tersedia_kg>=0), tgl_update_terakhir timestamptz not null default now(), unique(gudang_id,jenis_sampah_id));
create table transaksi_pengepul(id bigint generated always as identity primary key, pengepul_id bigint not null references pengepul, gudang_id bigint not null references gudang, dicatat_oleh bigint not null references users, kode_transaksi varchar(30) unique not null default 'TP-'||upper(substr(gen_random_uuid()::text,1,8)), tgl_transaksi timestamptz not null default now(), total_penjualan_rp numeric(15,2) not null default 0, status_pembayaran text not null default 'belum_dibayar' check(status_pembayaran in('belum_dibayar','lunas')));
create table detail_trans_pengepul(id bigint generated always as identity primary key, transaksi_pengepul_id bigint not null references transaksi_pengepul, jenis_sampah_id bigint not null references jenis_sampah, berat_dijual_kg numeric(10,2) not null check(berat_dijual_kg>=0.01), harga_grosir_per_kg numeric(15,2) not null check(harga_grosir_per_kg>0), subtotal_rp numeric(15,2) not null);
create table notifikasi(id bigint generated always as identity primary key, user_id bigint not null references users, judul varchar(150) not null, pesan text not null, status_baca boolean not null default false, "timestamp" timestamptz not null default now());
create table pengaduan(id bigint generated always as identity primary key, nasabah_id bigint not null references nasabah, subjek varchar(150) not null check(subjek<>''), isi_keluhan text not null check(isi_keluhan<>''), tanggapan_admin text, status_aduan text not null default 'baru' check(status_aduan in('baru','ditanggapi','selesai')));
create table audit_logs(id bigint generated always as identity primary key, user_id bigint not null references users, aksi varchar(100) not null, modul varchar(100) not null, data_lama jsonb, data_baru jsonb, ip_address varchar(45) not null);

-- helper (akun nonaktif = tanpa peran)
create function app.uid() returns bigint language sql stable security definer set search_path=public as $$select id from users where auth_id=auth.uid() and status='aktif'$$;
create function app.role() returns text language sql stable security definer set search_path=public as $$select role from users where id=app.uid()$$;
create function app.nid() returns bigint language sql stable security definer set search_path=public as $$select id from nasabah where user_id=app.uid()$$;
create function app.staff() returns boolean language sql stable as $$select coalesce(app.role() in('admin','petugas'),false)$$;
create function app.wajib(ok boolean, msg text) returns void language plpgsql as $$begin if ok is not true then raise exception '%',msg; end if; end$$;
create function app.notif(u bigint,j text,p text) returns void language sql security definer set search_path=public as $$insert into notifikasi(user_id,judul,pesan) values(u,j,p)$$;
create function app.notif_n(n bigint,j text,p text) returns void language sql security definer set search_path=public as $$select app.notif(user_id,j,p) from nasabah where id=n$$;

create function app.daftar() returns trigger language plpgsql security definer set search_path=public as $$
declare u bigint; n bigint; begin
 insert into users(auth_id,name,email) values(new.id,coalesce(new.raw_user_meta_data->>'name',new.email),new.email) returning id into u;
 insert into nasabah(user_id,nomor_rekening,alamat,no_hp) values(u,'EC'||lpad(u::text,8,'0'),coalesce(new.raw_user_meta_data->>'alamat',''),coalesce(new.raw_user_meta_data->>'no_hp','')) returning id into n;
 insert into wallets(nasabah_id) values(n); return new; end$$;
create trigger daftar after insert on auth.users for each row execute function app.daftar();

create function app.audit() returns trigger language plpgsql security definer set search_path=public as $$
begin if app.uid() is not null then insert into audit_logs(user_id,aksi,modul,data_lama,data_baru,ip_address)
 values(app.uid(),tg_op,tg_table_name,case when tg_op='UPDATE' then to_jsonb(old) end,to_jsonb(new),
 left(coalesce(split_part(nullif(current_setting('request.headers',true),'')::json->>'x-forwarded-for',',',1),'-'),45)); end if; return new; end$$;
create function app.tetap() returns trigger language plpgsql as $$begin raise exception 'Data permanen (BR-06)'; end$$;
create function app.riwayat() returns trigger language plpgsql security definer set search_path=public as $$
begin if tg_op='INSERT' or old.status<>new.status then insert into riwayat_setoran(setoran_id,status_lama,status_baru,catatan_petugas)
 values(new.id,case when tg_op='INSERT' then '-' else old.status end,new.status,nullif(current_setting('app.catatan',true),'')); end if; return new; end$$;
create trigger riwayat after insert or update on setoran for each row execute function app.riwayat();
do $$declare t text; begin
 foreach t in array array['users','wallets','kategori_sampah','jenis_sampah','harga_sampah','gudang','inventaris_gudang','setoran','penarikan_saldo','pickup','transaksi_pengepul','pengaduan'] loop
  execute format('create trigger audit after insert or update on %I for each row execute function app.audit()',t); end loop;
 foreach t in array array['mutasi_wallets','audit_logs','riwayat_setoran'] loop
  execute format('create trigger tetap before update or delete on %I for each row execute function app.tetap()',t); end loop;
 foreach t in array array['setoran','detail_setoran','penarikan_saldo'] loop
  execute format('create trigger tanpa_hapus before delete on %I for each row execute function app.tetap()',t); end loop;
 for t in select tablename from pg_tables where schemaname='public' loop
  execute format('alter table %I enable row level security',t);
  execute format('revoke all on %I from anon, authenticated',t);
  execute format('grant select on %I to authenticated',t); end loop;
end$$;

-- RLS baca
create policy r on users for select using(id=app.uid() or auth_id=auth.uid() or app.staff() or (app.uid() is not null and role='petugas'));
create policy r on nasabah for select using(user_id=app.uid() or app.staff());
create policy r on petugas for select using(app.uid() is not null);
create policy r on pengepul for select using(user_id=app.uid() or app.staff());
create policy r on wallets for select using(nasabah_id=app.nid() or app.staff());
create policy r on kategori_sampah for select using(app.uid() is not null);
create policy r on jenis_sampah for select using(app.uid() is not null);
create policy r on harga_sampah for select using(app.uid() is not null);
create policy r on setoran for select using(nasabah_id=app.nid() or app.staff());
create policy r on detail_setoran for select using(exists(select 1 from setoran s where s.id=setoran_id));
create policy r on riwayat_setoran for select using(exists(select 1 from setoran s where s.id=setoran_id));
create policy r on mutasi_wallets for select using(exists(select 1 from wallets w where w.id=wallet_id));
create policy r on penarikan_saldo for select using(nasabah_id=app.nid() or app.staff());
create policy r on pickup for select using(nasabah_id=app.nid() or app.staff());
create policy r on detail_pickup for select using(exists(select 1 from pickup p where p.id=pickup_id));
create policy r on penjadwalan_pickup for select using(exists(select 1 from pickup p where p.id=pickup_id));
create policy r on gudang for select using(app.staff() or app.role()='pengepul');
create policy r on inventaris_gudang for select using(app.staff());
create policy r on transaksi_pengepul for select using(app.staff() or pengepul_id in(select id from pengepul where user_id=app.uid()));
create policy r on detail_trans_pengepul for select using(exists(select 1 from transaksi_pengepul t where t.id=transaksi_pengepul_id));
create policy r on notifikasi for select using(user_id=app.uid());
create policy r on pengaduan for select using(nasabah_id=app.nid() or app.role()='admin');
create policy r on audit_logs for select using(app.role()='admin');
-- tulis langsung hanya untuk master, gudang, tanda baca
do $$declare t text; begin foreach t in array array['kategori_sampah','jenis_sampah','gudang'] loop
 execute format('grant insert,update on %I to authenticated',t);
 execute format('create policy i on %I for insert with check(app.role()=''admin'' or (%L=''gudang'' and app.staff()))',t,t);
 execute format('create policy u on %I for update using(app.role()=''admin'' or (%L=''gudang'' and app.staff()))',t,t); end loop; end$$;
grant update(status_baca) on notifikasi to authenticated;
create policy u on notifikasi for update using(user_id=app.uid());

-- transaksi (RPC atomik)
create function set_tarif(jenis bigint, harga numeric, mulai date, selesai date default null) returns void language plpgsql security definer set search_path=public as $$
begin perform app.wajib(app.role()='admin','Khusus admin');
 update harga_sampah set tgl_selesai_berlaku=mulai-1 where jenis_sampah_id=jenis and tgl_selesai_berlaku is null and tgl_mulai_berlaku<mulai;
 insert into harga_sampah(jenis_sampah_id,harga_per_kg,tgl_mulai_berlaku,tgl_selesai_berlaku) values(jenis,harga,mulai,selesai); end$$;

create function ubah_profil(nama text, alamat text default '', telepon text default '', kontak text default '') returns void language plpgsql security definer set search_path=public as $$
begin perform app.wajib(app.uid() is not null and nama<>'','Nama wajib diisi');
 update users set name=nama where id=app.uid();
 update nasabah n set alamat=ubah_profil.alamat,no_hp=telepon where user_id=app.uid();
 update petugas set nomor_telepon=telepon where user_id=app.uid();
 update pengepul set nama_perusahaan=nama,alamat_kantor=alamat,kontak_person=kontak where user_id=app.uid(); end$$;

create function kelola_user(uid bigint, peran text, status_baru text) returns void language plpgsql security definer set search_path=public as $$
begin perform app.wajib(app.role()='admin','Khusus admin'); perform app.wajib(uid<>app.uid(),'Tidak bisa mengubah akun sendiri');
 update users set role=peran,status=status_baru where id=uid;
 if peran='petugas' then insert into petugas(user_id) values(uid) on conflict do nothing; end if;
 if peran='pengepul' then insert into pengepul(user_id,nama_perusahaan) select id,name from users where id=uid on conflict do nothing; end if; end$$;

create function ajukan_setoran(jenis bigint, estimasi numeric) returns void language plpgsql security definer set search_path=public as $$
begin perform app.wajib(app.role()='nasabah','Khusus nasabah'); perform app.wajib(estimasi>0 and exists(select 1 from jenis_sampah where id=jenis and status='aktif'),'Jenis atau berat tidak valid');
 perform set_config('app.catatan',(select 'Estimasi: '||nama_jenis||' '||estimasi||' kg' from jenis_sampah where id=jenis),true);
 insert into setoran(nasabah_id) values(app.nid()); end$$;

create function timbang(setoran_id bigint, gudang bigint, items jsonb) returns void language plpgsql security definer set search_path=public as $$
declare s setoran; x record; h numeric; w bigint; begin
 perform app.wajib(app.role()='petugas','Khusus petugas');
 select * into s from setoran where id=timbang.setoran_id for update;
 perform app.wajib(s.status='menunggu' and jsonb_array_length(items)>0,'Setoran tidak bisa ditimbang');
 for x in select * from jsonb_to_recordset(items) as t(jenis bigint,berat numeric) loop
  perform app.wajib(x.berat>0.01 and exists(select 1 from jenis_sampah where id=x.jenis and status='aktif'),'Berat atau jenis tidak valid');
  select harga_per_kg into h from harga_sampah where jenis_sampah_id=x.jenis and daterange(tgl_mulai_berlaku,tgl_selesai_berlaku,'[]') @> (now() at time zone 'Asia/Jakarta')::date;
  perform app.wajib(h is not null,'Tarif aktif tidak ditemukan (BR-01)');
  insert into detail_setoran(setoran_id,jenis_sampah_id,berat_kg,harga_per_kg_saat_ini,subtotal_rp) values(s.id,x.jenis,x.berat,h,round(x.berat*h,2));
  insert into inventaris_gudang as i(gudang_id,jenis_sampah_id,stok_tersedia_kg) values(gudang,x.jenis,x.berat)
   on conflict(gudang_id,jenis_sampah_id) do update set stok_tersedia_kg=i.stok_tersedia_kg+excluded.stok_tersedia_kg,tgl_update_terakhir=now();
 end loop;
 update setoran set status='selesai',gudang_id=gudang,petugas_id=(select id from petugas where user_id=app.uid()),
  total_berat_kg=(select sum(d.berat_kg) from detail_setoran d where d.setoran_id=s.id),total_rp=(select sum(d.subtotal_rp) from detail_setoran d where d.setoran_id=s.id) where id=s.id returning * into s;
 update wallets set saldo_rp=saldo_rp+s.total_rp where nasabah_id=s.nasabah_id returning id into w;
 insert into mutasi_wallets(wallet_id,setoran_id,jenis_mutasi,nominal,keterangan) values(w,s.id,'kredit',s.total_rp,s.kode_setoran);
 update pickup set status_pickup='selesai' where id=s.pickup_id;
 perform app.notif_n(s.nasabah_id,'Setoran selesai',s.kode_setoran||' : Rp'||s.total_rp); end$$;

create function batalkan(tipe text, target bigint, alasan text) returns void language plpgsql security definer set search_path=public as $$
declare n bigint; baru text:=case when app.role()='nasabah' then 'dibatalkan' else 'ditolak' end; p bigint; begin
 perform app.wajib(app.role() in('nasabah','admin','petugas') and alasan<>'','Alasan wajib diisi');
 perform set_config('app.catatan',alasan,true);
 if tipe='setoran' then
  update setoran set status=baru where id=target and status='menunggu' and (app.staff() or nasabah_id=app.nid()) returning nasabah_id,pickup_id into n,p;
  update pickup set status_pickup=baru,alasan_batal=alasan where id=p;
 else
  update pickup set status_pickup=baru,alasan_batal=alasan where id=target and status_pickup in('menunggu','terjadwal') and (app.staff() or nasabah_id=app.nid()) returning nasabah_id into n;
  if n is not null then update penjadwalan_pickup set status_tugas='dibatalkan' where pickup_id=target; end if;
 end if;
 perform app.wajib(n is not null,'Status tidak bisa dibatalkan'); perform app.notif_n(n,initcap(tipe)||' '||baru,alasan); end$$;

create function ajukan_pickup(alamat text, tanggal date, items jsonb) returns void language plpgsql security definer set search_path=public as $$
declare p bigint; begin perform app.wajib(app.role()='nasabah','Khusus nasabah'); perform app.wajib(tanggal>=(now() at time zone 'Asia/Jakarta')::date,'Tanggal sudah lewat');
 perform app.wajib((select sum((e->>'berat')::numeric) from jsonb_array_elements(items)e)>=5,'Estimasi minimal 5 kg (BR-03)');
 insert into pickup(nasabah_id,alamat_jemput,tgl_penjemputan) values(app.nid(),alamat,tanggal) returning id into p;
 insert into detail_pickup(pickup_id,jenis_sampah_id,estimasi_berat_kg) select p,j.id,x.berat from jsonb_to_recordset(items) x(jenis bigint,berat numeric) join jenis_sampah j on j.id=x.jenis and j.status='aktif';
 perform app.wajib((select sum(estimasi_berat_kg) from detail_pickup where pickup_id=p)>=5,'Jenis tidak aktif'); end$$;

create function plot_pickup(target bigint, petugas_id bigint, mulai time, selesai time) returns void language plpgsql security definer set search_path=public as $$
declare n bigint; begin perform app.wajib(app.staff(),'Khusus pengelola');
 update pickup set status_pickup='terjadwal' where id=target and status_pickup='menunggu' returning nasabah_id into n; perform app.wajib(n is not null,'Pickup tidak menunggu');
 insert into penjadwalan_pickup(pickup_id,petugas_id,jam_jemput_mulai,jam_jemput_selesai) values(target,plot_pickup.petugas_id,mulai,selesai);
 perform app.notif_n(n,'Pickup terjadwal',mulai||' - '||selesai);
 perform app.notif((select user_id from petugas where id=plot_pickup.petugas_id),'Tugas pickup baru',mulai||' - '||selesai); end$$;

create function eksekusi_pickup(target bigint) returns void language plpgsql security definer set search_path=public as $$
declare n bigint; begin
 update penjadwalan_pickup set status_tugas='selesai' where pickup_id=target and status_tugas='ditugaskan' and petugas_id=(select id from petugas where user_id=app.uid() and app.role()='petugas');
 perform app.wajib(found,'Bukan tugas Anda');
 update pickup set status_pickup='dijemput' where id=target and status_pickup='terjadwal' returning nasabah_id into n; perform app.wajib(n is not null,'Status tidak sesuai');
 insert into setoran(nasabah_id,pickup_id) values(n,target); perform app.notif_n(n,'Sampah dijemput','Menunggu penimbangan'); end$$;

create function ajukan_tarik(nominal numeric) returns void language plpgsql security definer set search_path=public as $$
begin perform app.wajib(app.role()='nasabah' and exists(select 1 from wallets where nasabah_id=app.nid() and status_wallet='active' and saldo_rp>=10000 and nominal>0 and nominal<=saldo_rp),'Saldo minimal Rp10.000, nominal tidak melebihi saldo, wallet aktif (BR-02)');
 insert into penarikan_saldo(nasabah_id,nominal_tarik) values(app.nid(),nominal); end$$;

create function verifikasi_tarik(target bigint, setuju boolean, alasan text default '') returns void language plpgsql security definer set search_path=public as $$
declare p penarikan_saldo; w wallets; begin perform app.wajib(app.staff(),'Khusus pengelola');
 select * into p from penarikan_saldo where id=target for update; perform app.wajib(p.status='pending','Sudah diproses');
 if setuju then
  select * into w from wallets where nasabah_id=p.nasabah_id for update;
  perform app.wajib(w.status_wallet='active' and w.saldo_rp>=10000 and w.saldo_rp>=p.nominal_tarik,'Saldo Tidak Mencukupi');
  update wallets set saldo_rp=saldo_rp-p.nominal_tarik where id=w.id;
  insert into mutasi_wallets(wallet_id,penarikan_id,jenis_mutasi,nominal,keterangan) values(w.id,p.id,'debet',p.nominal_tarik,'Penarikan');
 else perform app.wajib(alasan<>'','Alasan wajib diisi'); end if;
 update penarikan_saldo set status=case when setuju then 'approved' else 'rejected' end,alasan_penolakan=nullif(alasan,''),verifikator_id=app.uid(),waktu_verifikasi=now() where id=target;
 perform app.notif_n(p.nasabah_id,'Penarikan '||case when setuju then 'disetujui' else 'ditolak' end,'Rp'||p.nominal_tarik); end$$;

create function koreksi(mutasi bigint, alasan text) returns void language plpgsql security definer set search_path=public as $$
declare m mutasi_wallets; begin perform app.wajib(app.role()='admin' and alasan<>'','Khusus admin, alasan wajib');
 select * into m from mutasi_wallets where id=mutasi; perform app.wajib(m.id is not null and m.mutasi_asal_id is null,'Mutasi tidak bisa dikoreksi');
 update wallets set saldo_rp=saldo_rp+case when m.jenis_mutasi='kredit' then -m.nominal else m.nominal end where id=m.wallet_id;
 insert into mutasi_wallets(wallet_id,mutasi_asal_id,jenis_mutasi,nominal,keterangan) values(m.wallet_id,m.id,case when m.jenis_mutasi='kredit' then 'debet' else 'kredit' end,m.nominal,alasan);
 perform app.notif_n((select nasabah_id from wallets where id=m.wallet_id),'Koreksi saldo',alasan); end$$;

create function sesuaikan_stok(gudang bigint, jenis bigint, selisih numeric, alasan text) returns void language plpgsql security definer set search_path=public as $$
begin perform app.wajib(app.staff() and alasan<>'','Alasan wajib diisi');
 insert into inventaris_gudang(gudang_id,jenis_sampah_id) values(gudang,jenis) on conflict do nothing;
 update inventaris_gudang set stok_tersedia_kg=stok_tersedia_kg+selisih,tgl_update_terakhir=now() where gudang_id=gudang and jenis_sampah_id=jenis;
 insert into audit_logs(user_id,aksi,modul,data_baru,ip_address) values(app.uid(),'PENYESUAIAN','inventaris_gudang',jsonb_build_object('gudang',gudang,'jenis',jenis,'selisih',selisih,'alasan',alasan),'-'); end$$;

create function jual(pengepul bigint, gudang bigint, bayar text, items jsonb) returns void language plpgsql security definer set search_path=public as $$
declare t bigint; x record; begin perform app.wajib(app.staff() and jsonb_array_length(items)>0,'Data penjualan tidak valid');
 insert into transaksi_pengepul(pengepul_id,gudang_id,dicatat_oleh,status_pembayaran) values(pengepul,gudang,app.uid(),bayar) returning id into t;
 for x in select * from jsonb_to_recordset(items) as i(jenis bigint,berat numeric,harga numeric) loop
  update inventaris_gudang set stok_tersedia_kg=stok_tersedia_kg-x.berat,tgl_update_terakhir=now() where gudang_id=gudang and jenis_sampah_id=x.jenis and x.berat>0 and stok_tersedia_kg>=x.berat;
  perform app.wajib(found,'Stok tidak mencukupi (BR-05)');
  insert into detail_trans_pengepul(transaksi_pengepul_id,jenis_sampah_id,berat_dijual_kg,harga_grosir_per_kg,subtotal_rp) values(t,x.jenis,x.berat,x.harga,round(x.berat*x.harga,2)); end loop;
 update transaksi_pengepul set total_penjualan_rp=(select sum(subtotal_rp) from detail_trans_pengepul where transaksi_pengepul_id=t) where id=t; end$$;

create function lunasi(target bigint) returns void language plpgsql security definer set search_path=public as $$
begin perform app.wajib(app.staff(),'Khusus pengelola'); update transaksi_pengepul set status_pembayaran='lunas' where id=target; end$$;

create function ajukan_aduan(subjek text, isi text) returns void language plpgsql security definer set search_path=public as $$
begin perform app.wajib(app.role()='nasabah','Khusus nasabah'); insert into pengaduan(nasabah_id,subjek,isi_keluhan) values(app.nid(),subjek,isi); end$$;
create function tanggapi(target bigint, tanggapan text, status_baru text) returns void language plpgsql security definer set search_path=public as $$
declare n bigint; begin perform app.wajib(app.role()='admin' and tanggapan<>'','Tanggapan wajib');
 update pengaduan set tanggapan_admin=tanggapan,status_aduan=status_baru where id=target returning nasabah_id into n; perform app.notif_n(n,'Aduan ditanggapi',tanggapan); end$$;

revoke execute on all functions in schema public, app from public, anon;
grant usage on schema app to authenticated;
grant execute on function app.uid(),app.role(),app.nid(),app.staff() to authenticated;
grant execute on function set_tarif,ubah_profil,kelola_user,ajukan_setoran,timbang,batalkan,ajukan_pickup,plot_pickup,eksekusi_pickup,ajukan_tarik,verifikasi_tarik,koreksi,sesuaikan_stok,jual,lunasi,ajukan_aduan,tanggapi to authenticated;
