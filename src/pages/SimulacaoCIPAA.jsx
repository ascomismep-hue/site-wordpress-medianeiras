import { useMemo, useRef, useState } from "react";
import VotacaoCIPAA from "./VotacaoCIPAA";
import { ABERTURA_CIPAA } from "../utils/janelaCipaa.js";

const candidaturas = [
  { id: "1", nome: "Ana Exemplo", funcao: "Unidade A" },
  { id: "2", nome: "Marcos Exemplo", funcao: "Unidade B" },
  { id: "3", nome: "Lia Exemplo", funcao: "Unidade C" },
];
const matriculas = new Set(["900001", "900002", "900003"]);
const agora = () => new Date(Date.parse(ABERTURA_CIPAA) + 3 * 60 * 60 * 1000);
const identificarUrna = () => ({
  sessao_urna_id: "URNA-TESTE",
  dispositivo_voto: "Simulação",
});

export default function SimulacaoCIPAA() {
  const [liberada, setLiberada] = useState(false);
  const [total, setTotal] = useState(0);
  const [sessao, setSessao] = useState(0);
  const presencas = useRef(new Set());

  const api = useMemo(() => ({
    from() {
      const consulta = {
        select: () => consulta,
        eq: () => consulta,
        maybeSingle: async () => ({
          data: { data_inicio: ABERTURA_CIPAA, eleicao_liberada: liberada },
          error: null,
        }),
      };
      return consulta;
    },
    async rpc(operacao, args = {}) {
      if (operacao === "listar_candidaturas_cipaa") return { data: candidaturas };
      const { p_matricula: matricula, p_candidato_id: candidato } = args;
      const apto = liberada && matriculas.has(matricula);
      const jaVotou = presencas.current.has(matricula);

      if (operacao === "validar_eleitor") {
        return { data: apto ? { ja_votou: jaVotou } : null };
      }
      if (operacao === "registrar_voto" && apto && !jaVotou
        && (candidato === null || candidaturas.some(({ id }) => id === candidato))) {
        presencas.current.add(matricula);
        setTotal(presencas.current.size);
        return { error: null };
      }
      return { error: new Error("Voto recusado pela urna de teste.") };
    },
  }), [liberada]);

  return (
    <>
      <section className="mx-auto mt-8 max-w-4xl space-y-3 rounded-2xl border border-amber-200 bg-amber-50 p-5">
        <h1 className="text-xl font-bold text-[#005a8d]">Simulação da CIPAA</h1>
        <p>Use as matrículas fictícias <strong>900001, 900002 ou 900003</strong>. O horário simulado é 10h de Brasília.</p>
        <p role="status">{liberada ? "Urna de teste liberada" : "Urna de teste bloqueada"} · Votos de teste: {total}</p>
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={() => setLiberada(!liberada)}
            className="rounded-xl bg-[#005a8d] px-4 py-2 font-bold text-white">
            {liberada ? "Bloquear urna de teste" : "Liberar urna de teste"}
          </button>
          <button type="button" onClick={() => {
            presencas.current.clear();
            setTotal(0);
            setLiberada(false);
            setSessao((atual) => atual + 1);
          }} className="rounded-xl border border-[#005a8d] px-4 py-2 font-bold text-[#005a8d]">
            Reiniciar simulação
          </button>
        </div>
      </section>
      <VotacaoCIPAA key={sessao} api={api} agora={agora} identificarUrna={identificarUrna} />
    </>
  );
}
