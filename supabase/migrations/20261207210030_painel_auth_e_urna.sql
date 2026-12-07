begin;

create table public.admin_panel_access (
  user_id uuid not null references auth.users(id) on delete cascade,
  panel text not null check (panel in ('institucional', 'agenda', 'obras', 'noticias', 'vocacional', 'doacoes', 'cipaa', 'hospital', 'encontro2026')),
  primary key (user_id, panel)
);
alter table public.admin_panel_access enable row level security;
revoke all on public.admin_panel_access from public, anon, authenticated;
grant select on public.admin_panel_access to authenticated;
create policy "Conta consulta seus painéis" on public.admin_panel_access
  for select to authenticated using (user_id = (select auth.uid()));

create function public.can_access_admin_panel(p_panel text)
returns boolean
language sql stable
set search_path = ''
as $$
  select exists (
    select 1 from public.admin_panel_access
    where user_id = (select auth.uid()) and panel = p_panel
  );
$$;
revoke all on function public.can_access_admin_panel(text) from public, anon, authenticated;
grant execute on function public.can_access_admin_panel(text) to authenticated;

drop policy "admin escreve" on public.institucional_sobre;
create policy "Painel institucional" on public.institucional_sobre
  for all to authenticated using ((select public.can_access_admin_panel('institucional'))) with check ((select public.can_access_admin_panel('institucional')));

drop policy "admin escreve" on public.banners;
create policy "Painel institucional" on public.banners
  for all to authenticated using ((select public.can_access_admin_panel('institucional'))) with check ((select public.can_access_admin_panel('institucional')));

drop policy "admin escreve" on public.irmas;
create policy "Painel institucional" on public.irmas
  for all to authenticated using ((select public.can_access_admin_panel('institucional'))) with check ((select public.can_access_admin_panel('institucional')));

drop policy "admin escreve" on public.madres_gerais;
create policy "Painel institucional" on public.madres_gerais
  for all to authenticated using ((select public.can_access_admin_panel('institucional'))) with check ((select public.can_access_admin_panel('institucional')));

drop policy "admin escreve" on public.memorial_falecidas;
create policy "Painel institucional" on public.memorial_falecidas
  for all to authenticated using ((select public.can_access_admin_panel('institucional'))) with check ((select public.can_access_admin_panel('institucional')));

drop policy "admin escreve" on public.liturgia_reflexao;
create policy "Painel institucional" on public.liturgia_reflexao
  for all to authenticated using ((select public.can_access_admin_panel('institucional'))) with check ((select public.can_access_admin_panel('institucional')));

drop policy "admin escreve" on public.causa_dom_campelo;
create policy "Painel institucional" on public.causa_dom_campelo
  for all to authenticated using ((select public.can_access_admin_panel('institucional'))) with check ((select public.can_access_admin_panel('institucional')));

drop policy "admin escreve" on public.gracas_dom_campelo;
create policy "Painel institucional" on public.gracas_dom_campelo
  for all to authenticated using ((select public.can_access_admin_panel('institucional'))) with check ((select public.can_access_admin_panel('institucional')));

drop policy "admin gerencia" on public.mensagens_contato;
create policy "Painel institucional" on public.mensagens_contato
  for all to authenticated using ((select public.can_access_admin_panel('institucional'))) with check ((select public.can_access_admin_panel('institucional')));

drop policy "Administradores podem gerenciar conteúdo" on public.page_content;
create policy "Painel institucional" on public.page_content
  for all to authenticated using ((select public.can_access_admin_panel('institucional'))) with check ((select public.can_access_admin_panel('institucional')));

drop policy "Escrita para autenticados" on public.site_config;
create policy "Painel institucional" on public.site_config
  for all to authenticated using ((select public.can_access_admin_panel('institucional'))) with check ((select public.can_access_admin_panel('institucional')));

drop policy "admin escreve" on public.agenda_eventos;
create policy "Painel agenda" on public.agenda_eventos
  for all to authenticated using ((select public.can_access_admin_panel('agenda'))) with check ((select public.can_access_admin_panel('agenda')));

drop policy "Acesso total para usuários autenticados" on public.agenda_events;
create policy "Painel agenda" on public.agenda_events
  for all to authenticated using ((select public.can_access_admin_panel('agenda'))) with check ((select public.can_access_admin_panel('agenda')));

drop policy "admin escreve" on public.obras_sociais;
create policy "Painel obras" on public.obras_sociais
  for all to authenticated using ((select public.can_access_admin_panel('obras'))) with check ((select public.can_access_admin_panel('obras')));

drop policy "admin escreve" on public.casas_missao;
create policy "Painel obras" on public.casas_missao
  for all to authenticated using ((select public.can_access_admin_panel('obras'))) with check ((select public.can_access_admin_panel('obras')));

drop policy "admin escreve" on public.noticias;
create policy "Painel noticias" on public.noticias
  for all to authenticated using ((select public.can_access_admin_panel('noticias'))) with check ((select public.can_access_admin_panel('noticias')));

drop policy "admin gerencia" on public.inscricoes_vocacionais;
create policy "Painel vocacional" on public.inscricoes_vocacionais
  for all to authenticated using ((select public.can_access_admin_panel('vocacional'))) with check ((select public.can_access_admin_panel('vocacional')));

drop policy "admin escreve" on public.causas_doacao;
create policy "Painel doacoes" on public.causas_doacao
  for all to authenticated using ((select public.can_access_admin_panel('doacoes'))) with check ((select public.can_access_admin_panel('doacoes')));

drop policy "admin gerencia" on public.compromissos_doacao;
create policy "Painel doacoes" on public.compromissos_doacao
  for all to authenticated using ((select public.can_access_admin_panel('doacoes'))) with check ((select public.can_access_admin_panel('doacoes')));

drop policy "somente admin" on public.tarefas_concluidas;
create policy "Painel doacoes" on public.tarefas_concluidas
  for all to authenticated using ((select public.can_access_admin_panel('doacoes'))) with check ((select public.can_access_admin_panel('doacoes')));

drop policy "admin escreve" on public.cipaa_candidatos;
create policy "Painel cipaa" on public.cipaa_candidatos
  for all to authenticated using ((select public.can_access_admin_panel('cipaa'))) with check ((select public.can_access_admin_panel('cipaa')));

drop policy "somente admin" on public.cipaa_eleitores_aptos;
create policy "Painel cipaa" on public.cipaa_eleitores_aptos
  for select to authenticated using ((select public.can_access_admin_panel('cipaa')));

drop policy "admin escreve" on public.cipaa_config;
create policy "Painel cipaa" on public.cipaa_config
  for all to authenticated using ((select public.can_access_admin_panel('cipaa'))) with check ((select public.can_access_admin_panel('cipaa')));

drop policy "admin escreve" on public.hmsm_indicadores_mensais;
create policy "Painel hospital" on public.hmsm_indicadores_mensais
  for all to authenticated using ((select public.can_access_admin_panel('hospital'))) with check ((select public.can_access_admin_panel('hospital')));

drop policy "admin escreve" on public.encontro_2026_config;
create policy "Painel encontro2026" on public.encontro_2026_config
  for all to authenticated using ((select public.can_access_admin_panel('encontro2026'))) with check ((select public.can_access_admin_panel('encontro2026')));

drop policy "admin gerencia" on public.encontro_2026_checkins;
create policy "Painel encontro2026" on public.encontro_2026_checkins
  for all to authenticated using ((select public.can_access_admin_panel('encontro2026'))) with check ((select public.can_access_admin_panel('encontro2026')));

revoke insert, update, delete, truncate on public.cipaa_config from public, anon, authenticated;
grant update (eleicao_liberada, updated_at) on public.cipaa_config to authenticated;

revoke all on public.configuracoes_acesso from public, anon, authenticated;
revoke all on public.cipaa_eleitores_aptos from public, anon, authenticated;
grant select on public.cipaa_eleitores_aptos to authenticated;

drop policy "admin gerencia votos" on public.cipaa_votos;
drop policy "admin le votos" on public.cipaa_votos;
revoke all on public.cipaa_votos from public, anon, authenticated;
grant select (candidato_id) on public.cipaa_votos to authenticated;
create policy "Painel cipaa consulta votos após o encerramento" on public.cipaa_votos
  for select to authenticated using (
    (select public.can_access_admin_panel('cipaa'))
    and exists (
      select 1 from public.cipaa_config c
      where c.id = 1 and statement_timestamp() >=
        (((c.data_inicio at time zone 'America/Sao_Paulo')::date + time '17:00')
          at time zone 'America/Sao_Paulo')
    )
  );

create function public.apuracao_cipaa()
returns table (candidato_id uuid, total bigint)
language sql stable
set search_path = ''
as $$
  select v.candidato_id, count(*) from public.cipaa_votos v
  where (select public.can_access_admin_panel('cipaa'))
  group by v.candidato_id;
$$;
revoke all on function public.apuracao_cipaa() from public, anon, authenticated;
grant execute on function public.apuracao_cipaa() to authenticated;

alter table public.cipaa_votos drop constraint cipaa_votos_candidato_id_fkey;
alter table public.cipaa_votos add constraint cipaa_votos_candidato_id_fkey
  foreign key (candidato_id) references public.cipaa_candidatos(id) on delete restrict;

revoke all on public.cipaa_candidatos from public, anon;
drop policy "leitura publica" on public.cipaa_candidatos;

create function public.listar_candidaturas_cipaa()
returns table (id uuid, nome text, foto_url text, funcao text)
language sql stable security definer
set search_path = ''
as $$
  select c.id, c.nome, c.foto_url, c.funcao from public.cipaa_candidatos c
  order by c.nome;
$$;
revoke all on function public.listar_candidaturas_cipaa() from public, anon, authenticated;
grant execute on function public.listar_candidaturas_cipaa() to anon, authenticated;

drop policy "Permitir delecao em images" on storage.objects;
drop policy "Permitir upload publico em images" on storage.objects;
drop policy "imagens admin apaga" on storage.objects;
drop policy "imagens admin atualiza" on storage.objects;
drop policy "imagens admin insere" on storage.objects;
drop policy "Envio materiais encontro 2026" on storage.objects;
drop policy "Remocao materiais encontro 2026" on storage.objects;

create policy "Envio de imagens por painel" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'images' and (storage.foldername(name))[1] in ('institucional', 'obras', 'noticias')
    and public.can_access_admin_panel((storage.foldername(name))[1])
  );
create policy "Envio de fotos CIPAA" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'cipaa-fotos' and (storage.foldername(name))[1] = 'candidatos'
    and (select public.can_access_admin_panel('cipaa'))
  );
create policy "Leitura de fotos CIPAA" on storage.objects
  for select to anon, authenticated using (bucket_id = 'cipaa-fotos');
create policy "Envio de materiais do encontro" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'materiais-encontro-2026' and (select public.can_access_admin_panel('encontro2026'))
  );
create policy "Remoção de materiais do encontro" on storage.objects
  for delete to authenticated using (
    bucket_id = 'materiais-encontro-2026' and (select public.can_access_admin_panel('encontro2026'))
  );

create or replace function public.validar_eleitor(p_matricula text)
returns jsonb
language sql stable security definer
set search_path = ''
as $$
  select jsonb_build_object('ja_votou', coalesce(e.ja_votou, false))
  from public.cipaa_config c
  join public.cipaa_eleitores_aptos e on e.matricula = btrim(p_matricula)
  where c.id = 1 and c.eleicao_liberada
    and statement_timestamp() >= c.data_inicio
    and statement_timestamp() <
      (((c.data_inicio at time zone 'America/Sao_Paulo')::date + time '17:00')
        at time zone 'America/Sao_Paulo');
$$;

create or replace function public.registrar_voto(
  p_matricula text, p_candidato_id text,
  p_dispositivo text default null, p_sessao text default null
)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  configuracao public.cipaa_config%rowtype;
  agora timestamptz;
begin
  -- Mantém o estado da liberação estável durante o registro.
  select * into configuracao from public.cipaa_config where id = 1 for share;
  if not found or configuracao.eleicao_liberada is distinct from true
      or configuracao.data_inicio is null then
    raise exception 'Votação indisponível';
  end if;

  perform 1 from public.cipaa_eleitores_aptos
  where matricula = btrim(p_matricula) and ja_votou is distinct from true
  for update;
  if not found then
    raise exception 'Eleitor não encontrado ou voto já registrado';
  end if;

  agora := clock_timestamp();
  if agora < configuracao.data_inicio or agora >=
      (((configuracao.data_inicio at time zone 'America/Sao_Paulo')::date + time '17:00')
        at time zone 'America/Sao_Paulo') then
    raise exception 'Votação indisponível';
  end if;

  if p_candidato_id is null then
    insert into public.cipaa_votos (candidato_id) values (null);
  else
    insert into public.cipaa_votos (candidato_id)
      select id from public.cipaa_candidatos where id::text = p_candidato_id;
    if not found then
      raise exception 'Candidato inválido';
    end if;
  end if;

  update public.cipaa_eleitores_aptos
  set ja_votou = true, data_voto = agora,
      dispositivo_voto = left(p_dispositivo, 120), sessao_urna_id = left(p_sessao, 64)
  where matricula = btrim(p_matricula);
end;
$$;

revoke all on function public.validar_eleitor(text) from public, anon, authenticated;
revoke all on function public.registrar_voto(text, text, text, text) from public, anon, authenticated;
grant execute on function public.validar_eleitor(text) to anon, authenticated;
grant execute on function public.registrar_voto(text, text, text, text) to anon, authenticated;

commit;
