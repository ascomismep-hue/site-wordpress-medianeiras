drop policy if exists "leitura publica" on public.gracas_dom_campelo;
drop policy if exists "leitura publica" on public.irmas;
revoke select on public.gracas_dom_campelo, public.irmas from anon;

create policy "Envio publico de testemunho" on public.gracas_dom_campelo
for insert to anon, authenticated
with check (
  char_length(btrim(nome_devoto)) between 1 and 160
  and char_length(btrim(telefone)) between 8 and 32
  and char_length(btrim(relato)) between 1 and 5000
  and coalesce(char_length(cidade_estado),0) <= 160
);
grant insert (nome_devoto, telefone, cidade_estado, relato) on public.gracas_dom_campelo to anon;

create or replace function public.irmas_diretorio_publico()
returns table(id integer, nome text, foto_url text)
language sql stable security definer set search_path = ''
as $$
  select i.id,i.nome,i.foto_url from public.irmas i order by i.nome,i.id
$$;
create or replace function public.irmas_aniversariantes_hoje()
returns table(id integer, nome text, foto_url text)
language sql stable security definer set search_path = ''
as $$
  select i.id,i.nome,i.foto_url from public.irmas i
  where i.data_nascimento ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
    and substring(i.data_nascimento,6,5) = to_char(statement_timestamp() at time zone 'America/Sao_Paulo','MM-DD')
  order by i.nome,i.id
$$;
revoke all on function public.irmas_diretorio_publico(), public.irmas_aniversariantes_hoje() from public;
grant execute on function public.irmas_diretorio_publico(), public.irmas_aniversariantes_hoje() to anon, authenticated;
