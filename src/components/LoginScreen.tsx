import { useState, FormEvent } from 'react';
import { Lock, Mail, ShieldCheck, UserCheck, AlertCircle } from 'lucide-react';
import type { SessionUser } from '../../lib/types';

interface LoginScreenProps {
  onLogin: (user: SessionUser) => void;
}

export default function LoginScreen({ onLogin }: LoginScreenProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submitCredentials = async (loginEmail: string, loginPass: string) => {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPass }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Credenciales incorrectas');
        return;
      }
      onLogin(data.user);
    } catch {
      setError('No se pudo conectar con el servidor de autenticación.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    submitCredentials(email, password);
  };

  return (
    <div className="min-h-screen bg-[#131417] text-white flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md border border-[#6a6a6a] bg-[#17191d] p-8 sm:p-10">
        <div className="text-center mb-8">
          <span className="text-[11px] uppercase tracking-[0.28em] text-[#d4af37] block mb-2">
            Panel Administrativo
          </span>
          <h1 className="font-display text-4xl tracking-[0.18em] text-white">LUXE</h1>
          <p className="text-xs text-[#9b9b9b] mt-2">
            Inicia sesión según tu perfil operativo
          </p>
        </div>

        {error && (
          <div className="mb-5 p-3 border border-red-400/60 bg-red-500/10 text-red-200 text-xs flex items-center gap-2">
            <AlertCircle className="size-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] uppercase tracking-widest text-[#9b9b9b] mb-1.5">
              Correo electrónico
            </label>
            <div className="relative">
              <Mail className="size-4 text-[#9b9b9b] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="usuario@luxe.com"
                className="w-full bg-[#131417] border border-[#6a6a6a] focus:border-white focus:outline-none pl-10 pr-3 py-2.5 text-sm text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-widest text-[#9b9b9b] mb-1.5">
              Contraseña
            </label>
            <div className="relative">
              <Lock className="size-4 text-[#9b9b9b] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-[#131417] border border-[#6a6a6a] focus:border-white focus:outline-none pl-10 pr-3 py-2.5 text-sm text-white"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 bg-white text-[#131417] hover:bg-[#dcdcdc] text-xs font-semibold uppercase tracking-[0.2em] transition-colors cursor-pointer disabled:opacity-50"
          >
            {loading ? 'Ingresando...' : 'Ingresar al Panel'}
          </button>
        </form>

        <div className="mt-8 pt-6 border-t border-[#6a6a6a]/60">
          <p className="text-[11px] uppercase tracking-widest text-[#9b9b9b] mb-3 text-center">
            Acceso rápido por perfil
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              disabled={loading}
              onClick={() => submitCredentials('recepcion@luxe.com', 'recepcion123')}
              className="p-3 border border-[#6a6a6a] hover:border-white text-left transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-white">
                <UserCheck className="size-4 text-[#d4af37]" />
                <span>Recepcionista</span>
              </div>
              <p className="text-[11px] text-[#9b9b9b] mt-1">recepcion@luxe.com</p>
              <p className="text-[10px] text-[#6a6a6a]">Visualizar reservas</p>
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={() => submitCredentials('admin@luxe.com', 'admin123')}
              className="p-3 border border-[#6a6a6a] hover:border-white text-left transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-white">
                <ShieldCheck className="size-4 text-[#d4af37]" />
                <span>Administrador</span>
              </div>
              <p className="text-[11px] text-[#9b9b9b] mt-1">admin@luxe.com</p>
              <p className="text-[10px] text-[#6a6a6a]">Ambientes, horarios y mesas</p>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
