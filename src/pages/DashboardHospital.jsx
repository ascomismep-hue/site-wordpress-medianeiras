import { useState, useRef, useEffect } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/api/supabaseClient";
import { 
  Building2, 
  Activity, 
  Bed, 
  Calendar,
  BarChart2,
  Download,
  Settings,
  Loader2,
  TrendingUp,
  FileSpreadsheet,
  Stethoscope,
  ShieldAlert,
  HeartPulse,
  Baby
} from "lucide-react";
import { 
  PieChart, 
  Pie, 
  Cell, 
  Tooltip, 
  Legend, 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid 
} from "recharts";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";

// Listas de apoio para botões e filtros de interface
const MESES = ["JAN", "FEV", "MAR", "ABR", "MAI", "JUN", "JUL", "AGO", "SET", "OUT", "NOV", "DEZ"];
const ANOS = [2025, 2026, 2027];

// Paleta de cores oficial para os gráficos do dashboard
const COLORS_UPA = ["#003b6f", "#e31e24", "#0284c7", "#f59e0b", "#10b981"];
const COLORS_UTI = ["#003b6f", "#e31e24", "#06b6d4", "#f59e0b"];

export default function DashboardHospital() {
  // Estados para gerir os filtros do utilizador e os dados vindos da base de dados
  const [anoSelecionado, setAnoSelecionado] = useState(2026);
  const [mesSelecionado, setMesSelecionado] = useState("TODOS");
  const [abaAtiva, setAbaAtiva] = useState("geral"); // Opções: 'geral', 'setores' ou 'comparativo'
  const [loading, setLoading] = useState(true);
  const [dadosBanco, setDadosBanco] = useState([]);
  const [erroDados, setErroDados] = useState(false);
  const [gerandoPdf, setGerandoPdf] = useState(false);
  const dashboardRef = useRef(null);

  useEffect(() => {
    let ativo = true;
    async function carregarIndicadores() {
      const { data, error } = await supabase.from("hmsm_indicadores_mensais").select("*").in("ano", ANOS);
      if (!ativo) return;
      setDadosBanco(data ?? []);
      setErroDados(Boolean(error));
      setLoading(false);
    }
    carregarIndicadores();
    return () => { ativo = false; };
  }, []);

  const dadosMensaisBanco = dadosBanco.filter(({ ano }) => ano === anoSelecionado);
  const meses2026 = new Set(dadosBanco.filter(({ ano }) => ano === 2026).map(({ mes }) => mes));
  const mesesComparaveis = MESES.filter((mes) =>
    meses2026.has(mes) && dadosBanco.some((registro) => registro.ano === 2025 && registro.mes === mes)
  );
  const dados2025Banco = dadosBanco.filter(({ ano, mes }) => ano === 2025 && mesesComparaveis.includes(mes));
  const dados2026Banco = dadosBanco.filter(({ ano, mes }) => ano === 2026 && mesesComparaveis.includes(mes));
  const registrosPeriodo = mesSelecionado === "TODOS"
    ? dadosMensaisBanco
    : dadosMensaisBanco.filter(({ mes }) => mes === mesSelecionado);
  const mesesComDados = MESES.filter((mes) => registrosPeriodo.some((registro) => registro.mes === mes));
  const ultimaAtualizacao = Math.max(0, ...registrosPeriodo.map(({ atualizado_em }) => Date.parse(atualizado_em) || 0));

  // Identifica o registo do mês selecionado quando o filtro não for "TODOS"
  const mesAtualObj = mesSelecionado !== "TODOS" 
    ? dadosMensaisBanco.find(d => d.mes === mesSelecionado) || {}
    : null;

  // CÁLCULO RIGOROSO E COMPLETO DOS INDICADORES (Acumulado ou Mês Específico)
  const dadosFiltrados = mesSelecionado === "TODOS"
    ? dadosMensaisBanco.reduce((acc, curr) => ({
        urgencias: acc.urgencias + ((curr.acidente_automobilistico || 0) + (curr.acidente_domestico || 0) + (curr.acidente_motociclistico || 0) + (curr.acidente_trabalho || 0) + (curr.agressao_fisica || 0)),
        ambulatorio: acc.ambulatorio + (curr.consulta_ambulatorial || 0),
        procedimentos: acc.procedimentos + (curr.consulta_procedimento || 0),
        internamentos: acc.internamentos + ((curr.clinica_cirurgica || 0) + (curr.clinica_medica || 0) + (curr.clinica_pediatrica || 0) + (curr.clinica_ortopedica || 0) + (curr.cardiologia || 0) + (curr.saude_mental || 0) + (curr.uti_adulto_1 || 0) + (curr.uti_adulto_2 || 0) + (curr.uti_neo || 0) + (curr.uti_ped || 0)),
        partos: acc.partos + ((curr.parto_cesariano || 0) + (curr.parto_normal || 0) + (curr.curetagem || 0) + (curr.consulta_obstetrica || 0)),
        rx: acc.rx + (curr.rx_geral || 0),
        cirurgias: acc.cirurgias + (curr.cirurgias_eletivas || 0)
      }), { urgencias: 0, ambulatorio: 0, procedimentos: 0, internamentos: 0, partos: 0, rx: 0, cirurgias: 0 })
    : {
        urgencias: (mesAtualObj.acidente_automobilistico || 0) + (mesAtualObj.acidente_domestico || 0) + (mesAtualObj.acidente_motociclistico || 0) + (mesAtualObj.acidente_trabalho || 0) + (mesAtualObj.agressao_fisica || 0),
        ambulatorio: mesAtualObj.consulta_ambulatorial || 0,
        procedimentos: mesAtualObj.consulta_procedimento || 0,
        internamentos: (mesAtualObj.clinica_cirurgica || 0) + (mesAtualObj.clinica_medica || 0) + (mesAtualObj.clinica_pediatrica || 0) + (mesAtualObj.clinica_ortopedica || 0) + (mesAtualObj.cardiologia || 0) + (mesAtualObj.saude_mental || 0) + (mesAtualObj.uti_adulto_1 || 0) + (mesAtualObj.uti_adulto_2 || 0) + (mesAtualObj.uti_neo || 0) + (mesAtualObj.uti_ped || 0),
        partos: (mesAtualObj.parto_cesariano || 0) + (mesAtualObj.parto_normal || 0) + (mesAtualObj.curetagem || 0) + (mesAtualObj.consulta_obstetrica || 0),
        rx: mesAtualObj.rx_geral || 0,
        cirurgias: mesAtualObj.cirurgias_eletivas || 0
      };

  // Soma Total Consolidada (Garante que todas as realizações entram na contagem geral)
  const totalAtendimentosGeral = 
    dadosFiltrados.urgencias + 
    dadosFiltrados.ambulatorio + 
    dadosFiltrados.procedimentos + 
    dadosFiltrados.internamentos + 
    dadosFiltrados.partos + 
    dadosFiltrados.rx +
    dadosFiltrados.cirurgias;

  // Função auxiliar para obter com precisão o valor de cada setor isolado
  const obterValorSetor = (campo) => {
    if (mesSelecionado === "TODOS") {
      return dadosMensaisBanco.reduce((acc, curr) => acc + (curr[campo] || 0), 0);
    } else {
      return mesAtualObj[campo] || 0;
    }
  };

  // Mapeamentos de dados para os cartões de Setores Separados
  const setorUpaDetalhes = [
    { nome: "Acidente Motociclístico", qtd: obterValorSetor("acidente_motociclistico") },
    { nome: "Agressão Física", qtd: obterValorSetor("agressao_fisica") },
    { nome: "Acidente Automobilístico", qtd: obterValorSetor("acidente_automobilistico") },
    { nome: "Acidente de Trabalho", qtd: obterValorSetor("acidente_trabalho") },
    { nome: "Acidente Doméstico", qtd: obterValorSetor("acidente_domestico") }
  ];

  const setorUtiDetalhes = [
    { nome: "UTI Adulto 2 (Dom Campelo)", qtd: obterValorSetor("uti_adulto_2") },
    { nome: "UTI Pediátrica (Ir. Minervina)", qtd: obterValorSetor("uti_ped") },
    { nome: "UTI Neonatal (Ir. Josefa)", qtd: obterValorSetor("uti_neo") },
    { nome: "UTI Adulto 1 (Marcos Live)", qtd: obterValorSetor("uti_adulto_1") }
  ];

  const setorClinicasDetalhes = [
    { nome: "Clínica Cirúrgica", qtd: obterValorSetor("clinica_cirurgica") },
    { nome: "Clínica Médica", qtd: obterValorSetor("clinica_medica") },
    { nome: "Clínica Ortopédica", qtd: obterValorSetor("clinica_ortopedica") },
    { nome: "Clínica Pediátrica", qtd: obterValorSetor("clinica_pediatrica") },
    { nome: "Cardiologia", qtd: obterValorSetor("cardiologia") },
    { nome: "Saúde Mental", qtd: obterValorSetor("saude_mental") }
  ];

  const setorMaternidadeDetalhes = [
    { nome: "Parto Normal", qtd: obterValorSetor("parto_normal") },
    { nome: "Parto Cesariano", qtd: obterValorSetor("parto_cesariano") },
    { nome: "Curetagem", qtd: obterValorSetor("curetagem") },
    { nome: "Consulta Obstétrica", qtd: obterValorSetor("consulta_obstetrica") }
  ];

  // Dados formatados para os gráficos da Recharts
  const dadosPizzaUpa = setorUpaDetalhes.filter(({ qtd }) => qtd > 0).map(({ nome, qtd }) => ({ name: nome, value: qtd }));
  const dadosPizzaUti = setorUtiDetalhes.filter(({ qtd }) => qtd > 0).map(({ nome, qtd }) => ({ name: nome, value: qtd }));

  const dadosBarraMensal = MESES.map(mesStr => {
    const m = dadosMensaisBanco.find(d => d.mes === mesStr);
    return {
      mes: mesStr,
      procedimentos: m ? ((m.consulta_ambulatorial || 0) + (m.consulta_procedimento || 0)) : 0,
      rx: m ? (m.rx_geral || 0) : 0,
      partos: m ? ((m.parto_cesariano || 0) + (m.parto_normal || 0) + (m.curetagem || 0) + (m.consulta_obstetrica || 0)) : 0
    };
  });

  // Função para consolidação do Comparativo Anual
  const somarAnoCompleto = (arr) => arr.reduce((acc, curr) => ({
    urgencias: acc.urgencias + ((curr.acidente_automobilistico || 0) + (curr.acidente_domestico || 0) + (curr.acidente_motociclistico || 0) + (curr.acidente_trabalho || 0) + (curr.agressao_fisica || 0)),
    ambulatorio: acc.ambulatorio + ((curr.consulta_ambulatorial || 0) + (curr.consulta_procedimento || 0)),
    cirurgias: acc.cirurgias + (curr.cirurgias_eletivas || 0),
    internamentos: acc.internamentos + ((curr.clinica_cirurgica || 0) + (curr.clinica_medica || 0) + (curr.clinica_pediatrica || 0) + (curr.clinica_ortopedica || 0) + (curr.cardiologia || 0) + (curr.saude_mental || 0) + (curr.uti_adulto_1 || 0) + (curr.uti_adulto_2 || 0) + (curr.uti_neo || 0) + (curr.uti_ped || 0)),
    partos: acc.partos + ((curr.parto_cesariano || 0) + (curr.parto_normal || 0) + (curr.curetagem || 0) + (curr.consulta_obstetrica || 0)),
    rx: acc.rx + (curr.rx_geral || 0),
    total: 0
  }), { urgencias: 0, ambulatorio: 0, cirurgias: 0, internamentos: 0, partos: 0, rx: 0, total: 0 });

  const formatarVariacao = (anterior, atual) => anterior > 0
    ? new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 1 }).format((atual - anterior) / anterior)
    : "—";

  const totais2025 = somarAnoCompleto(dados2025Banco);
  totais2025.total = totais2025.urgencias + totais2025.ambulatorio + totais2025.cirurgias + totais2025.internamentos + totais2025.partos + totais2025.rx;

  const totais2026 = somarAnoCompleto(dados2026Banco);
  totais2026.total = totais2026.urgencias + totais2026.ambulatorio + totais2026.cirurgias + totais2026.internamentos + totais2026.partos + totais2026.rx;

  // Exportação do Dashboard para PDF usando html2canvas e jsPDF
  const exportarDashboardPDF = async () => {
    if (!dashboardRef.current) return;
    setGerandoPdf(true);
    try {
      const canvas = await html2canvas(dashboardRef.current, { scale: 2 });
      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF("p", "mm", "a4");
      const imgWidth = 210;
      const pageHeight = 295;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }
      pdf.save(`Dashboard_HMSM_${anoSelecionado}.pdf`);
    } catch (err) {
      console.error("Erro ao gerar PDF:", err);
    } finally {
      setGerandoPdf(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800 font-sans">
      
      {/* CABEÇALHO PRINCIPAL */}
      <header className="bg-gradient-to-r from-[#003b6f] to-[#005a8d] text-white border-b-4 border-[#e31e24] sticky top-0 z-40 shadow-md">
        <div className="max-w-7xl mx-auto px-4 py-4 flex flex-wrap items-center justify-between gap-4">
          
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 bg-white rounded-2xl p-1.5 flex items-center justify-center shadow-md border-2 border-[#e31e24]">
              <img 
                src="/LOGO MARCA HOSPITAL - OFICIAL DIVULGAÇÃO.png" 
                alt="Logótipo HMSM" 
                className="w-full h-full object-contain"
                onError={(e) => { e.target.style.display = 'none'; }} 
              />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest bg-[#e31e24] text-white px-2.5 py-0.5 rounded-full shadow-sm">
                ISMEP • Medianeiras da Paz
              </span>
              <h1 className="text-xl md:text-2xl font-serif font-bold text-white mt-0.5">Hospital e Maternidade Santa Maria</h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={exportarDashboardPDF}
              disabled={gerandoPdf}
              className="flex items-center gap-2 bg-[#e31e24] hover:bg-[#c9181d] text-white px-4 py-2.5 rounded-xl text-xs font-bold shadow-md cursor-pointer transition-all disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              {gerandoPdf ? "A gerar PDF..." : "Baixar Gráficos (PDF)"}
            </button>

            <Link
              to="/admin"
              className="flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white border border-white/30 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-sm"
            >
              <Settings className="w-4 h-4 text-[#e31e24]" />
              Painel ADM
            </Link>
          </div>

        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8 space-y-8" ref={dashboardRef}>

        <section aria-labelledby="servicos-hospital" className="grid gap-4 rounded-3xl border border-slate-200 bg-white p-5 md:grid-cols-2">
          <div>
            <h2 id="servicos-hospital" className="text-lg font-bold text-[#003b6f]">Serviços do hospital</h2>
            <p className="mt-2 text-sm text-slate-700">Urgência 24 horas, maternidade, internação, atendimento ambulatorial e apoio diagnóstico pelo SUS.</p>
          </div>
          <div className="space-y-2 text-sm text-slate-700">
            <p className="font-semibold">Rua José Barreto de Alencar, 450, Centro, Araripina–PE</p>
            <a className="mr-4 inline-block font-bold text-[#005a8d] underline" href="https://www.google.com/maps/search/?api=1&query=Hospital+e+Maternidade+Santa+Maria+Araripina" target="_blank" rel="noopener noreferrer">Como chegar</a>
            <a className="inline-block font-bold text-[#005a8d] underline" href="https://cf.pe.gov.br/observatorio/estabelecimentos-de-saude/2639262" target="_blank" rel="noopener noreferrer">Contato cadastrado no CNES</a>
          </div>
        </section>

        {/* NAVEGAÇÃO DE ABAS */}
        <div className="flex bg-white p-2 rounded-2xl border border-slate-200 shadow-sm max-w-2xl mx-auto flex-wrap gap-1">
          <button
            onClick={() => setAbaAtiva("geral")}
            className={`flex-1 min-w-[140px] py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${
              abaAtiva === "geral" ? "bg-[#003b6f] text-white shadow-md" : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <BarChart2 className="w-4 h-4" /> Visão Geral
          </button>
          <button
            onClick={() => setAbaAtiva("setores")}
            className={`flex-1 min-w-[140px] py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${
              abaAtiva === "setores" ? "bg-[#003b6f] text-white shadow-md" : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <Stethoscope className="w-4 h-4 text-[#e31e24]" /> Setores Separados
          </button>
          <button
            onClick={() => setAbaAtiva("comparativo")}
            className={`flex-1 min-w-[140px] py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${
              abaAtiva === "comparativo" ? "bg-[#003b6f] text-white shadow-md" : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <FileSpreadsheet className="w-4 h-4" /> Comparativo Anual
          </button>
        </div>

        {/* FILTRO DE ANO E MÊS */}
        {abaAtiva !== "comparativo" && (
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 bg-blue-50 text-[#003b6f] rounded-2xl flex items-center justify-center border border-blue-100">
                <Calendar className="w-5 h-5 text-[#e31e24]" />
              </div>
              <div>
                <h3 className="font-serif font-bold text-base text-[#003b6f]">Filtro de Indicadores Assistenciais</h3>
                <p className="text-xs text-slate-500">Selecione o ano e o mês para visualizar as realizações detalhadas do HMSM.</p>
              </div>
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex bg-slate-100 p-1.5 rounded-2xl border border-slate-200">
                {ANOS.map(ano => (
                  <button
                    key={ano}
                    onClick={() => { setAnoSelecionado(ano); setMesSelecionado("TODOS"); }}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      anoSelecionado === ano ? "bg-[#003b6f] text-white shadow-md" : "text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {ano}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap gap-1 bg-slate-100 p-1.5 rounded-2xl border border-slate-200">
                <button
                  onClick={() => setMesSelecionado("TODOS")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    mesSelecionado === "TODOS" ? "bg-[#e31e24] text-white shadow-sm" : "text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  Acumulado
                </button>
                {MESES.map((mesStr) => (
                  <button
                    key={mesStr}
                    onClick={() => setMesSelecionado(mesStr)}
                    className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      mesSelecionado === mesStr ? "bg-[#e31e24] text-white shadow-sm" : "text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {mesStr}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-[#003b6f]" /></div>
        ) : erroDados ? (
          <p role="status" className="rounded-2xl bg-white p-5 text-slate-700">Os indicadores estão temporariamente indisponíveis.</p>
        ) : (
          <>
            {abaAtiva !== "comparativo" && (
              <div className="rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-700">
                <h2 className="font-bold text-[#003b6f]">Nossos números</h2>
                <p>Referência {anoSelecionado} · {mesesComDados.length ? mesesComDados.join(", ") : "sem dados no período selecionado"}</p>
                {ultimaAtualizacao > 0 && <p>Última atualização em {new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo" }).format(ultimaAtualizacao)}</p>}
              </div>
            )}
            {/* ABA 1: VISÃO GERAL */}
            {abaAtiva !== "comparativo" && registrosPeriodo.length === 0 && <p role="status">Nenhum indicador publicado para este período.</p>}
            {abaAtiva === "geral" && registrosPeriodo.length > 0 && (
              <div className="space-y-8">
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  <div className="bg-white p-6 rounded-3xl border-t-4 border-[#003b6f] shadow-sm space-y-2">
                    <span className="text-xs text-slate-500 font-bold uppercase tracking-wider">Total Realizações ({mesSelecionado === "TODOS" ? anoSelecionado : `${mesSelecionado}/${anoSelecionado}`})</span>
                    <h3 className="text-3xl font-serif font-bold text-[#003b6f]">{totalAtendimentosGeral.toLocaleString("pt-BR")}</h3>
                    <p className="text-[11px] text-slate-400 font-medium">Assistência SUS Consolidada</p>
                  </div>
                  <div className="bg-white p-6 rounded-3xl border-t-4 border-[#e31e24] shadow-sm space-y-2">
                    <span className="text-xs text-slate-500 font-bold uppercase tracking-wider">Consultas & Procedimentos</span>
                    <h3 className="text-3xl font-serif font-bold text-slate-800">{(dadosFiltrados.ambulatorio + dadosFiltrados.procedimentos).toLocaleString("pt-BR")}</h3>
                    <p className="text-[11px] text-[#e31e24] font-bold">Atendimentos Ambulatoriais</p>
                  </div>
                  <div className="bg-white p-6 rounded-3xl border-t-4 border-[#003b6f] shadow-sm space-y-2">
                    <span className="text-xs text-slate-500 font-bold uppercase tracking-wider">Internamentos & Especialidades</span>
                    <h3 className="text-3xl font-serif font-bold text-slate-800">{dadosFiltrados.internamentos.toLocaleString("pt-BR")}</h3>
                    <p className="text-[11px] text-slate-400 font-medium">Leitos de Alta Complexidade</p>
                  </div>
                  <div className="bg-white p-6 rounded-3xl border-t-4 border-[#e31e24] shadow-sm space-y-2">
                    <span className="text-xs text-slate-500 font-bold uppercase tracking-wider">Partos & Obstetrícia</span>
                    <h3 className="text-3xl font-serif font-bold text-[#e31e24]">{dadosFiltrados.partos.toLocaleString("pt-BR")}</h3>
                    <p className="text-[11px] text-slate-500 font-medium">Maternidade HMSM</p>
                  </div>
                </div>

                <div className="grid lg:grid-cols-2 gap-8">
                  <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
                    <h4 className="font-serif font-bold text-base text-[#003b6f] border-b pb-3">Distribuição de Urgências / UPA (Realizações)</h4>
                    <div className="h-72">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={dadosPizzaUpa} cx="50%" cy="50%" innerRadius={60} outerRadius={90} paddingAngle={4} dataKey="value">
                            {dadosPizzaUpa.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS_UPA[index % COLORS_UPA.length]} />)}
                          </Pie>
                          <Tooltip /><Legend verticalAlign="bottom" height={36} wrapperStyle={{ fontSize: "11px" }} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
                    <h4 className="font-serif font-bold text-base text-[#003b6f] border-b pb-3">Ocupação e Perfil de UTI (Realizações)</h4>
                    <div className="h-72">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={dadosPizzaUti} cx="50%" cy="50%" outerRadius={90} dataKey="value" label={({ percent }) => `${(percent * 100).toFixed(0)}%`}>
                            {dadosPizzaUti.map((entry, index) => <Cell key={`cell-uti-${index}`} fill={COLORS_UTI[index % COLORS_UTI.length]} />)}
                          </Pie>
                          <Tooltip /><Legend verticalAlign="bottom" height={36} wrapperStyle={{ fontSize: "11px" }} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
                  <h4 className="font-serif font-bold text-base text-[#003b6f] border-b pb-3">Evolução Mensal de Realizações ({anoSelecionado})</h4>
                  <div className="h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={dadosBarraMensal}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="mes" style={{ fontSize: '11px' }} />
                        <YAxis style={{ fontSize: '11px' }} />
                        <Tooltip /><Legend wrapperStyle={{ fontSize: "11px" }} />
                        <Bar dataKey="procedimentos" name="Consultas / Procedimentos" fill="#003b6f" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="rx" name="Exames RX Geral" fill="#e31e24" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="partos" name="Partos Realizados" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            )}

            {/* ABA 2: SETORES SEPARADOS */}
            {abaAtiva === "setores" && registrosPeriodo.length > 0 && (
              <div className="space-y-8">
                <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                  <h3 className="font-serif font-bold text-lg text-[#003b6f] mb-4 flex items-center gap-2">
                    <ShieldAlert className="w-5 h-5 text-[#e31e24]" /> 1. Setor de Urgência & Emergência (UPA) - Detalhado ({mesSelecionado === "TODOS" ? `Acumulado ${anoSelecionado}` : `${mesSelecionado}/${anoSelecionado}`})
                  </h3>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
                    {setorUpaDetalhes.map((item, idx) => (
                      <div key={idx} className="bg-slate-50 p-4 rounded-2xl border border-slate-100 text-center space-y-1">
                        <span className="text-[11px] font-bold text-slate-500 uppercase">{item.nome}</span>
                        <h4 className="text-2xl font-serif font-bold text-[#003b6f]">{item.qtd.toLocaleString("pt-BR")}</h4>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                  <h3 className="font-serif font-bold text-lg text-[#003b6f] mb-4 flex items-center gap-2">
                    <HeartPulse className="w-5 h-5 text-[#003b6f]" /> 2. Setor de Unidades de Terapia Intensiva (UTI) - Detalhado ({mesSelecionado === "TODOS" ? `Acumulado ${anoSelecionado}` : `${mesSelecionado}/${anoSelecionado}`})
                  </h3>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {setorUtiDetalhes.map((item, idx) => (
                      <div key={idx} className="bg-slate-50 p-4 rounded-2xl border border-slate-100 text-center space-y-1">
                        <span className="text-[11px] font-bold text-slate-500 uppercase">{item.nome}</span>
                        <h4 className="text-2xl font-serif font-bold text-[#e31e24]">{item.qtd.toLocaleString("pt-BR")}</h4>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                  <h3 className="font-serif font-bold text-lg text-[#003b6f] mb-4 flex items-center gap-2">
                    <Stethoscope className="w-5 h-5 text-[#003b6f]" /> 3. Setor de Clínicas e Especialidades Médicas - Detalhado ({mesSelecionado === "TODOS" ? `Acumulado ${anoSelecionado}` : `${mesSelecionado}/${anoSelecionado}`})
                  </h3>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {setorClinicasDetalhes.map((item, idx) => (
                      <div key={idx} className="bg-slate-50 p-4 rounded-2xl border border-slate-100 text-center space-y-1">
                        <span className="text-[11px] font-bold text-slate-500 uppercase">{item.nome}</span>
                        <h4 className="text-2xl font-serif font-bold text-[#003b6f]">{item.qtd.toLocaleString("pt-BR")}</h4>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                  <h3 className="font-serif font-bold text-lg text-[#003b6f] mb-4 flex items-center gap-2">
                    <Baby className="w-5 h-5 text-[#f59e0b]" /> 4. Setor de Maternidade & Obstetrícia - Detalhado ({mesSelecionado === "TODOS" ? `Acumulado ${anoSelecionado}` : `${mesSelecionado}/${anoSelecionado}`})
                  </h3>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {setorMaternidadeDetalhes.map((item, idx) => (
                      <div key={idx} className="bg-slate-50 p-4 rounded-2xl border border-slate-100 text-center space-y-1">
                        <span className="text-[11px] font-bold text-slate-500 uppercase">{item.nome}</span>
                        <h4 className="text-2xl font-serif font-bold text-[#e31e24]">{item.qtd.toLocaleString("pt-BR")}</h4>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ABA 3: COMPARATIVO ANUAL */}
            {abaAtiva === "comparativo" && mesesComparaveis.length === 0 && <p role="status">Sem meses em comum para comparar 2025 e 2026.</p>}
            {abaAtiva === "comparativo" && mesesComparaveis.length > 0 && (
              <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4 flex-wrap gap-4">
                  <div>
                    <h3 className="font-serif font-bold text-xl text-[#003b6f]">Tabela de Comparativo Anual (2025 vs 2026)</h3>
                  <p className="text-sm text-slate-700">Meses considerados nos dois anos · {mesesComparaveis.join(", ")}</p>
                    <p className="text-xs text-slate-500 mt-1">Análise consolidada de realizações por grandes grupos de assistência hospitalar.</p>
                  </div>
                  <div className="flex items-center gap-2 bg-blue-50 px-3 py-2 rounded-xl text-xs font-bold text-[#003b6f]">
                    <TrendingUp className="w-4 h-4 text-[#e31e24]" /> Indicador Oficial HMSM
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#003b6f] text-white text-xs uppercase tracking-wider">
                        <th className="p-4 rounded-l-xl">Grupo de Serviço Assistencial</th>
                        <th className="p-4 text-center">Realizações 2025</th>
                        <th className="p-4 text-center">Realizações 2026</th>
                        <th className="p-4 text-center rounded-r-xl">Variação Volumétrica</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      <tr className="hover:bg-slate-50">
                        <td className="p-4 font-bold text-slate-700">Urgência e Emergência (UPA)</td>
                        <td className="p-4 text-center">{totais2025.urgencias.toLocaleString("pt-BR")}</td>
                        <td className="p-4 text-center">{totais2026.urgencias.toLocaleString("pt-BR")}</td>
                        <td className="p-4 text-center font-bold text-[#003b6f]">
                          {formatarVariacao(totais2025.urgencias, totais2026.urgencias)}
                        </td>
                      </tr>
                      <tr className="hover:bg-slate-50">
                        <td className="p-4 font-bold text-slate-700">Atendimentos Ambulatoriais & Procedimentos</td>
                        <td className="p-4 text-center">{totais2025.ambulatorio.toLocaleString("pt-BR")}</td>
                        <td className="p-4 text-center">{totais2026.ambulatorio.toLocaleString("pt-BR")}</td>
                        <td className="p-4 text-center font-bold text-[#003b6f]">
                          {formatarVariacao(totais2025.ambulatorio, totais2026.ambulatorio)}
                        </td>
                      </tr>
                      <tr className="hover:bg-slate-50">
                        <td className="p-4 font-bold text-slate-700">Cirurgias Eletivas</td>
                        <td className="p-4 text-center">{totais2025.cirurgias.toLocaleString("pt-BR")}</td>
                        <td className="p-4 text-center">{totais2026.cirurgias.toLocaleString("pt-BR")}</td>
                        <td className="p-4 text-center font-bold text-[#003b6f]">
                          {formatarVariacao(totais2025.cirurgias, totais2026.cirurgias)}
                        </td>
                      </tr>
                      <tr className="hover:bg-slate-50">
                        <td className="p-4 font-bold text-slate-700">Internamentos & Leitos Especializados (UTI)</td>
                        <td className="p-4 text-center">{totais2025.internamentos.toLocaleString("pt-BR")}</td>
                        <td className="p-4 text-center">{totais2026.internamentos.toLocaleString("pt-BR")}</td>
                        <td className="p-4 text-center font-bold text-[#003b6f]">
                          {formatarVariacao(totais2025.internamentos, totais2026.internamentos)}
                        </td>
                      </tr>
                      <tr className="hover:bg-slate-50">
                        <td className="p-4 font-bold text-slate-700">Maternidade (Partos & Consultas Obstétricas)</td>
                        <td className="p-4 text-center">{totais2025.partos.toLocaleString("pt-BR")}</td>
                        <td className="p-4 text-center">{totais2026.partos.toLocaleString("pt-BR")}</td>
                        <td className="p-4 text-center font-bold text-[#003b6f]">
                          {formatarVariacao(totais2025.partos, totais2026.partos)}
                        </td>
                      </tr>
                      <tr className="hover:bg-slate-50">
                        <td className="p-4 font-bold text-slate-700">Exames RX Geral</td>
                        <td className="p-4 text-center">{totais2025.rx.toLocaleString("pt-BR")}</td>
                        <td className="p-4 text-center">{totais2026.rx.toLocaleString("pt-BR")}</td>
                        <td className="p-4 text-center font-bold text-[#003b6f]">
                          {formatarVariacao(totais2025.rx, totais2026.rx)}
                        </td>
                      </tr>
                      <tr className="bg-blue-50/50 font-bold text-[#003b6f]">
                        <td className="p-4 text-base">TOTAL GERAL DE REALIZAÇÕES</td>
                        <td className="p-4 text-center text-base">{totais2025.total.toLocaleString("pt-BR")}</td>
                        <td className="p-4 text-center text-base">{totais2026.total.toLocaleString("pt-BR")}</td>
                        <td className="p-4 text-center text-base text-[#e31e24]">
                          {formatarVariacao(totais2025.total, totais2026.total)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}

      </main>
    </div>
  );
}
