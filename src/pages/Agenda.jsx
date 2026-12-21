import { useEffect, useState } from "react";
import { supabase } from "@/api/supabaseClient";
import { Loader2, Calendar, Clock, MapPin, Search, Filter } from "lucide-react";

export default function Agenda() {
  const [eventos, setEventos] = useState([]);
  const [loading, setLoading] = useState(true);

  // Estados para Filtros e Busca
  const [busca, setBusca] = useState("");
  const [mesSelecionado, setMesSelecionado] = useState("");
  const [somenteProximos, setSomenteProximos] = useState(true);
  const hoje = new Date().toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });

  useEffect(() => {
    fetchEventos();
  }, []);

  async function fetchEventos() {
    setLoading(true);
    
    // Regra opcional: Buscar eventos a partir de 1 ano atrás para frente
    const umAnoAtras = new Date();
    umAnoAtras.setFullYear(umAnoAtras.getFullYear() - 1);
    const dataLimiteStr = umAnoAtras.toISOString().split('T')[0];

    const { data } = await supabase
      .from("agenda_eventos")
      .select("*")
      .gte("data_evento", dataLimiteStr) 
      .order("data_evento", { ascending: true });
    
    if (data) setEventos(data);
    setLoading(false);
  }

  // Filtragem local por Texto e Mês Selecionado
  const eventosFiltrados = eventos.filter(evento => {
    const matchTexto = evento.titulo.toLowerCase().includes(busca.toLowerCase()) || 
                       (evento.descricao && evento.descricao.toLowerCase().includes(busca.toLowerCase())) ||
                       (evento.local && evento.local.toLowerCase().includes(busca.toLowerCase()));
    
    const matchMes = mesSelecionado ? evento.data_evento.startsWith(mesSelecionado) : true;

    const emAndamentoOuFuturo = (evento.data_final || evento.data_evento) >= hoje;
    return matchTexto && matchMes && (!somenteProximos || emAndamentoOuFuturo);
  });

  return (
    <div className="max-w-5xl mx-auto py-16 px-4 sm:px-6">
      
      {/* Cabeçalho */}
      <div className="text-center mb-10">
        <h1 className="text-3xl sm:text-4xl font-serif font-bold text-[#005a8d] mb-3">Agenda Institucional</h1>
        <p className="text-gray-600 max-w-lg mx-auto text-sm sm:text-base">
          Acompanhe os próximos eventos da congregação e os compromissos oficiais.
        </p>
        <div className="w-24 h-1 bg-[#c5a059] mx-auto rounded mt-4"></div>
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        <button type="button" aria-pressed={somenteProximos} onClick={() => { setSomenteProximos(true); setMesSelecionado(""); }} className={`rounded-full border px-4 py-2 text-sm font-bold ${somenteProximos ? "bg-[#005a8d] text-white" : "bg-white text-[#005a8d]"}`}>Próximos eventos</button>
        <button type="button" aria-pressed={!somenteProximos} onClick={() => setSomenteProximos(false)} className={`rounded-full border px-4 py-2 text-sm font-bold ${!somenteProximos ? "bg-[#005a8d] text-white" : "bg-white text-[#005a8d]"}`}>Todos os eventos</button>
      </div>

      {/* Barra de Filtros e Pesquisa */}
      <div className="bg-white p-4 sm:p-6 rounded-3xl border border-gray-100 shadow-sm mb-8 flex flex-col sm:flex-row gap-4 items-center justify-between">
        
        {/* Campo de Pesquisa por Nome */}
        <div className="relative w-full sm:w-80">
          <span className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-gray-400">
            <Search className="w-4 h-4" />
          </span>
          <input 
            type="text"
            placeholder="Buscar por nome do evento..."
            value={busca}
            onChange={e => setBusca(e.target.value)}
            className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl text-sm focus:outline-none focus:border-[#005a8d] focus:bg-white transition-all"
          />
        </div>

        {/* Filtro por Mês/Ano */}
        <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
          <span className="text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-[#c5a059]" /> Filtrar Mês:
          </span>
          <input 
            type="month"
            value={mesSelecionado}
            onChange={e => { setMesSelecionado(e.target.value); setSomenteProximos(false); }}
            className="p-3 bg-gray-50 border border-gray-200 rounded-2xl text-sm font-medium text-gray-700 focus:outline-none focus:border-[#005a8d]"
          />
          {mesSelecionado && (
            <button 
              onClick={() => setMesSelecionado("")}
              className="text-xs text-[#005a8d] font-bold hover:underline px-2"
              title="Mostrar todos os meses"
            >
              Ver Todos
            </button>
          )}
        </div>

      </div>

      {/* Listagem de Eventos */}
      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-[#005a8d]" /></div>
      ) : eventosFiltrados.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-3xl border border-gray-100 shadow-sm">
          <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 font-medium">Nenhum evento encontrado para os filtros selecionados.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {eventosFiltrados.map((evento) => {
            const dataFormatadaInicio = new Date(evento.data_evento + 'T00:00:00').toLocaleDateString('pt-BR', {
              day: '2-digit',
              month: 'long',
              year: 'numeric'
            });

            // Formata a data final caso ela exista
            const dataFormatadaFim = evento.data_final 
              ? new Date(evento.data_final + 'T00:00:00').toLocaleDateString('pt-BR', {
                  day: '2-digit',
                  month: 'long',
                  year: 'numeric'
                })
              : null;

            return (
              <div key={evento.id} className="bg-white p-7 rounded-3xl shadow-sm border border-gray-100 flex flex-col justify-between hover:shadow-md transition-shadow">
                <div>
                  <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
                    <span className="text-xs font-bold text-[#c5a059] bg-[#c5a059]/10 px-3 py-1 rounded-full flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" /> 
                      {dataFormatadaFim ? `${dataFormatadaInicio} até ${dataFormatadaFim}` : dataFormatadaInicio}
                    </span>
                    {evento.horario && (
                      <span className="text-xs font-medium text-gray-500 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" /> {evento.horario}
                      </span>
                    )}
                  </div>

                  <h3 className="text-xl font-serif font-bold text-[#005a8d] mb-2">{evento.titulo}</h3>
                  
                  {evento.local && (
                    <p className="text-xs text-gray-500 flex items-center gap-1.5 mb-3 font-medium">
                      <MapPin className="w-3.5 h-3.5 text-[#c5a059]" /> {evento.local}
                    </p>
                  )}

                  <p className="text-gray-600 text-sm leading-relaxed text-justify">{evento.descricao}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}

    </div>
  );
}
