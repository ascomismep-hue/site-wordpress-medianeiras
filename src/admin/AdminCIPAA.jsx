import { ABERTURA_CIPAA, FUSO_BRASILIA, avaliarJanelaBrasilia, obterDataBrasilia } from "../utils/janelaCipaa.js";
import { useState, useEffect, useRef } from "react";
import { supabase } from "@/api/supabaseClient";
import {
  Loader2,
  Download,
  Users,
  BarChart3,
  PlusCircle,
  Trash2,
  UserCheck,
  FileCheck,
  FileX,
  AlertTriangle,
  CheckCircle2,
  Lock,
  Unlock,
  Power,
  Clock,
  Search,
  MonitorSmartphone,
} from "lucide-react";
import jsPDF from "jspdf";
import "jspdf-autotable";

export default function AdminCIPAA({ onLogout }) {
  const [candidatos, setCandidatos] = useState([]);
  const [votos, setVotos] = useState([]);
  const [apuracaoDisponivel, setApuracaoDisponivel] = useState(false);
  const [eleitores, setEleitores] = useState([]);
  const [resumo, setResumo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dadosDisponiveis, setDadosDisponiveis] = useState(false);
  const sincronizando = useRef(false);
  const fotosCandidatos = useRef(new Map());
  const apuracaoFinalCarregada = useRef(false);
  const [uploading, setUploading] = useState(false);
  const [buscaVotante, setBuscaVotante] = useState("");
  const [localEmissao, setLocalEmissao] = useState("");
  const [enderecoEmissao, setEnderecoEmissao] = useState("");

  // Estado da Liberação Manual e Janela de Brasília
  const [eleicaoLiberada, setEleicaoLiberada] = useState(false);
  const [dataInicioEleicao, setDataInicioEleicao] = useState(
    ABERTURA_CIPAA
  );
  const [encerradaPorHorario17h, setEncerradaPorHorario17h] = useState(() =>
    avaliarJanelaBrasilia(ABERTURA_CIPAA).encerradaPorHorario
  );
  const [atualizandoStatus, setAtualizandoStatus] = useState(false);

  // Form de cadastro de novo candidato
  const [nome, setNome] = useState("");
  const [matricula, setMatricula] = useState("");
  const [funcao, setFuncao] = useState("");
  const [fotoFile, setFotoFile] = useState(null);
  const inputFotoRef = useRef(null);

  // Controle de Quórum Eleitoral (Edital Seção 8)
  const [diaVotacao, setDiaVotacao] = useState(1);

  const buscarDadosDoBanco = async () => {
    if (sincronizando.current) return;
    sincronizando.current = true;
    try {
      const [
        { data: candData, error: erroCandidatos },
        { data: votoData, error: erroApuracao },
        { data: eleitorData, error: erroEleitores },
        { data: configData, error: erroConfig },
        { data: resumoData, error: erroResumo },
      ] = await Promise.all([
        supabase.from("cipaa_candidatos").select("id,nome,matricula,funcao"),
        supabase.rpc("apuracao_cipaa"),
        supabase.from("cipaa_eleitores_aptos").select("nome,matricula,ja_votou,data_voto,dispositivo_voto,sessao_urna_id").order("nome"),
        supabase.from("cipaa_config").select("*").eq("id", 1).maybeSingle(),
        supabase.rpc("resumo_cipaa").single(),
      ]);

      const erroConsulta = erroCandidatos || erroEleitores || erroConfig || erroResumo;
      if (erroConsulta) throw erroConsulta;
      if (!configData?.data_inicio) throw new Error("Horário eleitoral indisponível");

      if (!resumoData) throw new Error("Resumo eleitoral indisponível");

      setDadosDisponiveis(true);
      setResumo(resumoData);
      const candidatosAtuais = candData || [];
      setCandidatos(candidatosAtuais.map((candidato) => ({
        ...candidato,
        foto_url: fotosCandidatos.current.get(candidato.id),
      })));
      setVotos(votoData || []);
      setApuracaoDisponivel(resumoData.apuracao_disponivel && !erroApuracao && Array.isArray(votoData));
      setEleitores(resumoData.lista_disponivel ? eleitorData || [] : []);

      if (configData) {
        setEleicaoLiberada(Boolean(configData.eleicao_liberada));
        if (configData.data_inicio) {
          setDataInicioEleicao(configData.data_inicio);
        }
      }
      apuracaoFinalCarregada.current = resumoData.encerrada && !erroApuracao && Array.isArray(votoData);

      const idsSemFotoConsultada = candidatosAtuais
        .filter(({ id }) => !fotosCandidatos.current.has(id))
        .map(({ id }) => id);

      if (idsSemFotoConsultada.length > 0) {
        const { data: fotos, error: erroFotos } = await supabase
          .from("cipaa_candidatos")
          .select("id,foto_url")
          .in("id", idsSemFotoConsultada);

        if (!erroFotos) {
          for (const { id, foto_url } of fotos || []) {
            fotosCandidatos.current.set(id, foto_url);
          }
          setCandidatos((lista) => lista.map((candidato) => ({
            ...candidato,
            foto_url: fotosCandidatos.current.get(candidato.id),
          })));
        }
      }
    } catch (err) {
      setDadosDisponiveis(false);
      setEleitores([]);
      setApuracaoDisponivel(false);
      console.error("Erro ao sincronizar dados do painel:", err);
    } finally {
      sincronizando.current = false;
    }
  };

  useEffect(() => {
    let ativo = true;

    async function iniciar() {
      setLoading(true);
      await buscarDadosDoBanco();
      if (ativo) setLoading(false);
    }

    iniciar();

    const channel = supabase
      .channel("admin_cipaa_realtime_changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "cipaa_eleitores_aptos" },
        () => buscarDadosDoBanco()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "cipaa_config" },
        () => buscarDadosDoBanco()
      )
      .subscribe();

    const interval = setInterval(() => {
      if (!apuracaoFinalCarregada.current && !document.hidden) buscarDadosDoBanco();
    }, 15000);

    return () => {
      ativo = false;
      supabase.removeChannel(channel);
      clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    const checar17h = () => {
      setEncerradaPorHorario17h(
        avaliarJanelaBrasilia(dataInicioEleicao).encerradaPorHorario
      );
    };
    checar17h();
    const timer = setInterval(checar17h, 1000);
    return () => clearInterval(timer);
  }, [dataInicioEleicao]);

  const handleToggleEleicao = async () => {
    if (!dadosDisponiveis || encerradaPorHorario17h || atualizandoStatus) return;
    setAtualizandoStatus(true);
    const novoStatus = !eleicaoLiberada;

    try {
      const { data, error } = await supabase.from("cipaa_config").update({
        eleicao_liberada: novoStatus,
        updated_at: new Date().toISOString(),
      }).eq("id", 1).select("id").single();

      if (error || !data) throw error || new Error("Configuração indisponível");
      setEleicaoLiberada(novoStatus);
    } catch (err) {
      console.error("Erro ao alterar status da eleição:", err);
      alert("Erro ao alterar o status da eleição. Tente novamente.");
    } finally {
      setAtualizandoStatus(false);
    }
  };

  const converterParaBase64 = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result);
      reader.onerror = (error) => reject(error);
    });
  };

  const handleCadastrarCandidato = async (e) => {
    e.preventDefault();
    setUploading(true);

    try {
      let fotoUrl = "";

      if (fotoFile) {
        try {
          const fileExt = fotoFile.name.split(".").pop();
          const fileName = `${Date.now()}_${Math.random()
            .toString(36)
            .substring(7)}.${fileExt}`;
          const filePath = `candidatos/${fileName}`;

          const { error: uploadError } = await supabase.storage
            .from("cipaa-fotos")
            .upload(filePath, fotoFile);

          if (!uploadError) {
            const { data: publicURLData } = supabase.storage
              .from("cipaa-fotos")
              .getPublicUrl(filePath);
            fotoUrl = publicURLData.publicUrl;
          } else {
            fotoUrl = await converterParaBase64(fotoFile);
          }
        } catch (storageErr) {
          console.warn("Erro no storage, usando Base64:", storageErr);
          fotoUrl = await converterParaBase64(fotoFile);
        }
      }

      const payload = {
        nome: nome.trim(),
        matricula: matricula.trim(),
        foto_url: fotoUrl,
      };
      if (funcao.trim()) {
        payload.funcao = funcao.trim();
      }

      const { error } = await supabase
        .from("cipaa_candidatos")
        .insert([payload]);

      if (error) throw error;

      setNome("");
      setMatricula("");
      setFuncao("");
      setFotoFile(null);
      if (inputFotoRef.current) {
        inputFotoRef.current.value = "";
      }
      await buscarDadosDoBanco();
    } catch (err) {
      console.error("Erro ao cadastrar candidato:", err);
      alert("Erro ao cadastrar candidato. Verifique os dados inseridos.");
    } finally {
      setUploading(false);
    }
  };

  const handleExcluirCandidato = async (id) => {
    if (confirm("Deseja remover este candidato?")) {
      const { error } = await supabase.from("cipaa_candidatos").delete().eq("id", id);
      if (error) {
        alert("Não foi possível remover este candidato.");
        return;
      }
      await buscarDadosDoBanco();
    }
  };

  const obterFuncaoCandidato = (cand) => {
    return cand?.funcao || cand?.cargo || cand?.setor || null;
  };

  const obterIniciais = (nomeStr = "") => {
    return nomeStr
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((parte) => parte[0]?.toUpperCase() || "")
      .join("");
  };

  const eleitoresVotantes = eleitores.filter(
    (e) =>
      e.ja_votou === true || e.ja_votou === "true" || e.ja_votou === 1
  );

  const totalGeralVotos = votos.reduce((total, item) => total + Number(item.total), 0);
  const totalEleitoresAptos = Number(resumo?.aptos ?? 0);
  const totalPresentes = Number(resumo?.presentes ?? 0);
  const listaDisponivel = dadosDisponiveis && Boolean(resumo?.lista_disponivel);

  const percentualParticipacao =
    totalEleitoresAptos > 0
      ? (totalPresentes / totalEleitoresAptos) * 100
      : 0;

  const metaQuorumPercentual =
    diaVotacao === 1 ? 50 : diaVotacao === 2 ? 33.33 : 0;
  const quorumAtingido =
    diaVotacao === 3 ? true : percentualParticipacao >= metaQuorumPercentual;

  const resultadosCandidatos = candidatos
    .map((cand) => {
      const totalVotos = Number(votos.find((v) => v.candidato_id === cand.id)?.total ?? 0);
      return { ...cand, totalVotos };
    })
    .sort((a, b) => b.totalVotos - a.totalVotos);

  const totalVotosBrancos = Number(votos.find((v) => v.candidato_id === null)?.total ?? 0);

  const eleitoresVotantesFiltrados = eleitoresVotantes.filter(
    (e) =>
      e.nome.toLowerCase().includes(buscaVotante.toLowerCase()) ||
      String(e.matricula).includes(buscaVotante) ||
      String(e.sessao_urna_id || "")
        .toLowerCase()
        .includes(buscaVotante.toLowerCase()) ||
      String(e.dispositivo_voto || "")
        .toLowerCase()
        .includes(buscaVotante.toLowerCase())
  );

  const formatarDataHora = (isoString) => {
    if (!isoString) return "Horário não registrado";
    const data = new Date(isoString);
    if (Number.isNaN(data.getTime())) return "Horário inválido";
    return data.toLocaleString("pt-BR", {
      timeZone: FUSO_BRASILIA,
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  };

  const podeExportarApuracao = dadosDisponiveis && (
    apuracaoDisponivel || (avaliarJanelaBrasilia(dataInicioEleicao).antesDeAbrir && totalPresentes === 0)
  );

  const exportarPDFListaPresenca = () => {
    if (!dadosDisponiveis) return;
    const titulo = listaDisponivel ? "Lista de Presença / Votantes" : "Resumo de Participação";
    const doc = new jsPDF();
    doc.setFontSize(14);
    doc.setTextColor(0, 40, 69);
    doc.text(
      `${titulo} - Eleição CIPAA 2026/2027`,
      14,
      15
    );
    doc.setFontSize(10);
    doc.text(
      `Total de Colaboradores Participantes: ${totalPresentes} de ${totalEleitoresAptos}`,
      14,
      22
    );

    doc.text(`Emitido em ${formatarDataHora(new Date().toISOString())} (Brasília)`, 14, 28);
    if (!listaDisponivel) {
      doc.text(`Participação: ${percentualParticipacao.toFixed(2)}%`, 14, 34);
      doc.text("A lista nominal estará disponível após o encerramento oficial.", 14, 40);
      doc.save(`Resumo_Participacao_CIPAA_${obterDataBrasilia()}.pdf`);
      return;
    }

    const tableColumn = [
      "Nº",
      "Nome do Colaborador",
      "Matrícula",
      "Horário (Brasília)",
      "Dispositivo / ID",
    ];
    const tableRows = eleitoresVotantes.map((el, index) => [
      index + 1,
      el.nome,
      el.matricula,
      formatarDataHora(el.data_voto),
      `${el.dispositivo_voto || "N/D"} (${el.sessao_urna_id || "-"})`,
    ]);

    doc.autoTable({
      head: [tableColumn],
      body: tableRows,
      startY: 34,
      headStyles: { fillColor: [16, 185, 129] },
    });

    doc.save(
      `Lista_Presenca_Votantes_CIPAA_${
        obterDataBrasilia()
      }.pdf`
    );
  };

  const exportarPDFResultados = () => {
    if (!podeExportarApuracao) return;
    const emitidoEm = new Date();
    const final = resumo.encerrada;
    const tipo = final ? "Final" : apuracaoDisponivel ? "Parcial" : "Inicial";
    const doc = new jsPDF();
    doc.setFontSize(14);
    doc.setTextColor(0, 40, 69);
    doc.text(
      `Apuração ${tipo} - CIPAA 2026/2027`,
      14,
      15
    );

    doc.setFontSize(10);
    doc.text(`Total de Eleitores Aptos: ${totalEleitoresAptos}`, 14, 22);
    doc.text(
      `Total de Votos Computados: ${totalGeralVotos} (${percentualParticipacao.toFixed(
        2
      )}% de participação)`,
      14,
      27
    );

    doc.text(`Download em ${formatarDataHora(emitidoEm.toISOString())} (Brasília)`, 14, 32);
    doc.setTextColor(
      quorumAtingido ? 16 : 185,
      quorumAtingido ? 185 : 28,
      quorumAtingido ? 129 : 28
    );
    const textoQuorum = quorumAtingido
      ? `STATUS DO QUÓRUM (${diaVotacao}º Dia): ATINGIDO (${percentualParticipacao.toFixed(
          2
        )}% >= Meta ${metaQuorumPercentual}%)`
      : `STATUS DO QUÓRUM (${diaVotacao}º Dia): NÃO ATINGIDO (${percentualParticipacao.toFixed(
          2
        )}% < Meta ${metaQuorumPercentual}%)`;
    doc.text(final ? textoQuorum : "Contagem provisória. O quórum será aferido no encerramento.", 14, 38);

    doc.setTextColor(0, 40, 69);
    let inicioTabela = 44;
    const dadosEmissao = [
      ["Local do download", localEmissao.trim()],
      ["Endereço", enderecoEmissao.trim()],
    ];
    for (const [rotulo, valor] of dadosEmissao) {
      if (!valor) continue;
      const linhas = doc.splitTextToSize(`${rotulo}: ${valor}`, 182);
      doc.text(linhas, 14, inicioTabela);
      inicioTabela += linhas.length * 5;
    }

    const formatarPercentual = new Intl.NumberFormat("pt-BR", {
      style: "percent",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    const percentualDosVotos = (quantidade) =>
      formatarPercentual.format(totalGeralVotos > 0 ? quantidade / totalGeralVotos : 0);

    const situacaoCandidato = (indice) => {
      if (indice >= 12) return "-";
      const eleito = indice < 6;

      return {
        content: eleito ? "Eleito" : "Suplente",
        styles: {
          fillColor: eleito ? [220, 252, 231] : [224, 242, 254],
          textColor: eleito ? [20, 83, 45] : [12, 74, 110],
          fontStyle: "bold",
          halign: "center",
        },
      };
    };

    const tableColumn = [
      "Classificação",
      "Candidato / Opção",
      "Matrícula",
      "Total de Votos",
      "% do total",
      ...(final ? ["Situação"] : []),
    ];

    const tableRows = resultadosCandidatos.map((res, index) => [
      `#${index + 1}`,
      res.nome,
      res.matricula,
      `${res.totalVotos} voto(s)`,
      percentualDosVotos(res.totalVotos),
      ...(final ? [situacaoCandidato(index)] : []),
    ]);

    tableRows.push([
      "-",
      "Votos em Branco",
      "N/A",
      `${totalVotosBrancos} voto(s)`,
      percentualDosVotos(totalVotosBrancos),
      ...(final ? ["-"] : []),
    ]);

    doc.autoTable({
      head: [tableColumn],
      body: tableRows,
      startY: inicioTabela + 2,
      headStyles: { fillColor: [0, 90, 141] },
    });

    doc.save(
      `Apuracao_${tipo}_CIPAA_Dia_${diaVotacao}_${
        obterDataBrasilia(emitidoEm)
      }.pdf`
    );
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-[#005a8d]" />
      </div>
    );
  }

  const antesDaAbertura = avaliarJanelaBrasilia(dataInicioEleicao).antesDeAbrir;
  const horarioAbertura = new Date(dataInicioEleicao).toLocaleString("pt-BR", {
    timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short",
  });

  return (
    <div className="max-w-7xl mx-auto py-12 px-4 space-y-8">
      {/* Cabeçalho */}
      <div className="flex flex-wrap justify-between items-center bg-white p-6 rounded-3xl border border-gray-100 shadow-sm gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#c5a059]">
            Painel Administrativo
          </span>
          <h1 className="text-2xl font-serif font-bold text-[#005a8d]">
            Gestão e Apuração da CIPAA
          </h1>
        </div>
        <div className="flex flex-wrap gap-3">
          <a href="#/simulacao-cipaa" target="_blank" rel="noopener noreferrer"
            className="rounded-2xl border border-[#005a8d] px-4 py-3 text-sm font-bold text-[#005a8d]">
            Abrir urna de teste
          </a>
          <button
            type="button"
            onClick={exportarPDFListaPresenca}
            disabled={!dadosDisponiveis}
            className="bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-3 rounded-2xl font-bold text-sm shadow-sm flex items-center gap-2 cursor-pointer transition-all"
          >
            <FileCheck className="w-4 h-4" /> {listaDisponivel ? "Baixar Lista de Presença (PDF)" : "Baixar Resumo de Participação (PDF)"}
          </button>
          <button
            type="button"
            onClick={exportarPDFResultados}
            disabled={!podeExportarApuracao}
            className="bg-[#005a8d] hover:bg-[#004068] text-white px-4 py-3 rounded-2xl font-bold text-sm shadow-sm flex items-center gap-2 cursor-pointer transition-all"
          >
            <Download className="w-4 h-4" /> {resumo?.encerrada ? "Baixar Resultado Final (PDF)" : "Baixar Apuração (PDF)"}
          </button>
          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="bg-red-50 text-red-600 px-4 py-3 rounded-2xl font-bold text-sm cursor-pointer"
            >
              Sair
            </button>
          )}
        </div>
      </div>

      {podeExportarApuracao && (
        <fieldset className="rounded-2xl border border-gray-200 bg-white px-4 pb-4">
          <legend className="px-2 text-sm font-bold text-[#005a8d]">Dados de emissão do PDF (opcionais)</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-medium">
              Local do download
              <input
                type="text"
                maxLength={120}
                value={localEmissao}
                onChange={(event) => setLocalEmissao(event.target.value)}
                className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2"
              />
            </label>
            <label className="text-sm font-medium">
              Endereço
              <input
                type="text"
                maxLength={240}
                value={enderecoEmissao}
                onChange={(event) => setEnderecoEmissao(event.target.value)}
                className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2"
              />
            </label>
          </div>
        </fieldset>
      )}

      {!dadosDisponiveis && (
        <p role="alert" className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          A consulta à urna falhou. Os dados exibidos podem estar desatualizados. Aguarde a próxima atualização antes de operar o painel.
        </p>
      )}

      {/* CONTROLE MANUAL DE LIBERAÇÃO DA ELEIÇÃO */}
      <div
        className={`p-6 rounded-3xl border shadow-sm transition-all flex flex-wrap items-center justify-between gap-4 ${
          eleicaoLiberada && !encerradaPorHorario17h
            ? "bg-emerald-50/60 border-emerald-200"
            : "bg-rose-50/60 border-rose-200"
        }`}
      >
        <div className="flex items-center gap-4">
          <div
            className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-sm ${
              eleicaoLiberada && !encerradaPorHorario17h
                ? "bg-emerald-600 text-white"
                : "bg-rose-600 text-white"
            }`}
          >
            {eleicaoLiberada && !encerradaPorHorario17h ? (
              <Unlock className="w-7 h-7" />
            ) : (
              <Lock className="w-7 h-7" />
            )}
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
              Controle de Acesso ao Pleito • Horário de Brasília (17h)
            </span>
            <h3
              className={`text-lg font-serif font-bold ${
                eleicaoLiberada && !encerradaPorHorario17h
                  ? "text-emerald-900"
                  : "text-rose-900"
              }`}
            >
              {encerradaPorHorario17h
                ? "Janela Encerrada às 17h (Brasília)"
                : eleicaoLiberada
                ? (antesDaAbertura ? "Liberação programada" : "Eleição liberada para votação")
                : "Eleição BLOQUEADA / Aguardando Liberação"}
            </h3>
            <p className="text-xs text-gray-600 mt-0.5">
              {encerradaPorHorario17h
                ? "O horário limite de 17h00 (Brasília) foi atingido; a urna já bloqueia novos votos automaticamente."
                : eleicaoLiberada
                ? (antesDaAbertura
                  ? `A urna abrirá em ${horarioAbertura} (Brasília), se a liberação for mantida.`
                  : "Os colaboradores podem votar até as 17h (Brasília).")
                : "A votação está bloqueada no painel. Os colaboradores não conseguirão votar até que seja liberada."}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleToggleEleicao}
          disabled={!dadosDisponiveis || encerradaPorHorario17h || atualizandoStatus}
          className={`px-6 py-3.5 rounded-2xl font-bold text-sm shadow-md flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50 ${
            eleicaoLiberada
              ? "bg-rose-600 hover:bg-rose-700 text-white"
              : "bg-emerald-600 hover:bg-emerald-700 text-white"
          }`}
        >
          {atualizandoStatus ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Power className="w-4 h-4" />
          )}
          {eleicaoLiberada
            ? "Bloquear Votação Agora"
            : antesDaAbertura ? "Liberar para o horário oficial" : "Liberar votação agora"}
        </button>
      </div>

      {/* Validação de Quórum Eleitoral (Edital Seção 8) */}
      <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm space-y-4">
        <div className="flex flex-wrap justify-between items-center gap-4 border-b border-gray-100 pb-4">
          <div>
            <h3 className="font-serif font-bold text-lg text-[#005a8d]">
              Validação de Quórum Eleitoral (Edital Seção 8)
            </h3>
            <p className="text-xs text-gray-500">
              Selecione o dia do pleito para verificar a validade do quórum legal.
            </p>
          </div>

          <div className="flex items-center gap-2 bg-gray-50 p-1.5 rounded-2xl border border-gray-200">
            <button
              type="button"
              onClick={() => setDiaVotacao(1)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                diaVotacao === 1
                  ? "bg-[#005a8d] text-white shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              1º Dia (Mín. 50%)
            </button>
            <button
              type="button"
              onClick={() => setDiaVotacao(2)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                diaVotacao === 2
                  ? "bg-[#005a8d] text-white shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              2º Dia (Mín. 1/3)
            </button>
            <button
              type="button"
              onClick={() => setDiaVotacao(3)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                diaVotacao === 3
                  ? "bg-[#005a8d] text-white shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              3º Dia (Qualquer N.º)
            </button>
          </div>
        </div>

        <div
          className={`p-5 rounded-2xl flex items-center justify-between border ${
            quorumAtingido
              ? "bg-emerald-50/70 border-emerald-200 text-emerald-900"
              : "bg-amber-50/70 border-amber-200 text-amber-900"
          }`}
        >
          <div className="flex items-center gap-3">
            {quorumAtingido ? (
              <CheckCircle2 className="w-8 h-8 text-emerald-600 shrink-0" />
            ) : (
              <AlertTriangle className="w-8 h-8 text-amber-600 shrink-0" />
            )}
            <div>
              <h4 className="font-bold text-sm">
                {quorumAtingido
                  ? `Quórum Legal Atingido (${percentualParticipacao.toFixed(
                      1
                    )}% de participação)`
                  : `Quórum Insuficiente (${percentualParticipacao.toFixed(
                      1
                    )}% de participação)`}
              </h4>
              <p className="text-xs opacity-90 mt-0.5">
                {diaVotacao === 1 &&
                  (quorumAtingido
                    ? "O pleito atingiu os 50% necessários no 1º dia. A apuração pode ser concluída."
                    : "Falta atingir 50% dos colaboradores. Conforme o edital, a votação deve ser prorrogada para o dia seguinte.")}
                {diaVotacao === 2 &&
                  (quorumAtingido
                    ? "O pleito atingiu 1/3 (33,33%) de participação no 2º dia. Apuração válida."
                    : "Falta atingir 1/3 dos colaboradores no 2º dia. A votação deve ser prorrogada para o 3º dia.")}
                {diaVotacao === 3 &&
                  "No 3º dia a votação é válida com qualquer número de participantes."}
              </p>
            </div>
          </div>

          <div className="text-right shrink-0">
            <span className="text-2xl font-bold">
              {percentualParticipacao.toFixed(1)}%
            </span>
            <p className="text-[10px] opacity-75">
              Meta: {metaQuorumPercentual === 0 ? "Livre" : `${metaQuorumPercentual}%`}
            </p>
          </div>
        </div>
      </div>

      {/* Métricas do Dashboard */}
      <div className="grid sm:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 bg-blue-50 text-[#005a8d] rounded-2xl flex items-center justify-center">
            <BarChart3 className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-gray-500 font-medium">Total de Votos</p>
            <h3 className="text-2xl font-bold text-[#005a8d]">
              {totalPresentes}
            </h3>
          </div>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 bg-purple-50 text-purple-700 rounded-2xl flex items-center justify-center">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-gray-500 font-medium">
              Candidatos Inscritos
            </p>
            <h3 className="text-2xl font-bold text-purple-900">
              {candidatos.length}
            </h3>
          </div>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 bg-gray-100 text-gray-600 rounded-2xl flex items-center justify-center">
            <FileX className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-gray-500 font-medium">
              Votos em Branco
            </p>
            <h3 className="text-2xl font-bold text-gray-700">
              {apuracaoDisponivel ? totalVotosBrancos : "—"}
            </h3>
          </div>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 bg-emerald-50 text-emerald-700 rounded-2xl flex items-center justify-center">
            <UserCheck className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-gray-500 font-medium">Votantes / Aptos</p>
            <h3 className="text-2xl font-bold text-emerald-900">
              {totalPresentes} / {totalEleitoresAptos}
            </h3>
          </div>
        </div>
      </div>

      {/* Lista nominal de presença */}
      {listaDisponivel ? <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 space-y-4">
        <div className="flex flex-wrap justify-between items-center gap-4 border-b border-gray-100 pb-4">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />{" "}
              Lista nominal de presença
            </span>
            <h3 className="font-serif font-bold text-lg text-[#005a8d] mt-1">
              Acompanhamento dos Colaboradores que já Votaram
            </h3>
            <p className="text-xs text-gray-500">
              Lista oficial com horários e identificação do dispositivo/urna de
              origem para acompanhamento do pleito.
            </p>
          </div>

          <div className="relative min-w-[260px]">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
            <input
              type="text"
              placeholder="Buscar nome, matrícula ou URNA-ID..."
              value={buscaVotante}
              onChange={(e) => setBuscaVotante(e.target.value)}
              className="w-full bg-gray-50 border border-gray-200 rounded-2xl pl-10 pr-4 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#005a8d]"
            />
          </div>
        </div>

        <div className="overflow-x-auto max-h-96">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 bg-gray-50 shadow-xs">
              <tr className="border-b text-[11px] font-bold text-gray-500 uppercase">
                <th className="p-4">Nº</th>
                <th className="p-4">Nome do Colaborador</th>
                <th className="p-4">Matrícula</th>
                <th className="p-4">Horário do Voto</th>
                <th className="p-4">Dispositivo / ID</th>
                <th className="p-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y text-sm">
              {eleitoresVotantesFiltrados.length > 0 ? (
                eleitoresVotantesFiltrados.map((el, index) => (
                  <tr
                    key={el.matricula}
                    className="hover:bg-gray-50 transition-colors"
                  >
                    <td className="p-4 font-bold text-gray-400">
                      #{index + 1}
                    </td>
                    <td className="p-4 font-bold text-gray-800">{el.nome}</td>
                    <td className="p-4 text-gray-600">{el.matricula}</td>
                    <td className="p-4 text-gray-700 font-medium">
                      <span className="inline-flex items-center gap-2">
                        <Clock className="w-4 h-4 text-[#005a8d]" />
                        {formatarDataHora(el.data_voto)}
                      </span>
                    </td>
                    <td className="p-4 text-xs text-gray-600">
                      <div className="flex items-start gap-2">
                        <MonitorSmartphone className="w-4 h-4 text-gray-400 mt-0.5 shrink-0" />
                        <div>
                          <span className="font-semibold text-gray-800 block">
                            {el.dispositivo_voto || "Não identificado"}
                          </span>
                          {el.sessao_urna_id && (
                            <span className="text-[11px] font-mono text-gray-500">
                              {el.sessao_urna_id}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      <span className="bg-emerald-100 text-emerald-800 text-xs font-bold px-3 py-1 rounded-full inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />{" "}
                        Voto Registrado
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan="6"
                    className="p-8 text-center text-gray-400 text-sm"
                  >
                    {eleitoresVotantes.length === 0
                      ? "Nenhum colaborador votou até o momento nesta eleição."
                      : "Nenhum colaborador encontrado com os termos pesquisados."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div> : null}

      {!listaDisponivel && dadosDisponiveis && (
        <p className="rounded-2xl bg-blue-50 p-4 text-sm text-[#005a8d]">
          A lista nominal e os horários individuais ficam disponíveis após o encerramento oficial.
        </p>
      )}

      {/* Apuração */}
      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 space-y-4">
        <h3 className="font-serif font-bold text-lg text-[#005a8d]">
          {resumo?.encerrada ? "Apuração final" : "Apuração parcial em tempo real"}
        </h3>
        {apuracaoDisponivel && !resumo?.encerrada && (
          <p className="text-sm text-gray-600">Contagem parcial, atualizada a cada três segundos.</p>
        )}
        {apuracaoDisponivel ? <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b text-[11px] font-bold text-gray-500 uppercase">
                <th className="p-4">Classificação</th>
                <th className="p-4">Candidato / Opção</th>
                <th className="p-4">Matrícula</th>
                <th className="p-4">Total de Votos</th>
              </tr>
            </thead>
            <tbody className="divide-y text-sm">
              {resultadosCandidatos.map((res, index) => (
                <tr key={res.id} className="hover:bg-gray-50">
                  <td className="p-4 font-bold text-gray-400">#{index + 1}</td>
                  <td className="p-4 font-bold text-[#005a8d] flex items-center gap-3">
                    {res.foto_url ? (
                      <img
                        src={res.foto_url}
                        alt={res.nome}
                        className="w-8 h-8 rounded-full object-cover border"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-blue-100 text-[#005a8d] font-bold text-xs flex items-center justify-center border">
                        {obterIniciais(res.nome)}
                      </div>
                    )}
                    <div>
                      <span>{res.nome}</span>
                      {obterFuncaoCandidato(res) && (
                        <span className="block text-[11px] font-normal text-gray-500">
                          {obterFuncaoCandidato(res)}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="p-4">{res.matricula}</td>
                  <td className="p-4 font-bold text-emerald-700">
                    {res.totalVotos} votos
                  </td>
                </tr>
              ))}

              <tr className="bg-gray-50/70 hover:bg-gray-100/70">
                <td className="p-4 font-bold text-gray-400">-</td>
                <td className="p-4 font-bold text-gray-600 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-gray-500">
                    <FileX className="w-4 h-4" />
                  </div>
                  Votos em Branco
                </td>
                <td className="p-4 text-gray-400">N/A</td>
                <td className="p-4 font-bold text-gray-600">
                  {totalVotosBrancos} votos
                </td>
              </tr>
            </tbody>
          </table>
        </div> : <p className="text-sm text-gray-600">A apuração ainda não está disponível.</p>}
      </div>

      {/* Cadastrar Novo Candidato */}
      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 space-y-6">
        <h3 className="font-serif font-bold text-lg text-[#005a8d]">
          Cadastrar Novo Candidato
        </h3>
        <form
          onSubmit={handleCadastrarCandidato}
          className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4 items-center"
        >
          <input
            type="text"
            placeholder="Nome Completo"
            required
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            className="bg-gray-50 border border-gray-200 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#005a8d]"
          />
          <input
            type="text"
            placeholder="Matrícula"
            required
            value={matricula}
            onChange={(e) => setMatricula(e.target.value)}
            className="bg-gray-50 border border-gray-200 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#005a8d]"
          />
          <input
            type="text"
            placeholder="Função / Cargo (opcional)"
            value={funcao}
            onChange={(e) => setFuncao(e.target.value)}
            className="bg-gray-50 border border-gray-200 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#005a8d]"
          />
          <div className="relative">
            <input
              ref={inputFotoRef}
              type="file"
              accept="image/*"
              onChange={(e) => setFotoFile(e.target.files?.[0] || null)}
              className="w-full bg-gray-50 border border-gray-200 rounded-2xl px-3 py-2 text-xs text-gray-500 file:mr-3 file:py-1 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-[#005a8d] file:text-white hover:file:bg-[#004068] cursor-pointer"
            />
          </div>
          <button
            type="submit"
            disabled={uploading}
            className="bg-[#005a8d] hover:bg-[#004068] text-white font-bold rounded-2xl px-4 py-3 text-sm flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            {uploading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <PlusCircle className="w-4 h-4" />
            )}
            {uploading ? "Enviando..." : "Cadastrar"}
          </button>
        </form>

        <div className="grid sm:grid-cols-3 gap-4 pt-4">
          {candidatos.map((c) => (
            <div
              key={c.id}
              className="border border-gray-200 p-4 rounded-2xl flex items-center justify-between bg-gray-50/50"
            >
              <div className="flex items-center gap-3">
                {c.foto_url ? (
                  <img
                    src={c.foto_url}
                    alt={c.nome}
                    className="w-12 h-12 rounded-full object-cover border border-gray-200 shadow-sm"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-blue-100 text-[#005a8d] font-bold text-xs flex items-center justify-center border border-gray-200 shadow-sm">
                    {obterIniciais(c.nome)}
                  </div>
                )}
                <div>
                  <p className="font-bold text-xs text-gray-800">{c.nome}</p>
                  {obterFuncaoCandidato(c) && (
                    <p className="text-[11px] text-gray-600">
                      {obterFuncaoCandidato(c)}
                    </p>
                  )}
                  <p className="text-[10px] text-gray-500">
                    Mat: {c.matricula}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleExcluirCandidato(c.id)}
                className="text-red-500 hover:text-red-700 p-2 cursor-pointer"
                title="Excluir candidato"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
