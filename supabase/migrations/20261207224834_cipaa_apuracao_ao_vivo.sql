begin;

alter table public.cipaa_config
  add column apuracao_ao_vivo boolean not null default false;

drop policy "Painel cipaa" on public.cipaa_eleitores_aptos;
create policy "Painel cipaa com lista nominal protegida" on public.cipaa_eleitores_aptos
  for select to authenticated using (
    (select public.can_access_admin_panel('cipaa'))
    and exists (
      select 1 from public.cipaa_config c where c.id = 1
        and (not c.apuracao_ao_vivo
          or statement_timestamp() >=
            (((c.data_inicio at time zone 'America/Sao_Paulo')::date + time '17:00')
              at time zone 'America/Sao_Paulo'))
    )
  );

drop policy "Painel cipaa consulta votos após o encerramento" on public.cipaa_votos;
revoke select (candidato_id) on public.cipaa_votos from authenticated;

create or replace function public.apuracao_cipaa()
returns table (candidato_id uuid, total bigint)
language sql stable security definer
set search_path = ''
as $$
  select v.candidato_id, count(*)
  from public.cipaa_votos v
  where (select public.can_access_admin_panel('cipaa'))
    and exists (
      select 1 from public.cipaa_config c where c.id = 1
        and (statement_timestamp() >=
          (((c.data_inicio at time zone 'America/Sao_Paulo')::date + time '17:00')
            at time zone 'America/Sao_Paulo')
          or (c.apuracao_ao_vivo and statement_timestamp() >= c.data_inicio))
    )
  group by v.candidato_id;
$$;

create function public.resumo_cipaa()
returns table (aptos bigint, presentes bigint, lista_disponivel boolean, apuracao_disponivel boolean, encerrada boolean)
language sql stable security definer
set search_path = ''
as $$
  select totais.aptos, totais.presentes,
    not c.apuracao_ao_vivo or janela.encerrada,
    janela.encerrada or (c.apuracao_ao_vivo and janela.iniciada),
    janela.encerrada
  from public.cipaa_config c
  cross join lateral (
    select statement_timestamp() >= c.data_inicio as iniciada,
      statement_timestamp() >=
        (((c.data_inicio at time zone 'America/Sao_Paulo')::date + time '17:00')
          at time zone 'America/Sao_Paulo') as encerrada
  ) janela
  cross join (
    select count(*) aptos, count(*) filter (where ja_votou) presentes
    from public.cipaa_eleitores_aptos
  ) totais
  where c.id = 1 and c.data_inicio is not null
    and (select public.can_access_admin_panel('cipaa'));
$$;

revoke all on function public.resumo_cipaa() from public, anon, authenticated;
grant execute on function public.resumo_cipaa() to authenticated;
revoke all on function public.apuracao_cipaa() from public, anon, authenticated;
grant execute on function public.apuracao_cipaa() to authenticated;

create or replace function public.validar_eleitor(p_matricula text)
returns jsonb
language sql stable security definer
set search_path = ''
as $$
  select jsonb_build_object('ja_votou', not c.apuracao_ao_vivo and coalesce(e.ja_votou, false))
  from public.cipaa_config c
  join public.cipaa_eleitores_aptos e on e.matricula = btrim(p_matricula)
  where c.id = 1 and c.eleicao_liberada
    and statement_timestamp() >= c.data_inicio
    and statement_timestamp() <
      (((c.data_inicio at time zone 'America/Sao_Paulo')::date + time '17:00')
        at time zone 'America/Sao_Paulo');
$$;

commit;
