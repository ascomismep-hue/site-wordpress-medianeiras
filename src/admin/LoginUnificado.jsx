import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { supabase } from "@/api/supabaseClient";
import {
  Shield, Lock, Calendar, Church, Heart, Loader2, Newspaper,
  Sparkles, Building2, Stethoscope, ClipboardList, ArrowLeft, LogOut
} from "lucide-react";
import AdminDashboard from "./AdminDashboard";
import AdminAvaliacoesEncontro from "./AdminAvaliacoesEncontro";
import AdminAgenda from "./AdminAgenda";
import AdminObrasMissoes from "./AdminObrasMissoes";
import AdminNoticias from "./AdminNoticias";
import AdminVocacional from "./AdminVocacional";
import AdminDoacoes from "./AdminDoacoes";
import AdminHospital from "./AdminHospital"; // Importa o painel administrativo do Hospital

const paineisDisponiveis = [
  { id: "institucional", rota: "institucional", nome: "Institucional", Icone: Church, Painel: AdminDashboard },
  { id: "institucional", rota: "avaliacoes-encontro", nome: "Avaliações Institucionais", Icone: ClipboardList, Painel: AdminAvaliacoesEncontro },
  { id: "noticias", rota: "noticias", nome: "Notícias", Icone: Newspaper, Painel: AdminNoticias },
  { id: "doacoes", rota: "doacoes", nome: "Doações", Icone: Heart, Painel: AdminDoacoes },
  { id: "vocacional", rota: "vocacional", nome: "Vocacional", Icone: Sparkles, Painel: AdminVocacional },
  { id: "agenda", rota: "agenda", nome: "Agenda", Icone: Calendar, Painel: AdminAgenda },
  { id: "obras", rota: "obras", nome: "Obras e Missões", Icone: Building2, Painel: AdminObrasMissoes },
  { id: "hospital", rota: "hospital", nome: "Hospital Santa Maria", Icone: Stethoscope, Painel: AdminHospital },
];

export default function LoginUnificado() {
  const { painel } = useParams();
  const painelAvaliacoes = painel === "avaliacoes-encontro";
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [enviandoRecuperacao, setEnviandoRecuperacao] = useState(false);
  const [aviso, setAviso] = useState("");
  const [verificando, setVerificando] = useState(true);
  const [paineis, setPaineis] = useState(null);
  const [erroPermissao, setErroPermissao] = useState(false);
  const [tentativa, setTentativa] = useState(0);
  const autorizados = paineisDisponiveis.filter(({ id }) => paineis?.includes(id));
  const Painel = autorizados.find(({ rota }) => rota === painel)?.Painel;

  useEffect(() => {
    let versao = 0;
    let timer;
    let usuarioAnterior;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((evento, sessao) => {
      const atual = ++versao;
      clearTimeout(timer);
      if (usuarioAnterior !== sessao?.user.id) {
        usuarioAnterior = sessao?.user.id;
        setPaineis(null);
        setErroPermissao(false);
        setVerificando(Boolean(sessao));
      }
      if (!sessao) {
        setPaineis(null);
        setVerificando(false);
        return;
      }

      timer = setTimeout(async () => {
        try {
          const { data, error } = await supabase.from("admin_panel_access").select("panel").eq("user_id", sessao.user.id);
          if (atual !== versao) return;
          if (error) throw error;
          setPaineis(data.map(({ panel }) => panel));
          setErroPermissao(false);
        } catch {
          if (atual !== versao) return;
          setPaineis([]);
          setErroPermissao(true);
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
  }, [tentativa]);

  async function handleLogin(e) {
    e.preventDefault();
    setAviso("");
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

  if (paineis) {
    return (
      <>
        <div className={"mx-auto max-w-7xl px-4 pt-8 " + (painelAvaliacoes ? "sm:px-6" : "")}>
          {erro && <p role="alert" className="mb-4 text-sm text-red-700">{erro}</p>}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
            {Painel ? (
              <Link to="/admin" className={painelAvaliacoes ? "inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-[#005a8d]" : "font-semibold text-[#005a8d] underline"}>{painelAvaliacoes && <ArrowLeft className="h-4 w-4" aria-hidden="true" />}Voltar aos painéis</Link>
            ) : (
              <h1 className="text-2xl font-bold text-[#005a8d]">Seus painéis</h1>
            )}
            <button type="button" onClick={handleLogout} className={"rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold " + (painelAvaliacoes ? "inline-flex items-center gap-2 bg-white" : "")}>
              {painelAvaliacoes && <LogOut className="h-4 w-4" aria-hidden="true" />}Sair da conta
            </button>
          </div>

          {erroPermissao ? (
            <div role="alert" className="rounded-2xl bg-red-50 p-5 text-red-800">
              <p>Não foi possível verificar as permissões.</p>
              <button type="button" onClick={() => { setVerificando(true); setTentativa((atual) => atual + 1); }}
                className="mt-2 font-semibold underline">Tentar novamente</button>
            </div>
          ) : !Painel && (
            <>
              {painel && <p role="status" className="mb-4 text-sm text-gray-700">Este painel está indisponível para sua conta.</p>}
              {autorizados.length === 0 ? (
                <p className="rounded-2xl border border-gray-200 bg-white p-5">Nenhum painel foi liberado para a sua conta.</p>
              ) : (
                <nav aria-label="Painéis autorizados" className="grid gap-3 pb-12 sm:grid-cols-2 lg:grid-cols-3">
                  {autorizados.map(({ rota, nome, Icone }) => (
                    <Link key={rota} to={`/admin/${rota}`}
                      className="flex items-center gap-3 rounded-2xl border border-gray-200 bg-white p-5 font-semibold text-[#005a8d] hover:border-[#005a8d] focus-visible:outline focus-visible:outline-2">
                      <Icone aria-hidden="true" className="h-5 w-5 shrink-0" />
                      {nome}
                    </Link>
                  ))}
                </nav>
              )}
            </>
          )}
        </div>
        {Painel && <Painel onLogout={handleLogout} />}
      </>
    );
  }

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-12">
      <div className="max-w-md sm:max-w-lg w-full bg-white p-8 sm:p-10 rounded-3xl shadow-sm border border-gray-100 text-center">
        <div className="w-16 h-16 bg-[#005a8d]/10 text-[#005a8d] rounded-2xl flex items-center justify-center mx-auto mb-6">
          <Shield className="w-8 h-8" />
        </div>

        <h1 className="text-2xl font-serif font-bold text-[#005a8d] mb-2">Área Restrita</h1>
        <p className="text-gray-500 text-sm mb-6">Entre com seu e-mail e sua senha.</p>
        {painelAvaliacoes && <Link to="/" className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-[#005a8d] underline"><ArrowLeft className="h-4 w-4" aria-hidden="true" />Voltar ao site</Link>}

        {erro && (
          <div role="alert" className="bg-red-50 text-red-600 p-3.5 rounded-xl mb-6 text-sm font-medium border border-red-100">
            {erro}
          </div>
        )}

        {aviso && <p role="status" className="mb-4 text-sm text-blue-900">{aviso}</p>}

        <form onSubmit={handleLogin} className="space-y-4 text-left">
          <div>
            <label htmlFor="admin-email" className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">E-mail</label>
            <input id="admin-email" name="admin-email" type="email" autoComplete="username" required value={email}
              onChange={e => setEmail(e.target.value)} className="w-full px-4 py-3.5 bg-gray-50 border border-gray-200 rounded-2xl" />
          </div>

          <div>
            <label htmlFor="admin-senha" className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">Senha de Acesso</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-gray-400">
                <Lock className="w-4 h-4" />
              </span>
              <input
                id="admin-senha" type="password" autoComplete="current-password"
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
            {carregando ? <Loader2 className="w-5 h-5 animate-spin" /> : "Entrar"}
          </button>
          <button type="button" onClick={enviarLinkDeSenha}
            disabled={enviandoRecuperacao || carregando}
            className="w-full py-2 text-sm font-semibold text-[#005a8d] underline disabled:opacity-50">
            {enviandoRecuperacao ? "Enviando link…" : "Criar ou redefinir senha"}
          </button>
        </form>
      </div>
    </div>
  );
}

