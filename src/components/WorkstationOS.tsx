import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Code2,
  Coffee,
  EyeOff,
  FileSpreadsheet,
  Footprints,
  Heart,
  Mail,
  MessageSquare,
  MonitorOff,
  ShieldCheck,
  Smartphone,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { CHARACTERS } from '../engine/characters';
import { Language, LocalizedText } from '../engine/types';
import { OfficeSimState, WorkstationApp } from '../game3d/types';
import {
  CHAT_INTERRUPTS,
  CHILL_POSTS,
  DEBUG_PUZZLES,
  EMAIL_CASES,
  generateSpreadsheetPuzzle,
  SpreadsheetPuzzle,
} from '../game3d/workTasksData';
import { CharacterAvatar } from './CharacterAvatar';

interface WorkstationOSProps {
  sim: OfficeSimState;
  language: Language;
  onSwitchApp: (app: WorkstationApp) => void;
  onPanicAltTab: () => void;
  onStandUpRoam: () => void;
  onSolveWork: (payload: {
    correct: boolean;
    kpiGain: number;
    scoreGain: number;
    stressDelta?: number;
    suspicionDelta?: number;
    teamDelta?: number;
    toastText: LocalizedText;
  }) => void;
  onChillClick: () => void;
  onSkillEspresso: () => void;
  onSkillFakeExcel: () => void;
  onSkillTeamBackup: () => void;
}

function shuffleArray<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function WorkstationOS({
  sim,
  language,
  onSwitchApp,
  onPanicAltTab,
  onStandUpRoam,
  onSolveWork,
  onChillClick,
  onSkillEspresso,
  onSkillFakeExcel,
  onSkillTeamBackup,
}: WorkstationOSProps) {
  const [mails] = useState(() => shuffleArray(EMAIL_CASES));
  const [debugs] = useState(() => shuffleArray(DEBUG_PUZZLES));
  const [chats] = useState(() => shuffleArray(CHAT_INTERRUPTS));
  const [chills] = useState(() => shuffleArray(CHILL_POSTS));

  const [mailIdx, setMailIdx] = useState(0);
  const [mailFeedback, setMailFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const mailLockRef = useRef(false);

  const [debugIdx, setDebugIdx] = useState(0);
  const [debugFeedback, setDebugFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const debugLockRef = useRef(false);

  const [sheetPuzzle, setSheetPuzzle] = useState<SpreadsheetPuzzle>(() =>
    generateSpreadsheetPuzzle()
  );
  const [selectedRow, setSelectedRow] = useState<number | null>(null);
  const [excelFeedback, setExcelFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const excelLockRef = useRef(false);

  const [chatIdx, setChatIdx] = useState(0);
  const [chatFeedback, setChatFeedback] = useState<string | null>(null);
  const chatLockRef = useRef(false);

  const [chillIdx, setChillIdx] = useState(0);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const id of timers) window.clearTimeout(id);
    };
  }, []);

  const currentMail = mails[mailIdx % mails.length];
  const currentDebug = debugs[debugIdx % debugs.length];
  const currentChat = chats[chatIdx % chats.length];
  const currentPost = chills[chillIdx % chills.length];
  const chatChar = CHARACTERS[currentChat.characterId];

  const bossAlertLevel = useMemo(() => {
    if (sim.bossBehindDesk) return 'danger';
    if (sim.bossDistanceToDesk <= 7.2) return 'warn';
    return 'safe';
  }, [sim.bossBehindDesk, sim.bossDistanceToDesk]);

  const handleMailDecision = (approved: boolean) => {
    if (mailLockRef.current || mailFeedback !== null) return;
    mailLockRef.current = true;
    const isCorrect = approved === !currentMail.isScamOrInvalid;
    setMailFeedback({
      ok: isCorrect,
      text: currentMail.clue[language],
    });
    onSolveWork({
      correct: isCorrect,
      kpiGain: isCorrect ? currentMail.kpiReward : 0,
      scoreGain: isCorrect ? 140 : 0,
      stressDelta: isCorrect ? 3 : 8,
      suspicionDelta: isCorrect ? -6 : 12,
      toastText: isCorrect
        ? {
            vi: `Xử lý Mail chuẩn xác! (+${currentMail.kpiReward} KPI)`,
            en: `Sharp Email Audit! (+${currentMail.kpiReward} KPI)`,
          }
        : {
            vi: 'Duyệt nhầm mail lỗi/lừa đảo! (+12 Nghi ngờ)',
            en: 'Missed email trap! (+12 Suspicion)',
          },
    });
    timersRef.current.push(
      window.setTimeout(() => {
        mailLockRef.current = false;
        setMailFeedback(null);
        setMailIdx((i) => i + 1);
      }, 1050)
    );
  };

  const handleDebugPick = (isCorrect: boolean) => {
    if (debugLockRef.current || debugFeedback !== null) return;
    debugLockRef.current = true;
    setDebugFeedback({
      ok: isCorrect,
      text: currentDebug.explanation[language],
    });
    onSolveWork({
      correct: isCorrect,
      kpiGain: isCorrect ? currentDebug.kpiReward : 0,
      scoreGain: isCorrect ? 160 : 0,
      stressDelta: isCorrect ? 4 : 9,
      suspicionDelta: isCorrect ? -6 : 8,
      toastText: isCorrect
        ? {
            vi: `Fix Bug thành công! (+${currentDebug.kpiReward} KPI)`,
            en: `Bug Fixed! (+${currentDebug.kpiReward} KPI)`,
          }
        : {
            vi: 'Code vẫn lỗi rồi! (+9 Stress)',
            en: 'Still broken! (+9 Stress)',
          },
    });
    timersRef.current.push(
      window.setTimeout(() => {
        debugLockRef.current = false;
        setDebugFeedback(null);
        setDebugIdx((i) => i + 1);
      }, 1050)
    );
  };

  const handleExcelFixPick = (isCorrect: boolean) => {
    if (excelLockRef.current || excelFeedback !== null) return;
    excelLockRef.current = true;
    const clickedWrongRow = selectedRow !== sheetPuzzle.buggyRowIndex;
    const finalOk = !clickedWrongRow && isCorrect;
    const row = sheetPuzzle.rows[sheetPuzzle.buggyRowIndex];
    setExcelFeedback({
      ok: finalOk,
      text:
        language === 'vi'
          ? `Dòng lỗi là "${row.label.vi}": ${row.actual} - ${row.planned} = ${row.expectedDiff}`
          : `Buggy row "${row.label.en}": ${row.actual} - ${row.planned} = ${row.expectedDiff}`,
    });
    onSolveWork({
      correct: finalOk,
      kpiGain: finalOk ? sheetPuzzle.kpiReward : 0,
      scoreGain: finalOk ? 170 : 0,
      stressDelta: finalOk ? 4 : 8,
      suspicionDelta: finalOk ? -7 : 10,
      toastText: finalOk
        ? {
            vi: `Soi Excel chuẩn không cần chỉnh! (+${sheetPuzzle.kpiReward} KPI)`,
            en: `Excel Audited! (+${sheetPuzzle.kpiReward} KPI)`,
          }
        : {
            vi: 'Soi sai dòng hoặc tính nhầm số liệu!',
            en: 'Wrong row or calculation!',
          },
    });
    timersRef.current.push(
      window.setTimeout(() => {
        excelLockRef.current = false;
        setExcelFeedback(null);
        setSelectedRow(null);
        setSheetPuzzle(generateSpreadsheetPuzzle());
      }, 1050)
    );
  };

  const handleChatReply = (idx: number) => {
    if (chatLockRef.current || chatFeedback !== null) return;
    const reply = currentChat.replies[idx];
    if (!reply) return;
    chatLockRef.current = true;
    setChatFeedback(reply.feedback[language]);
    onSolveWork({
      correct: reply.kpiDelta >= 0,
      kpiGain: reply.kpiDelta,
      scoreGain: Math.max(40, reply.kpiDelta * 10),
      stressDelta: reply.stressDelta,
      suspicionDelta: reply.suspicionDelta,
      teamDelta: reply.teamDelta,
      toastText: reply.feedback,
    });
    timersRef.current.push(
      window.setTimeout(() => {
        chatLockRef.current = false;
        setChatFeedback(null);
        setChatIdx((i) => i + 1);
      }, 950)
    );
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex flex-col items-center px-2 pb-2 sm:px-4 sm:pb-3">
      {/* Live Boss Proximity Bar right above Monitor */}
      <div className="pointer-events-auto mb-1.5 flex w-full max-w-[840px] items-center justify-between gap-2 rounded-2xl border border-slate-700/80 bg-slate-950/85 px-3 py-1.5 shadow-lg backdrop-blur-md">
        <div className="flex items-center gap-2 text-xs font-extrabold">
          <span
            className={`h-2.5 w-2.5 rounded-full ${
              bossAlertLevel === 'danger'
                ? 'animate-ping bg-rose-500'
                : bossAlertLevel === 'warn'
                  ? 'animate-pulse bg-amber-400'
                  : 'bg-emerald-400'
            }`}
          />
          <span
            className={
              bossAlertLevel === 'danger'
                ? 'text-rose-300'
                : bossAlertLevel === 'warn'
                  ? 'text-amber-300'
                  : 'text-emerald-300'
            }
          >
            {bossAlertLevel === 'danger'
              ? language === 'vi'
                ? 'SẾP MINH ĐANG SAU LƯNG! BẤM [TAB] NGAY!'
                : 'BOSS RIGHT BEHIND YOU! HIT [TAB]!'
              : bossAlertLevel === 'warn'
                ? language === 'vi'
                  ? `Sếp đang đi lại gần (${sim.bossDistanceToDesk.toFixed(1)}m)`
                  : `Boss approaching (${sim.bossDistanceToDesk.toFixed(1)}m)`
                : language === 'vi'
                  ? 'Sếp đang ở xa — Môi trường an toàn'
                  : 'Boss is far away — Coast is clear'}
          </span>
        </div>

        <button
          type="button"
          onClick={onStandUpRoam}
          className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/40 bg-cyan-500/20 px-2.5 py-1 text-[11px] font-extrabold text-cyan-200 transition hover:bg-cyan-500/30"
        >
          <Footprints className="h-3.5 w-3.5" />
          {language === 'vi' ? '[F] Đứng dậy đi Văn phòng 3D' : '[F] Walk 3D Office'}
        </button>
      </div>

      {/* Corporate Laptop/Monitor OS Window */}
      <div className="pointer-events-auto flex w-full max-w-[840px] flex-col overflow-hidden rounded-3xl border border-slate-700/90 bg-slate-950/92 shadow-[0_20px_60px_rgba(0,0,0,0.75)] backdrop-blur-xl">
        {/* Top OS App Tabs */}
        <div className="no-scrollbar flex items-center justify-between gap-1 overflow-x-auto border-b border-slate-800 bg-slate-900/95 px-2.5 py-2">
          <div className="flex items-center gap-1">
            {(
              [
                {
                  id: 'mail' as const,
                  icon: Mail,
                  label: language === 'vi' ? 'Mail Duyệt' : 'Mail Audit',
                  badge: sim.unreadMailCount,
                  activeClass: 'bg-sky-500 text-white',
                },
                {
                  id: 'code' as const,
                  icon: Code2,
                  label: language === 'vi' ? 'Fix Bug' : 'Debug Code',
                  badge: 0,
                  activeClass: 'bg-emerald-500 text-slate-950',
                },
                {
                  id: 'excel' as const,
                  icon: FileSpreadsheet,
                  label: 'Excel KPI',
                  badge: 0,
                  activeClass: 'bg-teal-500 text-slate-950',
                },
                {
                  id: 'chat' as const,
                  icon: MessageSquare,
                  label: 'Slack Chat',
                  badge: sim.unreadChatCount,
                  activeClass: 'bg-violet-500 text-white',
                },
                {
                  id: 'chill' as const,
                  icon: Smartphone,
                  label: 'ChillFeed',
                  badge: 0,
                  activeClass: 'bg-rose-500 text-white',
                },
              ] as const
            ).map((app) => {
              const Icon = app.icon;
              const isActive = sim.activeApp === app.id;
              return (
                <button
                  key={app.id}
                  type="button"
                  onClick={() => onSwitchApp(app.id)}
                  className={`relative flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
                    isActive
                      ? app.activeClass
                      : 'bg-slate-800/80 text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span className="whitespace-nowrap">{app.label}</span>
                  {app.badge > 0 && !isActive && (
                    <span className="rounded-full bg-rose-500 px-1.5 py-0.2 text-[9px] font-black text-white">
                      {app.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Panic Boss Key */}
          <button
            type="button"
            onClick={onPanicAltTab}
            className={`flex shrink-0 items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-black transition active:scale-95 ${
              sim.activeApp === 'chill' && sim.bossDistanceToDesk <= 6.5
                ? 'animate-bounce border-rose-300 bg-rose-600 text-white'
                : 'border-amber-400/40 bg-amber-500/20 text-amber-200 hover:bg-amber-500/30'
            }`}
          >
            <MonitorOff className="h-3.5 w-3.5" />
            <span>[Tab] ALT+TAB</span>
          </button>
        </div>

        {/* Active App Content Area */}
        <div className="min-h-[215px] max-h-[38vh] overflow-y-auto p-3 sm:p-4">
          {/* 1. MAIL AUDIT */}
          {sim.activeApp === 'mail' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-800 bg-slate-900/90 p-3">
                <div>
                  <div className="text-xs font-extrabold text-white">
                    {currentMail.fromName}{' '}
                    <span className="font-mono text-[11px] font-normal text-sky-300">
                      &lt;{currentMail.fromEmail}&gt;
                    </span>
                  </div>
                  <div className="mt-0.5 text-sm font-bold text-amber-200">
                    {currentMail.subject[language]}
                  </div>
                </div>
                <span className="rounded-lg bg-sky-500/20 px-2 py-1 text-[11px] font-extrabold text-sky-300">
                  +{currentMail.kpiReward} KPI
                </span>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-3.5 text-xs leading-relaxed text-slate-200 sm:text-sm">
                <p>{currentMail.body[language]}</p>
                {currentMail.attachmentNote && (
                  <div className="mt-2 inline-block rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-semibold text-amber-200">
                    📎 {currentMail.attachmentNote[language]}
                  </div>
                )}
              </div>

              {mailFeedback ? (
                <div
                  className={`flex items-center gap-2 rounded-2xl border p-3 text-xs font-bold ${
                    mailFeedback.ok
                      ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                      : 'border-rose-400/50 bg-rose-500/15 text-rose-200'
                  }`}
                >
                  {mailFeedback.ok ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                  ) : (
                    <XCircle className="h-4 w-4 shrink-0" />
                  )}
                  <span>{mailFeedback.text}</span>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleMailDecision(false)}
                    className="flex items-center justify-center gap-1.5 rounded-2xl border border-rose-500/40 bg-rose-500/15 py-3 text-xs font-extrabold text-rose-200 transition hover:bg-rose-500/25 active:scale-[0.98]"
                  >
                    <XCircle className="h-4 w-4" />
                    {language === 'vi' ? 'Từ chối / Lừa đảo' : 'Reject / Phishing'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMailDecision(true)}
                    className="flex items-center justify-center gap-1.5 rounded-2xl border border-emerald-500/40 bg-emerald-500/15 py-3 text-xs font-extrabold text-emerald-200 transition hover:bg-emerald-500/25 active:scale-[0.98]"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    {language === 'vi' ? 'Duyệt / Hợp lệ' : 'Approve / Legit'}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* 2. CODE DEBUG TERMINAL */}
          {sim.activeApp === 'code' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-emerald-300">
                  {currentDebug.title[language]}
                </h3>
                <span className="rounded-lg bg-emerald-500/20 px-2 py-0.5 text-[11px] font-extrabold text-emerald-300">
                  +{currentDebug.kpiReward} KPI
                </span>
              </div>

              <pre className="overflow-x-auto rounded-2xl border border-slate-800 bg-black/70 p-3 font-mono text-xs leading-relaxed text-sky-200">
                {currentDebug.codeLines.map((line, i) => (
                  <div key={i}>
                    <span className="mr-3 select-none text-slate-600">{i + 1}</span>
                    {line}
                  </div>
                ))}
              </pre>

              <p className="text-xs font-semibold text-slate-200">
                {currentDebug.prompt[language]}
              </p>

              {debugFeedback ? (
                <div
                  className={`rounded-2xl border p-3 text-xs font-bold ${
                    debugFeedback.ok
                      ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                      : 'border-rose-400/50 bg-rose-500/15 text-rose-200'
                  }`}
                >
                  {debugFeedback.text}
                </div>
              ) : (
                <div className="grid gap-2 sm:grid-cols-3">
                  {currentDebug.options.map((opt, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleDebugPick(opt.isCorrect)}
                      className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-left font-mono text-xs font-bold text-slate-100 transition hover:border-emerald-400 hover:bg-slate-800"
                    >
                      {opt.label[language]}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 3. EXCEL AUDIT (Also Safe Screen!) */}
          {sim.activeApp === 'excel' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-extrabold text-teal-300">
                    {sheetPuzzle.title[language]}
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    {language === 'vi'
                      ? 'Bước 1: Bấm vào 1 dòng tính sai (Thực tế - Dự kiến = Chênh lệch) rồi chọn số đúng.'
                      : 'Step 1: Click the 1 row where (Actual - Planned != Diff), then pick the correct Diff.'}
                  </p>
                </div>
                <span className="rounded-lg bg-teal-500/20 px-2 py-0.5 text-[11px] font-extrabold text-teal-300">
                  +{sheetPuzzle.kpiReward} KPI
                </span>
              </div>

              <div className="overflow-hidden rounded-2xl border border-slate-800">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-900 text-[11px] text-slate-400">
                    <tr>
                      <th className="px-3 py-2">{language === 'vi' ? 'Hạng mục' : 'Item'}</th>
                      <th className="px-3 py-2 text-right">{language === 'vi' ? 'Dự kiến' : 'Plan'}</th>
                      <th className="px-3 py-2 text-right">{language === 'vi' ? 'Thực tế' : 'Actual'}</th>
                      <th className="px-3 py-2 text-right">{language === 'vi' ? 'Chênh lệch' : 'Diff'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 bg-slate-950">
                    {sheetPuzzle.rows.map((row, idx) => (
                      <tr
                        key={idx}
                        onClick={() => !excelFeedback && setSelectedRow(idx)}
                        className={`cursor-pointer transition ${
                          selectedRow === idx
                            ? 'bg-teal-500/25 text-white'
                            : 'text-slate-200 hover:bg-slate-900'
                        }`}
                      >
                        <td className="px-3 py-2 font-bold">{row.label[language]}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{row.planned}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{row.actual}</td>
                        <td className="px-3 py-2 text-right font-extrabold text-amber-300 tabular-nums">
                          {row.displayedDiff > 0 ? `+${row.displayedDiff}` : row.displayedDiff}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {excelFeedback ? (
                <div
                  className={`rounded-2xl border p-3 text-xs font-bold ${
                    excelFeedback.ok
                      ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                      : 'border-rose-400/50 bg-rose-500/15 text-rose-200'
                  }`}
                >
                  {excelFeedback.text}
                </div>
              ) : selectedRow !== null ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-slate-300">
                    {language === 'vi' ? 'Chọn số chênh lệch đúng:' : 'Pick corrected Diff:'}
                  </span>
                  {sheetPuzzle.options.map((opt, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleExcelFixPick(opt.isCorrect)}
                      className="rounded-xl border border-teal-400/50 bg-teal-500/20 px-4 py-1.5 text-xs font-extrabold text-teal-100 hover:bg-teal-500/35"
                    >
                      {opt.value > 0 ? `+${opt.value}` : opt.value}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          )}

          {/* 4. LIVE SLACK CHAT */}
          {sim.activeApp === 'chat' && (
            <div className="space-y-3">
              <div className="flex items-start gap-3 rounded-2xl border border-slate-800 bg-slate-900/90 p-3.5">
                <CharacterAvatar characterId={currentChat.characterId} size={48} variant="portrait" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-extrabold text-white">
                      {chatChar.name[language]}
                    </span>
                    <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-violet-300">
                      {currentChat.channel[language]}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-200 sm:text-sm">
                    “{currentChat.message[language]}”
                  </p>
                </div>
              </div>

              {chatFeedback ? (
                <div className="rounded-2xl border border-violet-400/50 bg-violet-500/15 p-3 text-xs font-bold text-violet-100">
                  {chatFeedback}
                </div>
              ) : (
                <div className="grid gap-2 sm:grid-cols-2">
                  {currentChat.replies.map((rep, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleChatReply(idx)}
                      className="rounded-2xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-left text-xs font-bold text-slate-100 transition hover:border-violet-400 hover:bg-slate-800"
                    >
                      {rep.label[language]}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 5. RISKY CHILLFEED (Stress relief, watch out for Boss!) */}
          {sim.activeApp === 'chill' && (
            <div className="space-y-3">
              {sim.bossDistanceToDesk <= 6.5 && (
                <div className="flex items-center gap-2 rounded-2xl border border-rose-400/70 bg-rose-600/25 p-2.5 text-xs font-black text-rose-100 animate-pulse">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>
                    {language === 'vi'
                      ? 'NGUY HIỂM! Sếp đang tiến lại gần bàn — Bấm [Tab] sang Excel ngay!'
                      : 'DANGER! Boss walking near your desk — Hit [Tab] to Excel now!'}
                  </span>
                </div>
              )}

              <div className="rounded-2xl border border-rose-500/25 bg-gradient-to-br from-rose-950/40 via-slate-900 to-slate-950 p-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-extrabold text-rose-300">{currentPost.author}</span>
                  <span className="rounded-full bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-200">
                    {currentPost.tag[language]}
                  </span>
                </div>
                <p className="mt-2 text-sm leading-relaxed font-medium text-white">
                  {currentPost.content[language]}
                </p>
                <div className="mt-3 flex items-center justify-between">
                  <span className="text-[11px] text-slate-400">
                    ❤️ {currentPost.likes.toLocaleString()}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onChillClick();
                      setChillIdx((i) => i + 1);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-rose-500 px-4 py-2 text-xs font-extrabold text-white shadow transition hover:bg-rose-400 active:scale-95"
                  >
                    <Heart className="h-3.5 w-3.5 fill-current" />
                    {language === 'vi' ? 'Thả tim & Lướt (-11 Stress)' : 'Like & Scroll (-11 Stress)'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bottom OS Skill Bar */}
        <div className="flex items-center justify-between gap-2 border-t border-slate-800 bg-slate-900/90 px-3 py-2">
          <span className="hidden text-[11px] font-medium text-slate-400 sm:inline">
            {language === 'vi'
              ? 'Mẹo: Bấm [Tab] để giấu ChillFeed • Bấm [F] để đi pha cà phê / gặp đồng nghiệp 3D'
              : 'Tip: Hit [Tab] to hide ChillFeed • Press [F] to walk the 3D office'}
          </span>

          <div className="flex flex-1 items-center justify-end gap-1.5">
            <button
              type="button"
              disabled={sim.skills.espresso <= 0}
              onClick={onSkillEspresso}
              className="inline-flex items-center gap-1 rounded-xl border border-amber-500/30 bg-amber-500/15 px-2.5 py-1 text-[11px] font-extrabold text-amber-200 hover:bg-amber-500/25 disabled:opacity-40"
            >
              <Coffee className="h-3 w-3" />
              [1] {sim.skills.espresso}
            </button>

            <button
              type="button"
              disabled={sim.skills.fakeExcel <= 0}
              onClick={onSkillFakeExcel}
              className="inline-flex items-center gap-1 rounded-xl border border-sky-500/30 bg-sky-500/15 px-2.5 py-1 text-[11px] font-extrabold text-sky-200 hover:bg-sky-500/25 disabled:opacity-40"
            >
              <EyeOff className="h-3 w-3" />
              [2] {sim.skills.fakeExcel}
            </button>

            <button
              type="button"
              disabled={sim.skills.teamBackup <= 0}
              onClick={onSkillTeamBackup}
              className="inline-flex items-center gap-1 rounded-xl border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-extrabold text-emerald-200 hover:bg-emerald-500/25 disabled:opacity-40"
            >
              <Sparkles className="h-3 w-3" />
              [3] {sim.skills.teamBackup}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
