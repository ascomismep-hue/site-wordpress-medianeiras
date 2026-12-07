import { useState, useSyncExternalStore } from "react";
import { supabase } from "@/api/supabaseClient";

let recovery = false;
const listeners = new Set();

function setRecovery(active) {
  recovery = active;
  listeners.forEach((listener) => listener());
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getRecovery() {
  return recovery;
}

supabase.auth.onAuthStateChange((event, session) => {
  if (event === "PASSWORD_RECOVERY" && session) setRecovery(true);
  if (event === "SIGNED_OUT") setRecovery(false);
});

export default function PasswordRecovery({ children }) {
  const recovering = useSyncExternalStore(subscribe, getRecovery);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [saved, setSaved] = useState(false);

  async function savePassword(event) {
    event.preventDefault();
    setErrorMessage("");
    if (password !== confirmation) {
      setErrorMessage("As duas senhas precisam ser iguais.");
      return;
    }
    setSaving(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setPassword("");
      setConfirmation("");
      setSaved(true);
    } catch {
      setErrorMessage("Não foi possível salvar a senha. Confira se o link ainda é válido e tente outra senha.");
    } finally {
      setSaving(false);
    }
  }

  if (!recovering && !saved) return children;

  return (
    <main className="min-h-screen flex items-center justify-center px-4 py-12">
      <section className="w-full max-w-md rounded-3xl border border-gray-100 bg-white p-8 shadow-sm">
        <h1 className="mb-4 text-2xl font-bold text-[#005a8d]">Definir senha</h1>
        {saved ? (
          <div className="space-y-4">
            <p role="status">Senha salva com sucesso.</p>
            <a href="#/admin" className="font-semibold text-[#005a8d] underline"
              onClick={() => { setRecovery(false); setSaved(false); }}>
              Acessar a Área Restrita
            </a>
          </div>
        ) : (
          <form className="space-y-4" onSubmit={savePassword}>
            <label className="block text-sm font-semibold">
              Nova senha (mínimo de 12 caracteres)
              <input type="password" autoComplete="new-password" minLength={12} required
                value={password} onChange={(event) => setPassword(event.target.value)}
                className="mt-1 w-full rounded-xl border border-gray-300 p-3" />
            </label>
            <label className="block text-sm font-semibold">
              Confirme a nova senha
              <input type="password" autoComplete="new-password" minLength={12} required
                value={confirmation} onChange={(event) => setConfirmation(event.target.value)}
                className="mt-1 w-full rounded-xl border border-gray-300 p-3" />
            </label>
            {errorMessage && <p role="alert" className="text-sm text-red-700">{errorMessage}</p>}
            <button type="submit" disabled={saving}
              className="w-full rounded-xl bg-[#005a8d] p-3 font-semibold text-white disabled:opacity-50">
              {saving ? "Salvando…" : "Salvar senha"}
            </button>
          </form>
        )}
      </section>
    </main>
  );
}
