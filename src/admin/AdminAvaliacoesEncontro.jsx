import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/api/supabaseClient";
import { aspectos, perguntas } from "../data/avaliacaoEncontro";
import { Activity, BarChart3, Building2, CalendarCheck, ChevronDown, ChevronLeft, ChevronRight, Download, FileText, Filter, LayoutDashboard, Lock, MessageSquare, RefreshCw, Search, Users } from "lucide-react";
import { analisar, csv, dataHora, decimal, filtrar, funcaoDe, funcoes, percentual, rotuloNota, unidadeDe, unidadesDe, visitaDe, visitas } from "./avaliacoesAnalise";

const lote = 250;
const limite = 15;
const colunas = "id,enviado_em,funcao,nota,aspectos,contribuicao,melhoria,tema,visita_status,visita_unidade,visita_nota,visita_comentario";
const vazio = { funcao: "", unidade: "", visita: "", busca: "" };
const abas = [
  ["geral", "Visão geral", LayoutDashboard], ["encontro", "Encontro", CalendarCheck], ["visitas", "Visitas", Building2],
  ["comentarios", "Contribuições", MessageSquare], ["respostas", "Respostas individuais", FileText],
];
const btn = "inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:border-[#005a8d] hover:text-[#005a8d] disabled:cursor-not-allowed disabled:opacity-50";
const campo = "min-w-0 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800";
const cores = ["#bc4444", "#d88347", "#b68c36", "#36869b", "#166458"];
const painel = "min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6";

function Card({ titulo, valor, detalhe, Icone }) {
  return <article className={painel}><div className="flex flex-wrap items-start justify-between gap-2 sm:flex-nowrap"><p className="text-sm font-semibold text-slate-600">{titulo}</p><span className="rounded-xl bg-sky-50 p-2.5 text-[#005a8d]"><Icone className="h-5 w-5" aria-hidden="true" /></span></div><p className="mt-3 text-2xl font-bold tracking-tight text-[#002845] sm:text-3xl">{valor}</p><p className="mt-2 text-xs leading-relaxed text-slate-500">{detalhe}</p></article>;
}

function SemDados({ texto = "Ainda não há respostas para esta seleção." }) {
  return <div className="flex min-h-[120px] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 text-center text-sm text-slate-500"><BarChart3 className="h-7 w-7 text-slate-400" aria-hidden="true" />{texto}</div>;
}

function Barras({ itens, total, notas = false }) {
  if (!total) return <SemDados />;
  return <div className="mt-4 space-y-3">{itens.map((i,j) => <div key={i.label}>
    <div className="mb-1 flex items-start justify-between gap-3 text-sm"><span className="min-w-0 break-words text-slate-700">{notas ? i.nota + " · " : ""}{i.label}</span><span className="shrink-0 font-semibold tabular-nums text-slate-700">{i.total} <span className="font-normal text-slate-500">({percentual(i.total,total)})</span></span></div>
    <div className="h-2.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full" style={{width: (i.total / total * 100) + "%", backgroundColor: notas ? cores[j] : "#287da1"}} /></div>
  </div>)}</div>;
}

function Distribuicao({ titulo, dados, detalhe }) {
  return <article className={painel}><h2 className="text-base font-bold text-[#002845]">{titulo}</h2><p className="mt-1 text-xs text-slate-500">{detalhe || dados.total + " avaliações válidas"}</p><Barras itens={dados.distribuicao} total={dados.total} notas /></article>;
}

function Aspectos({ dados }) {
  return <article className={painel}><h2 className="text-base font-bold text-[#002845]">Aspectos do encontro</h2><p className="mt-1 text-xs text-slate-500">Média de 1 a 5; “Não se aplica” não entra no cálculo.</p><div className="mt-5 space-y-4">{dados.map(a => <div key={a.label}><div className="flex items-start justify-between gap-3 text-sm"><span className="min-w-0 break-words font-medium">{a.label}</span><strong className="shrink-0 text-[#005a8d]">{decimal(a.media)}{a.total ? "/5" : ""}</strong></div><div className="my-2 h-2.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-[#005a8d]" style={{width:(a.media ?? 0)*20+"%"}} /></div><p className="text-xs text-slate-500">{a.total} notas válidas · {a.naoSeAplica} não se aplica</p></div>)}</div></article>;
}

function Unidade({ dados }) {
  return <article className={painel}><h2 className="text-base font-bold text-[#002845]">Avaliações por unidade visitada</h2><p className="mt-1 text-xs text-slate-500">Somente participantes das visitas; nomes conforme informados.</p>{!dados.length ? <div className="mt-4"><SemDados texto="Nenhuma unidade avaliada nesta seleção." /></div> : <div className="mt-3 divide-y divide-slate-100">{dados.map(u => <div key={u.chave} className="flex flex-wrap items-center justify-between gap-2 py-3"><span className="min-w-0 flex-1 break-words font-semibold text-sm">{u.nome}</span><span className="text-xs text-slate-500">{u.total} {u.total === 1 ? "nota" : "notas"}</span><span className="rounded-lg bg-sky-50 px-2.5 py-1 text-sm font-bold text-[#005a8d]">{decimal(u.media)}/5</span></div>)}</div>}</article>;
}

function Resposta({ r }) {
  return <details className="group rounded-xl border border-slate-200 bg-white"><summary className="flex cursor-pointer list-none flex-wrap items-center gap-3 px-4 py-4 [&::-webkit-details-marker]:hidden"><span className="rounded-xl bg-sky-50 px-3 py-2 font-bold text-[#005a8d]">{r.nota}/5</span><div className="min-w-0 flex-1"><p className="break-words text-sm font-semibold">{funcaoDe(r)}</p><p className="text-xs text-slate-500">{dataHora(r.enviado_em)}</p></div><span className="max-w-full break-words rounded-lg bg-slate-100 px-2 py-1 text-xs text-slate-600">{unidadeDe(r) || visitas[visitaDe(r)]}</span><ChevronDown className="h-4 w-4 shrink-0 text-slate-500 group-open:rotate-180" aria-hidden="true" /></summary><div className="space-y-5 border-t border-slate-100 p-4 text-sm sm:p-5"><div><h3 className="mb-2 font-bold text-[#002845]">Encontro · {rotuloNota(r.nota)}</h3><dl className="divide-y divide-slate-100">{aspectos.map((a,i) => <div className="flex flex-wrap justify-between gap-2 py-2" key={a}><dt className="min-w-0 flex-1 break-words">{a}</dt><dd className="font-semibold">{rotuloNota(r.aspectos?.[i])}</dd></div>)}</dl></div>{perguntas.map(([k,q]) => <div key={k}><h3 className="font-semibold text-[#002845]">{q}</h3><p className="mt-1 whitespace-pre-wrap break-words text-slate-700">{r[k] || "Não informado"}</p></div>)}<div className="rounded-xl bg-slate-50 p-4"><h3 className="font-bold text-[#002845]">Visita à unidade</h3><p className="mt-2 break-words">{visitas[visitaDe(r)]}{unidadeDe(r) ? " · "+unidadeDe(r)+" · "+rotuloNota(r.visita_nota) : ""}</p>{r.visita_comentario && <p className="mt-2 whitespace-pre-wrap break-words">{r.visita_comentario}</p>}</div></div></details>;
}

async function baixarPdf(rows, dados, filtros) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
  const doc = new jsPDF();
  doc.setFontSize(18); doc.setTextColor(0,40,69); doc.text("IRIMEP | Avaliação Institucional",14,18);
  doc.setFontSize(10); doc.setTextColor(70); doc.text("Encontro Institucional e Visitas às Unidades",14,26);
  doc.text("Emitido em " + dataHora(new Date()) + " · Uso restrito",14,33);
  const filtroLinhas = doc.splitTextToSize("Seleção: " + filtros, 180); doc.text(filtroLinhas,14,40);
  const estilo = { theme:"striped", headStyles:{fillColor:[0,66,105]}, styles:{fontSize:9,overflow:"linebreak"}, margin:{left:14,right:14} };
  autoTable(doc,{...estilo,startY:44+filtroLinhas.length*5,head:[["Indicador","Resultado"]],body:[["Respostas",rows.length],["Satisfação no encontro (notas 4 e 5)",percentual(dados.encontro.boas,dados.encontro.total)],["Média do encontro",decimal(dados.encontro.media)+" / 5"],["Média das visitas",decimal(dados.visita.media)+" / 5"],["Visitas avaliadas",dados.visita.total]]});
  autoTable(doc,{...estilo,head:[["Nota","Encontro","Visitas"]],body:dados.encontro.distribuicao.map((d,i)=>[d.nota+" - "+d.label,d.total,dados.visita.distribuicao[i].total])});
  autoTable(doc,{...estilo,head:[["Aspecto","Média / 5","Válidas","N/A"]],body:dados.aspectos.map(a=>[a.label,decimal(a.media),a.total,a.naoSeAplica])});
  autoTable(doc,{...estilo,head:[["Participação nas visitas","Respostas"]],body:dados.participacao.map(a=>[a.label,a.total])});
  autoTable(doc,{...estilo,head:[["Perfil","Respostas"]],body:dados.perfis.map(a=>[a.label,a.total])});
  if(dados.unidades.length) autoTable(doc,{...estilo,head:[["Unidade visitada","Média / 5","Notas"]],body:dados.unidades.map(u=>[u.nome,decimal(u.media),u.total])});
  const comentarios = rows.flatMap(r => [...perguntas.map(([k,q])=>[q,r[k]]),["Comentário da visita",r.visita_comentario]].filter(([,v])=>v?.trim()).map(([q,v])=>[q,v]));
  if(comentarios.length) autoTable(doc,{...estilo,head:[["Pergunta","Contribuição"]],body:comentarios,columnStyles:{0:{cellWidth:60}}});
  const paginas = doc.getNumberOfPages();
  for(let p=1;p<=paginas;p++){doc.setPage(p);doc.setFontSize(9);doc.setTextColor(100);doc.text("IRIMEP · Uso restrito",14,289);doc.text(p+" / "+paginas,195,289,{align:"right"});}
  doc.save("IRIMEP-avaliacoes.pdf");
}

export default function AdminAvaliacoesEncontro() {
  const [estado,setEstado] = useState({ tipo:"carregando", rows:[] });
  const [versao,setVersao] = useState(0);
  const [filtros,setFiltros] = useState(vazio);
  const [aba,setAba] = useState("geral");
  const [pagina,setPagina] = useState(0);
  const [pergunta,setPergunta] = useState("melhoria");
  const [exportando,setExportando] = useState(false);
  const [erroExportacao,setErroExportacao] = useState(false);

  useEffect(() => {
    let ativo = true;
    const cancelar = new AbortController();
    setEstado({tipo:"carregando",rows:[]});
    async function carregar() {
      try {
        const rows = [];
        let total = null;
        // Stable ascending pagination, scoped to a fixed cutoff. No writes.
        const corte = new Date().toISOString();
        do {
          const inicio = rows.length;
          const { data, count, error } = await supabase.from("avaliacoes_encontro")
            .select(colunas,{count:"exact"}).lte("enviado_em",corte)
            .order("enviado_em",{ascending:true}).order("id")
            .range(inicio,inicio+lote-1).abortSignal(cancelar.signal);
          if (!ativo) return;
          if (error || count === null || !data) throw new Error("Falha de leitura");
          if (total === null) total = count;
          if (count !== total || (!data.length && rows.length < total)) throw new Error("Conjunto alterado");
          rows.push(...data);
        } while (rows.length < total);
        if (rows.length!==total || new Set(rows.map(r=>r.id)).size!==total) throw new Error("Leitura incompleta");
        if (ativo) setEstado({tipo:"pronto",rows:rows.reverse(),atualizado:new Date()});
      } catch { if (ativo) setEstado({tipo:"erro",rows:[]}); }
    }
    carregar();
    return () => { ativo=false; cancelar.abort(); };
  },[versao]);

  const rows = useMemo(()=>filtrar(estado.rows,filtros),[estado.rows,filtros]);
  const dados = useMemo(()=>analisar(rows),[rows]);
  const unidades = useMemo(()=>unidadesDe(estado.rows),[estado.rows]);
  const comentarios = useMemo(()=>rows.filter(r=>r[pergunta]?.trim()),[rows,pergunta]);
  const lista = aba==="comentarios" ? comentarios : rows;
  const paginas = Math.max(1,Math.ceil(lista.length/limite));
  const atual = Math.min(pagina,paginas-1);
  const alterar = (chave,valor) => {setFiltros(f=>({...f,[chave]:valor}));setPagina(0);};
  const mudarAba = (a) => {setAba(a);setPagina(0);};
  const selecionar = lista.slice(atual*limite,(atual+1)*limite);
  const filtrosTexto = [filtros.funcao, unidades.find(u=>u.chave===filtros.unidade)?.nome, visitas[filtros.visita], filtros.busca && "Busca: "+filtros.busca].filter(Boolean).join(" · ") || "Todas as respostas";
  function exportarCsv(){
    const url = URL.createObjectURL(new Blob([csv(rows)],{type:"text/csv;charset=utf-8"}));
    const a=document.createElement("a");a.href=url;a.download="IRIMEP-avaliacoes.csv";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  async function exportarPdf(){
    setErroExportacao(false);setExportando(true);
    try { await baixarPdf(rows,dados,filtrosTexto); } catch { setErroExportacao(true); }
    finally { setExportando(false); }
  }
  const pronto = estado.tipo==="pronto";
  return <section className="mx-auto w-full max-w-7xl min-w-0 px-4 pb-12 sm:px-6" aria-label="Painel de avaliações institucionais">
    <header className="rounded-2xl bg-[#002845] px-5 py-6 text-white sm:rounded-3xl sm:px-8 sm:py-8">
      <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-sky-100"><Lock className="h-4 w-4" aria-hidden="true"/>Área administrativa IRIMEP</div>
      <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">Avaliação Institucional</h1>
      <p className="mt-2 text-sm leading-relaxed text-sky-100 sm:text-base">Encontro Institucional e Visitas às Unidades</p>
      <div className="mt-5 flex flex-wrap gap-2"><button type="button" disabled={!pronto || !rows.length} onClick={exportarCsv} className={btn}><Download className="h-4 w-4" aria-hidden="true"/>Excel (CSV)</button><button type="button" disabled={!pronto || !rows.length || exportando} onClick={exportarPdf} className={btn}><FileText className="h-4 w-4" aria-hidden="true"/>{exportando?"Gerando PDF…":"Relatório PDF"}</button><button type="button" disabled={estado.tipo==="carregando"} onClick={()=>{setVersao(v=>v+1);setPagina(0);}} className={btn}><RefreshCw className="h-4 w-4" aria-hidden="true"/>Atualizar</button></div>
      {erroExportacao && <p role="alert" className="mt-3 text-sm text-red-200">Não foi possível gerar o PDF. Tente novamente.</p>}
      {pronto && <p className="mt-3 text-xs text-sky-100">Atualizado em {dataHora(estado.atualizado)} · Exportações respeitam os filtros e contêm dados restritos.</p>}
    </header>
    {!pronto ? <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm" role={estado.tipo==="erro"?"alert":"status"}>{estado.tipo==="erro"?<><p className="font-semibold text-red-800">Não foi possível carregar todas as avaliações.</p><button type="button" className={btn+" mt-3"} onClick={()=>setVersao(v=>v+1)}>Tentar novamente</button></>:"Carregando avaliações…"}</div> : <>
      <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="flex items-center gap-2 text-sm font-bold text-[#002845]"><Filter className="h-4 w-4" aria-hidden="true"/>Filtrar avaliações</h2><button type="button" className="text-xs font-semibold text-[#005a8d] underline" onClick={()=>{setFiltros(vazio);setPagina(0);}}>Limpar filtros</button></div>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="min-w-0 text-xs font-semibold text-slate-600">Perfil<select aria-label="Perfil" className={campo+" mt-1"} value={filtros.funcao} onChange={e=>alterar("funcao",e.target.value)}><option value="">Todos os perfis</option>{funcoes.map(f=><option key={f}>{f}</option>)}</select></label>
          <label className="min-w-0 text-xs font-semibold text-slate-600">Unidade visitada<select aria-label="Unidade visitada" className={campo+" mt-1"} value={filtros.unidade} onChange={e=>alterar("unidade",e.target.value)}><option value="">Todas as unidades</option>{unidades.map(u=><option key={u.chave} value={u.chave}>{u.nome}</option>)}</select></label>
          <label className="min-w-0 text-xs font-semibold text-slate-600">Participação na visita<select aria-label="Participação na visita" className={campo+" mt-1"} value={filtros.visita} onChange={e=>alterar("visita",e.target.value)}><option value="">Todas as situações</option>{Object.entries(visitas).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
          <label className="min-w-0 text-xs font-semibold text-slate-600">Buscar nas respostas<span className="relative mt-1 block"><Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" aria-hidden="true"/><input type="search" className={campo+" pl-9"} value={filtros.busca} onChange={e=>alterar("busca",e.target.value)} placeholder="Palavra-chave"/></span></label>
        </div>
        <p className="mt-3 text-xs text-slate-500" role="status">{rows.length} de {estado.rows.length} respostas selecionadas</p>
      </div>
      <div className="mt-5 grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 lg:grid-cols-4">
        <Card titulo="Respostas recebidas" valor={rows.length} detalhe="Na seleção atual" Icone={Users}/>
        <Card titulo="Satisfação no encontro" valor={percentual(dados.encontro.boas,dados.encontro.total)} detalhe={dados.encontro.total? dados.encontro.boas+" de "+dados.encontro.total+" notas 4 ou 5":"Sem notas válidas"} Icone={Activity}/>
        <Card titulo="Média do encontro" valor={decimal(dados.encontro.media)+(dados.encontro.total?" / 5":"")} detalhe={dados.encontro.total+" notas válidas"} Icone={CalendarCheck}/>
        <Card titulo="Média das visitas" valor={decimal(dados.visita.media)+(dados.visita.total?" / 5":"")} detalhe={dados.visita.total+" notas de participantes"} Icone={Building2}/>
      </div>
      <nav aria-label="Seções da avaliação" className="mt-5 flex flex-wrap gap-1 rounded-2xl border border-slate-200 bg-white p-2">{abas.map(([k,t,Icone])=><button key={k} type="button" aria-pressed={aba===k} onClick={()=>mudarAba(k)} className={"flex min-h-[44px] items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold sm:text-sm "+(aba===k?"bg-[#005a8d] text-white":"text-slate-600 hover:bg-slate-100")}><Icone className="h-4 w-4 shrink-0" aria-hidden="true"/>{t}</button>)}</nav>
      <div className="mt-4 space-y-4">
        {aba==="geral" && <><div className="grid gap-4 lg:grid-cols-2"><Distribuicao titulo="Avaliação geral do encontro" dados={dados.encontro}/><Distribuicao titulo="Avaliação geral das visitas" dados={dados.visita}/></div><div className="grid gap-4 lg:grid-cols-2"><Aspectos dados={dados.aspectos}/><article className={painel}><h2 className="text-base font-bold text-[#002845]">Perfil dos participantes</h2><Barras itens={dados.perfis} total={rows.length}/></article></div><article className={painel}><h2 className="text-base font-bold text-[#002845]">Contribuições abertas</h2><p className="mt-2 text-sm text-slate-600">{rows.filter(r=>r.melhoria?.trim()).length} sugestões de melhoria do encontro · {rows.filter(r=>r.visita_comentario?.trim()).length} comentários sobre visitas.</p><button className={btn+" mt-4"} onClick={()=>mudarAba("comentarios")}>Ler contribuições <ChevronRight className="h-4 w-4"/></button></article></>}
        {aba==="encontro" && <div className="grid gap-4 lg:grid-cols-2"><Distribuicao titulo="Avaliação geral do encontro" dados={dados.encontro}/><Aspectos dados={dados.aspectos}/>{dados.aspectos.map(a=><Distribuicao key={a.label} titulo={a.label} dados={a} detalhe={a.total+" notas válidas · "+a.naoSeAplica+" não se aplica"}/>)}</div>}
        {aba==="visitas" && <><div className="grid gap-4 lg:grid-cols-2"><Distribuicao titulo="Avaliação das visitas" dados={dados.visita}/><article className={painel}><h2 className="text-base font-bold text-[#002845]">Participação nas visitas</h2><Barras itens={dados.participacao} total={rows.length}/></article></div><Unidade dados={dados.unidades}/></>}
        {aba==="comentarios" && <article className={painel}><div className="flex flex-wrap items-start justify-between gap-3"><h2 className="text-lg font-bold text-[#002845]">Contribuições e sugestões</h2><label className="min-w-0 w-full text-xs font-semibold text-slate-600 sm:max-w-sm">Tipo de contribuição<select aria-label="Tipo de contribuição" className={campo+" mt-1"} value={pergunta} onChange={e=>{setPergunta(e.target.value);setPagina(0);}}><option value="melhoria">Melhorias para o próximo encontro</option><option value="contribuicao">Conteúdos que mais contribuíram</option><option value="tema">Temas e necessidades futuras</option><option value="visita_comentario">Comentários sobre as visitas</option></select></label></div><p className="my-4 text-xs text-slate-500">{comentarios.length} contribuições nesta categoria</p>{selecionar.length?<div className="space-y-3">{selecionar.map(r=><div key={r.id} className="rounded-xl border border-slate-200 p-4"><p className="text-xs font-semibold text-[#005a8d] break-words">{funcaoDe(r)}{unidadeDe(r)?" · "+unidadeDe(r):""}</p><p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-800">{r[pergunta]}</p></div>)}</div>:<SemDados texto="Nenhuma contribuição nesta categoria."/>}</article>}
        {aba==="respostas" && <article className={painel}><h2 className="text-lg font-bold text-[#002845]">Respostas individuais</h2><p className="mt-1 mb-4 text-sm text-slate-500">Clique em uma resposta para consultar todos os campos.</p>{selecionar.length?<div className="space-y-2">{selecionar.map(r=><Resposta key={r.id} r={r}/>)}</div>:<SemDados/>}</article>}
        {["comentarios","respostas"].includes(aba) && paginas>1 && <nav aria-label="Páginas de resultados" className="flex flex-wrap items-center justify-between gap-3"><button type="button" className={btn} disabled={atual===0} onClick={()=>setPagina(atual-1)}><ChevronLeft className="h-4 w-4"/>Anterior</button><span className="text-xs text-slate-600">Página {atual+1} de {paginas}</span><button type="button" className={btn} disabled={atual===paginas-1} onClick={()=>setPagina(atual+1)}>Próxima<ChevronRight className="h-4 w-4"/></button></nav>}
      </div>
      <p className="mt-6 text-center text-xs leading-relaxed text-slate-500">Uso interno · O formulário não solicita nome nem e-mail. As respostas podem conter informações fornecidas espontaneamente; mantenha os relatórios em ambiente restrito.</p>
    </>}
  </section>;
}
