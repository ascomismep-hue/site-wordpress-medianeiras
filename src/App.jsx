import { lazy, Suspense, useEffect } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate, Link, useLocation } from "react-router-dom";
import { paginasPublicas, origemPublica } from "./data/paginasPublicas.js";
import Header from "./components/Header";
import Footer from "./components/Footer";
import FloatingDonationButton from "./components/FloatingDonationButton";
import PopupNovena from "./components/PopupNovena";
import Home from "./pages/Home";
import InstitucionalSubNav from "./components/InstitucionalSubNav";
import Agenda from "./pages/Agenda";
import ObrasMissoes from "./pages/ObrasMissoes";
import Noticias from "./pages/Noticias";
import Vocacional from "./pages/Vocacional";
import AvaliacaoEncontro from "./pages/AvaliacaoEncontro";
import Contato from "./pages/Contato";
import Doacoes from "./pages/Doacoes";
import Pastoral from "./pages/Pastoral";

// Import das subpáginas institucionais
import SobreNos from "./pages/institucional/SobreNos";
import Simbolo from "./pages/institucional/Simbolo";
import MadresGerais from "./pages/institucional/MadresGerais";
import Irmas from "./pages/institucional/Irmas";
import Memorial from "./pages/institucional/Memorial";
import CausaDomCampelo from "./pages/institucional/CausaDomCampelo";

const LoginUnificado = lazy(() => import("./admin/LoginUnificado"));
const DashboardHospital = lazy(() => import("./pages/DashboardHospital"));

function LayoutInstitucional({ children }) {
  return (
    <div>
      <InstitucionalSubNav />
      {children}
    </div>
  );
}

function MetadadosDaRota() {
  const { pathname } = useLocation();
  useEffect(() => {
    const caminho = pathname.replace(/\/$/, "") || "/";
    const pagina = paginasPublicas[caminho];
    const titulo = pagina?.titulo ?? (caminho.startsWith("/noticias/") ? "Notícias | IRIMEP" : "IRIMEP");
    document.title = titulo;
    if (pagina) {
      document.querySelector('meta[name="description"]')?.setAttribute("content", pagina.descricao);
      document.querySelector('link[rel="canonical"]')?.setAttribute("href", origemPublica + caminho);
    } else {
      document.querySelector('meta[name="description"]')?.removeAttribute("content");
      document.querySelector('link[rel="canonical"]')?.removeAttribute("href");
    }
  }, [pathname]);
  return null;
}

function PaginaNaoEncontrada() {
  return (
    <section className="mx-auto max-w-2xl px-5 py-24 text-center">
      <h1 className="text-3xl font-bold text-primary">Página não encontrada</h1>
      <p className="mt-4 text-slate-700">O endereço pode ter mudado. Use os atalhos para continuar.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-4 font-semibold text-primary">
        <Link className="underline" to="/">Página inicial</Link>
        <Link className="underline" to="/obras-e-missoes">Obras e Missões</Link>
        <Link className="underline" to="/contato">Contato</Link>
      </div>
    </section>
  );
}

function ConteudoApp() {
  const { pathname } = useLocation();
  const painelAvaliacoes = pathname.replace(/\/$/, "") === "/admin/avaliacoes-encontro";
  return (
    <>
      <MetadadosDaRota />
      <a href="#conteudo-principal" className="sr-only focus:not-sr-only focus:fixed focus:z-[100] focus:top-2 focus:left-2 focus:bg-white focus:p-3">Ir para o conteúdo</a>
      <div className={"flex flex-col min-h-screen relative " + (painelAvaliacoes ? "bg-slate-100" : "bg-[#fcfbf9]")}>
        
        {/* Pop-up global da Novena integrado no fluxo principal */}
        {!painelAvaliacoes && <PopupNovena />}

        {!painelAvaliacoes && <Header />}
        <main id="conteudo-principal" tabIndex={-1} className="flex-grow">
          <Routes>
            <Route path="/" element={<Home />} />
            
            <Route path="/institucional" element={<Navigate to="/institucional/sobre-nos" replace />} />

            <Route path="/institucional/sobre-nos" element={<LayoutInstitucional><SobreNos /></LayoutInstitucional>} />
            <Route path="/institucional/simbolo" element={<LayoutInstitucional><Simbolo /></LayoutInstitucional>} />
            <Route path="/institucional/madres-gerais" element={<LayoutInstitucional><MadresGerais /></LayoutInstitucional>} />
            <Route path="/institucional/irmas" element={<LayoutInstitucional><Irmas /></LayoutInstitucional>} />
            <Route path="/institucional/memorial" element={<LayoutInstitucional><Memorial /></LayoutInstitucional>} />
            <Route path="/institucional/causa-dom-campelo" element={<LayoutInstitucional><CausaDomCampelo /></LayoutInstitucional>} />
            
            <Route path="/agenda" element={<Agenda />} />
            
            {/* Rotas de Notícias */}
            <Route path="/noticias" element={<Noticias />} />
            <Route path="/noticias/:id" element={<Noticias />} />


            {/* Rotas dedicadas ao Hospital e Maternidade Santa Maria */}
            <Route path="/hospital" element={<Suspense fallback={<p role="status" className="p-8 text-center">Carregando painel do hospital…</p>}><DashboardHospital /></Suspense>} />


            <Route path="/vocacional" element={<Vocacional />} />
            <Route path="/pastoral" element={<Pastoral />} />
            <Route path="/avaliacao-encontro" element={<AvaliacaoEncontro />} />
            <Route path="/contato" element={<Contato />} />
            <Route path="/doacoes" element={<Doacoes />} />
            <Route path="/obras-e-missoes" element={<ObrasMissoes />} />
            <Route path="/admin/:painel?" element={<Suspense fallback={<p role="status" className="p-8 text-center">Carregando área restrita…</p>}><LoginUnificado /></Suspense>} />
            <Route path="*" element={<PaginaNaoEncontrada />} />
          </Routes>
        </main>

        {!painelAvaliacoes && <FloatingDonationButton />}
        {!painelAvaliacoes && <Footer />}
      </div>
    </>
  );
}

export default function App() {
  return <Router><ConteudoApp /></Router>;
}

