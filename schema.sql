create table peserta(nim text primary key, nama text not null, terkunci boolean default false);
create table pelanggaran(id bigserial primary key, nim text references peserta(nim), jenis text, waktu timestamptz default now());
alter table peserta enable row level security;
alter table pelanggaran enable row level security;
