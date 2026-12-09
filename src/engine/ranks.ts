import { Language, LocalizedText } from './types';

export interface RankDefinition {
  id: string;
  minDay: number;
  requiredXp: number;
  baseSalaryVnd: number;
  baseSalaryUsd: number;
  title: LocalizedText;
  perk: LocalizedText;
  badgeColor: string;
}

export const RANKS: RankDefinition[] = [
  {
    id: 'intern',
    minDay: 1,
    requiredXp: 0,
    baseSalaryVnd: 6_000_000,
    baseSalaryUsd: 600,
    title: { vi: 'Thực tập sinh', en: 'Intern' },
    perk: {
      vi: 'Giai đoạn thử việc • Quyền lợi cơ bản',
      en: 'Probation phase • Standard perks',
    },
    badgeColor: 'bg-slate-700/80 text-slate-200 border-slate-500/40',
  },
  {
    id: 'junior',
    minDay: 6,
    requiredXp: 100,
    baseSalaryVnd: 12_000_000,
    baseSalaryUsd: 1200,
    title: { vi: 'Nhân viên mới', en: 'Junior' },
    perk: {
      vi: '+1 Espresso miễn phí mỗi ca làm',
      en: '+1 Free Espresso every shift',
    },
    badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40',
  },
  {
    id: 'senior',
    minDay: 13,
    requiredXp: 260,
    baseSalaryVnd: 22_000_000,
    baseSalaryUsd: 2200,
    title: { vi: 'Chuyên viên', en: 'Senior' },
    perk: {
      vi: 'Tốc độ làm việc & Code KPI +12%',
      en: '+12% Task & KPI work speed',
    },
    badgeColor: 'bg-sky-500/20 text-sky-300 border-sky-400/40',
  },
  {
    id: 'lead',
    minDay: 21,
    requiredXp: 500,
    baseSalaryVnd: 35_000_000,
    baseSalaryUsd: 3500,
    title: { vi: 'Trưởng nhóm', en: 'Tech Lead' },
    perk: {
      vi: '+1 lượt Gọi Team miễn phí mỗi ca',
      en: '+1 Free Team Backup every shift',
    },
    badgeColor: 'bg-indigo-500/20 text-indigo-300 border-indigo-400/40',
  },
  {
    id: 'manager',
    minDay: 30,
    requiredXp: 850,
    baseSalaryVnd: 55_000_000,
    baseSalaryUsd: 5500,
    title: { vi: 'Quản lý', en: 'Manager' },
    perk: {
      vi: 'Giảm nghi ngờ Sếp nhanh hơn +25%',
      en: '+25% faster Boss suspicion decay',
    },
    badgeColor: 'bg-purple-500/20 text-purple-300 border-purple-400/40',
  },
  {
    id: 'director',
    minDay: 42,
    requiredXp: 1300,
    baseSalaryVnd: 90_000_000,
    baseSalaryUsd: 9000,
    title: { vi: 'Giám đốc', en: 'Director' },
    perk: {
      vi: 'Tầm nhìn Sếp ngắn hơn 18% • Đỉnh cao sự nghiệp',
      en: '-18% Boss vision range • C-Level prestige',
    },
    badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-400/40',
  },
];

export function getRankForDay(day: number): RankDefinition {
  let current = RANKS[0];
  for (const rank of RANKS) {
    if (day >= rank.minDay) {
      current = rank;
    }
  }
  return current;
}

export function getRankById(id: string): RankDefinition {
  return RANKS.find((r) => r.id === id) ?? RANKS[0];
}

export function getRankIndex(id: string): number {
  const idx = RANKS.findIndex((r) => r.id === id);
  return idx >= 0 ? idx : 0;
}

export function getRankForXp(xp: number): RankDefinition {
  let current = RANKS[0];
  for (const rank of RANKS) {
    if (xp >= rank.requiredXp) {
      current = rank;
    }
  }
  return current;
}

export function getNextRank(rankId: string): RankDefinition | null {
  const idx = getRankIndex(rankId);
  if (idx < 0 || idx >= RANKS.length - 1) return null;
  return RANKS[idx + 1];
}

export function formatSalary(amountVnd: number, lang: Language): string {
  if (lang === 'en') {
    const usd = Math.round(amountVnd / 10_000);
    return `$${usd.toLocaleString('en-US')}`;
  }
  return `${Math.round(amountVnd).toLocaleString('vi-VN')}₫`;
}
