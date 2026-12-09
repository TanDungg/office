import {
  Briefcase,
  Clock,
  Coffee,
  Gamepad2,
  HelpCircle,
  Home,
  Moon,
  ShieldAlert,
  Smartphone,
  Sun,
  X,
} from 'lucide-react';
import { Language } from '../engine/types';

interface HelpModalProps {
  language: Language;
  onReplayTutorial?: () => void;
  onClose: () => void;
}

export function HelpModal({ language, onReplayTutorial, onClose }: HelpModalProps) {
  const isVi = language === 'vi';

  const hotkeys = [
    { key: 'P', desc: isVi ? 'Mở Điện thoại (Lịch / Ví / Shop)' : 'Open Phone (Plan / Bank / Shop)' },
    { key: 'Tab', desc: isVi ? 'Alt+Tab che ChillFeed khi Sếp tới' : 'Panic Alt+Tab when Boss is near' },
    { key: 'F', desc: isVi ? 'Đứng lên đi lại 3D / Ngồi vào bàn' : 'Stand up to Roam 3D / Sit at Desk' },
    { key: 'WASD', desc: isVi ? 'Di chuyển hoặc Click thẳng xuống sàn' : 'Move or Click anywhere on floor' },
    { key: '1 2 3', desc: isVi ? 'Dùng nhanh Espresso / Excel giả / Team' : 'Quick Skills (Espresso / Cover / Team)' },
    { key: '1x/2x', desc: isVi ? 'Chỉnh tốc độ đồng hồ trên thanh HUD' : 'Toggle clock speed on top HUD' },
    { key: 'ESC', desc: isVi ? 'Đóng bảng / Tạm dừng game' : 'Close overlay / Pause game' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-md">
      <div className="flex max-h-[88vh] w-full max-w-[460px] flex-col overflow-hidden rounded-3xl border border-slate-700 bg-slate-900 shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-800 px-5 py-4">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-white">
              <HelpCircle className="h-5 w-5 text-sky-400" />
              {isVi ? 'Hướng Dẫn Nhanh 24h' : 'Quick 24h Guide'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              {isVi
                ? 'Sống trọn 1 ngày công sở thực tế từ 06:30 đến tối'
                : 'Live a realistic office day from 06:30 to bedtime'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="no-scrollbar flex-1 space-y-3 overflow-y-auto p-4 text-xs">
          {/* 1. 24h Routine Grid */}
          <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-3">
            <div className="mb-2 flex items-center gap-1.5 font-extrabold text-sky-300">
              <Clock className="h-4 w-4" />
              {isVi ? 'Nhịp sống 24 giờ' : '24-Hour Routine'}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="flex items-center gap-2 rounded-xl border border-amber-500/25 bg-amber-500/10 p-2">
                <Home className="h-4 w-4 shrink-0 text-amber-300" />
                <div>
                  <div className="font-extrabold text-white">06:30</div>
                  <div className="text-[10px] text-slate-300">
                    {isVi ? 'Dậy, vệ sinh, ăn mì' : 'Wake, wash, home food'}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-sky-500/25 bg-sky-500/10 p-2">
                <Sun className="h-4 w-4 shrink-0 text-sky-300" />
                <div>
                  <div className="font-extrabold text-white">07:45</div>
                  <div className="text-[10px] text-slate-300">
                    {isVi ? 'Phở/Bánh mì & Cà phê' : 'Street food & Coffee'}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-2">
                <Briefcase className="h-4 w-4 shrink-0 text-emerald-300" />
                <div>
                  <div className="font-extrabold text-white">08:30–17:30</div>
                  <div className="text-[10px] text-slate-300">
                    {isVi ? 'Chạy KPI & Nghỉ trưa' : 'Work KPI & Lunch'}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-violet-500/25 bg-violet-500/10 p-2">
                <Moon className="h-4 w-4 shrink-0 text-violet-300" />
                <div>
                  <div className="font-extrabold text-white">18:00+</div>
                  <div className="text-[10px] text-slate-300">
                    {isVi ? 'Nhận lương, học & ngủ' : 'Payslip, skill up & sleep'}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 2. 3 Professions */}
          <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-3">
            <div className="mb-2 flex items-center gap-1.5 font-extrabold text-emerald-300">
              <Smartphone className="h-4 w-4" />
              {isVi ? '3 Ngành nghề riêng biệt' : '3 Distinct Careers'}
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between rounded-xl border border-sky-500/30 bg-sky-500/10 px-2.5 py-1.5">
                <span className="font-extrabold text-sky-200">IT Dev</span>
                <span className="text-[11px] text-slate-300">
                  {isVi ? 'Debug Code • Review PR • Trực Server' : 'Debug • PR Review • Ops'}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5">
                <span className="font-extrabold text-emerald-200">
                  {isVi ? 'Kế Toán' : 'Finance'}
                </span>
                <span className="text-[11px] text-slate-300">
                  {isVi ? 'Soi VAT • Sổ cái Excel • Duyệt ứng' : 'VAT • Ledger • Expenses'}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5">
                <span className="font-extrabold text-amber-200">Marketing</span>
                <span className="text-[11px] text-slate-300">
                  {isVi ? 'Tối ưu Ads • Content • Xử lý Drama' : 'Ads ROAS • Hooks • PR'}
                </span>
              </div>
            </div>
          </div>

          {/* 3. Hotkeys */}
          <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-3">
            <div className="mb-2 flex items-center gap-1.5 font-extrabold text-amber-300">
              <Gamepad2 className="h-4 w-4" />
              {isVi ? 'Phím tắt & Điều khiển' : 'Hotkeys & Controls'}
            </div>
            <div className="space-y-1.5">
              {hotkeys.map((item) => (
                <div key={item.key} className="flex items-center gap-2.5">
                  <span className="min-w-[46px] rounded-lg border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-center font-mono text-[10px] font-black text-amber-300">
                    {item.key}
                  </span>
                  <span className="text-[11px] text-slate-200">{item.desc}</span>
                </div>
              ))}
            </div>
          </div>

          {/* 4. Boss Minh Tip */}
          <div className="flex items-start gap-2 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-3 text-[11px] text-rose-100">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <span>
              {isVi
                ? 'Chấm công trước 08:30, giữ No bụng & Sạch sẽ, và đừng để Sếp Minh bắt gặp lúc lướt ChillFeed hoặc ngồi sofa quá lâu!'
                : 'Clock in before 08:30, keep Hunger & Hygiene up, and hide ChillFeed whenever Boss Minh approaches!'}
            </span>
          </div>

          <div className="flex items-center gap-2 rounded-2xl border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200">
            <Coffee className="h-4 w-4 shrink-0" />
            <span>
              {isVi
                ? 'Mẹo: Bấm nút 📱 trên góc phải để xem Lịch trình, Ví & Shop mọi lúc!'
                : 'Tip: Tap 📱 top-right anytime for your 24h Schedule, Wallet & Gear Shop!'}
            </span>
          </div>
        </div>

        <div className="flex gap-2 border-t border-slate-800 p-4">
          {onReplayTutorial && (
            <button
              type="button"
              onClick={() => {
                onReplayTutorial();
                onClose();
              }}
              className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-xs font-bold text-slate-200 hover:bg-slate-800"
            >
              {isVi ? 'Xem lại mẹo' : 'Replay Tips'}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl bg-indigo-500 py-2.5 text-sm font-extrabold text-white hover:bg-indigo-400"
          >
            {isVi ? 'Bắt đầu ngay!' : 'Got It!'}
          </button>
        </div>
      </div>
    </div>
  );
}
