alter table public.avaliacoes_encontro add constraint avaliacoes_encontro_melhoria_obrigatoria check (melhoria is not null and melhoria ~ '[^[:space:]]') not valid;
