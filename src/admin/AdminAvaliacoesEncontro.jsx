import { useEffect, useState } from "react";
import { supabase } from "@/api/supabaseClient";
import { aspectos, escala, perguntas } from "../data/avaliacaoEncontro";

const limite = 25;
const dataHora = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" });

export default function AdminAvaliacoesEncontro() {
  const [pagina, setPagina] = useState(0);
  const [resultado, setResultado] = useState(null);

  useEffect(() => {
    let ativo = true;
    async function carregar() {
      const inicio = pagina * limite;
      const resposta = await supabase.from("avaliacoes_encontro")
        .select("id,enviado_em,funcao,nota,aspectos,contribuicao,melhoria,tema,visita_status,visita_unidade,visita_nota,visita_comentario", { count: "exact" })
        .order("enviado_em", { ascending: false }).order("id")
        .range(inicio, inicio + limite - 1);
      if (ativo) setResultado({ ...resposta, pagina });
    }
    carregar();
    return () => { ativo = false; };
  }, [pagina]);

  if (resultado?.pagina !== pagina) return <p role="status">Carregando avaliações…</p>;
  if (resultado.error) return <p role="alert">Não foi possível carregar as avaliações.</p>;

  return (
    <section className="space-y-4">
      <h2 className="text-2xl font-bold text-[#002845]">Avaliações do Encontro e das Visitas</h2>
      <p className="text-slate-700">{resultado.count} respostas recebidas</p>
      {resultado.data.map((resposta) => (
        <details key={resposta.id} className="rounded-xl border border-slate-200 bg-white p-4">
          <summary className="cursor-pointer font-semibold">{resposta.nota}/5 · {resposta.funcao || "Função não informada"} · {dataHora.format(new Date(resposta.enviado_em))}</summary>
          <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-[1fr_auto]">
            {aspectos.map((aspecto, i) => (
              <div key={aspecto} className="sm:contents">
                <dt>{aspecto}</dt><dd className="font-semibold">{resposta.aspectos[i] ? `${resposta.aspectos[i]} — ${escala[resposta.aspectos[i] - 1]}` : "Não se aplica"}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-4 space-y-1 border-t border-slate-200 pt-4 text-sm">
            <h3 className="font-bold">Visita à unidade</h3>
            {resposta.visita_status === "participou" ? (
              <>
                <p>{resposta.visita_unidade} · {resposta.visita_nota}/5</p>
                {resposta.visita_comentario && <p className="whitespace-pre-wrap break-words">{resposta.visita_comentario}</p>}
              </>
            ) : <p>{{
              nao_recebeu: "A unidade não recebeu visita.",
              nao_participou: "A pessoa não participou da visita.",
            }[resposta.visita_status] ?? "Sem avaliação da visita."}</p>}
          </div>
          {perguntas.map(([chave, pergunta]) => resposta[chave] && (
            <div key={chave} className="mt-4 text-sm"><h3 className="font-bold">{pergunta}</h3><p className="whitespace-pre-wrap break-words">{resposta[chave]}</p></div>
          ))}
        </details>
      ))}
      {resultado.count > limite && (
        <nav aria-label="Páginas de avaliações" className="flex gap-4">
          <button type="button" className="underline disabled:opacity-50" disabled={pagina === 0} onClick={() => setPagina(pagina - 1)}>Anterior</button>
          <button type="button" className="underline disabled:opacity-50" disabled={(pagina + 1) * limite >= resultado.count} onClick={() => setPagina(pagina + 1)}>Próxima</button>
        </nav>
      )}
    </section>
  );
}
