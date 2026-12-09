import { FormEvent, useState } from 'react';
import { LogIn, Sparkles, UserPlus, X } from 'lucide-react';
import { AccountPayload, DepartmentId, Language, PersistedProgress } from '../engine/types';
import { getStrings } from '../i18n/uiStrings';
import * as api from '../services/api';

interface AuthModalProps {
  language: Language;
  guestProgress: PersistedProgress;
  onSuccess: (account: AccountPayload) => void;
  onClose: () => void;
}

const DEPARTMENTS: DepartmentId[] = [
  'engineering',
  'product',
  'design',
  'marketing',
  'finance',
];

export function AuthModal({
  language,
  guestProgress,
  onSuccess,
  onClose,
}: AuthModalProps) {
  const t = getStrings(language);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [identifier, setIdentifier] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [department, setDepartment] = useState<DepartmentId>(guestProgress.department);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (mode === 'login') {
        const res = await api.login(identifier.trim(), password);
        onSuccess(res.account);
      } else {
        const res = await api.register({
          username: username.trim(),
          email: email.trim(),
          password,
          displayName: displayName.trim() || username.trim(),
          department,
          avatarConfig: guestProgress.avatarConfig,
          guestProgress: {
            language: guestProgress.language,
            soundEnabled: guestProgress.soundEnabled,
          },
        });
        onSuccess(res.account);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-3 backdrop-blur-md sm:p-4">
      <div className="no-scrollbar max-h-[90dvh] w-full max-w-[400px] overflow-y-auto rounded-3xl border border-slate-700 bg-slate-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <h2 className="text-base font-extrabold text-white">
            {mode === 'login' ? t.authModalTitleLogin : t.authModalTitleRegister}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="grid grid-cols-2 gap-1.5 bg-slate-950/60 p-2">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition ${
              mode === 'login'
                ? 'bg-indigo-500 text-white shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <LogIn className="h-3.5 w-3.5" />
            {t.tabLogin}
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
            }}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition ${
              mode === 'register'
                ? 'bg-emerald-500 text-white shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <UserPlus className="h-3.5 w-3.5" />
            {t.tabRegister}
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 p-5">
          {mode === 'register' && (
            <div className="flex items-start gap-2 rounded-2xl border border-indigo-400/30 bg-indigo-500/10 p-3 text-xs text-indigo-200">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
              <span>{t.guestSyncNote}</span>
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs font-medium text-rose-200">
              {error}
            </div>
          )}

          {mode === 'login' ? (
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">
                {t.identifierLabel}
              </label>
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="minh_dev"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white outline-none focus:border-indigo-400"
              />
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">
                    {t.usernameLabel}
                  </label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    maxLength={24}
                    pattern="^[a-zA-Z0-9_]+$"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="minh_dev"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-emerald-400"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">
                    {t.displayNameLabel}
                  </label>
                  <input
                    type="text"
                    maxLength={32}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder={language === 'vi' ? 'VD: Minh Dev' : 'e.g. Alex Dev'}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-emerald-400"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  {t.emailLabel}
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@startup.vn"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-emerald-400"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  {t.departmentLabel}
                </label>
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value as DepartmentId)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-emerald-400"
                >
                  {DEPARTMENTS.map((dept) => (
                    <option key={dept} value={dept}>
                      {t.departments[dept]}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-300">
              {t.passwordLabel}
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white outline-none focus:border-indigo-400"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className={`mt-2 w-full rounded-2xl py-3 text-sm font-extrabold text-white shadow-lg transition active:scale-[0.98] disabled:opacity-50 ${
              mode === 'login'
                ? 'bg-indigo-500 hover:bg-indigo-400'
                : 'bg-emerald-500 hover:bg-emerald-400'
            }`}
          >
            {loading
              ? '...'
              : mode === 'login'
                ? t.submitLogin
                : t.submitRegister}
          </button>
        </form>
      </div>
    </div>
  );
}
