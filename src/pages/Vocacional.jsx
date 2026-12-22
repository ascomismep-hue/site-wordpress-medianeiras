import { useState } from "react";
import { supabase } from "@/api/supabaseClient";
import { ArrowRight, CheckCircle2, Heart, Loader2, MessageCircle, Send, Users } from "lucide-react";

export default function Vocacional() {
  const [erroEnvio, setErroEnvio] = useState("");
  const [enviado, setEnviado] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [erroSexo, setErroSexo] = useState("");

  const [form, setForm] = useState({
    nome: "",
    idade: "",
    cidade_estado: "",
    telefone: "",
    email: "",
    sexo: "",
    testemunho: ""
  });

  async function handleSubmit(e) {
    e.preventDefault();
    setErroEnvio("");
    setErroSexo("");

    if (form.sexo.toLowerCase() !== "feminino") {
      setErroSexo("O Instituto Religioso das Medianeiras da Paz é uma congregação religiosa feminina. O processo vocacional destina-se exclusivamente a candidatas do sexo feminino.");
      return;
    }

    setCarregando(true);

    try {
      const { error } = await supabase.from("inscricoes_vocacionais").insert([
        {
          nome: form.nome,
          idade: form.idade,
          cidade_estado: form.cidade_estado,
          telefone: form.telefone,
          email: form.email,
          testemunho: form.testemunho
        }
      ]);

      if (!error) {
        setEnviado(true);
        setForm({ nome: "", idade: "", cidade_estado: "", telefone: "", email: "", sexo: "", testemunho: "" });
      } else {
        setErroEnvio("Erro ao enviar formulário. Tente novamente mais tarde.");
      }
    } catch (err) {
      setErroEnvio("Erro ao enviar formulário. Tente novamente mais tarde.");
    } finally {
      setCarregando(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#fcfbf9] pb-24">
      <section className="px-4 py-8 sm:px-6 sm:py-14">
        <div className="mx-auto grid max-w-7xl overflow-hidden rounded-[2rem] bg-[#edf7fa] lg:grid-cols-[1.15fr_1fr]">
          <div className="p-7 sm:p-12 lg:p-16">
            <h1 className="max-w-xl text-4xl font-extrabold leading-tight tracking-tight text-[#002845] sm:text-6xl">
              Seja uma Irmã <span className="text-[#005a8d]">Medianeira da Paz</span>
            </h1>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-slate-700 sm:text-lg">
              Você sente vontade de viver a fé em comunidade e servir a quem mais precisa? Converse com as Irmãs e descubra como começar seu caminho vocacional.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-4">
              <a href="#formulario" className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#005a8d] px-5 py-3 font-bold text-white hover:bg-[#004068]">
                Quero conversar <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </a>
              <a href="#caminho-vocacional" className="font-semibold text-[#005a8d] underline underline-offset-4">Como funciona</a>
            </div>
          </div>
          <div className="relative min-h-64 overflow-hidden bg-[#002845] sm:min-h-80">
            <img src="https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&amp;fit=crop&amp;w=1000&amp;q=80"
              alt="Jovens reunidos ao ar livre" className="absolute inset-0 h-full w-full object-cover" />
          </div>
        </div>
      </section>

      <section id="caminho-vocacional" aria-labelledby="titulo-caminho" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-10 sm:px-6 sm:py-14">
        <h2 id="titulo-caminho" className="text-3xl font-bold tracking-tight text-[#002845] sm:text-4xl">Como começar?</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {[
            [MessageCircle, "Converse com a gente", "Conte um pouco sobre você no formulário. A equipe vocacional entra em contato para ouvir suas dúvidas.", "bg-[#e2f2fa]"],
            [Users, "Conheça a vida em comunidade", "Os encontros e retiros são oportunidades de conviver com as Irmãs, rezar juntas e conhecer a missão de perto.", "bg-[#f8ecd3]"],
            [Heart, "Discernir e seguir", "Com acompanhamento, você pode conhecer as etapas de formação e discernir o próximo passo com calma.", "bg-[#f8e7ec]"],
          ].map(([Icone, titulo, descricao, cor]) => (
            <article key={titulo} className={`rounded-3xl p-6 ${cor}`}>
              <Icone aria-hidden="true" className="h-7 w-7 text-[#005a8d]" />
              <h3 className="mt-4 text-xl font-bold text-[#002845]">{titulo}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-700">{descricao}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Formulário de Inscrição Vocacional Exclusivo para Meninas */}
      <section id="formulario" className="mx-auto max-w-3xl scroll-mt-24 px-4 pt-6 sm:px-6">
        <div className="bg-white p-8 sm:p-12 rounded-3xl shadow-sm border border-gray-100 space-y-8">
          <div className="text-center space-y-2">
            <h2 className="text-3xl font-serif font-bold text-[#005a8d]">Vamos conversar?</h2>
            <p className="text-gray-600 text-sm">Deixe seu contato para iniciar uma conversa com nossa equipe vocacional.</p>
          </div>

          {enviado ? (
            <div className="bg-emerald-50 text-emerald-800 p-8 rounded-3xl text-center space-y-3 border border-emerald-100">
              <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
              <h3 className="font-serif text-2xl font-bold">Contato enviado!</h3>
              <p className="text-sm text-emerald-700 max-w-md mx-auto">
                Agradecemos sua coragem e abertura de coração. Entraremos em contato em breve para iniciar seu acompanhamento vocacional.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
                {erroEnvio && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{erroEnvio}</p>}
              {erroSexo && (
                <div className="bg-red-50 text-red-700 p-4 rounded-2xl text-sm font-medium border border-red-100">
                  {erroSexo}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="vocacional-campo-1" className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Nome Completo</label>
                  <input id="vocacional-campo-1" 
                    type="text" 
                    required 
                    placeholder="Seu nome..." 
                    value={form.nome} 
                    onChange={e => setForm({...form, nome: e.target.value})} 
                    className="w-full p-3.5 rounded-2xl border border-gray-300 bg-gray-50 text-sm focus:bg-white focus:outline-none focus:border-[#005a8d]" 
                  />
                </div>

                <div>
                  <label htmlFor="vocacional-campo-2" className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Idade</label>
                  <input id="vocacional-campo-2" 
                    type="number" 
                    required 
                    placeholder="Sua idade..." 
                    value={form.idade} 
                    onChange={e => setForm({...form, idade: e.target.value})} 
                    className="w-full p-3.5 rounded-2xl border border-gray-300 bg-gray-50 text-sm focus:bg-white focus:outline-none focus:border-[#005a8d]" 
                  />
                </div>

                <div>
                  <label htmlFor="vocacional-campo-3" className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Cidade / Estado</label>
                  <input id="vocacional-campo-3" 
                    type="text" 
                    required 
                    placeholder="Ex: Araripina - PE" 
                    value={form.cidade_estado} 
                    onChange={e => setForm({...form, cidade_estado: e.target.value})} 
                    className="w-full p-3.5 rounded-2xl border border-gray-300 bg-gray-50 text-sm focus:bg-white focus:outline-none focus:border-[#005a8d]" 
                  />
                </div>

                <div>
                  <label htmlFor="vocacional-campo-4" className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Telefone / WhatsApp</label>
                  <input id="vocacional-campo-4" 
                    type="text" 
                    required 
                    placeholder="(00) 00000-0000" 
                    value={form.telefone} 
                    onChange={e => setForm({...form, telefone: e.target.value})} 
                    className="w-full p-3.5 rounded-2xl border border-gray-300 bg-gray-50 text-sm focus:bg-white focus:outline-none focus:border-[#005a8d]" 
                  />
                </div>

                <div>
                  <label htmlFor="vocacional-campo-5" className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">E-mail</label>
                  <input id="vocacional-campo-5" 
                    type="email" 
                    required 
                    placeholder="seuemail@exemplo.com" 
                    value={form.email} 
                    onChange={e => setForm({...form, email: e.target.value})} 
                    className="w-full p-3.5 rounded-2xl border border-gray-300 bg-gray-50 text-sm focus:bg-white focus:outline-none focus:border-[#005a8d]" 
                  />
                </div>

                <div>
                  <label htmlFor="vocacional-campo-6" className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Sexo (Validação)</label>
                  <select id="vocacional-campo-6" 
                    required 
                    value={form.sexo} 
                    onChange={e => setForm({...form, sexo: e.target.value})} 
                    className="w-full p-3.5 rounded-2xl border border-gray-300 bg-gray-50 text-sm font-medium focus:bg-white focus:outline-none focus:border-[#005a8d]"
                  >
                    <option value="">Selecione...</option>
                    <option value="feminino">Feminino</option>
                    <option value="masculino">Masculino</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="vocacional-campo-7" className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Fale um pouco sobre sua caminhada e desejo vocacional</label>
                <textarea id="vocacional-campo-7" 
                  rows="4" 
                  required 
                  placeholder="Como sentiu o chamado? Participa de alguma paróquia ou movimento?" 
                  value={form.testemunho} 
                  onChange={e => setForm({...form, testemunho: e.target.value})} 
                  className="w-full p-3.5 rounded-2xl border border-gray-300 bg-gray-50 text-sm focus:bg-white focus:outline-none focus:border-[#005a8d]" 
                />
              </div>

              <button 
                type="submit" 
                disabled={carregando}
                className="w-full bg-[#005a8d] hover:bg-[#004068] text-white font-bold py-4 rounded-2xl transition-all shadow-md text-sm flex items-center justify-center gap-2"
              >
                {carregando ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-4 h-4" />}
                {carregando ? "Enviando..." : "Enviar meu contato"}
              </button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
