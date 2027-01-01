import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Lock, Eye, EyeOff, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { AppLogo } from '../components/AppLogo';
import { dataService } from '../data/dataService';

/**
 * Página aberta pelo link "Esqueci minha senha" do e-mail.
 * O Supabase já entra com a sessão de recuperação; aqui a mãe só escolhe a senha nova.
 */
export const ResetPasswordPage: React.FC = () => {
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [linkError, setLinkError] = useState('');

  useEffect(() => {
    // Link vencido ou já usado: o Supabase devolve o erro no endereço
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const query = new URLSearchParams(window.location.search);
    const desc = hash.get('error_description') || query.get('error_description');
    if (desc) setLinkError('Este link expirou ou já foi usado. Peça um novo na tela de entrar.');
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 8) return setError('A senha precisa ter pelo menos 8 caracteres.');
    if (password !== confirm) return setError('As duas senhas não são iguais.');
    setLoading(true);
    const { success, error: err } = await dataService.updatePassword(password);
    setLoading(false);
    if (!success) return setError(err?.message || 'Não foi possível trocar a senha. Peça um novo link.');
    setDone(true);
    setTimeout(() => navigate('/'), 2500);
  };

  const input =
    'w-full pl-10 pr-11 py-3 bg-white dark:bg-[#251B29] border border-[#FAD3E1] dark:border-[#402B45] rounded-2xl text-sm text-[#3A2440] dark:text-[#FCEFF5] focus:outline-none focus:ring-2 focus:ring-[#C93468]/40 min-h-[48px]';

  return (
    <div className="min-h-screen bg-[#FFF6F9] dark:bg-[#181220] flex items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <div className="flex justify-center mb-8">
          <AppLogo size="lg" />
        </div>

        {done ? (
          <div className="p-6 rounded-3xl bg-white dark:bg-[#251B29] border border-[#FAD3E1] dark:border-[#3B2A3F] text-center space-y-2">
            <CheckCircle2 className="w-10 h-10 text-[#13806E] mx-auto" />
            <p className="font-serif text-xl font-bold text-[#3A2440] dark:text-[#FCEFF5]">Senha trocada!</p>
            <p className="text-sm text-[#3A2440]/70 dark:text-[#C4B1C6]">Estamos te levando para o app…</p>
          </div>
        ) : linkError ? (
          <div className="p-6 rounded-3xl bg-white dark:bg-[#251B29] border border-[#FAD3E1] dark:border-[#3B2A3F] text-center space-y-3">
            <AlertCircle className="w-10 h-10 text-[#C93468] mx-auto" />
            <p className="text-sm text-[#3A2440] dark:text-[#EBD8E6]">{linkError}</p>
            <Link to="/login" className="inline-block px-5 py-2.5 rounded-full bg-[#C93468] text-white text-sm font-bold">
              Ir para Entrar
            </Link>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <div className="text-center mb-2">
              <h2 className="font-serif text-2xl font-bold text-[#3A2440] dark:text-[#FCEFF5]">Crie sua nova senha</h2>
              <p className="text-sm text-[#3A2440]/70 dark:text-[#C4B1C6] mt-1">Use pelo menos 8 caracteres.</p>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-[#C62841]/10 border border-[#C62841]/30 text-[#C62841] text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {[
              { label: 'Nova senha', value: password, set: setPassword, auto: 'new-password' },
              { label: 'Repita a nova senha', value: confirm, set: setConfirm, auto: 'new-password' },
            ].map((f, i) => (
              <div key={f.label}>
                <label className="block text-xs font-semibold text-[#3A2440] dark:text-[#EBD8E6] mb-1.5">{f.label}</label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#3A2440]/40 dark:text-[#8E7A93]" />
                  <input
                    type={show ? 'text' : 'password'}
                    required
                    minLength={8}
                    autoComplete={f.auto}
                    value={f.value}
                    onChange={(e) => f.set(e.target.value)}
                    className={input}
                  />
                  {i === 0 && (
                    <button
                      type="button"
                      onClick={() => setShow((v) => !v)}
                      aria-label={show ? 'Esconder senha' : 'Mostrar senha'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#8E7A93] cursor-pointer"
                    >
                      {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  )}
                </div>
              </div>
            ))}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-2xl bg-[#C93468] hover:bg-[#A2244F] text-white font-bold text-sm flex items-center justify-center gap-2 min-h-[48px] cursor-pointer disabled:opacity-60"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Salvar nova senha'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
