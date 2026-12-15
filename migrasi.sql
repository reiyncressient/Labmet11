-- Jalankan SEKALI di Supabase > SQL Editor (aman diulang)
alter table peserta add column if not exists last_seen timestamptz;
alter table peserta add column if not exists selesai boolean default false;
alter table peserta add column if not exists sesi text;
alter table peserta add column if not exists perangkat text;
alter table pelanggaran add column if not exists nama text;
alter table pelanggaran add column if not exists detail text;
alter table pelanggaran add column if not exists arsip boolean default false;
update pelanggaran p set nama = (select nama from peserta where nim = p.nim) where nama is null;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
notify pgrst, 'reload schema';
