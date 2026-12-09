import { useState } from 'react';
import {
  AlertTriangle,
  BadgeCheck,
  Check,
  History,
  KeyRound,
  LogIn,
  LogOut,
  Palette,
  Save,
  Shield,
  Trash2,
  X,
} from 'lucide-react';
import { ENDINGS } from '../engine/endings';
import { getRankById, getRankForDay } from '../engine/ranks';
import {
  AccountPayload,
  DepartmentId,
  Language,
  PersistedProgress,
  PlayerAvatarConfig,
} from '../engine/types';
import { getStrings } from '../i18n/uiStrings';
import { PlayerAvatar } from './PlayerAvatar';

interface ProfileModalProps {
  progress: PersistedProgress;
  account: AccountPayload | null;
  onSaveProfile: (updates: {
    displayName: string;
    department: DepartmentId;
    avatarConfig: PlayerAvatarConfig;
  }) => Promise<void>;
  onChangePassword?: (currentPassword: string, newPassword: string) => Promise<void>;
  onLogoutAll?: () => Promise<void>;
  onDeleteAccount?: (password: string) => Promise<void>;
  onOpenAuth: () => void;
  onLogout: () => void;
  onClose: () => void;
}

const HAIR_STYLES: Array<{ id: PlayerAvatarConfig['genderStyle']; label: Record<Language, string> }> = [
  { id: 'classic', label: { vi: 'Gọn gàng', en: 'Classic' } },
  { id: 'spiky', label: { vi: 'Cá tính', en: 'Spiky' } },
  { id: 'long', label: { vi: 'Tóc dài', en: 'Long' } },
  { id: 'bob', label: { vi: 'Tóc ngắn', en: 'Bob' } },
  { id: 'bun', label: { vi: 'Búi cao', en: 'Bun' } },
];

const SKIN_TONES = ['#fbd8bc', '#f4c7a1', '#e0ac84', '#c68b59'];
const HAIR_COLORS = ['#1e293b', '#451a03', '#7c2d12', '#6d28d9', '#94a3b8'];
const OUTFIT_COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ec4899', '#0ea5e9'];
const BG_COLORS = ['#1e1b4b', '#064e3b', '#451a03', '#4c0519', '#0c4a6e'];
const DEPARTMENTS: DepartmentId[] = ['engineering', 'product', 'design', 'marketing', 'finance'];
const ACCESSORIES: Array<PlayerAvatarConfig['accessory']> = ['none', 'lanyard', 'headphones', 'coffee'];

export function ProfileModal({
  progress,
  account,
  onSaveProfile,
  onChangePassword,
  onLogoutAll,
  onDeleteAccount,
  onOpenAuth,
  onLogout,
  onClose,
}: ProfileModalProps) {
  const language = progress.language;
  const t = getStrings(language);

  const [tab, setTab] = useState<'customize' | 'history' | 'security'>('customize');
  const [displayName, setDisplayName] = useState(progress.displayName);
  const [department, setDepartment] = useState<DepartmentId>(progress.department);
  const [avatarConfig, setAvatarConfig] = useState<PlayerAvatarConfig>(progress.avatarConfig);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  // Security tab states
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [pwStatus, setPwStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const [pwBusy, setPwBusy] = useState(false);

  const [deletePw, setDeletePw] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const bestRank = getRankById(progress.highestRankId);

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSaveProfile({
        displayName: displayName.trim() || progress.displayName,
        department,
        avatarConfig,
      });
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 1800);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-md">
      <div className="flex max-h-[88vh] w-full max-w-[420px] flex-col overflow-hidden rounded-3xl border border-slate-700 bg-slate-900 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5">
          <h2 className="text-base font-extrabold text-white">{t.profileTitle}</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Company Employee ID Card Preview */}
        <div className="border-b border-slate-800 bg-gradient-to-r from-indigo-950/80 via-slate-900 to-emerald-950/60 p-4">
          <div className="flex items-center gap-3.5">
            <PlayerAvatar config={avatarConfig} mood="happy" size={74} className="ring-2 ring-white/20" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-base font-extrabold text-white">
                  {displayName || progress.displayName}
                </span>
                {account && <BadgeCheck className="h-4 w-4 shrink-0 text-sky-400" />}
              </div>
              <div className="text-xs font-medium text-indigo-300">
                {t.departments[department]} • {bestRank.title[language]}
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px]">
                <span className="rounded-md bg-slate-950/70 px-2 py-0.5 font-bold text-slate-200">
                  {t.bestDays}: {progress.bestDays}
                </span>
                <span className="rounded-md bg-slate-950/70 px-2 py-0.5 font-bold text-emerald-300">
                  {t.endingsLabel}: {progress.unlockedEndings.length}/8
                </span>
              </div>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2.5 text-xs">
            {account ? (
              <>
                <span className="text-slate-300">
                  @{account.user.username} • <span className="text-emerald-300">{t.cloudSynced}</span>
                </span>
                <button
                  type="button"
                  onClick={onLogout}
                  className="inline-flex items-center gap-1 rounded-lg bg-rose-500/15 px-2.5 py-1 font-bold text-rose-200 hover:bg-rose-500/25"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  {t.logoutBtn}
                </button>
              </>
            ) : (
              <>
                <span className="text-slate-400">{t.guestBadge}</span>
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="inline-flex items-center gap-1 rounded-lg bg-indigo-500 px-2.5 py-1 font-bold text-white hover:bg-indigo-400"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  {t.loginRegisterBtn}
                </button>
              </>
            )}
          </div>
        </div>

        {/* Sub-Tabs */}
        <div
          className={`grid gap-1 bg-slate-950/60 p-1.5 ${
            account ? 'grid-cols-3' : 'grid-cols-2'
          }`}
        >
          <button
            type="button"
            onClick={() => setTab('customize')}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition ${
              tab === 'customize' ? 'bg-slate-800 text-white' : 'text-slate-400'
            }`}
          >
            <Palette className="h-3.5 w-3.5 text-indigo-400" />
            {t.tabCustomize}
          </button>
          <button
            type="button"
            onClick={() => setTab('history')}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition ${
              tab === 'history' ? 'bg-slate-800 text-white' : 'text-slate-400'
            }`}
          >
            <History className="h-3.5 w-3.5 text-emerald-400" />
            {t.tabHistory} ({account?.recentRuns.length ?? 0})
          </button>
          {account && (
            <button
              type="button"
              onClick={() => setTab('security')}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition ${
                tab === 'security' ? 'bg-slate-800 text-white' : 'text-slate-400'
              }`}
            >
              <Shield className="h-3.5 w-3.5 text-amber-400" />
              {language === 'vi' ? 'Bảo mật' : 'Security'}
            </button>
          )}
        </div>

        {/* Tab Body */}
        <div className="no-scrollbar flex-1 space-y-3.5 overflow-y-auto p-4">
          {tab === 'customize' ? (
            <>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-300">
                    {t.displayNameLabel}
                  </label>
                  <input
                    type="text"
                    maxLength={32}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white outline-none focus:border-indigo-400"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-300">
                    {t.departmentLabel}
                  </label>
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value as DepartmentId)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-2.5 py-2 text-xs text-white outline-none focus:border-indigo-400"
                  >
                    {DEPARTMENTS.map((dept) => (
                      <option key={dept} value={dept}>
                        {t.departments[dept]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Hair Style */}
              <div>
                <div className="mb-1.5 text-[11px] font-semibold text-slate-300">{t.hairStyle}</div>
                <div className="grid grid-cols-5 gap-1.5">
                  {HAIR_STYLES.map((style) => (
                    <button
                      key={style.id}
                      type="button"
                      onClick={() => setAvatarConfig({ ...avatarConfig, genderStyle: style.id })}
                      className={`rounded-xl border py-1.5 text-[10px] font-bold transition ${
                        avatarConfig.genderStyle === style.id
                          ? 'border-indigo-400 bg-indigo-500/25 text-white'
                          : 'border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      {style.label[language]}
                    </button>
                  ))}
                </div>
              </div>

              {/* Colors */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="mb-1.5 text-[11px] font-semibold text-slate-300">{t.skinTone}</div>
                  <div className="flex gap-2">
                    {SKIN_TONES.map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setAvatarConfig({ ...avatarConfig, skinTone: color })}
                        style={{ backgroundColor: color }}
                        className={`h-7 w-7 rounded-full border-2 transition ${
                          avatarConfig.skinTone === color ? 'scale-110 border-white' : 'border-transparent opacity-80'
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <div>
                  <div className="mb-1.5 text-[11px] font-semibold text-slate-300">{t.hairColor}</div>
                  <div className="flex gap-2">
                    {HAIR_COLORS.map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setAvatarConfig({ ...avatarConfig, hairColor: color })}
                        style={{ backgroundColor: color }}
                        className={`h-7 w-7 rounded-full border-2 transition ${
                          avatarConfig.hairColor === color ? 'scale-110 border-white' : 'border-transparent opacity-80'
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <div>
                  <div className="mb-1.5 text-[11px] font-semibold text-slate-300">{t.outfitColor}</div>
                  <div className="flex gap-2">
                    {OUTFIT_COLORS.map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setAvatarConfig({ ...avatarConfig, outfitColor: color })}
                        style={{ backgroundColor: color }}
                        className={`h-7 w-7 rounded-full border-2 transition ${
                          avatarConfig.outfitColor === color ? 'scale-110 border-white' : 'border-transparent opacity-80'
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <div>
                  <div className="mb-1.5 text-[11px] font-semibold text-slate-300">{t.bgColor}</div>
                  <div className="flex gap-2">
                    {BG_COLORS.map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setAvatarConfig({ ...avatarConfig, bgColor: color })}
                        style={{ backgroundColor: color }}
                        className={`h-7 w-7 rounded-full border-2 transition ${
                          avatarConfig.bgColor === color ? 'scale-110 border-white' : 'border-transparent opacity-80'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Glasses & Accessories */}
              <div className="flex items-center justify-between gap-2 rounded-2xl border border-slate-800 bg-slate-950/70 px-3 py-2.5">
                <span className="text-xs font-semibold text-slate-200">{t.glassesLabel}</span>
                <button
                  type="button"
                  onClick={() => setAvatarConfig({ ...avatarConfig, glasses: !avatarConfig.glasses })}
                  className={`rounded-xl px-3 py-1 text-xs font-bold transition ${
                    avatarConfig.glasses
                      ? 'bg-emerald-500 text-white'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {avatarConfig.glasses ? 'ON' : 'OFF'}
                </button>
              </div>

              <div>
                <div className="mb-1.5 text-[11px] font-semibold text-slate-300">{t.accessoryLabel}</div>
                <div className="grid grid-cols-4 gap-1.5">
                  {ACCESSORIES.map((acc) => (
                    <button
                      key={acc}
                      type="button"
                      onClick={() => setAvatarConfig({ ...avatarConfig, accessory: acc })}
                      className={`rounded-xl border py-1.5 text-[11px] font-bold transition ${
                        avatarConfig.accessory === acc
                          ? 'border-indigo-400 bg-indigo-500/25 text-white'
                          : 'border-slate-800 bg-slate-950 text-slate-400'
                      }`}
                    >
                      {t.accessories[acc]}
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : tab === 'history' ? (
            <div className="space-y-2">
              {!account || account.recentRuns.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-400">{t.noHistory}</p>
              ) : (
                account.recentRuns.map((run) => {
                  const ending = ENDINGS[run.endingId];
                  const rank = getRankForDay(run.daysSurvived);
                  return (
                    <div
                      key={run.id}
                      className="rounded-2xl border border-slate-800 bg-slate-950/80 p-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-white">
                          {t.dayLabel} {run.daysSurvived} • {rank.title[language]}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {new Date(run.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-medium text-rose-300">
                        {ending ? ending.title[language] : run.endingId}
                      </p>
                      <div className="mt-1.5 flex gap-2 text-[10px] text-slate-400">
                        <span>KPI {run.finalStats.kpi}</span>
                        <span>• {t.stats.sanity} {run.finalStats.sanity}</span>
                        <span>• {t.stats.boss} {run.finalStats.boss}</span>
                        <span>• {t.stats.team} {run.finalStats.team}</span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {/* Change Password */}
              <div className="space-y-2.5 rounded-2xl border border-slate-800 bg-slate-950/70 p-3.5">
                <div className="flex items-center gap-2 text-xs font-extrabold text-white">
                  <KeyRound className="h-4 w-4 text-indigo-400" />
                  {language === 'vi' ? 'Đổi mật khẩu' : 'Change Password'}
                </div>
                <input
                  type="password"
                  placeholder={language === 'vi' ? 'Mật khẩu hiện tại' : 'Current password'}
                  value={currentPw}
                  onChange={(e) => setCurrentPw(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white outline-none focus:border-indigo-400"
                />
                <input
                  type="password"
                  placeholder={
                    language === 'vi' ? 'Mật khẩu mới (tối thiểu 6 ký tự)' : 'New password (min 6 chars)'
                  }
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white outline-none focus:border-indigo-400"
                />
                <input
                  type="password"
                  placeholder={language === 'vi' ? 'Xác nhận mật khẩu mới' : 'Confirm new password'}
                  value={confirmPw}
                  onChange={(e) => setConfirmPw(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white outline-none focus:border-indigo-400"
                />
                {pwStatus && (
                  <p
                    className={`text-[11px] font-semibold ${
                      pwStatus.ok ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {pwStatus.msg}
                  </p>
                )}
                <button
                  type="button"
                  disabled={pwBusy || !onChangePassword}
                  onClick={async () => {
                    setPwStatus(null);
                    if (newPw.length < 6) {
                      setPwStatus({
                        ok: false,
                        msg:
                          language === 'vi'
                            ? 'Mật khẩu mới cần ít nhất 6 ký tự.'
                            : 'New password must be at least 6 characters.',
                      });
                      return;
                    }
                    if (newPw !== confirmPw) {
                      setPwStatus({
                        ok: false,
                        msg:
                          language === 'vi'
                            ? 'Xác nhận mật khẩu không khớp.'
                            : 'Password confirmation does not match.',
                      });
                      return;
                    }
                    setPwBusy(true);
                    try {
                      await onChangePassword?.(currentPw, newPw);
                      setCurrentPw('');
                      setNewPw('');
                      setConfirmPw('');
                      setPwStatus({
                        ok: true,
                        msg:
                          language === 'vi'
                            ? 'Đổi mật khẩu thành công!'
                            : 'Password updated successfully!',
                      });
                    } catch (err) {
                      setPwStatus({
                        ok: false,
                        msg: err instanceof Error ? err.message : 'Failed to update password',
                      });
                    } finally {
                      setPwBusy(false);
                    }
                  }}
                  className="w-full rounded-xl bg-indigo-500 py-2 text-xs font-extrabold text-white hover:bg-indigo-400 disabled:opacity-50"
                >
                  {language === 'vi' ? 'Cập nhật mật khẩu' : 'Update Password'}
                </button>
              </div>

              {/* Logout All Devices */}
              {onLogoutAll && (
                <button
                  type="button"
                  onClick={() => void onLogoutAll()}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-700 bg-slate-800/70 py-2.5 text-xs font-bold text-slate-200 hover:bg-slate-800"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  {language === 'vi' ? 'Đăng xuất khỏi mọi thiết bị' : 'Sign Out All Devices'}
                </button>
              )}

              {/* Google Play In-App Account Deletion */}
              <div className="space-y-2.5 rounded-2xl border border-rose-500/35 bg-rose-950/20 p-3.5">
                <div className="flex items-center gap-2 text-xs font-extrabold text-rose-300">
                  <AlertTriangle className="h-4 w-4 text-rose-400" />
                  {language === 'vi' ? 'Xóa tài khoản vĩnh viễn' : 'Delete Account Permanently'}
                </div>
                <p className="text-[11px] leading-relaxed text-slate-300">
                  {language === 'vi'
                    ? 'Theo chính sách Google Play: mọi dữ liệu hồ sơ, tiến trình, BXH và lịch sử chơi sẽ bị xóa vĩnh viễn và không thể khôi phục.'
                    : 'All profile data, cloud saves, runs, and leaderboard entries will be permanently erased and cannot be recovered.'}
                </p>
                <input
                  type="password"
                  placeholder={
                    language === 'vi' ? 'Nhập mật khẩu để xác nhận' : 'Enter password to confirm'
                  }
                  value={deletePw}
                  onChange={(e) => setDeletePw(e.target.value)}
                  className="w-full rounded-xl border border-rose-500/40 bg-slate-950 px-3 py-2 text-xs text-white outline-none focus:border-rose-400"
                />
                <label className="flex items-center gap-2 text-[11px] text-rose-200">
                  <input
                    type="checkbox"
                    checked={deleteConfirm}
                    onChange={(e) => setDeleteConfirm(e.target.checked)}
                    className="rounded border-rose-500/50 bg-slate-900"
                  />
                  {language === 'vi'
                    ? 'Tôi hiểu hành động này không thể hoàn tác'
                    : 'I understand this action cannot be undone'}
                </label>
                {deleteError && <p className="text-[11px] font-semibold text-rose-400">{deleteError}</p>}
                <button
                  type="button"
                  disabled={deleteBusy || !deleteConfirm || !deletePw || !onDeleteAccount}
                  onClick={async () => {
                    setDeleteError(null);
                    setDeleteBusy(true);
                    try {
                      await onDeleteAccount?.(deletePw);
                    } catch (err) {
                      setDeleteError(err instanceof Error ? err.message : 'Account deletion failed');
                    } finally {
                      setDeleteBusy(false);
                    }
                  }}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-rose-600 py-2 text-xs font-extrabold text-white hover:bg-rose-500 disabled:opacity-40"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {language === 'vi' ? 'Xóa vĩnh viễn tài khoản' : 'Delete My Account'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer Save */}
        {tab === 'customize' && (
          <div className="border-t border-slate-800 p-4">
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-500 py-3 text-sm font-extrabold text-white transition hover:bg-indigo-400 active:scale-[0.98] disabled:opacity-50"
            >
              {savedNotice ? (
                <>
                  <Check className="h-4 w-4 text-emerald-200" />
                  {t.savedToast}
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  {t.saveProfileBtn}
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
