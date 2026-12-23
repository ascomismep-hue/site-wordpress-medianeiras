alter table public.avaliacoes_encontro
  add column visita_status text,
  add column visita_unidade text check (char_length(visita_unidade) <= 160),
  add column visita_nota smallint,
  add column visita_comentario text check (char_length(visita_comentario) <= 1500),
  add constraint avaliacao_visita_coerente check ((
    (visita_status is null and visita_unidade is null and visita_nota is null and visita_comentario is null)
    or (visita_status in ('nao_recebeu', 'nao_participou') and visita_unidade is null and visita_nota is null and visita_comentario is null)
    or (visita_status = 'participou' and visita_unidade is not null and visita_unidade ~ '[^[:space:]]' and visita_nota is not null and visita_nota between 1 and 5)
  ) is true);
grant insert (visita_status, visita_unidade, visita_nota, visita_comentario)
  on public.avaliacoes_encontro to anon, authenticated;
