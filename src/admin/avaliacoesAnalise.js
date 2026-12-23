import { aspectos, escala, perguntas } from "../data/avaliacaoEncontro.js";

export const funcoes = ["Coordenação", "Direção", "Prefiro não informar", "Função não informada"];
export const visitas = {
  participou: "Participou da visita",
  nao_recebeu: "Unidade não recebeu visita",
  nao_participou: "Não participou da visita",
  sem_registro: "Sem registro de visita",
};
export const funcaoDe = (r) => r.funcao || "Função não informada";
export const visitaDe = (r) => Object.hasOwn(visitas, r.visita_status) ? r.visita_status : "sem_registro";
export const normalizar = (s) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().replace(/\s+/g, " ").toLocaleLowerCase("pt-BR");
export const unidadeDe = (r) => visitaDe(r) === "participou" && r.visita_unidade?.trim() ? r.visita_unidade.trim().replace(/\s+/g, " ") : "";
export const notaValida = (n) => Number.isInteger(n) && n >= 1 && n <= 5;
export const rotuloNota = (n) => notaValida(n) ? n + " — " + escala[n - 1] : n === 0 ? "Não se aplica" : "Não informado";
export const dataHora = (d) => new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" }).format(new Date(d));
export const decimal = (v) => v === null ? "—" : v.toLocaleString("pt-BR", { maximumFractionDigits: 1, minimumFractionDigits: 1 });
export const percentual = (n, total) => total ? Math.round(n / total * 100) + "%" : "—";
export function estatisticas(notas) {
  const validas = notas.filter(notaValida);
  const total = validas.length;
  const boas = validas.filter(n => n >= 4).length;
  return { total, boas, media: total ? validas.reduce((a,b) => a+b, 0) / total : null,
    distribuicao: escala.map((label,i) => ({ label, nota: i+1, total: validas.filter(n => n === i+1).length })) };
}
export function unidadesDe(rows) {
  const m = new Map();
  for (const r of rows) {
    const nome = unidadeDe(r), chave = normalizar(nome);
    if (!chave) continue;
    if (!m.has(chave)) m.set(chave, { chave, nome, notas: [] });
    m.get(chave).notas.push(r.visita_nota);
  }
  return [...m.values()].map(u => ({...u, ...estatisticas(u.notas)})).sort((a,b) => a.nome.localeCompare(b.nome, "pt-BR"));
}
export function filtrar(rows, {funcao, unidade, visita, busca}) {
  return rows.filter(r => (!funcao || funcaoDe(r) === funcao) && (!unidade || normalizar(unidadeDe(r)) === unidade)
    && (!visita || visitaDe(r) === visita)
    && (!busca || normalizar([funcaoDe(r), unidadeDe(r), visitas[visitaDe(r)], ...perguntas.map(([k])=>r[k]), r.visita_comentario].join(" ")).includes(normalizar(busca))));
}
export function analisar(rows) {
  return { encontro: estatisticas(rows.map(r => r.nota)),
    visita: estatisticas(rows.filter(r => visitaDe(r) === "participou").map(r => r.visita_nota)),
    aspectos: aspectos.map((label,i) => ({ label, ...estatisticas(rows.map(r => r.aspectos?.[i])), naoSeAplica: rows.filter(r => r.aspectos?.[i] === 0).length })),
    perfis: funcoes.map(label => ({ label, total: rows.filter(r => funcaoDe(r) === label).length })),
    participacao: Object.entries(visitas).map(([key,label]) => ({ label, total: rows.filter(r => visitaDe(r) === key).length })),
    unidades: unidadesDe(rows) };
}
export function csv(rows) {
  // Preserve text as text and neutralize spreadsheet formula injection.
  const celula = (v) => {
    const s = String(v ?? "");
    const safe = /^[\s\uFEFF]*[=+\-@]|^[\t\r\n]/u.test(s) ? "'" + s : s;
    return '"' + safe.replace(/"/g, '""') + '"';
  };
  const headers = ["Data de envio (Brasília)", "Função", "Nota do encontro", ...aspectos, ...perguntas.map(p => p[1]), "Participação na visita", "Unidade visitada", "Nota da visita", "Comentário da visita"];
  return "\uFEFF" + [headers, ...rows.map(r => [dataHora(r.enviado_em), funcaoDe(r), r.nota, ...aspectos.map((_,i) => rotuloNota(r.aspectos?.[i])), ...perguntas.map(([k])=>r[k]), visitas[visitaDe(r)], unidadeDe(r), r.visita_nota, r.visita_comentario])].map(row => row.map(celula).join(";")).join("\r\n");
}
