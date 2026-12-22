import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Heart, Building2 } from "lucide-react";

export default function FloatingDonationButton() {
  const inicio = useLocation().pathname === "/";
  const [atalhosAcima, setAtalhosAcima] = useState(false);

  useEffect(() => {
    if (!inicio) {
      setAtalhosAcima(false);
      return;
    }

    const atalhos = document.getElementById("atalhos-inicio");
    if (!atalhos) return;
    const atualizar = () => setAtalhosAcima(atalhos.getBoundingClientRect().bottom <= 0);
    const observador = new IntersectionObserver(atualizar);
    observador.observe(atalhos);
    atualizar();
    return () => observador.disconnect();
  }, [inicio]);

  if (inicio && !atalhosAcima) return null;

  return (
      <div 
        className="fixed bottom-4 right-4 sm:bottom-8 sm:right-8 z-40 flex flex-col gap-3.5 items-end"
      >
        
        {/* BOTÃO 1: CORAÇÃO / DOE COM AMOR (VERMELHO) */}
        <Link
          to="/doacoes"
          className="group flex items-center bg-[#e31e24] hover:bg-[#c9181d] text-white p-2.5 sm:p-3.5 rounded-full shadow-lg transition-all duration-300 hover:shadow-xl border border-white/20"
          title="DOE COM AMOR"
        >
          {/* Texto deslizante que aparece ao passar o rato */}
          <span className="max-w-0 overflow-hidden whitespace-nowrap group-hover:max-w-xs group-hover:px-3 transition-all duration-300 ease-in-out text-xs font-serif font-bold tracking-wide uppercase">
            DOE COM AMOR
          </span>

          {/* Círculo do Ícone */}
          <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
            <Heart className="w-5 h-5 fill-white text-white" />
          </div>
        </Link>

        {/* BOTÃO 2: HOSPITAL SANTA MARIA (AZUL INSTITUCIONAL) */}
        <Link
          to="/hospital" 
          className="group flex items-center bg-[#005a8d] hover:bg-[#004068] text-white p-2.5 sm:p-3.5 rounded-full shadow-lg transition-all duration-300 hover:shadow-xl border border-white/20"
          title="HOSPITAL SANTA MARIA"
        >
          {/* Texto deslizante que aparece ao passar o rato */}
          <span className="max-w-0 overflow-hidden whitespace-nowrap group-hover:max-w-xs group-hover:px-3 transition-all duration-300 ease-in-out text-xs font-serif font-bold tracking-wide uppercase">
            HOSPITAL SANTA MARIA
          </span>

          {/* Círculo do Ícone (Atualizado para o ícone de Hospital/Edifício e cor coordenada) */}
          <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
            <Building2 className="w-5 h-5 text-white" />
          </div>
        </Link>

      </div>
  );
}
