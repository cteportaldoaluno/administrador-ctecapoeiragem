-- Catalogue imported from the former src/utils/turmas.ts constants.
-- valor is a stable legacy identifier: preserve it when renaming display labels.
begin;
create table public.turmas_categoria (
 id uuid primary key default gen_random_uuid(),
 nome text not null unique check (btrim(nome) <> ''),
 ordem integer not null default 0,
 created_at timestamptz not null default now()
);
create table public.turmas_horarios (
 id uuid primary key default gen_random_uuid(),
 categoria_id uuid not null references public.turmas_categoria(id) on delete restrict,
 nucleo text not null check (nucleo in ('matriz', 'minimundo')),
 titulo text not null check (btrim(titulo) <> ''),
 valor text not null unique check (btrim(valor) <> ''),
 ordem integer not null default 0,
 created_at timestamptz not null default now()
);
create index turmas_horarios_categoria_id_idx on public.turmas_horarios(categoria_id);
alter table public.turmas_categoria enable row level security;
alter table public.turmas_horarios enable row level security;
revoke all on public.turmas_categoria, public.turmas_horarios from anon, authenticated;
grant select on public.turmas_categoria, public.turmas_horarios to authenticated;
grant all on public.turmas_categoria, public.turmas_horarios to service_role;
create policy turmas_categoria_leitura on public.turmas_categoria for select to authenticated using (true);
create policy turmas_horarios_leitura on public.turmas_horarios for select to authenticated using (true);
insert into public.turmas_categoria (nome, ordem) values
 ('Infantil', 0),
 ('Bebê', 1),
 ('Funcional', 2),
 ('Ado&adu', 3);
insert into public.turmas_horarios (categoria_id, nucleo, titulo, valor, ordem)
select c.id, v.nucleo, v.titulo, v.valor, v.ordem from public.turmas_categoria c cross join (values
 ('matriz', 'Seg e qua – 9h às 9h40', 'Infantil seg e qua – 9h às 9h40', 0),
 ('matriz', 'Seg e qua – 10h às 10h50', 'Infantil seg e qua – 10h às 10h50', 1),
 ('matriz', 'Seg e qua – 17h às 17h40', 'Infantil seg e qua – 17h às 17h40', 2),
 ('matriz', 'Ter e qui – 15h10 às 15h50', 'Infantil ter e qui – 15h10 às 15h50', 3),
 ('matriz', 'Ter e qui – 16h às 16h50', 'Infantil ter e qui – 16h às 16h50', 4),
 ('matriz', 'Sáb – 9h10 às 9h50', 'Infantil sáb – 9h10 às 9h50', 5),
 ('matriz', 'Sáb – 10h às 10h50', 'Infantil sáb – 10h às 10h50', 6)
) as v(nucleo,titulo,valor,ordem) where c.nome='Infantil';
insert into public.turmas_horarios (categoria_id, nucleo, titulo, valor, ordem)
select c.id, v.nucleo, v.titulo, v.valor, v.ordem from public.turmas_categoria c cross join (values
 ('matriz', 'Seg e qua – 16h10 às 16h50', 'Bebê seg e qua – 16h10 às 16h50', 0)
) as v(nucleo,titulo,valor,ordem) where c.nome='Bebê';
insert into public.turmas_horarios (categoria_id, nucleo, titulo, valor, ordem)
select c.id, v.nucleo, v.titulo, v.valor, v.ordem from public.turmas_categoria c cross join (values
 ('matriz', 'Seg e qua – 8h às 8h50', 'Funcional seg e qua – 8h às 8h50', 0),
 ('matriz', 'Sáb – 8h às 8h50', 'Funcional sáb – 8h às 8h50', 1)
) as v(nucleo,titulo,valor,ordem) where c.nome='Funcional';
insert into public.turmas_horarios (categoria_id, nucleo, titulo, valor, ordem)
select c.id, v.nucleo, v.titulo, v.valor, v.ordem from public.turmas_categoria c cross join (values
 ('matriz', 'Seg e qua – 18h45 às 20h', 'Ado&adu seg e qua – 18h45 às 20h', 0),
 ('matriz', 'Seg e qua – 20h às 21h15', 'Ado&adu seg e qua – 20h às 21h15', 1),
 ('matriz', 'Ter e qui – 8h às 9h15', 'Ado&adu ter e qui – 8h às 9h15', 2),
 ('matriz', 'Ter e qui – 19h30 às 20h45', 'Ado&adu ter e qui – 19h30 às 20h45', 3),
 ('matriz', 'Sáb – 11h às 12h15', 'Ado&adu sáb – 11h às 12h15', 4)
) as v(nucleo,titulo,valor,ordem) where c.nome='Ado&adu';
insert into public.turmas_horarios (categoria_id, nucleo, titulo, valor, ordem)
select c.id, v.nucleo, v.titulo, v.valor, v.ordem from public.turmas_categoria c cross join (values
 ('minimundo', 'Ter e qui – 8h10 às 8h40', 'MiniMundo Infantil ter e qui – 8h10 às 8h40', 0)
) as v(nucleo,titulo,valor,ordem) where c.nome='Infantil';
commit;
