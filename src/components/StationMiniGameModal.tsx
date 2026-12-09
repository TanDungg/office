import { useEffect, useState } from 'react';
import { AlertTriangle, Briefcase, Coffee, Printer, Sparkles, Terminal, X } from 'lucide-react';
import { CHARACTERS } from '../engine/characters';
import { Language, LocalizedText } from '../engine/types';
import { StationId } from '../game3d/types';
import { CHAT_INTERRUPTS, DEBUG_PUZZLES } from '../game3d/workTasksData';
import { CharacterAvatar } from './CharacterAvatar';

interface StationMiniGameModalProps {
  stationId: StationId;
  language: Language;
  bossDistance: number;
  bossAlert: boolean;
  bossSuspicion: number;
  onCoffeeBrew: (quality: 'perfect' | 'good' | 'spill') => void;
  onLoungeChill: (quality: 'zen' | 'ok') => void;
  onStationTaskSolved: (payload: {
    correct: boolean;
    kpiGain: number;
    scoreGain: number;
    stressDelta?: number;
    suspicionDelta?: number;
    teamDelta?: number;
    stationId: StationId;
    toastText: LocalizedText;
  }) => void;
  onClose: () => void;
}

function shuffleNumbers(arr: number[]): number[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function StationMiniGameModal({
  stationId,
  language,
  bossDistance,
  bossAlert,
  bossSuspicion,
  onCoffeeBrew,
  onLoungeChill,
  onStationTaskSolved,
  onClose,
}: StationMiniGameModalProps) {
  // 1. Coffee Pour Timing State
  const [needlePos, setNeedlePos] = useState(10);

  // 2. Boba Lounge Chill 3-Tap Rhythm State
  const [chillTaps, setChillTaps] = useState(0);

  // 3. Printer Unjam Randomized Sequence (1 -> 2 -> 3 -> 4)
  const [nextPrintStep, setNextPrintStep] = useState(1);
  const [shuffledPages] = useState(() => shuffleNumbers([1, 2, 3, 4]));

  // 4. Intern Desk Debug Puzzle
  const [puzzle] = useState(() => DEBUG_PUZZLES[Math.floor(Math.random() * DEBUG_PUZZLES.length)]);

  // 5. Meeting Room / Boss Office Pitch & Negotiation Scenario
  const [pitchCase] = useState(
    () => CHAT_INTERRUPTS[Math.floor(Math.random() * CHAT_INTERRUPTS.length)]
  );
  const pitchChar = CHARACTERS[pitchCase.characterId];

  useEffect(() => {
    if (stationId !== 'coffee_bar' && stationId !== 'snack_fridge') return;
    let frame = 0;
    const start = performance.now();
    const speed = stationId === 'coffee_bar' ? 4.3 : 3.2;
    const tick = (now: number) => {
      const t = (now - start) / 1000;
      const pct = 50 + Math.sin(t * speed) * 46;
      setNeedlePos(pct);
      frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [stationId]);

  const handleCoffeeStop = () => {
    if (needlePos >= 41 && needlePos <= 59) {
      onCoffeeBrew('perfect');
    } else if (needlePos >= 28 && needlePos <= 72) {
      onCoffeeBrew('good');
    } else {
      onCoffeeBrew('spill');
    }
    onClose();
  };

  const handleChillTap = () => {
    const inCalmZone = needlePos >= 32 && needlePos <= 68;
    const next = chillTaps + 1;
    if (!inCalmZone) {
      onLoungeChill('ok');
      onClose();
      return;
    }
    if (next >= 3) {
      onLoungeChill('zen');
      onClose();
      return;
    }
    setChillTaps(next);
  };

  const handlePrintPageClick = (num: number) => {
    if (num === nextPrintStep) {
      if (num === 4) {
        onStationTaskSolved({
          correct: true,
          kpiGain: 24,
          scoreGain: 190,
          stationId: 'printer',
          toastText: {
            vi: 'Gỡ kẹt & in xong báo cáo! (+24 KPI)',
            en: 'Printer unjammed & report printed! (+24 KPI)',
          },
        });
        onClose();
      } else {
        setNextPrintStep(num + 1);
      }
    } else {
      setNextPrintStep(1);
    }
  };

  const bossNear = bossAlert || bossDistance <= 5.5;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-[2px] sm:p-4">
      <div
        className={`no-scrollbar max-h-[90dvh] w-full max-w-[420px] overflow-y-auto rounded-3xl border bg-slate-900/95 p-4 shadow-2xl transition sm:p-5 ${
          bossNear ? 'border-rose-500 shadow-rose-500/25' : 'border-slate-700'
        }`}
      >
        {/* Real-Time Boss Proximity Radar */}
        <div
          className={`mb-3 flex items-center justify-between gap-2 rounded-2xl border px-3 py-1.5 text-[11px] font-extrabold ${
            bossNear
              ? 'animate-pulse border-rose-400 bg-rose-600/25 text-rose-100'
              : 'border-slate-800 bg-slate-950/80 text-slate-300'
          }`}
        >
          <span className="flex min-w-0 items-center gap-1.5 leading-snug">
            <AlertTriangle
              className={`h-3.5 w-3.5 shrink-0 ${bossNear ? 'text-rose-300' : 'text-emerald-400'}`}
            />
            <span className="truncate">
              {bossAlert
                ? language === 'vi'
                  ? 'SẾP MINH ĐANG NHÌN THẤY BẠN! CHẠY NGAY!'
                  : 'BOSS SEES YOU! RUN NOW!'
                : bossDistance <= 5.5
                  ? language === 'vi'
                    ? `Sếp đang lại gần (${bossDistance.toFixed(1)}m) — Nghi ngờ ${Math.round(bossSuspicion)}%`
                    : `Boss approaching (${bossDistance.toFixed(1)}m) — Suspicion ${Math.round(bossSuspicion)}%`
                  : language === 'vi'
                    ? `An toàn (${bossDistance.toFixed(1)}m) • Thời gian thực`
                    : `Safe (${bossDistance.toFixed(1)}m) • Live World`}
            </span>
          </span>
          <span className="hidden shrink-0 rounded bg-black/40 px-1.5 py-0.5 text-[10px] sm:inline">
            [ESC]
          </span>
        </div>

        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h3 className="flex items-center gap-2 text-base font-extrabold text-white">
            {stationId === 'coffee_bar' ? (
              <>
                <Coffee className="h-5 w-5 text-amber-400" />
                {language === 'vi' ? 'Canh Pha Cà Phê Chuẩn Vị' : 'Precision Coffee Pour'}
              </>
            ) : stationId === 'snack_fridge' ? (
              <>
                <Sparkles className="h-5 w-5 text-violet-400" />
                {language === 'vi' ? 'Góc Trà Sữa & Thư Giãn' : 'Boba & Chill Lounge'}
              </>
            ) : stationId === 'printer' ? (
              <>
                <Printer className="h-5 w-5 text-teal-400" />
                {language === 'vi' ? 'Gỡ Kẹt & Xếp Trang In (1→4)' : 'Unjam & Sort Pages (1→4)'}
              </>
            ) : stationId === 'intern_desk' ? (
              <>
                <Terminal className="h-5 w-5 text-emerald-400" />
                {language === 'vi' ? 'Cứu Bug Cho Bé Nam' : 'Debug Intern Issue'}
              </>
            ) : (
              <>
                <Briefcase className="h-5 w-5 text-orange-400" />
                {stationId === 'meeting_room'
                  ? language === 'vi'
                    ? 'Họp & Chốt Yêu Cầu Khách VIP'
                    : 'VIP Client Meeting'
                  : language === 'vi'
                    ? 'Báo Cáo & Đối Đáp Sếp Minh'
                    : 'Boss Office Pitch'}
              </>
            )}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 1. COFFEE BAR TIMING MINI-GAME */}
        {stationId === 'coffee_bar' && (
          <div className="mt-4 space-y-4">
            <p className="text-xs text-slate-300">
              {language === 'vi'
                ? 'Bấm nút khi thanh chạy vào vùng xanh lá giữa để hồi tối đa +42 Năng lượng!'
                : 'Tap when the bar enters the green sweet spot for maximum +42 Energy!'}
            </p>

            <div className="relative h-8 overflow-hidden rounded-2xl border border-slate-700 bg-slate-950">
              <div
                className="absolute inset-y-0 bg-amber-500/25"
                style={{ left: '28%', width: '44%' }}
              />
              <div
                className="absolute inset-y-0 bg-emerald-500/45"
                style={{ left: '41%', width: '18%' }}
              />
              <div
                className="absolute inset-y-0 w-2 -translate-x-1/2 rounded bg-white shadow-[0_0_12px_white]"
                style={{ left: `${needlePos}%` }}
              />
            </div>

            <button
              type="button"
              onClick={handleCoffeeStop}
              className="w-full rounded-2xl bg-amber-500 py-3 text-sm font-black text-slate-950 transition hover:bg-amber-400 active:scale-95"
            >
              {language === 'vi' ? 'RÓT CÀ PHÊ NGAY!' : 'POUR NOW!'}
            </button>
          </div>
        )}

        {/* 2. SOFA & BOBA LOUNGE BREATH MINI-GAME */}
        {stationId === 'snack_fridge' && (
          <div className="mt-4 space-y-4">
            <p className="text-xs text-slate-300">
              {language === 'vi'
                ? `Bấm 3 nhịp vào vùng tím giữa để hớp trà sữa xả -28 Stress (${chillTaps}/3):`
                : `Hit the purple chill zone 3 times to drop -28 Stress (${chillTaps}/3):`}
            </p>

            <div className="flex justify-center gap-2">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className={`h-2.5 flex-1 rounded-full transition ${
                    i < chillTaps ? 'bg-violet-400 shadow-[0_0_10px_#a78bfa]' : 'bg-slate-800'
                  }`}
                />
              ))}
            </div>

            <div className="relative h-8 overflow-hidden rounded-2xl border border-violet-500/40 bg-slate-950">
              <div
                className="absolute inset-y-0 bg-violet-500/40"
                style={{ left: '32%', width: '36%' }}
              />
              <div
                className="absolute inset-y-0 w-2 -translate-x-1/2 rounded bg-white shadow-[0_0_12px_white]"
                style={{ left: `${needlePos}%` }}
              />
            </div>

            <button
              type="button"
              onClick={handleChillTap}
              className="w-full rounded-2xl bg-violet-500 py-3 text-sm font-black text-white transition hover:bg-violet-400 active:scale-95"
            >
              {language === 'vi' ? 'NHẤP TRÀ SỮA CHILL!' : 'SIP BOBA & CHILL!'}
            </button>
          </div>
        )}

        {/* 3. RANDOMIZED PRINTER SEQUENCE MINI-GAME */}
        {stationId === 'printer' && (
          <div className="mt-4 space-y-4">
            <p className="text-xs text-slate-300">
              {language === 'vi'
                ? `Bấm đúng thứ tự các trang từ 1 → 4 (Đang chờ trang #${nextPrintStep}):`
                : `Click pages in exact order 1 → 4 (Next needed: #${nextPrintStep}):`}
            </p>

            <div className="grid grid-cols-4 gap-2.5">
              {shuffledPages.map((num) => {
                const done = num < nextPrintStep;
                return (
                  <button
                    key={num}
                    type="button"
                    disabled={done}
                    onClick={() => handlePrintPageClick(num)}
                    className={`rounded-2xl border py-4 text-lg font-black transition active:scale-95 ${
                      done
                        ? 'border-emerald-500/40 bg-emerald-500/20 text-emerald-300'
                        : 'border-slate-700 bg-slate-950 text-white hover:border-teal-400'
                    }`}
                  >
                    #{num}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 4. INTERN DESK: QUICK DEBUG */}
        {stationId === 'intern_desk' && (
          <div className="mt-4 space-y-3">
            <pre className="overflow-x-auto rounded-xl bg-black/70 p-2.5 font-mono text-[11px] text-sky-200">
              {puzzle.codeLines.join('\n')}
            </pre>
            <p className="text-xs font-semibold text-slate-200">{puzzle.prompt[language]}</p>
            <div className="space-y-2">
              {puzzle.options.map((opt, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    onStationTaskSolved({
                      correct: opt.isCorrect,
                      kpiGain: opt.isCorrect ? 26 : 0,
                      scoreGain: opt.isCorrect ? 220 : 0,
                      stationId: 'intern_desk',
                      toastText: opt.isCorrect
                        ? { vi: 'Cứu Nam thành công! (+26 KPI)', en: 'Saved Nam’s bug! (+26 KPI)' }
                        : { vi: 'Sửa nhầm rồi! Bé Nam vẫn đang khóc!', en: 'Wrong fix! Staging still broken!' },
                    });
                    onClose();
                  }}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-left font-mono text-xs font-bold text-white hover:border-emerald-400"
                >
                  {opt.label[language]}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* 5. MEETING ROOM / BOSS OFFICE: TACTICAL NEGOTIATION */}
        {(stationId === 'meeting_room' || stationId === 'boss_office') && (
          <div className="mt-4 space-y-3">
            <div className="flex items-start gap-2.5 rounded-2xl border border-slate-800 bg-slate-950 p-3 text-xs">
              <CharacterAvatar
                characterId={pitchCase.characterId}
                size={44}
                variant="portrait"
              />
              <div className="min-w-0 flex-1">
                <div className="font-extrabold text-orange-300">
                  {pitchChar.name[language]} • {pitchCase.channel[language]}
                </div>
                <p className="mt-1 leading-relaxed text-slate-200">{pitchCase.message[language]}</p>
              </div>
            </div>
            <div className="space-y-2">
              {pitchCase.replies.map((rep, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    onStationTaskSolved({
                      correct: rep.kpiDelta >= 0,
                      kpiGain: rep.kpiDelta > 0 ? Math.max(24, rep.kpiDelta) : 0,
                      scoreGain: rep.kpiDelta >= 0 ? 220 : 60,
                      stressDelta: rep.stressDelta,
                      suspicionDelta: rep.suspicionDelta,
                      teamDelta: rep.teamDelta,
                      stationId,
                      toastText: rep.feedback,
                    });
                    onClose();
                  }}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-left text-xs font-bold text-white transition hover:border-orange-400"
                >
                  {rep.label[language]}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
