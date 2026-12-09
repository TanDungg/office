import {
  Globe,
  HelpCircle,
  Home,
  Play,
  TrendingUp,
  User,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { Language } from '../engine/types';

interface PauseModalProps {
  day: number;
  language: Language;
  soundEnabled: boolean;
  onResume: () => void;
  onOpenCareer: () => void;
  onOpenRoster: () => void;
  onOpenProfile: () => void;
  onOpenHelp: () => void;
  onToggleLanguage: (lang: Language) => void;
  onToggleSound: () => void;
  onGoHome: () => void;
}

export function PauseModal({
  day,
  language,
  soundEnabled,
  onResume,
  onOpenCareer,
  onOpenRoster,
  onOpenProfile,
  onOpenHelp,
  onToggleLanguage,
  onToggleSound,
  onGoHome,
}: PauseModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md">
      <div className="w-full max-w-[360px] rounded-3xl border border-slate-700 bg-slate-900 p-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <h2 className="text-lg font-extrabold text-white">
              {language === 'vi' ? 'Tạm Dừng Ca Làm' : 'Shift Paused'}
            </h2>
            <p className="text-xs font-semibold text-indigo-300">
              {language === 'vi' ? `Ngày ${day} • Văn phòng đang chờ` : `Day ${day} • Office on hold`}
            </p>
          </div>
          <button
            type="button"
            onClick={onResume}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-2.5">
          <button
            type="button"
            onClick={onResume}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-500 to-emerald-500 py-3 text-sm font-extrabold text-white shadow-lg transition hover:brightness-110 active:scale-[0.98]"
          >
            <Play className="h-4 w-4 fill-current" />
            {language === 'vi' ? 'Tiếp tục làm việc [ESC]' : 'Resume Shift [ESC]'}
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onToggleSound}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 py-2.5 text-xs font-bold text-slate-200 hover:bg-slate-800"
            >
              {soundEnabled ? (
                <Volume2 className="h-4 w-4 text-emerald-400" />
              ) : (
                <VolumeX className="h-4 w-4 text-slate-500" />
              )}
              {soundEnabled
                ? language === 'vi'
                  ? 'Âm thanh: Bật'
                  : 'Sound: On'
                : language === 'vi'
                  ? 'Âm thanh: Tắt'
                  : 'Sound: Off'}
            </button>

            <button
              type="button"
              onClick={() => onToggleLanguage(language === 'vi' ? 'en' : 'vi')}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 py-2.5 text-xs font-bold text-slate-200 hover:bg-slate-800"
            >
              <Globe className="h-4 w-4 text-sky-400" />
              {language === 'vi' ? 'Ngôn ngữ: VI' : 'Language: EN'}
            </button>

            <button
              type="button"
              onClick={onOpenCareer}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 py-2.5 text-xs font-bold text-emerald-300 hover:bg-slate-800"
            >
              <TrendingUp className="h-4 w-4" />
              {language === 'vi' ? 'Lộ trình & Shop' : 'Career & Shop'}
            </button>

            <button
              type="button"
              onClick={onOpenProfile}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 py-2.5 text-xs font-bold text-indigo-300 hover:bg-slate-800"
            >
              <User className="h-4 w-4" />
              {language === 'vi' ? 'Thẻ Nhân Viên' : 'ID & Avatar'}
            </button>

            <button
              type="button"
              onClick={onOpenRoster}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 py-2.5 text-xs font-bold text-cyan-300 hover:bg-slate-800"
            >
              <Users className="h-4 w-4" />
              {language === 'vi' ? 'Sổ Đồng Nghiệp' : 'Colleagues'}
            </button>

            <button
              type="button"
              onClick={onOpenHelp}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 py-2.5 text-xs font-bold text-sky-300 hover:bg-slate-800"
            >
              <HelpCircle className="h-4 w-4" />
              {language === 'vi' ? 'Hướng dẫn' : 'How to Play'}
            </button>
          </div>

          <button
            type="button"
            onClick={onGoHome}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 py-2.5 text-xs font-bold text-rose-200 hover:bg-rose-500/20"
          >
            <Home className="h-4 w-4" />
            {language === 'vi' ? 'Về Màn Hình Chính' : 'Back to Title Screen'}
          </button>
        </div>
      </div>
    </div>
  );
}
