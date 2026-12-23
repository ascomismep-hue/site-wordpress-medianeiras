import { useState } from "react";
import { supabase } from "@/api/supabaseClient";
import { aspectos, escala, perguntas } from "../data/avaliacaoEncontro";

const campo = "mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-slate-900";

export default function AvaliacaoEncontro() {
  const [visita, setVisita] = useState("");
  const [estado, setEstado] = useState("pronto");

  async function enviar(event) {
    event.preventDefault();
    if (estado === "enviando") return;
    const dados = new FormData(event.currentTarget);
    if (!dados.get("melhoria").trim()) {
      setEstado("melhoria-obrigatoria");
      return;
    }
    const unidade = String(dados.get("visita_unidade") ?? "").trim();
    if (visita === "participou" && !unidade) {
      setEstado("unidade-obrigatoria");
      return;
    }
    setEstado("enviando");
    try {
      const { error } = await supabase.from("avaliacoes_encontro").insert({
        visita_status: visita,
        visita_unidade: visita === "participou" ? unidade : null,
        visita_nota: visita === "participou" ? Number(dados.get("visita_nota")) : null,
        visita_comentario: visita === "participou" ? String(dados.get("visita_comentario") ?? "").trim() || null : null,
        funcao: dados.get("funcao") || null,
        nota: Number(dados.get("nota")),
        aspectos: aspectos.map((_, indice) => Number(dados.get(`aspecto-${indice}`))),
        ...Object.fromEntries(perguntas.map(([chave]) => [chave, dados.get(chave).trim() || null])),
      });
      setEstado(error ? "erro" : "enviado");
    } catch {
      setEstado("erro");
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:py-16">
      <header className="rounded-3xl bg-[#002845] p-6 text-white sm:p-10">
        <h1 className="text-3xl font-bold leading-tight sm:text-4xl">Avaliação do Encontro Institucional e das Visitas às Unidades</h1>
        <p className="mt-4 leading-relaxed text-sky-100">Sua avaliação vai ajudar a equipe a melhorar os próximos encontros e as visitas às unidades. O formulário não solicita nome nem e-mail.</p>
      </header>
      {estado === "enviado" ? (
        <p role="status" className="mt-6 rounded-2xl bg-emerald-50 p-6 font-semibold text-emerald-900">Avaliação enviada. Agradecemos sua participação!</p>
      ) : (
        <form onSubmit={enviar} className="mt-6 space-y-6 rounded-3xl border border-slate-200 bg-white p-5 sm:p-8">
          <label className="block font-semibold">Qual é sua função? <span className="font-normal text-slate-600">(opcional)</span>
            <select name="funcao" className={campo}>
              <option value="">Selecione</option>
              {["Coordenação", "Direção", "Prefiro não informar"].map((funcao) => <option key={funcao}>{funcao}</option>)}
            </select>
          </label>
          <h2 className="text-xl font-bold text-[#002845]">Encontro de coordenadores e diretores</h2>
          <label className="block font-semibold">Como você avalia o encontro de modo geral?
            <select name="nota" required className={campo}>
              <option value="">Selecione uma nota</option>
              {escala.map((rotulo, i) => <option key={rotulo} value={i + 1}>{i + 1} — {rotulo}</option>)}
            </select>
          </label>
          <fieldset className="space-y-4 rounded-2xl border border-slate-200 p-4">
            <legend className="px-2 font-bold text-[#002845]">Como você avalia os seguintes aspectos?</legend>
            {aspectos.map((aspecto, i) => (
              <label key={aspecto} className="block text-sm font-semibold">{aspecto}
                <select name={`aspecto-${i}`} required className={campo}>
                  <option value="">Selecione uma opção</option>
                  {escala.map((rotulo, j) => <option key={rotulo} value={j + 1}>{j + 1} — {rotulo}</option>)}
                  <option value="0">Não se aplica</option>
                </select>
              </label>
            ))}
          </fieldset>
          {perguntas.map(([chave, pergunta]) => (
            <label key={chave} className="block font-semibold">{pergunta} <span className="text-sm font-normal text-slate-600">{chave === "melhoria" ? "(obrigatória)" : "(opcional)"}</span>
              <textarea name={chave} required={chave === "melhoria"} maxLength={1500} rows={3} className={campo} />
            </label>
          ))}
          <fieldset className="space-y-4 rounded-2xl border border-slate-200 p-4">
            <legend className="px-2 text-lg font-bold text-[#002845]">Visitas às unidades</legend>
            <label className="block font-semibold">Você participou da visita à sua unidade?
              <select name="visita_status" required value={visita} onChange={(evento) => setVisita(evento.target.value)} className={campo}>
                <option value="">Selecione</option>
                <option value="participou">Sim, participei</option>
                <option value="nao_recebeu">Minha unidade não recebeu visita</option>
                <option value="nao_participou">Não participei da visita</option>
              </select>
            </label>
            {visita === "participou" && (
              <>
                <label className="block font-semibold">Qual unidade foi visitada?
                  <input name="visita_unidade" required maxLength={160} className={campo} />
                </label>
                <label className="block font-semibold">Como você avalia a visita à sua unidade?
                  <select name="visita_nota" required className={campo}>
                    <option value="">Selecione uma nota</option>
                    {escala.map((rotulo, i) => <option key={rotulo} value={i + 1}>{i + 1} — {rotulo}</option>)}
                  </select>
                </label>
                <label className="block font-semibold">O que funcionou bem na visita e o que poderia melhorar? <span className="text-sm font-normal text-slate-600">(opcional)</span>
                  <textarea name="visita_comentario" maxLength={1500} rows={3} className={campo} />
                </label>
              </>
            )}
          </fieldset>
          {estado === "unidade-obrigatoria" && <p role="alert" className="text-red-800">Informe a unidade visitada.</p>}
          {estado === "melhoria-obrigatoria" && <p role="alert" className="text-red-800">Responda à pergunta sobre o que podemos melhorar.</p>}
          {estado === "erro" && <p role="alert" className="text-red-800">Não foi possível enviar sua avaliação. Tente novamente.</p>}
          <button type="submit" disabled={estado === "enviando"} className="w-full rounded-xl bg-[#005a8d] px-5 py-3 font-bold text-white hover:bg-[#004068] disabled:opacity-60">
            {estado === "enviando" ? "Enviando…" : "Enviar avaliação"}
          </button>
        </form>
      )}
    </div>
  );
}
