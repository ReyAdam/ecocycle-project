# uji lokal aturan bisnis: pip install pgserver "psycopg[binary]" && python supabase/test.py
import pgserver, psycopg, tempfile, pathlib, re
srv = pgserver.get_server(tempfile.mkdtemp())
c = psycopg.connect(srv.get_uri(), autocommit=True)
c.execute("""create role anon; create role authenticated; create schema auth;
create table auth.users(id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb);
create function auth.uid() returns uuid language sql as $$select nullif(current_setting('test.uid',true),'')::uuid$$;
grant usage on schema auth to authenticated""")
sql = (pathlib.Path(__file__).parent/'migrations/001_init.sql').read_text()
if not c.execute("select 1 from pg_available_extensions where name='btree_gist'").fetchone():  # pgserver tanpa btree_gist
    sql = re.sub(r",\n exclude using gist.*&&\)", "", sql.replace("create extension if not exists btree_gist;", ""))
c.execute(sql)
ids = [c.execute("insert into auth.users(email) values(%s) returning id",[e]).fetchone()[0] for e in ('a@x.id','p@x.id','n@x.id')]
c.execute("update users set role='admin' where id=1; update users set role='petugas' where id=2; insert into petugas(user_id) values(2)")
def q(who, sql):
    c.execute("select set_config('test.uid',%s,false)",[str(ids[who])]); c.execute("set role authenticated")
    try: cur=c.execute(sql); return cur.fetchall() if cur.description else None
    finally: c.execute("reset role")
def ditolak(who, sql):
    try: q(who, sql)
    except psycopg.Error: return
    raise AssertionError("harus ditolak: "+sql)
q(0,"insert into kategori_sampah(nama_kategori) values('Plastik')"); q(0,"insert into jenis_sampah(kategori_id,nama_jenis,kode_jenis) values(1,'PET','PET')")
q(0,"insert into gudang(nama_gudang,lokasi_gudang,kapasitas_kg) values('G1','Depan',100)"); q(0,"select set_tarif(1,3000,current_date-7)")
q(2,"select ajukan_setoran(1,4)"); q(1,"""select timbang(1,1,'[{"jenis":1,"berat":4}]')""")
assert q(2,"select saldo_rp from wallets")[0][0]==12000
ditolak(2,"update wallets set saldo_rp=999999"); ditolak(2,"select app.notif(1,'x','y')"); ditolak(2,"""select timbang(1,1,'[]')""")
ditolak(2,"""select ajukan_pickup('A',current_date+1,'[{"jenis":1,"berat":4}]')""")
q(2,"select ajukan_tarik(10000)"); q(1,"select verifikasi_tarik(1,true)")
ditolak(2,"select ajukan_tarik(1000)"); ditolak(1,"""select jual(1,1,'lunas','[{"jenis":1,"berat":5,"harga":1}]')""")
q(2,"""select ajukan_pickup('A',current_date+1,'[{"jenis":1,"berat":6}]')"""); q(0,"select plot_pickup(1,1,'08:00','10:00')"); q(1,"select eksekusi_pickup(1)")
q(0,"select koreksi(2,'salah debet')"); assert q(2,"select saldo_rp from wallets")[0][0]==12000
try: c.execute("delete from mutasi_wallets"); raise AssertionError("BR-06")
except psycopg.Error: pass
print("OK")
