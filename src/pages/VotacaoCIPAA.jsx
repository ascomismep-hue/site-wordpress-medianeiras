import { useState, useEffect } from "react";
import { supabase } from "@/api/supabaseClient";
import {
  ShieldCheck,
  UserCheck,
  Vote,
  CheckCircle2,
  Loader2,
  AlertCircle,
  ShieldAlert,
  FileX,
  HelpCircle,
  X,
  Lock,
  Clock,
  Users,
  LogOut,
} from "lucide-react";

const FUSO_BRASILIA = "America/Sao_Paulo";

function obterInfoDispositivoUrna() {
  let sessaoId = localStorage.getItem("cipaa_urna_device_id");
  if (!sessaoId) {
    sessaoId =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID().slice(0, 8).toUpperCase()
        : Math.random().toString(36).substring(2, 10).toUpperCase();
    localStorage.setItem("cipaa_urna_device_id", sessaoId);
  }

  const ua = navigator.userAgent || "";
  const dispositivo = /Android/i.test(ua)
    ? "Android"
    : /iPhone|iPad|iPod/i.test(ua)
    ? "iPhone / iPad"
    : /Windows/i.test(ua)
    ? "Windows"
    : /Mac/i.test(ua)
    ? "Mac"
    : "Navegador Web";

  const navegador = /Edg/i.test(ua)
    ? "Edge"
    : /Chrome/i.test(ua)
    ? "Chrome"
    : /Safari/i.test(ua)
    ? "Safari"
    : /Firefox/i.test(ua)
    ? "Firefox"
    : "Outro";

  return {
    sessao_urna_id: `URNA-${sessaoId}`,
    dispositivo_voto: `${dispositivo} (${navegador})`,
  };
}

function obterPartesBrasilia(data = new Date()) {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: FUSO_BRASILIA,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });

  const partes = Object.fromEntries(
    formatter
      .formatToParts(data)
      .filter((p) => p.type !== "literal")
      .map((p) => [p.type, p.value])
  );

  return {
    ano: Number(partes.year),
    mes: Number(partes.month),
    dia: Number(partes.day),
    hora: Number(partes.hour),
    minuto: Number(partes.minute),
    segundo: Number(partes.second),
    dataIsoBrasilia: `${partes.year}-${partes.month}-${partes.day}`,
    segundosDesdeMeiaNoite:
      Number(partes.hour) * 3600 +
      Number(partes.minute) * 60 +
      Number(partes.segundo),
  };
}

function avaliarJanelaBrasilia(dataAberturaIso, agora = new Date()) {
  const agoraBr = obterPartesBrasilia(agora);

  // Data de referência do dia da votação (ex.: "2026-12-10") em Brasília
  let diaEleicaoIso = "2026-12-10";
  if (dataAberturaIso) {
    const parsed = new Date(dataAberturaIso);
    if (!Number.isNaN(parsed.getTime())) {
      diaEleicaoIso = obterPartesBrasilia(parsed).dataIsoBrasilia;
    } else if (/^\d{4}-\d{2}-\d{2}/.test(dataAberturaIso)) {
      diaEleicaoIso = dataAberturaIso.slice(0, 10);
    }
  }

  // 17:00:00 no horário de Brasília = 61200 segundos desde 00:00:00
  const LIMITE_17H_SEGUNDOS = 17 * 3600;

  // Monta timestamp exato das 17h00 BRT (-03:00) para contagem regressiva
  const encerramento17hMs = new Date(
    `${diaEleicaoIso}T17:00:00-03:00`
  ).getTime();
  const aberturaMs = new Date(`${diaEleicaoIso}T07:00:00-03:00`).getTime();

  const antesDoDia = agoraBr.dataIsoBrasilia < diaEleicaoIso;
  const depoisDoDia = agoraBr.dataIsoBrasilia > diaEleicaoIso;
  const apos17hNoDia =
    agoraBr.dataIsoBrasilia === diaEleicaoIso &&
    agoraBr.segundosDesdeMeiaNoite >= LIMITE_17H_SEGUNDOS;

  const encerradaPorHorario = depoisDoDia || apos17hNoDia;
  const antesDeAbrir = antesDoDia;

  const alvoContagem = antesDeAbrir ? aberturaMs : encerramento17hMs;
  const diferenca = Math.max(0, alvoContagem - agora.getTime());

  return {
    encerradaPorHorario,
    antesDeAbrir,
    diaEleicaoIso,
    contagem: {
      dias: Math.floor(diferenca / (1000 * 60 * 60 * 24)),
      horas: Math.floor((diferenca / (1000 * 60 * 60)) % 24),
      minutos: Math.floor((diferenca / (1000 * 60)) % 60),
      segundos: Math.floor((diferenca / 1000) % 60),
      expirado: diferenca <= 0,
    },
  };
}

export default function VotacaoCIPAA() {
  const [matricula, setMatricula] = useState("");
  const [eleitorValidado, setEleitorValidado] = useState(null);
  const [identidadeConfirmada, setIdentidadeConfirmada] = useState(false);

  const [candidatos, setCandidatos] = useState([]);
  const [candidatoSelecionado, setCandidatoSelecionado] = useState(null);
  const [mostrarModalConfirmacao, setMostrarModalConfirmacao] = useState(false);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState("");
  const [votacaoConcluida, setVotacaoConcluida] = useState(false);
  const [tempoRestante, setTempoRestante] = useState(10);

  // 'verificando', 'aberta', 'bloqueada_manual', 'encerrada_17h'
  const [statusEleicao, setStatusEleicao] = useState("verificando");
  const [liberadaNoPainel, setLiberadaNoPainel] = useState(false);

  // Data oficial conforme Edital (10/12/2026 às 07h00, encerrando às 17h00 Brasília)
  const [dataAbertura, setDataAbertura] = useState("2026-12-10T07:00:00-03:00");
  const [janelaBrasilia, setJanelaBrasilia] = useState(() =>
    avaliarJanelaBrasilia("2026-12-10T07:00:00-03:00")
  );

  // Atualiza relógio/regra de 17h de Brasília a cada segundo
  useEffect(() => {
    const atualizarJanela = () => {
      const info = avaliarJanelaBrasilia(dataAbertura, new Date());
      setJanelaBrasilia(info);

      if (info.encerradaPorHorario) {
        setStatusEleicao("encerrada_17h");
        setEleitorValidado(null);
        setIdentidadeConfirmada(false);
        setCandidatoSelecionado(null);
        setMostrarModalConfirmacao(false);
      } else if (liberadaNoPainel) {
        setStatusEleicao("aberta");
      } else if (statusEleicao !== "verificando") {
        setStatusEleicao("bloqueada_manual");
      }
    };

    atualizarJanela();
    const timer = setInterval(atualizarJanela, 1000);
    return () => clearInterval(timer);
  }, [dataAbertura, liberadaNoPainel, statusEleicao]);

  // Consulta o status da eleição no Supabase (pausa enquanto há eleitor na cabine)
  useEffect(() => {
    if (identidadeConfirmada || votacaoConcluida) return;

    let ativo = true;

    async function verificarStatusEleicao() {
      try {
        const { data: configData } = await supabase
          .from("cipaa_config")
          .select("*")
          .eq("id", 1)
          .maybeSingle();

        if (!ativo) return;

        const dataInicioRef = configData?.data_inicio || "2026-12-10T07:00:00-03:00";
        setDataAbertura(dataInicioRef);

        const estaLiberada = Boolean(configData?.eleicao_liberada);
        setLiberadaNoPainel(estaLiberada);

        const info = avaliarJanelaBrasilia(dataInicioRef, new Date());
        setJanelaBrasilia(info);

        if (info.encerradaPorHorario) {
          setStatusEleicao("encerrada_17h");
        } else if (estaLiberada) {
          setStatusEleicao("aberta");
        } else {
          setStatusEleicao("bloqueada_manual");
        }
      } catch (err) {
        console.error("Erro ao verificar status da eleição:", err);
        if (ativo) {
          const info = avaliarJanelaBrasilia(dataAbertura, new Date());
          setStatusEleicao(
            info.encerradaPorHorario ? "encerrada_17h" : "bloqueada_manual"
          );
        }
      }
    }

    verificarStatusEleicao();
    const interval = setInterval(verificarStatusEleicao, 5000);

    return () => {
      ativo = false;
      clearInterval(interval);
    };
  }, [identidadeConfirmada, votacaoConcluida, dataAbertura]);

  // Carregar candidatos
  useEffect(() => {
    let ativo = true;

    async function carregarCandidatos() {
      const { data, error } = await supabase
        .from("cipaa_candidatos")
        .select("*")
        .order("nome");

      if (ativo && !error && data) {
        setCandidatos(data);
      }
    }

    carregarCandidatos();
    return () => {
      ativo = false;
    };
  }, []);

  const resetarCabineCompleta = () => {
    setVotacaoConcluida(false);
    setEleitorValidado(null);
    setIdentidadeConfirmada(false);
    setMatricula("");
    setCandidatoSelecionado(null);
    setMostrarModalConfirmacao(false);
    setErro("");
    setTempoRestante(10);
  };

  // Temporizador de reinício após o voto
  useEffect(() => {
    if (!votacaoConcluida) return;

    if (tempoRestante === 0) {
      resetarCabineCompleta();
      return;
    }

    const timer = setTimeout(() => {
      setTempoRestante((prev) => prev - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [votacaoConcluida, tempoRestante]);

  const handleValidarMatricula = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErro("");

    if (avaliarJanelaBrasilia(dataAbertura, new Date()).encerradaPorHorario) {
      setStatusEleicao("encerrada_17h");
      setLoading(false);
      return;
    }

    const matriculaLimpa = matricula.trim();

    if (!matriculaLimpa) {
      setErro("Por favor, digite uma matrícula válida.");
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from("cipaa_eleitores_aptos")
        .select("*")
        .eq("matricula", matriculaLimpa)
        .maybeSingle();

      if (error || !data) {
        setErro("Matrícula não encontrada no banco de dados de colaboradores aptos.");
      } else if (data.ja_votou) {
        setErro("Esta matrícula já registrou o seu voto neste processo eleitoral.");
      } else {
        setEleitorValidado(data);
        setIdentidadeConfirmada(false);
      }
    } catch (err) {
      console.error("Erro na validação:", err);
      setErro("Ocorreu um erro ao validar a matrícula. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmarIdentidade = () => {
    if (avaliarJanelaBrasilia(dataAbertura, new Date()).encerradaPorHorario) {
      setStatusEleicao("encerrada_17h");
      return;
    }
    setErro("");
    setIdentidadeConfirmada(true);
  };

  const handleIniciarConfirmacao = () => {
    if (candidatoSelecionado === null) {
      setErro("Por favor, selecione um candidato ou a opção de Voto em Branco.");
      return;
    }
    setErro("");
    setMostrarModalConfirmacao(true);
  };

  const handleConfirmarVotoFinal = async () => {
    if (!eleitorValidado || candidatoSelecionado === null) return;

    if (avaliarJanelaBrasilia(dataAbertura, new Date()).encerradaPorHorario) {
      setMostrarModalConfirmacao(false);
      setStatusEleicao("encerrada_17h");
      setErro("O prazo de votação encerrou pontualmente às 17h (horário de Brasília).");
      return;
    }

    setLoading(true);
    setErro("");

    try {
      const { data: eleitorAtual, error: erroConsulta } = await supabase
        .from("cipaa_eleitores_aptos")
        .select("ja_votou")
        .eq("matricula", eleitorValidado.matricula)
        .maybeSingle();

      if (erroConsulta) throw erroConsulta;

      if (eleitorAtual?.ja_votou) {
        setMostrarModalConfirmacao(false);
        setEleitorValidado(null);
        setIdentidadeConfirmada(false);
        setCandidatoSelecionado(null);
        setErro("Esta matrícula já teve o voto registrado.");
        return;
      }

      const candidatoIdParaGravar =
        candidatoSelecionado === "BRANCO" ? null : candidatoSelecionado;

      const { error: erroVoto } = await supabase
        .from("cipaa_votos")
        .insert([{ candidato_id: candidatoIdParaGravar }]);

      if (erroVoto) throw erroVoto;

      const infoDispositivo = obterInfoDispositivoUrna();

      const { error: erroEleitor } = await supabase
        .from("cipaa_eleitores_aptos")
        .update({
          ja_votou: true,
          data_voto: new Date().toISOString(),
          dispositivo_voto: infoDispositivo.dispositivo_voto,
          sessao_urna_id: infoDispositivo.sessao_urna_id,
        })
        .eq("matricula", eleitorValidado.matricula);

      if (erroEleitor) {
        console.error("Voto gravado, mas falhou ao atualizar eleitor:", erroEleitor);
        setMostrarModalConfirmacao(false);
        setErro(
          "Seu voto foi enviado, mas houve falha ao atualizar seu status de presença. Avise a comissão eleitoral."
        );
        return;
      }

      setMostrarModalConfirmacao(false);
      setVotacaoConcluida(true);
      setTempoRestante(10);
    } catch (err) {
      console.error("Erro ao gravar voto:", err);
      setErro("Erro ao registrar o voto. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  const obterFuncaoCandidato = (cand) => {
    return cand?.funcao || cand?.cargo || cand?.setor || null;
  };

  const obterIniciais = (nome = "") => {
    return nome
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((parte) => parte[0]?.toUpperCase() || "")
      .join("");
  };

  if (statusEleicao === "verificando") {
    return (
      <div className="min-h-[70vh] pt-28 pb-12 flex items-center justify-center px-4">
        <Loader2 className="w-8 h-8 animate-spin text-[#005a8d]" />
      </div>
    );
  }

  if (statusEleicao === "encerrada_17h") {
    return (
      <div className="min-h-[80vh] pt-28 pb-12 px-4 max-w-4xl mx-auto space-y-8">
        <div className="bg-white p-8 sm:p-10 rounded-[2.5rem] shadow-sm border border-gray-100 text-center space-y-5">
          <div className="w-16 h-16 bg-amber-50 text-amber-700 rounded-full flex items-center justify-center mx-auto">
            <Clock className="w-8 h-8" />
          </div>

          <div className="space-y-2 max-w-lg mx-auto">
            <span className="text-xs font-bold uppercase tracking-widest bg-amber-50 text-amber-800 px-3.5 py-1 rounded-full">
              Votação Encerrada • Horário de Brasília
            </span>
            <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#005a8d] pt-1">
              Horário de Votação Encerrado às 17h
            </h2>
            <p className="text-gray-600 text-sm leading-relaxed">
              Conforme o Edital de Convocação, a votação da CIPAA Gestão
              2026/2027 encerrou pontualmente às{" "}
              <strong>17h00 (horário de Brasília)</strong>. Novos votos não são
              mais aceitos.
            </p>
          </div>
        </div>

        {candidatos.length > 0 && (
          <div className="bg-white p-8 sm:p-10 rounded-[2.5rem] shadow-sm border border-gray-100 space-y-6">
            <div className="text-center space-y-1.5">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#c5a059]">
                <Users className="w-4 h-4" />
                Representantes Inscritos
              </div>
              <h3 className="text-2xl font-serif font-bold text-[#005a8d]">
                Candidatos da Eleição CIPAA
              </h3>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
              {candidatos.map((cand) => {
                const funcaoCandidato = obterFuncaoCandidato(cand);
                return (
                  <div
                    key={cand.id}
                    className="border border-gray-100 bg-gray-50/50 rounded-2xl p-5 flex flex-col items-center text-center gap-3"
                  >
                    {cand.foto_url ? (
                      <img
                        src={cand.foto_url}
                        alt={cand.nome}
                        className="w-20 h-20 rounded-full object-cover border-2 border-white shadow-sm"
                      />
                    ) : (
                      <div className="w-20 h-20 rounded-full bg-blue-100 text-[#005a8d] font-bold text-lg flex items-center justify-center border-2 border-white shadow-sm">
                        {obterIniciais(cand.nome)}
                      </div>
                    )}
                    <div className="space-y-1 w-full">
                      <h4 className="font-bold text-[#005a8d] text-sm leading-snug">
                        {cand.nome}
                      </h4>
                      {funcaoCandidato && (
                        <p className="text-xs text-gray-600">{funcaoCandidato}</p>
                      )}
                      <p className="text-xs text-gray-500">
                        Matrícula:{" "}
                        <span className="font-medium text-gray-700">
                          {cand.matricula}
                        </span>
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  }

  if (statusEleicao === "bloqueada_manual") {
    const { contagem, antesDeAbrir } = janelaBrasilia;

    return (
      <div className="min-h-[80vh] pt-28 pb-12 px-4 max-w-4xl mx-auto space-y-8">
        <div className="bg-white p-8 sm:p-10 rounded-[2.5rem] shadow-sm border border-gray-100 text-center space-y-6">
          <div className="w-16 h-16 bg-rose-50 text-rose-600 rounded-full flex items-center justify-center mx-auto">
            <Lock className="w-8 h-8" />
          </div>

          <div className="space-y-2 max-w-lg mx-auto">
            <span className="text-xs font-bold uppercase tracking-widest bg-blue-50 text-[#005a8d] px-3.5 py-1 rounded-full">
              Eleição CIPAA Gestão 2026/2027 • ISMEP / HMSM
            </span>
            <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#005a8d] pt-1">
              Votação Indisponível
            </h2>
            <p className="text-gray-600 text-sm leading-relaxed">
              Conforme o Edital de Convocação, a votação ocorrerá no dia{" "}
              <strong>10 de dezembro de 2026, das 07h às 17h</strong>{" "}
              (horário de Brasília).
            </p>
          </div>

          {!contagem.expirado ? (
            <div className="max-w-md mx-auto bg-blue-50/60 border border-blue-100 rounded-3xl p-5 space-y-3">
              <div className="flex items-center justify-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#005a8d]">
                <Clock className="w-4 h-4" />
                {antesDeAbrir
                  ? "Faltam para o início da votação (Brasília)"
                  : "Tempo restante até o encerramento às 17h (Brasília)"}
              </div>

              <div className="grid grid-cols-4 gap-2.5">
                <div className="bg-white rounded-2xl p-3 shadow-xs border border-blue-100/80">
                  <span className="block text-2xl font-bold text-[#005a8d]">
                    {String(contagem.dias).padStart(2, "0")}
                  </span>
                  <span className="text-[10px] uppercase font-bold text-gray-400">
                    Dias
                  </span>
                </div>
                <div className="bg-white rounded-2xl p-3 shadow-xs border border-blue-100/80">
                  <span className="block text-2xl font-bold text-[#005a8d]">
                    {String(contagem.horas).padStart(2, "0")}
                  </span>
                  <span className="text-[10px] uppercase font-bold text-gray-400">
                    Horas
                  </span>
                </div>
                <div className="bg-white rounded-2xl p-3 shadow-xs border border-blue-100/80">
                  <span className="block text-2xl font-bold text-[#005a8d]">
                    {String(contagem.minutos).padStart(2, "0")}
                  </span>
                  <span className="text-[10px] uppercase font-bold text-gray-400">
                    Min
                  </span>
                </div>
                <div className="bg-white rounded-2xl p-3 shadow-xs border border-blue-100/80">
                  <span className="block text-2xl font-bold text-[#c5a059]">
                    {String(contagem.segundos).padStart(2, "0")}
                  </span>
                  <span className="text-[10px] uppercase font-bold text-gray-400">
                    Seg
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <p className="text-xs text-gray-400">
              Aguarde a liberação oficial da Comissão Eleitoral no painel para
              registrar o seu voto.
            </p>
          )}
        </div>

        {candidatos.length > 0 && (
          <div className="bg-white p-8 sm:p-10 rounded-[2.5rem] shadow-sm border border-gray-100 space-y-6">
            <div className="text-center space-y-1.5">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#c5a059]">
                <Users className="w-4 h-4" />
                Representantes Inscritos
              </div>
              <h3 className="text-2xl font-serif font-bold text-[#005a8d]">
                Conheça os Candidatos
              </h3>
              <p className="text-gray-500 text-sm">
                Confira os colaboradores inscritos para a CIPAA Gestão 2026/2027 e
                suas respectivas funções.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
              {candidatos.map((cand) => {
                const funcaoCandidato = obterFuncaoCandidato(cand);
                return (
                  <div
                    key={cand.id}
                    className="border border-gray-100 bg-gray-50/50 hover:bg-blue-50/30 hover:border-blue-100 rounded-2xl p-5 flex flex-col items-center text-center gap-3 transition-all"
                  >
                    {cand.foto_url ? (
                      <img
                        src={cand.foto_url}
                        alt={cand.nome}
                        className="w-20 h-20 rounded-full object-cover border-2 border-white shadow-sm"
                      />
                    ) : (
                      <div className="w-20 h-20 rounded-full bg-blue-100 text-[#005a8d] font-bold text-lg flex items-center justify-center border-2 border-white shadow-sm">
                        {obterIniciais(cand.nome)}
                      </div>
                    )}
                    <div className="space-y-1 w-full">
                      <h4 className="font-bold text-[#005a8d] text-sm leading-snug">
                        {cand.nome}
                      </h4>

                      {funcaoCandidato && (
                        <p className="text-xs text-gray-600">{funcaoCandidato}</p>
                      )}

                      <p className="text-xs text-gray-500">
                        Matrícula:{" "}
                        <span className="font-medium text-gray-700">
                          {cand.matricula}
                        </span>
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  }

  if (votacaoConcluida) {
    return (
      <div className="min-h-[70vh] pt-28 pb-12 flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-white p-8 rounded-3xl shadow-sm border border-gray-100 text-center space-y-6">
          <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl font-serif font-bold text-[#005a8d]">
              Voto Registrado com Sucesso!
            </h2>
            <p className="text-gray-600 text-sm">
              O seu voto foi computado com total sigilo e segurança para a CIPAA
              Gestão 2026/2027. Obrigado pela participação!
            </p>
          </div>

          <div className="bg-blue-50/70 border border-blue-100 p-4 rounded-2xl">
            <p className="text-xs text-gray-500 font-medium">
              Reiniciando a cabine de votação em:
            </p>
            <p className="text-3xl font-bold text-[#005a8d] my-1">
              {tempoRestante}s
            </p>
            <p className="text-[11px] text-gray-400">
              A tela retornará automaticamente ao início para o próximo colaborador.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const infoCandidato =
    candidatoSelecionado === "BRANCO"
      ? { nome: "Voto em Branco", matricula: "N/A" }
      : candidatos.find((c) => c.id === candidatoSelecionado);

  return (
    <div className="min-h-[80vh] pt-28 pb-12 px-4 max-w-4xl mx-auto">
      <div className="bg-white rounded-[2.5rem] shadow-sm border border-gray-100 p-8 sm:p-12 space-y-8">
        <div className="text-center space-y-2">
          <span className="text-xs font-bold uppercase tracking-widest bg-blue-50 text-[#005a8d] px-3.5 py-1 rounded-full">
            Eleição CIPAA Gestão 2026/2027 • Encerra às 17h (Brasília)
          </span>
          <h1 className="text-3xl font-serif font-bold text-[#005a8d]">
            Votação Eletrônica
          </h1>
          <p className="text-gray-500 text-sm">
            Digite a sua matrícula institucional para liberar a cabine de votação.
          </p>
        </div>

        {erro && (
          <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-2xl text-sm flex items-center gap-3">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{erro}</span>
          </div>
        )}

        {/* PASSO 1: Matrícula */}
        {!eleitorValidado && (
          <form
            onSubmit={handleValidarMatricula}
            className="max-w-md mx-auto space-y-4"
          >
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 mb-2">
                Matrícula Institucional
              </label>
              <input
                type="text"
                required
                value={matricula}
                onChange={(e) => setMatricula(e.target.value)}
                placeholder="Digite sua matrícula..."
                className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-4 py-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#005a8d]"
              />
            </div>

            <p className="text-[11px] text-gray-400 text-center">
              O uso da matrícula de outro colaborador é irregular e sujeito à
              anulação do voto e apuração pela Comissão Eleitoral.
            </p>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#005a8d] hover:bg-[#004068] text-white font-bold py-3.5 rounded-2xl transition-colors shadow-sm text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <UserCheck className="w-5 h-5" />
              )}
              Acessar a Votação
            </button>
          </form>
        )}

        {/* PASSO 1.5: Confirmação de Identidade antes de abrir a cédula */}
        {eleitorValidado && !identidadeConfirmada && (
          <div className="max-w-lg mx-auto bg-blue-50/40 border border-blue-100 rounded-3xl p-6 sm:p-8 space-y-6 text-center">
            <div className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-wider text-[#005a8d]">
                Confirme sua Identidade
              </p>
              <h2 className="text-xl font-bold text-gray-900">
                {eleitorValidado.nome}
              </h2>
              <p className="text-xs text-gray-500">
                Matrícula:{" "}
                <strong className="text-gray-700">
                  {eleitorValidado.matricula}
                </strong>
                {eleitorValidado.setor ? ` • ${eleitorValidado.setor}` : ""}
              </p>
            </div>

            <div className="bg-amber-50 border border-amber-200/80 rounded-2xl p-4 text-xs text-amber-900 leading-relaxed">
              Confira se o nome e a matrícula acima correspondem exatamente a{" "}
              <strong>você</strong>. Caso outra pessoa tenha digitado esta
              matrícula por engano ou sem autorização, cancele imediatamente.
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={resetarCabineCompleta}
                className="sm:w-1/2 bg-white hover:bg-gray-100 text-gray-700 border border-gray-200 font-bold py-3 px-4 rounded-2xl text-xs sm:text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                Não sou eu / Trocar
              </button>
              <button
                type="button"
                onClick={handleConfirmarIdentidade}
                className="sm:w-1/2 bg-[#005a8d] hover:bg-[#004068] text-white font-bold py-3 px-4 rounded-2xl text-xs sm:text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                Sou eu, iniciar voto
              </button>
            </div>
          </div>
        )}

        {/* PASSO 2: Seleção de Candidato ou Voto em Branco */}
        {eleitorValidado && identidadeConfirmada && (
          <div className="space-y-6">
            <div className="bg-blue-50/50 border border-blue-100 p-4 rounded-2xl flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs text-gray-500">Eleitor Identificado:</p>
                <p className="font-bold text-[#005a8d] text-base">
                  {eleitorValidado.nome}{" "}
                  <span className="text-xs font-normal text-gray-500">
                    (Mat. {eleitorValidado.matricula})
                  </span>
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs bg-emerald-100 text-emerald-800 font-bold px-3.5 py-1.5 rounded-full flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4" /> Apto para Votar
                </span>
                <button
                  type="button"
                  onClick={resetarCabineCompleta}
                  className="text-xs text-gray-500 hover:text-gray-800 underline px-2 py-1 cursor-pointer"
                >
                  Sair
                </button>
              </div>
            </div>

            <div className="bg-amber-50/60 border border-amber-200/80 p-5 rounded-2xl text-amber-900 text-xs sm:text-sm space-y-1.5 leading-relaxed">
              <div className="flex items-center gap-2 font-bold text-amber-900 uppercase tracking-wider text-xs">
                <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
                Garantia de Sigilo Absoluto do Voto
              </div>
              <p>
                Esta votação é <strong>totalmente sigilosa</strong>. A validação da
                sua matrícula serve unicamente para confirmar que você está apto a
                votar e evitar votos duplicados.
              </p>
              <p className="text-amber-800/90 text-xs">
                Os relatórios e o banco de dados registram apenas que você já
                votou e computam o voto de forma anônima,{" "}
                <strong>
                  sem qualquer ligação entre o seu nome/matrícula e o candidato
                  escolhido
                </strong>
                .
              </p>
            </div>

            <h3 className="font-serif font-bold text-lg text-gray-800 pt-2">
              Escolha o seu candidato ou opção:
            </h3>

            <div className="grid sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setCandidatoSelecionado("BRANCO")}
                className={`text-left border-2 rounded-2xl p-4 flex items-center gap-4 cursor-pointer transition-all ${
                  candidatoSelecionado === "BRANCO"
                    ? "border-gray-500 bg-gray-100 shadow-sm"
                    : "border-gray-100 hover:border-gray-200 bg-white"
                }`}
              >
                <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 border border-gray-200 shrink-0">
                  <FileX className="w-8 h-8" />
                </div>
                <div>
                  <h4 className="font-bold text-gray-800 text-sm">
                    Votar em Branco
                  </h4>
                  <p className="text-xs text-gray-500">
                    Não escolher nenhum candidato
                  </p>
                </div>
              </button>

              {candidatos.map((cand) => {
                const funcaoCandidato = obterFuncaoCandidato(cand);
                return (
                  <button
                    key={cand.id}
                    type="button"
                    onClick={() => setCandidatoSelecionado(cand.id)}
                    className={`text-left border-2 rounded-2xl p-4 flex items-center gap-4 cursor-pointer transition-all ${
                      candidatoSelecionado === cand.id
                        ? "border-[#005a8d] bg-blue-50/30 shadow-sm"
                        : "border-gray-100 hover:border-gray-200 bg-white"
                    }`}
                  >
                    {cand.foto_url ? (
                      <img
                        src={cand.foto_url}
                        alt={cand.nome}
                        className="w-16 h-16 rounded-full object-cover border border-gray-200 shrink-0"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-full bg-blue-100 text-[#005a8d] font-bold text-sm flex items-center justify-center border border-gray-200 shrink-0">
                        {obterIniciais(cand.nome)}
                      </div>
                    )}
                    <div>
                      <h4 className="font-bold text-gray-800 text-sm">
                        {cand.nome}
                      </h4>
                      {funcaoCandidato && (
                        <p className="text-xs text-gray-600">{funcaoCandidato}</p>
                      )}
                      <p className="text-xs text-gray-500">
                        Matrícula: {cand.matricula}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleIniciarConfirmacao}
              disabled={loading || candidatoSelecionado === null}
              className="w-full bg-[#c5a059] hover:bg-[#b08c48] text-white font-bold py-4 rounded-2xl transition-all shadow-md text-sm flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              <Vote className="w-5 h-5" />
              {candidatoSelecionado === "BRANCO"
                ? "Confirmar Voto em Branco"
                : "Confirmar Meu Voto Secretamente"}
            </button>
          </div>
        )}
      </div>

      {mostrarModalConfirmacao && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 space-y-6 shadow-2xl relative">
            <button
              type="button"
              onClick={() => setMostrarModalConfirmacao(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 p-1 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center space-y-3">
              <div className="w-14 h-14 bg-amber-50 text-amber-600 rounded-full flex items-center justify-center mx-auto">
                <HelpCircle className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-serif font-bold text-[#005a8d]">
                Confirme a sua Escolha
              </h3>
              <p className="text-xs text-gray-500">
                Tem certeza de que deseja registrar o seu voto na seguinte opção?
              </p>
            </div>

            <div className="bg-gray-50 p-4 rounded-2xl border border-gray-200 text-center space-y-1">
              <p className="text-xs text-gray-400 uppercase tracking-wider">
                Opção Selecionada:
              </p>
              <p className="font-bold text-[#005a8d] text-lg">
                {infoCandidato?.nome}
              </p>
              {obterFuncaoCandidato(infoCandidato) && (
                <p className="text-xs text-gray-600">
                  {obterFuncaoCandidato(infoCandidato)}
                </p>
              )}
              {infoCandidato?.matricula !== "N/A" && (
                <p className="text-xs text-gray-500">
                  Matrícula: {infoCandidato?.matricula}
                </p>
              )}
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setMostrarModalConfirmacao(false)}
                disabled={loading}
                className="w-1/2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold py-3.5 rounded-2xl text-sm transition-all cursor-pointer"
              >
                Corrigir Escolha
              </button>
              <button
                type="button"
                onClick={handleConfirmarVotoFinal}
                disabled={loading}
                className="w-1/2 bg-[#005a8d] hover:bg-[#004068] text-white font-bold py-3.5 rounded-2xl text-sm transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Vote className="w-4 h-4" />
                )}
                Sim, Confirmar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
