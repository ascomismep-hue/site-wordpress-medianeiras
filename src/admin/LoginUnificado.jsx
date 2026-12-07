import { useEffect, useState } from "react";
import { supabase } from "@/api/supabaseClient";
import { 
  Shield, Lock, Calendar, Church, Heart, Loader2, Newspaper, 
  Sparkles, Building2, ShieldCheck, Stethoscope, Users 
} from "lucide-react";
import AdminDashboard from "./AdminDashboard";
import AdminAgenda from "./AdminAgenda";
import AdminObrasMissoes from "./AdminObrasMissoes";
import AdminNoticias from "./AdminNoticias";
import AdminVocacional from "./AdminVocacional";
import AdminDoacoes from "./AdminDoacoes";
import AdminCIPAA from "./AdminCIPAA";
import AdminHospital from "./AdminHospital"; // Importa o painel administrativo do Hospital
import AdminEncontro2026 from "./AdminEncontro2026";

export default function LoginUnificado({ painelFixo }) {
  const [tipoPainel, setTipoPainel] = useState(painelFixo || "institucional");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [enviandoRecuperacao, setEnviandoRecuperacao] = useState(false);
  const [aviso, setAviso] = useState("");
  const [verificando, setVerificando] = useState(true);
  const [paineis, setPaineis] = useState(null);
  const painelSelecionado = painelFixo || tipoPainel;
  const logado = paineis?.includes(painelSelecionado) ? { tipo: painelSelecionado } : null;

  useEffect(() => {
    let versao = 0;
    let timer;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((evento, sessao) => {
      const atual = ++versao;
      clearTimeout(timer);
      if (!sessao) {
        setPaineis(null);
        setVerificando(false);
        return;
      }

      timer = setTimeout(async () => {
        try {
          const { data, error } = await supabase.from("admin_panel_access").select("panel");
          if (atual !== versao) return;
          if (error) throw error;
          setPaineis(data.map(({ panel }) => panel));
        } catch {
          if (atual !== versao) return;
          setPaineis([]);
          setErro("Não foi possível verificar as permissões. Tente novamente.");
        } finally {
          if (atual === versao) setVerificando(false);
        }
      }, 0);
    });
    return () => {
      versao++;
      clearTimeout(timer);
      subscription.unsubscribe();
    };
  }, []);

  async function handleLogin(e) {
    e.preventDefault();
    setCarregando(true);
    setVerificando(true);
    setErro("");
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: senha });
      if (error) throw error;
    } catch {
      setErro("Não foi possível entrar. Verifique o e-mail e a senha.");
      setVerificando(false);
    } finally {
      setSenha("");
      setCarregando(false);
    }
  }

  async function enviarLinkDeSenha(e) {
    const form = e.currentTarget.form;
    const campoEmail = form.elements.namedItem("admin-email");
    if (!campoEmail.reportValidity()) return;

    setErro("");
    setAviso("");
    setEnviandoRecuperacao(true);
    try {
      const redirectTo = new URL(import.meta.env.BASE_URL, window.location.href);
      redirectTo.search = "";
      redirectTo.hash = "";
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: redirectTo.href,
      });
      if (error) throw error;
      setAviso("Se o e-mail estiver cadastrado, você receberá um link para definir a senha.");
    } catch {
      setErro("Não foi possível enviar o link agora. Tente novamente em alguns minutos.");
    } finally {
      setEnviandoRecuperacao(false);
    }
  }

  async function handleLogout() {
    const { error } = await supabase.auth.signOut({ scope: "local" });
    if (error) setErro("Não foi possível sair. Tente novamente.");
    else setErro("");
  }

  if (verificando) {
    return <div role="status" className="py-32 text-center">Verificando acesso…</div>;
  }

  // Renderização condicional dos painéis após login
  if (logado) {
    if (logado.tipo === "institucional") {
      return <AdminDashboard onLogout={handleLogout} />;
    } else if (logado.tipo === "agenda") {
      return <AdminAgenda onLogout={handleLogout} />;
    } else if (logado.tipo === "obras") {
      return <AdminObrasMissoes onLogout={handleLogout} />;
    } else if (logado.tipo === "noticias") {
      return <AdminNoticias onLogout={handleLogout} />;
    } else if (logado.tipo === "vocacional") {
      return <AdminVocacional onLogout={handleLogout} />;
    } else if (logado.tipo === "doacoes") {
      return <AdminDoacoes onLogout={handleLogout} />;
    } else if (logado.tipo === "cipaa") {
      return <AdminCIPAA onLogout={handleLogout} />;
    } else if (logado.tipo === "hospital") {
      return <AdminHospital onLogout={handleLogout} />;
    } else if (logado.tipo === "encontro2026") {
      return <AdminEncontro2026 onLogout={handleLogout} />;
    }
  }

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-12">
      <div className="max-w-md sm:max-w-lg w-full bg-white p-8 sm:p-10 rounded-3xl shadow-sm border border-gray-100 text-center">
        <div className="w-16 h-16 bg-[#005a8d]/10 text-[#005a8d] rounded-2xl flex items-center justify-center mx-auto mb-6">
          <Shield className="w-8 h-8" />
        </div>
        
        <h1 className="text-2xl font-serif font-bold text-[#005a8d] mb-2">Área Restrita</h1>
        <p className="text-gray-500 text-sm mb-6">{paineis ? "Escolha um painel autorizado para a sua conta." : "Entre com seu e-mail e sua senha."}</p>

        {erro && (
          <div className="bg-red-50 text-red-600 p-3.5 rounded-xl mb-6 text-sm font-medium border border-red-100">
            {erro}
          </div>
        )}

        {aviso && <p role="status" className="mb-4 text-sm text-blue-900">{aviso}</p>}

        <form onSubmit={handleLogin} className="space-y-4 text-left">
          {!painelFixo && <div>
            <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">Selecione o Painel</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => { setTipoPainel("institucional"); setErro(""); }}
                className={`py-3 px-2 rounded-xl font-bold text-[11px] flex flex-col items-center justify-center gap-1.5 border transition-all ${
                  painelSelecionado === "institucional"
                    ? "bg-[#005a8d] text-white border-[#005a8d] shadow-sm" 
                    : "bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100"
                }`}
              >
                <Church className="w-4 h-4" /> Institucional
              </button>
              
              <button
                type="button"
                onClick={() => { setTipoPainel("noticias"); setErro(""); }}
                className={`py-3 px-2 rounded-xl font-bold text-[11px] flex flex-col items-center justify-center gap-1.5 border transition-all ${
                   painelSelecionado === "noticias"
                     ? "bg-[#005a8d] text-white border-[#005a8d] shadow-sm" 
                     : "bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100"
                }`}
               >
                 <Newspaper className="w-4 h-4" /> Notícias
              </button>
              
              <button
                type="button"
                onClick={() => { setTipoPainel("doacoes"); setErro(""); }}
                className={`py-3 px-2 rounded-xl font-bold text-[11px] flex flex-col items-center justify-center gap-1.5 border transition-all ${
                   painelSelecionado === "doacoes"
                     ? "bg-[#005a8d] text-white border-[#005a8d] shadow-sm" 
                     : "bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100"
                }`}
               >
                 <Heart className="w-4 h-4" /> Doações
              </button>
              
              <button
                type="button"
                onClick={() => { setTipoPainel("vocacional"); setErro(""); }}
                className={`py-3 px-2 rounded-xl font-bold text-[11px] flex flex-col items-center justify-center gap-1.5 border transition-all ${
                   painelSelecionado === "vocacional"
                     ? "bg-[#005a8d] text-white border-[#005a8d] shadow-sm" 
                     : "bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100"
                }`}
               >
                  <Sparkles className="w-4 h-4" /> Vocacional
              </button>
              
              <button
                type="button"
                onClick={() => { setTipoPainel("agenda"); setErro(""); }}
                className={`py-3 px-2 rounded-xl font-bold text-[11px] flex flex-col items-center justify-center gap-1.5 border transition-all ${
                  painelSelecionado === "agenda"
                    ? "bg-[#005a8d] text-white border-[#005a8d] shadow-sm" 
                    : "bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100"
                }`}
              >
                <Calendar className="w-4 h-4" /> Agenda
              </button>
              
              <button
                type="button"
                onClick={() => { setTipoPainel("obras"); setErro(""); }}
                className={`py-3 px-2 rounded-xl font-bold text-[11px] flex flex-col items-center justify-center gap-1.5 border transition-all ${
                  painelSelecionado === "obras"
                    ? "bg-[#005a8d] text-white border-[#005a8d] shadow-sm" 
                    : "bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100"
                }`}
              >
                <Building2 className="w-4 h-4" /> Obras & Missões
              </button>

              <button
                type="button"
                onClick={() => { setTipoPainel("cipaa"); setErro(""); }}
                className={`py-3 px-2 rounded-xl font-bold text-[11px] flex flex-col items-center justify-center gap-1.5 border transition-all border-emerald-200 ${
                  painelSelecionado === "cipaa"
                    ? "bg-emerald-800 text-white border-emerald-800 shadow-sm" 
                    : "bg-emerald-50/50 text-emerald-900 border-emerald-100 hover:bg-emerald-100"
                }`}
              >
                <ShieldCheck className="w-4 h-4 text-emerald-600" /> Eleição CIPAA
              </button>

              {/* Botão para o Painel Administrativo do Hospital */}
              <button
                type="button"
                onClick={() => { setTipoPainel("hospital"); setErro(""); }}
                className={`py-3 px-2 rounded-xl font-bold text-[11px] flex flex-col items-center justify-center gap-1.5 border transition-all border-blue-200 ${
                  painelSelecionado === "hospital"
                    ? "bg-[#003b6f] text-white border-[#003b6f] shadow-sm" 
                    : "bg-blue-50/50 text-[#003b6f] border-blue-100 hover:bg-blue-100"
                }`}
              >
                <Stethoscope className="w-4 h-4 text-[#e31e24]" /> Hospital Santa Maria
              </button>

              {/* Botão para o Painel do Encontro Institucional 2026 */}
              <button
                type="button"
                onClick={() => { setTipoPainel("encontro2026"); setErro(""); }}
                className={`py-3 px-2 rounded-xl font-bold text-[11px] flex flex-col items-center justify-center gap-1.5 border transition-all border-amber-200 ${
                  painelSelecionado === "encontro2026"
                    ? "bg-[#f38b1e] text-white border-[#f38b1e] shadow-sm" 
                    : "bg-amber-50/60 text-[#9a4e00] border-amber-100 hover:bg-amber-100"
                }`}
              >
                <Users className="w-4 h-4 text-[#f38b1e]" /> Encontro 2026
              </button>
            </div>
          </div>}

          {paineis ? (
            <div className="space-y-3">
              <p role="status">Sua conta não tem permissão para este painel.</p>
              <button type="button" onClick={handleLogout}>Sair da conta</button>
            </div>
          ) : <>
          <div>
            <label htmlFor="admin-email" className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">E-mail</label>
            <input id="admin-email" name="admin-email" type="email" autoComplete="username" required value={email}
              onChange={e => setEmail(e.target.value)} className="w-full px-4 py-3.5 bg-gray-50 border border-gray-200 rounded-2xl" />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">Senha de Acesso</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-gray-400">
                <Lock className="w-4 h-4" />
              </span>
              <input 
                type="password" autoComplete="current-password"
                placeholder="Digite a senha..."
                value={senha}
                onChange={e => { setSenha(e.target.value); setErro(""); }}
                required
                className="w-full pl-11 pr-4 py-3.5 bg-gray-50 border border-gray-200 rounded-2xl text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#005a8d] focus:bg-white transition-all text-sm"
              />
            </div>
          </div>

          <button 
            type="submit" 
            disabled={carregando || enviandoRecuperacao}
            className="w-full bg-[#005a8d] hover:bg-[#004068] text-white font-bold py-3.5 rounded-2xl transition-colors shadow-sm text-sm flex items-center justify-center gap-2"
          >
            {carregando ? <Loader2 className="w-5 h-5 animate-spin" /> : "Acessar Painel"}
          </button>
          <button type="button" onClick={enviarLinkDeSenha}
            disabled={enviandoRecuperacao || carregando}
            className="w-full py-2 text-sm font-semibold text-[#005a8d] underline disabled:opacity-50">
            {enviandoRecuperacao ? "Enviando link…" : "Criar ou redefinir senha"}
          </button>
          </>}
        </form>
      </div>
    </div>
  );
}
