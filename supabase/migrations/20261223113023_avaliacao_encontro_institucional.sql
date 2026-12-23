create table public.avaliacoes_encontro (
  id uuid primary key default gen_random_uuid(),
  enviado_em timestamptz not null default now(),
  funcao text check (funcao in ('Coordenação','Direção','Prefiro não informar')),
  nota smallint not null check (nota between 1 and 5),
  aspectos smallint[] not null check (
    array_ndims(aspectos) = 1 and cardinality(aspectos) = 5
    and array_position(aspectos, null) is null
    and aspectos <@ array[0,1,2,3,4,5]::smallint[]
  ),
  contribuicao text check (char_length(contribuicao) <= 1500),
  melhoria text check (char_length(melhoria) <= 1500),
  tema text check (char_length(tema) <= 1500)
);
alter table public.avaliacoes_encontro enable row level security;
revoke all on public.avaliacoes_encontro from public, anon, authenticated;
grant insert (funcao, nota, aspectos, contribuicao, melhoria, tema) on public.avaliacoes_encontro to anon, authenticated;
grant select on public.avaliacoes_encontro to authenticated;
create policy "Enviar avaliação" on public.avaliacoes_encontro for insert to anon, authenticated with check (true);
create policy "Equipe institucional consulta avaliações" on public.avaliacoes_encontro for select to authenticated using ((select public.can_access_admin_panel('institucional')));
