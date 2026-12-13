import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/api/supabaseClient";
import { 
  ChevronRight, Calendar, Heart, ArrowRight, Loader2, Sparkles, 
  Users, GraduationCap, Stethoscope, Clock, MapPin, Phone, 
  ChevronLeft, Gift, Globe 
} from "lucide-react";
import LiturgiaDiariaCard from "../components/LiturgiaDiariaCard";
import InstagramFeed from "../components/InstagramFeed";

// Conteúdo público consultado em 13/12/2026 para contingência de indisponibilidade da API.
const conteudoDeContingencia = {
  "casas": [
    {
      "id": 1,
      "endereco": "Pça. Pio XI, nº 265 – Centro (antiga Praça Presid. Kennedy) CEP: 56302-260",
      "telefone": "(87) 3861- 6554",
      "nome_casa": "COMUNIDADE - CENTRO SOCIAL PIO XI",
      "cidade_estado": "Petrolina-PE",
      "descricao_breve": "Fundado em 21 de março de 1950 por Dom Avelar Brandão Vilela, seu objetivo original foi focar na profissionalização de jovens e na assistência social a crianças e adolescentes carentes. É a Casa Mãe do Instituto, onde tudo começou."
    },
    {
      "id": 3,
      "endereco": "Rua Vereador José Barreto de Alencar, 450, Centro, Araripina – PE  CEP: 56280-000",
      "telefone": "(87) 3873-1192",
      "nome_casa": "COMUNIDADE SANTA MARIA",
      "cidade_estado": "Araripina-PE",
      "descricao_breve": "Hospital e Maternidade Santa Maria\nFundado: 27/01/1967"
    },
    {
      "id": 2,
      "endereco": "Rua Edgar Chastinet, Nº. 01 – Bairro Santa Mônica CEP: 40.342-100 ",
      "telefone": "(71) 3386-3216",
      "nome_casa": "COMUNIDADE DOM CAMPELO",
      "cidade_estado": "Salvador-BA",
      "descricao_breve": "Fundação: 06/01/1989"
    },
    {
      "id": 4,
      "endereco": "Rua Cel. Júlio Silva, 22, Centro, Poções – BA - CEP: 45260-000",
      "telefone": "(77) 3431-1120",
      "nome_casa": "COMUNIDADE INSTITUTO AUXILIUM",
      "cidade_estado": "Poções-BA",
      "descricao_breve": "Fundação: 10/12/1968"
    },
    {
      "id": 5,
      "endereco": "Av. Farroupilha, 565 - Bairro Patagônia, Vitória da Conquista-BA - CEP: 45 065-060",
      "telefone": "",
      "nome_casa": "COMUNIDADE MONTE TABOR",
      "cidade_estado": "Vitória da Conquista-BA",
      "descricao_breve": "Fundação: Vila Vicentina - 10/12/1971\nCasa Tabor: 24/12/1982\n"
    },
    {
      "id": 6,
      "endereco": "Rua Artur Sanches, 56, Bairro Mandacaru, Jequié-BA - CEP: 45210-064",
      "telefone": "(73) 3525-1247",
      "nome_casa": "COMUNIDADE SANTA INÊS",
      "cidade_estado": "Jequié-BA",
      "descricao_breve": "Fundação: 03/1973\n(Reaberta em 02.1989)"
    },
    {
      "id": 7,
      "endereco": "Rua Artur Lício, 221, Bairro do Pina, Recife - PE - CEP: 51011-150 ",
      "telefone": "",
      "nome_casa": "COMUNIDADE NOSSA SENHORA DA CONCEIÇÃO",
      "cidade_estado": "Recife-PE",
      "descricao_breve": "Fundação: 10/03/1970"
    },
    {
      "id": 8,
      "endereco": "Avenida Conselheiro Aguiar, 1156, Bairro do Pina, Recife-PE - CEP: 51011-030",
      "telefone": "(81) 3465-2134",
      "nome_casa": "COMUNIDADE DO MENINO JESUS",
      "cidade_estado": "Recife-PE",
      "descricao_breve": ""
    },
    {
      "id": 9,
      "endereco": "Rua Luciana Barbosa. nº 23, Bairro Jardim Cajazeiras, Salvador",
      "telefone": "",
      "nome_casa": "COMUNIDADE SÃO JOÃO BOSCO",
      "cidade_estado": "Salvador-BA",
      "descricao_breve": "Fundação : 01/04/1986.\nCasa de Formação do Noviciado."
    }
  ],
  "eventos": [
    {
      "id": 25,
      "tipo": "geral",
      "local": "Buraquinho, Lauro de Freitas",
      "titulo": "Encontro do SAMP e Servos(a) e Juventude Medianeira",
      "horario": null,
      "descricao": "Início com o Jantar dia 22/01 e termino 24/11 às 16:00",
      "data_evento": "2027-01-22"
    }
  ],
  "noticias": [
    {
      "id": 4,
      "titulo": "Solenidade da Imaculada Conceição: entenda os fundamentos bíblicos, teológicos e históricos da celebração",
      "subtitulo": "Nesta terça-feira, 8 de dezembro de 2026, a Igreja Católica celebra a Solenidade da Imaculada Conceição de Nossa Senhora. Mais do que uma tradição devocional profundamente enraizada na cultura brasileira, a data expressa um dos pilares da fé cristã: a ação gratuita de Deus na história da salvação e a preparação de Maria para a missão de ser a Mãe do Salvador.",
      "data_publicacao": "2026-12-07"
    },
    {
      "id": 3,
      "titulo": "ISMEP E IASDOC FIRMAM PARCERIA PARA INVESTIR NA FORMAÇÃO PROFISSIONAL E NO FUTURO DE JOVENS",
      "subtitulo": "Iniciativa contempla o programa Jovem Aprendiz e palestras com foco na área da saúde, responsabilidade social e desenvolvimento de novos talentos.",
      "data_publicacao": "2026-11-05"
    },
    {
      "id": 2,
      "titulo": "FESTIVIDADES EM HONRA A NOSSA SENHORA MEDIANEIRA REUNE COMUNHÕES, NOVENAS E TRÍDUOS DE FÉ",
      "subtitulo": "A comunidade católica se prepara para celebrar com intensa devoção a Festa de Nossa Senhora Medianeira. Com temas dedicados à oração, paz e à presença de Maria na vida da Igreja, diversas programações serão realizadas ao longo do mês de novembro.",
      "data_publicacao": "2026-11-03"
    }
  ]
};

export default function Home() {
  const [usandoContingencia, setUsandoContingencia] = useState(false);
  const [banners, setBanners] = useState([]);
  const [eventosHome, setEventosHome] = useState([]);
  const [casasMissao, setCasasMissao] = useState([]);
  const [noticiasHome, setNoticiasHome] = useState([]);
  const [aniversariantes, setAniversariantes] = useState([]);
  
  const [loadingBanners, setLoadingBanners] = useState(true);
  const [loadingEventos, setLoadingEventos] = useState(true);
  const [loadingCasas, setLoadingCasas] = useState(true);
  const [loadingNoticias, setLoadingNoticias] = useState(true);
  const [loadingAniversariantes, setLoadingAniversariantes] = useState(true);

  const [indiceCarrosselCasas, setIndiceCarrosselCasas] = useState(0);
  const [indiceCarrosselBanners, setIndiceCarrosselBanners] = useState(0);

  useEffect(() => {
    async function fetchBanners() {
      try {
        const { data, error } = await supabase
          .from("banners")
          .select("*")
          .eq("active", true)
          .order("order", { ascending: true });
        if (error) throw error;
        if (data) setBanners(data);
      } catch (err) {
        console.error("Erro ao buscar banners:", err);
        setUsandoContingencia(true);
      } finally {
        setLoadingBanners(false);
      }
    }

    async function fetchEventosFuturos() {
      try {
        const hoje = new Date().toISOString().split('T')[0];
        const { data, error } = await supabase
          .from("agenda_eventos")
          .select("*")
          .gte("data_evento", hoje)
          .order("data_evento", { ascending: true })
          .limit(6);
        if (error) throw error;
        if (data) setEventosHome(data);
      } catch (err) {
        console.error("Erro ao buscar eventos:", err);
        setUsandoContingencia(true);
        setEventosHome(conteudoDeContingencia.eventos.filter((evento) => evento.data_evento >= new Date().toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" })));
      } finally {
        setLoadingEventos(false);
      }
    }

    async function fetchCasasMissao() {
      try {
        const { data, error } = await supabase
          .from("casas_missao")
          .select("*")
          .order("ordem", { ascending: true });
        if (error) throw error;
        if (data) setCasasMissao(data);
      } catch (err) {
        console.error("Erro ao buscar casas:", err);
        setUsandoContingencia(true);
        setCasasMissao(conteudoDeContingencia.casas);
      } finally {
        setLoadingCasas(false);
      }
    }

    async function fetchNoticiasHome() {
      try {
        const { data, error } = await supabase
          .from("noticias")
          .select("*")
          .eq("active", true)
          .order("data_publicacao", { ascending: false })
          .limit(3);
        if (error) throw error;
        if (data) setNoticiasHome(data);
      } catch (err) {
        console.error("Erro ao buscar notícias:", err);
        setUsandoContingencia(true);
        setNoticiasHome(conteudoDeContingencia.noticias);
      } finally {
        setLoadingNoticias(false);
      }
    }

    async function fetchAniversariantesHoje() {
      try {
        const hoje = new Date();
        const mesAtual = String(hoje.getMonth() + 1).padStart(2, '0');
        const diaAtual = String(hoje.getDate()).padStart(2, '0');

        const { data } = await supabase.from("irmas").select("*");
        if (data) {
          const aniversariantesHoje = data.filter(irma => {
            if (!irma.data_nascimento) return false;
            const partes = irma.data_nascimento.split('-');
            if (partes.length === 3) {
              const [, mes, dia] = partes;
              return mes === mesAtual && dia === diaAtual;
            }
            return false;
          });
          setAniversariantes(aniversariantesHoje);
        }
      } catch (err) {
        console.error("Erro aniversariantes:", err);
      } finally {
        setLoadingAniversariantes(false);
      }
    }

    fetchBanners();
    fetchEventosFuturos();
    fetchCasasMissao();
    fetchNoticiasHome();
    fetchAniversariantesHoje();
  }, []);

  // Rotação automática dos banners a cada 10 segundos
  useEffect(() => {
    if (banners.length <= 1) return;
    const intervalo = setInterval(() => {
      setIndiceCarrosselBanners((prev) => (prev + 1) % banners.length);
    }, 10000);
    return () => clearInterval(intervalo);
  }, [banners.length]);

  // Rotação automática do carrossel de casas a cada 10 segundos
  useEffect(() => {
    if (casasMissao.length <= 1) return;
    const intervalo = setInterval(() => {
      setIndiceCarrosselCasas((prev) => (prev + 1) % casasMissao.length);
    }, 10000);
    return () => clearInterval(intervalo);
  }, [casasMissao.length]);

  function formatarDataSegura(dataStr) {
    if (!dataStr) return "Data não informada";
    try {
      const partes = dataStr.split('T')[0].split('-');
      if (partes.length === 3) {
        const [ano, mes, dia] = partes;
        const dataObj = new Date(ano, mes - 1, dia);
        if (!isNaN(dataObj.getTime())) {
          return dataObj.toLocaleDateString('pt-BR', {
            day: '2-digit',
            month: 'long',
            year: 'numeric'
          });
        }
      }
      return dataStr;
    } catch (e) {
      console.error("Erro ao formatar data:", e);
      return "Data inválida";
    }
  }

  function isSemanaAtual(dataStr) {
    if (!dataStr) return false;
    try {
      const hoje = new Date();
      const dataEvento = new Date(dataStr.split('T')[0] + 'T00:00:00');
      if (isNaN(dataEvento.getTime())) return false;

      const primeiroDia = new Date(hoje);
      primeiroDia.setDate(hoje.getDate() - hoje.getDay());
      primeiroDia.setHours(0, 0, 0, 0);

      const ultimoDia = new Date(primeiroDia);
      ultimoDia.setDate(primeiroDia.getDate() + 6);
      ultimoDia.setHours(23, 59, 59, 999);
      return dataEvento >= primeiroDia && dataEvento <= ultimoDia;
    } catch {
      return false;
    }
  }

  const proximaCasa = () => setIndiceCarrosselCasas((prev) => (prev + 1) % casasMissao.length);
  const casaAnterior = () => setIndiceCarrosselCasas((prev) => (prev - 1 + casasMissao.length) % casasMissao.length);

  return (
    <div className="flex flex-col min-h-screen bg-[#fcfbf9]">
      
      {/* Hero Section: Banners de Largura Total otimizados para Mobile e Desktop */}
      <section className="relative w-full bg-[#002845] overflow-hidden shadow-inner">
        <div className="w-full relative h-[200px] sm:h-[380px] lg:h-[520px] flex items-center justify-center bg-[#002845]">
          
          {loadingBanners ? (
            <div className="absolute inset-0 flex items-center justify-center bg-[#002845]">
              <Loader2 className="w-8 h-8 animate-spin text-[#c5a059]" />
            </div>
          ) : banners.length > 0 ? (
            <div className="w-full h-full relative flex items-center justify-center">
              {banners.map((banner, index) => (
                <div
                  key={banner.id}
                  className={`absolute inset-0 transition-opacity duration-1000 overflow-hidden flex items-center justify-center ${
                    index === indiceCarrosselBanners ? "opacity-100 z-10" : "opacity-0 z-0"
                  }`}
                >
                  {/* object-contain no telemóvel para evitar cortes, object-cover em md+ */}
                  <img
                    src={banner.foto_url}
                    alt={banner.titulo}
                    style={{
                      transform: `translate(${banner.pos_x || 0}px, ${banner.pos_y || 0}px) scale(${banner.zoom || 1})`,
                      transformOrigin: 'center center'
                    }}
                    className="w-full h-full object-contain md:object-cover bg-[#002845]"
                  />
                  
                  {banner.link && (
                    <div className="absolute bottom-2 right-2 sm:bottom-4 sm:right-8 z-20">
                      <a
                        href={banner.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="bg-[#c5a059] hover:bg-[#b08c48] text-white px-3 py-1.5 sm:px-5 sm:py-2.5 rounded-xl text-[10px] sm:text-sm font-bold shadow-xl flex items-center gap-1.5 transition-all"
                      >
                        {banner.titulo || "Saiba Mais"} <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      </a>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="absolute inset-0 flex items-center justify-center text-white/70 text-xs sm:text-sm">
              <div className="px-6 text-center">
                <img src={`${import.meta.env.BASE_URL}logo.png`} alt="" className="mx-auto mb-3 h-14 w-auto object-contain" />
                <p className="font-serif text-xl font-bold text-white sm:text-3xl">Instituto Religioso das Irmãs Medianeiras da Paz</p>
              </div>
            </div>
          )}

          {/* Indicadores / Bolinhas do Carrossel */}
          {banners.length > 1 && (
            <div className="absolute bottom-2 sm:bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 bg-black/40 backdrop-blur-md px-3 py-1 rounded-full border border-white/20">
              {banners.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setIndiceCarrosselBanners(idx)}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    idx === indiceCarrosselBanners 
                      ? "w-5 bg-[#c5a059]" 
                      : "w-1.5 bg-white/40 hover:bg-white/70"
                  }`}
                  title={`Ir para banner ${idx + 1}`}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* SEÇÃO DE ANIVERSARIANTES DO DIA */}
      {!loadingAniversariantes && aniversariantes.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 my-16 w-full">
          <div className="bg-gradient-to-r from-amber-500 via-[#c5a059] to-amber-600 rounded-3xl p-8 text-white shadow-lg relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="space-y-2 text-center md:text-left relative z-10">
              <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-md px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider shadow-xs">
                <Gift className="w-4 h-4 text-white animate-bounce" /> Celebração Especial
              </div>
              <h2 className="text-2xl sm:text-3xl font-serif font-bold">Os parabéns de hoje são para...</h2>
              <p className="text-white/90 text-xs sm:text-sm">Unimo-nos em oração e ação de graças pela vida de nossas queridas irmãs aniversariantes!</p>
            </div>

            <div className="flex flex-wrap justify-center gap-4 relative z-10">
              {aniversariantes.map((irma) => (
                <div key={irma.id} className="bg-white/15 backdrop-blur-md border border-white/30 rounded-2xl p-4 flex items-center gap-4 shadow-md">
                  <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-white/80 shrink-0 shadow-inner bg-black/20">
                    <img 
                      src={irma.foto_url || "https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=400&q=80"} 
                      alt={irma.nome} 
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-widest text-amber-200 block">Aniversariante</span>
                    <h3 className="font-serif font-bold text-base sm:text-lg text-white leading-tight">{irma.nome}</h3>
                    <p className="text-[11px] text-white/80 mt-0.5">Parabéns e muitas bênçãos!</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* SEÇÃO DE PILARES DA NOSSA MISSÃO (5 CARDS) */}
      <section className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full bg-white rounded-[3rem] shadow-sm border border-gray-100 my-16">
        <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
          <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#005a8d]">Pilares da nossa Missão</h2>
          <div className="w-24 h-1 bg-[#c5a059] mx-auto rounded-full"></div>
          <p className="text-gray-600">Conheça as frentes de atuação e o impacto social e espiritual da congregação.</p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-6">
          <div className="bg-gray-50 p-6 rounded-3xl border border-blue-100 hover:shadow-md transition-all group flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 bg-blue-50 text-[#005a8d] rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <GraduationCap className="w-6 h-6" />
              </div>
              <span className="text-[9px] font-bold uppercase tracking-wider bg-blue-50 text-[#005a8d] px-2 py-0.5 rounded-full">Obras Sociais</span>
              <h3 className="font-serif text-lg font-bold text-[#005a8d] mt-2 mb-2">Educação</h3>
              <p className="text-gray-600 text-xs leading-relaxed mb-6">
                Formação integral de crianças e jovens através de escolas e projetos pedagógicos humanizados.
              </p>
            </div>
            <Link to="/obras-e-missoes" className="text-[#005a8d] font-bold text-xs flex items-center gap-1 group-hover:translate-x-1 transition-transform">
              Ver unidades <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="bg-gray-50 p-6 rounded-3xl border border-emerald-100 hover:shadow-md transition-all group flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 bg-emerald-50 text-emerald-700 rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <Stethoscope className="w-6 h-6" />
              </div>
              <span className="text-[9px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full">Obras Sociais</span>
              <h3 className="font-serif text-lg font-bold text-emerald-900 mt-2 mb-2">Saúde</h3>
              <p className="text-gray-600 text-xs leading-relaxed mb-6">
                Atendimento e amparo à saúde com dedicação, postos de apoio e assistência comunitária.
              </p>
            </div>
            <Link to="/obras-e-missoes" className="text-emerald-700 font-bold text-xs flex items-center gap-1 group-hover:translate-x-1 transition-transform">
              Ver saúde <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="bg-gray-50 p-6 rounded-3xl border border-purple-100 hover:shadow-md transition-all group flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 bg-purple-50 text-purple-700 rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <Users className="w-6 h-6" />
              </div>
              <span className="text-[9px] font-bold uppercase tracking-wider bg-purple-50 text-purple-700 px-2 py-0.5 rounded-full">Assistência</span>
              <h3 className="font-serif text-lg font-bold text-purple-950 mt-2 mb-2">Social</h3>
              <p className="text-gray-600 text-xs leading-relaxed mb-6">
                Apoio contínuo a famílias carentes, abrigos e amparo às comunidades em situação de vulnerabilidade.
              </p>
            </div>
            <Link to="/obras-e-missoes" className="text-purple-700 font-bold text-xs flex items-center gap-1 group-hover:translate-x-1 transition-transform">
              Conhecer projetos <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="bg-gray-50 p-6 rounded-3xl border border-red-100 hover:shadow-md transition-all group flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 bg-red-50 text-[#e31e24] rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <Globe className="w-6 h-6" />
              </div>
              <span className="text-[9px] font-bold uppercase tracking-wider bg-red-50 text-[#e31e24] px-2 py-0.5 rounded-full">Evangelização</span>
              <h3 className="font-serif text-lg font-bold text-red-950 mt-2 mb-2">Missão</h3>
              <p className="text-gray-600 text-xs leading-relaxed mb-6">
                Casas missionárias e frentes de evangelização espalhadas em diferentes regiões levando a Palavra.
              </p>
            </div>
            <Link to="/obras-e-missoes" className="text-[#e31e24] font-bold text-xs flex items-center gap-1 group-hover:translate-x-1 transition-transform">
              Casas de missão <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="bg-gray-50 p-6 rounded-3xl border border-amber-100 hover:shadow-md transition-all group flex flex-col justify-between sm:col-span-2 lg:col-span-1">
            <div>
              <div className="w-12 h-12 bg-amber-50 text-[#c5a059] rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <Heart className="w-6 h-6" />
              </div>
              <span className="text-[9px] font-bold uppercase tracking-wider bg-amber-50 text-[#c5a059] px-2 py-0.5 rounded-full">Espiritualidade</span>
              <h3 className="font-serif text-lg font-bold text-[#005a8d] mt-2 mb-2">Vocacional</h3>
              <p className="text-gray-600 text-xs leading-relaxed mb-6">
                Sente o chamado divino para a vida consagrada? Descubra os passos para trilhar este caminho.
              </p>
            </div>
            <Link to="/institucional/sobre-nos" className="text-[#c5a059] font-bold text-xs flex items-center gap-1 group-hover:translate-x-1 transition-transform">
              Quero saber mais <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* SEÇÃO DA LITURGIA DIÁRIA */}
      <LiturgiaDiariaCard />

      {/* CARROSSEL DE CASAS DE MISSÃO */}
      <section className="bg-gradient-to-br from-[#002845] to-[#004068] text-white py-20 px-4 sm:px-6 lg:px-8 relative overflow-hidden my-12">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-10">
            <div>
              <span className="text-xs font-bold text-[#c5a059] uppercase tracking-wider">Presença Missionária</span>
              <h2 className="text-3xl font-serif font-bold text-white">Casas de Missão</h2>
            </div>
            <div className="flex items-center gap-3">
              <Link to="/obras-e-missoes" className="text-xs font-bold text-[#c5a059] hover:underline mr-4">
                Ver Todas &rarr;
              </Link>
              {casasMissao.length > 1 && (
                <div className="flex gap-2">
                  <button onClick={casaAnterior} className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/25 border border-white/20 flex items-center justify-center transition-colors">
                    <ChevronLeft className="w-5 h-5 text-white" />
                  </button>
                  <button onClick={proximaCasa} className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/25 border border-white/20 flex items-center justify-center transition-colors">
                    <ChevronRight className="w-5 h-5 text-white" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {loadingCasas ? (
            <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-[#c5a059]" /></div>
          ) : casasMissao.length === 0 ? (
            <div className="text-center py-12 bg-white/5 rounded-3xl border border-white/10 text-white/70">
              Nenhuma casa de missão cadastrada no momento.
            </div>
          ) : (
            <div className="bg-white/10 border border-white/15 rounded-3xl p-6 sm:p-10 backdrop-blur-md shadow-xl grid md:grid-cols-2 gap-8 items-center animate-fadeIn">
              {casasMissao[indiceCarrosselCasas].foto_url && (
                <div className="h-64 sm:h-80 rounded-2xl overflow-hidden bg-black/20 shadow-inner">
                  <img src={casasMissao[indiceCarrosselCasas].foto_url} alt={casasMissao[indiceCarrosselCasas].nome_casa} className="w-full h-full object-cover" />
                </div>
              )}
              <div className="space-y-4">
                <span className="text-xs font-bold text-[#c5a059] bg-[#c5a059]/20 px-3 py-1 rounded-full inline-block uppercase tracking-wider">
                  {casasMissao[indiceCarrosselCasas].cidade_estado}
                </span>
                <h3 className="text-2xl sm:text-3xl font-serif font-bold text-white">
                  {casasMissao[indiceCarrosselCasas].nome_casa}
                </h3>
                {casasMissao[indiceCarrosselCasas].descricao_breve && (
                  <p className="text-white/80 text-sm leading-relaxed">
                    {casasMissao[indiceCarrosselCasas].descricao_breve}
                  </p>
                )}
                <div className="pt-4 border-t border-white/10 space-y-2 text-xs text-white/90">
                  <p className="flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-[#c5a059] shrink-0 mt-0.5" />
                    <span>{casasMissao[indiceCarrosselCasas].endereco}</span>
                  </p>
                  {casasMissao[indiceCarrosselCasas].telefone && (
                    <p className="flex items-center gap-2">
                      <Phone className="w-4 h-4 text-[#c5a059] shrink-0" />
                      <span className="font-semibold">{casasMissao[indiceCarrosselCasas].telefone}</span>
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {usandoContingencia && (
        <p role="status" className="mx-auto max-w-7xl px-6 text-sm text-gray-700">
          Alguns serviços estão temporariamente indisponíveis. Parte do conteúdo exibido é de 13/12/2026.
        </p>
      )}

      {/* SEÇÃO: 3 ÚLTIMAS NOTÍCIAS EM DESTAQUE */}
      <section className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-12">
          <div>
            <span className="text-xs font-bold text-[#c5a059] uppercase tracking-wider">Avisos e Comunicados</span>
            <h2 className="font-serif text-3xl font-bold text-[#005a8d]">Últimas Notícias</h2>
          </div>
          <Link to="/noticias" className="text-xs font-bold text-[#005a8d] hover:underline flex items-center gap-1">
            Ver Todas as Notícias <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        {loadingNoticias ? (
          <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-[#005a8d]" /></div>
        ) : noticiasHome.length === 0 ? (
          <p className="text-center text-gray-500 py-8">Nenhuma notícia publicada no momento.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {noticiasHome.map((item) => {
              const dataFormatada = formatarDataSegura(item.data_publicacao);

              return (
                <div key={item.id} className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden flex flex-col justify-between transition-all hover:shadow-md">
                  <div>
                    {item.foto_url && (
                      <div className="h-52 w-full overflow-hidden bg-gray-100">
                        <img src={item.foto_url} alt={item.titulo} className="w-full h-full object-cover" />
                      </div>
                    )}
                    <div className="p-6 space-y-3">
                      <div className="flex items-center gap-2 text-xs font-bold text-[#c5a059]">
                        <Calendar className="w-3.5 h-3.5" /> {dataFormatada}
                      </div>
                      <h3 className="font-serif text-lg font-bold text-[#005a8d] line-clamp-2">{item.titulo}</h3>
                      <p className="text-gray-600 text-xs line-clamp-2 leading-relaxed">{item.subtitulo || item.conteudo}</p>
                    </div>
                  </div>
                  <div className="p-6 pt-0">
                    <Link to={`/noticias/${item.id}`} className="inline-flex items-center gap-1 text-xs font-bold text-[#005a8d] hover:text-[#c5a059] transition-colors">
                      Confira &rarr;
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* SEÇÃO: 3 ÚLTIMAS PUBLICAÇÕES DO INSTAGRAM (@irimep) */}
      <InstagramFeed />

      {/* SEÇÃO DE PRÓXIMOS EVENTOS E AGENDA */}
      <section className="bg-white py-20 border-t border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-12">
            <div>
              <span className="text-xs font-bold text-[#c5a059] uppercase tracking-wider">Acompanhe a Congregação</span>
              <h2 className="text-3xl font-serif font-bold text-[#005a8d]">Próximos Eventos e Agenda</h2>
            </div>
            <Link to="/agenda" className="flex items-center gap-2 bg-[#005a8d]/10 text-[#005a8d] hover:bg-[#005a8d] hover:text-white px-6 py-3 rounded-2xl font-bold text-sm transition-all">
              Ver Agenda Completa <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {loadingEventos ? (
            <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-[#005a8d]" /></div>
          ) : eventosHome.length === 0 ? (
            <div className="bg-gray-50 p-8 rounded-3xl border border-gray-100 text-center text-gray-500 shadow-sm">
              Nenhum evento futuro cadastrado no momento.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {eventosHome.map((evento) => {
                const eDaSemana = isSemanaAtual(evento.data_evento);
                const dataFormatada = formatarDataSegura(evento.data_evento);

                return (
                  <div key={evento.id} className={`bg-gray-50 p-7 rounded-3xl shadow-sm border transition-all flex flex-col justify-between ${eDaSemana ? "border-[#c5a059] ring-2 ring-[#c5a059]/20 bg-white" : "border-gray-200"}`}>
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <span className={`text-xs font-bold px-3 py-1 rounded-full ${eDaSemana ? "bg-[#c5a059] text-white" : "bg-[#005a8d]/10 text-[#005a8d]"}`}>
                          {eDaSemana ? "✨ Esta Semana" : dataFormatada}
                        </span>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                          {evento.tipo === 'madre' ? 'Agenda da Madre' : 'Geral'}
                        </span>
                      </div>

                      <h3 className="text-xl font-serif font-bold text-[#005a8d] mb-2">{evento.titulo}</h3>
                      
                      <div className="space-y-1 mb-4 text-xs text-gray-500 font-medium">
                        <p className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5 text-[#c5a059]" /> {dataFormatada}</p>
                        {evento.horario && <p className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5 text-[#c5a059]" /> {evento.horario}</p>}
                        {evento.local && <p className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5 text-[#c5a059]" /> {evento.local}</p>}
                      </div>

                      <p className="text-gray-600 text-sm line-clamp-2 leading-relaxed">{evento.descricao}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
