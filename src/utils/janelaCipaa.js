export const FUSO_BRASILIA = "America/Sao_Paulo";
export const ABERTURA_CIPAA = "2026-12-10T07:00:00-03:00";

const formatadorData = new Intl.DateTimeFormat("en-CA", {
  timeZone: FUSO_BRASILIA,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function obterDataBrasilia(data = new Date()) {
  const partes = Object.fromEntries(formatadorData.formatToParts(data)
    .filter(({ type }) => type !== "literal")
    .map(({ type, value }) => [type, value]));
  return `${partes.year}-${partes.month}-${partes.day}`;
}

export function avaliarJanelaBrasilia(dataAbertura, agora = new Date()) {
  const inicio = new Date(dataAbertura || ABERTURA_CIPAA);
  const abertura = Number.isNaN(inicio.getTime()) ? new Date(ABERTURA_CIPAA) : inicio;
  const diaEleicaoIso = obterDataBrasilia(abertura);
  const encerramentoMs = Date.parse(`${diaEleicaoIso}T17:00:00-03:00`);
  const antesDeAbrir = agora < abertura;
  const alvo = antesDeAbrir ? abertura.getTime() : encerramentoMs;
  const segundos = Math.floor(Math.max(0, alvo - agora.getTime()) / 1000);

  return {
    antesDeAbrir,
    encerradaPorHorario: agora.getTime() >= encerramentoMs,
    diaEleicaoIso,
    contagem: {
      dias: Math.floor(segundos / 86400),
      horas: Math.floor(segundos / 3600) % 24,
      minutos: Math.floor(segundos / 60) % 60,
      segundos: segundos % 60,
      expirado: agora.getTime() >= alvo,
    },
  };
}
