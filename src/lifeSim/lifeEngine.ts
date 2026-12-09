import { DepartmentId, LocalizedText } from '../engine/types';
import { evaluateMilestoneEndings, evaluateShiftEnd } from '../game3d/careerSystem';
import { createShiftState, toSaved3DProgress } from '../game3d/officeSimulation';
import { OfficeSimState } from '../game3d/types';
import {
  ActiveLifeAction,
  ActorPose,
  DayPhase,
  LifeActionDef,
  LifeActorState,
  LifeState,
  ProfessionId,
  SavedLifeProgress,
  SceneEnvironment,
} from './types';

export const HOME_SPOTS = {
  bed_sleep: { x: -3.4, z: -2.2 },
  bed_side: { x: -1.8, z: -1.4 },
  mirror: { x: -4.2, z: 1.1 },
  kitchen: { x: 3.2, z: -0.5 },
  desk: { x: 2.6, z: -2.2 },
  door: { x: 0.2, z: 3.3 },
} as const;

export const STREET_SPOTS = {
  sidewalk_start: { x: -0.2, z: 0.2 },
  food_cart: { x: -3.2, z: -1.1 },
  coffee_kiosk: { x: 3.0, z: -1.1 },
  scooter: { x: -0.2, z: 1.4 },
} as const;

export interface ProfessionMeta {
  id: ProfessionId;
  title: LocalizedText;
  shortDesc: LocalizedText;
  badgeColor: string;
  tabLabels: [LocalizedText, LocalizedText, LocalizedText];
}

export const PROFESSION_META: Record<ProfessionId, ProfessionMeta> = {
  engineering: {
    id: 'engineering',
    title: { vi: 'IT Lập Trình (Dev)', en: 'Software Engineer' },
    shortDesc: {
      vi: 'Fix Bug Production, Review Pull Request & Xử lý sự cố Server.',
      en: 'Debug Production, Review PRs & Handle Live Incidents.',
    },
    badgeColor: 'border-sky-400/50 bg-sky-500/15 text-sky-200',
    tabLabels: [
      { vi: 'Sửa Bug', en: 'Fix Bug' },
      { vi: 'Deploy CI/CD', en: 'CI/CD Deploy' },
      { vi: 'Trực Server', en: 'Server Rack' },
    ],
  },
  finance: {
    id: 'finance',
    title: { vi: 'Kế Toán / Tài Chính', en: 'Finance & Accounting' },
    shortDesc: {
      vi: 'Soi Hóa đơn VAT, Đối soát Sổ cái Excel & Duyệt Hoàn ứng.',
      en: 'Audit VAT Invoices, Reconcile Ledger & Approve Expenses.',
    },
    badgeColor: 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200',
    tabLabels: [
      { vi: 'Soi VAT', en: 'VAT Audit' },
      { vi: 'Sổ Excel', en: 'Excel Ledger' },
      { vi: 'Duyệt Chi', en: 'Payouts' },
    ],
  },
  marketing: {
    id: 'marketing',
    title: { vi: 'Marketing / Growth', en: 'Marketing & Growth' },
    shortDesc: {
      vi: 'Tối ưu Ads ROAS, Bắt Trend & Lọc Seeding Fanpage.',
      en: 'Optimize Ad ROAS, Catch Viral Trends & Moderate Spam.',
    },
    badgeColor: 'border-amber-400/50 bg-amber-500/15 text-amber-200',
    tabLabels: [
      { vi: 'Tối ưu Ads', en: 'Ads Tuner' },
      { vi: 'Bắt Trend', en: 'Trend Drop' },
      { vi: 'Lọc Seeding', en: 'Mod Blitz' },
    ],
  },
};

export function mapDepartmentToProfession(dept?: DepartmentId | string): ProfessionId {
  if (dept === 'finance') return 'finance';
  if (dept === 'marketing') return 'marketing';
  return 'engineering';
}

let lifeFeedbackSeq = 1;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function formatClock(dayMinutes: number): string {
  const normalized = ((Math.floor(dayMinutes) % 1440) + 1440) % 1440;
  const hh = Math.floor(normalized / 60);
  const mm = normalized % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function getEnvironmentForPhase(phase: DayPhase): SceneEnvironment {
  if (phase === 'morning_home' || phase === 'evening_home') return 'home';
  if (phase === 'commute_street') return 'street';
  return 'office';
}

export function getOutfitModeForLife(life: LifeState): 'home_pajamas' | 'office_work' {
  if (life.phase === 'morning_home') {
    if (life.morningDone.includes('shower_dress') || life.activeAction?.actionId === 'leave_home') {
      return 'office_work';
    }
    return 'home_pajamas';
  }
  if (life.phase === 'evening_home') {
    if (
      life.eveningDone.includes('evening_shower') ||
      life.actor.pose === 'sleep' ||
      life.activeAction?.actionId === 'sleep_next_day'
    ) {
      return 'home_pajamas';
    }
    return 'office_work';
  }
  return 'office_work';
}

export function getPhaseLabel(phase: DayPhase, lang: 'vi' | 'en'): string {
  const labels: Record<DayPhase, LocalizedText> = {
    morning_home: { vi: 'Sáng ở Phòng trọ', en: 'Morning at Home' },
    commute_street: { vi: 'Ra Đường & Ăn Sáng', en: 'Street & Commute' },
    work_morning: { vi: 'Ca Sáng tại Công ty', en: 'Morning Shift' },
    lunch_break: { vi: 'Giờ Nghỉ Trưa', en: 'Lunch Break' },
    work_afternoon: { vi: 'Ca Chiều tại Công ty', en: 'Afternoon Shift' },
    evening_home: { vi: 'Buổi Tối ở Nhà', en: 'Evening at Home' },
  };
  return labels[phase][lang];
}

export function createInitialLifeState(
  profession: ProfessionId,
  carryOver?: Partial<SavedLifeProgress>
): LifeState {
  const phase = carryOver?.phase ?? 'morning_home';
  const defaultActor: LifeActorState =
    phase === 'morning_home'
      ? { x: HOME_SPOTS.bed_sleep.x, z: HOME_SPOTS.bed_sleep.z, rotY: 0, walkCycle: 0, pose: 'sleep' }
      : phase === 'commute_street'
        ? { x: STREET_SPOTS.sidewalk_start.x, z: STREET_SPOTS.sidewalk_start.z, rotY: 0.1, walkCycle: 0, pose: 'stand' }
        : { x: HOME_SPOTS.door.x, z: HOME_SPOTS.door.z - 0.5, rotY: Math.PI, walkCycle: 0, pose: 'stand' };

  return {
    profession: carryOver?.profession ?? profession,
    phase,
    dayMinutes: carryOver?.dayMinutes ?? 390, // 06:30
    hunger: carryOver?.hunger ?? 58,
    hygiene: carryOver?.hygiene ?? 56,
    hasCoffeeBuff: carryOver?.hasCoffeeBuff ?? false,
    broughtLunch: carryOver?.broughtLunch ?? false,
    ateBreakfast: false,
    ateLunch: false,
    ateDinner: false,
    lateMinutes: 0,
    morningDone: [],
    commuteDone: [],
    lunchDone: [],
    eveningDone: [],
    didOvertimeToday: false,
    overtimePromptOpen: false,
    dailyExpensesVnd: 0,
    lastActionFeedback: null,
    actor: defaultActor,
    activeAction: null,
    timeScale: 1,
  };
}

export function getActionsForPhase(phase: DayPhase, life: LifeState): LifeActionDef[] {
  if (phase === 'morning_home') {
    const wakeItem: LifeActionDef[] =
      life.actor.pose === 'sleep'
        ? [
            {
              id: 'wake_up',
              phase,
              category: 'rest',
              title: { vi: 'Thức dậy khỏi giường', en: 'Get Out of Bed' },
              subtitle: { vi: 'Bắt đầu buổi sáng', en: 'Start morning' },
              costVnd: 0,
              durationMin: 2,
              oncePerPhase: true,
              effectsSummary: { vi: 'Ngồi dậy • +2p', en: 'Stand up • +2m' },
              icon: 'alarm',
            },
          ]
        : [];
    return [
      ...wakeItem,
      {
        id: 'snooze_15m',
        phase,
        category: 'rest',
        title: { vi: 'Ngủ nướng thêm 15 phút', en: 'Snooze Alarm (+15m)' },
        subtitle: { vi: 'Gỡ gạc chút tỉnh táo trước khi rời giường', en: 'Catch extra Zzz before getting up' },
        costVnd: 0,
        durationMin: 15,
        oncePerPhase: true,
        effectsSummary: { vi: '+12 Tỉnh táo • +15 phút', en: '+12 Energy • +15m' },
        icon: 'alarm',
      },
      {
        id: 'brush_wash',
        phase,
        category: 'hygiene',
        title: { vi: 'Đánh răng & Rửa mặt', en: 'Brush Teeth & Wash Face' },
        subtitle: { vi: 'Vệ sinh cơ bản buổi sáng cho tỉnh người', en: 'Quick morning freshen up' },
        costVnd: 0,
        durationMin: 10,
        oncePerPhase: true,
        effectsSummary: { vi: '+28 Vệ sinh • +10 phút', en: '+28 Hygiene • +10m' },
        icon: 'brush',
      },
      {
        id: 'shower_dress',
        phase,
        category: 'hygiene',
        title: { vi: 'Tắm gội & Ủi đồ đi làm', en: 'Shower & Dress Sharp' },
        subtitle: { vi: 'Sạch sẽ thơm tho để đồng nghiệp quý mến', en: 'Clean outfit boosts team impression' },
        costVnd: 0,
        durationMin: 20,
        oncePerPhase: true,
        effectsSummary: { vi: '+36 Vệ sinh • +10 Tâm trạng • +20p', en: '+36 Hygiene • +10 Mood • +20m' },
        icon: 'shower',
      },
      {
        id: 'cook_noodles',
        phase,
        category: 'food',
        title: { vi: 'Úp mì trứng ăn tại nhà', en: 'Quick Noodles & Egg' },
        subtitle: { vi: 'Tiết kiệm tiền hơn ăn ngoài quán', en: 'Cheap homemade morning fuel' },
        costVnd: 15_000,
        durationMin: 15,
        oncePerPhase: true,
        exclusiveGroup: 'breakfast',
        effectsSummary: { vi: '-15k • +38 No bụng • +15p', en: '-15k • +38 Hunger • +15m' },
        icon: 'food',
      },
      {
        id: 'leave_home',
        phase,
        category: 'transition',
        title: { vi: 'Xách balo ra khỏi nhà →', en: 'Step Out to Street →' },
        subtitle: { vi: 'Ra ngã tư mua cà phê, ăn sáng hoặc đón xe đi làm', en: 'Head outside for coffee, food & commute' },
        costVnd: 0,
        durationMin: 5,
        oncePerPhase: false,
        effectsSummary: { vi: 'Chuyển sang Phố Sáng', en: 'Go to Morning Street' },
        icon: 'door',
      },
    ];
  }

  if (phase === 'commute_street') {
    return [
      {
        id: 'buy_banh_mi',
        phase,
        category: 'food',
        title: { vi: 'Bánh mì thịt chả vỉa hè', en: 'Street Bánh Mì' },
        subtitle: { vi: 'Nhanh gọn lẹ, chuẩn vị dân văn phòng', en: 'Fast, crunchy, classic fuel' },
        costVnd: 25_000,
        durationMin: 10,
        oncePerPhase: true,
        exclusiveGroup: 'breakfast',
        effectsSummary: { vi: '-25k • +42 No bụng • +10p', en: '-25k • +42 Hunger • +10m' },
        icon: 'food',
      },
      {
        id: 'buy_pho',
        phase,
        category: 'food',
        title: { vi: 'Ăn bát Phở Bò nóng hổi', en: 'Hot Beef Phở Bowl' },
        subtitle: { vi: 'Chắc bụng tới trưa nhưng hơi tốn thời gian', en: 'Very filling, takes 20 mins' },
        costVnd: 50_000,
        durationMin: 20,
        oncePerPhase: true,
        exclusiveGroup: 'breakfast',
        effectsSummary: { vi: '-50k • +64 No • +12 Tâm trạng • +20p', en: '-50k • +64 Hunger • +12 Mood • +20m' },
        icon: 'food',
      },
      {
        id: 'buy_street_coffee',
        phase,
        category: 'food',
        title: { vi: 'Cà phê sữa đá mang đi', en: 'Iced Milk Coffee To-Go' },
        subtitle: { vi: 'Giảm 35% tốc độ tụt Tỉnh táo suốt ca sáng', en: '-35% morning Energy drain buff' },
        costVnd: 20_000,
        durationMin: 5,
        oncePerPhase: true,
        exclusiveGroup: 'morning_coffee',
        effectsSummary: { vi: '-20k • +22 Tỉnh táo • Buff Sáng', en: '-20k • +22 Energy • AM Buff' },
        icon: 'coffee',
      },
      {
        id: 'buy_specialty_coffee',
        phase,
        category: 'food',
        title: { vi: 'Latte Cold Brew Highlands/Phúc Long', en: 'Specialty Cold Brew Latte' },
        subtitle: { vi: 'Cầm ly sang xịn bước vào thang máy công ty', en: 'Premium energy + mood boost' },
        costVnd: 55_000,
        durationMin: 10,
        oncePerPhase: true,
        exclusiveGroup: 'morning_coffee',
        effectsSummary: { vi: '-55k • +35 Tỉnh • +10 Tâm trạng • Buff Sáng', en: '-55k • +35 Energy • +10 Mood' },
        icon: 'coffee',
      },
      {
        id: 'commute_bus',
        phase,
        category: 'commute',
        title: { vi: 'Đi Xe Buýt (Rẻ nhất • 35p)', en: 'Take Public Bus (35m)' },
        subtitle: { vi: 'Chấm công lúc ' + formatClock(life.dayMinutes + 35) + ' (Chuẩn 08:30)', en: 'Arrive at ' + formatClock(life.dayMinutes + 35) },
        costVnd: 7_000,
        durationMin: 35,
        oncePerPhase: false,
        effectsSummary: { vi: '-7k • Chấm công vào làm', en: '-7k • Clock In' },
        icon: 'bus',
      },
      {
        id: 'commute_motorbike',
        phase,
        category: 'commute',
        title: { vi: 'Lái Xe Máy cá nhân (20p)', en: 'Ride Motorbike (20m)' },
        subtitle: { vi: 'Chủ động giờ giấc • Tới lúc ' + formatClock(life.dayMinutes + 20), en: 'Arrive at ' + formatClock(life.dayMinutes + 20) },
        costVnd: 10_000,
        durationMin: 20,
        oncePerPhase: false,
        effectsSummary: { vi: '-10k xăng • Chấm công vào làm', en: '-10k gas • Clock In' },
        icon: 'bike',
      },
      {
        id: 'commute_grab',
        phase,
        category: 'commute',
        title: { vi: 'Đặt Xe Công Nghệ hỏa tốc (12p)', en: 'Express Ride-Hailing (12m)' },
        subtitle: { vi: 'Cứu cánh chống đi trễ • Tới lúc ' + formatClock(life.dayMinutes + 12), en: 'Fastest arrival: ' + formatClock(life.dayMinutes + 12) },
        costVnd: 45_000,
        durationMin: 12,
        oncePerPhase: false,
        effectsSummary: { vi: '-45k • +5 Tâm trạng • Chấm công', en: '-45k • +5 Mood • Clock In' },
        icon: 'grab',
      },
    ];
  }

  if (phase === 'lunch_break') {
    return [
      {
        id: 'eat_lunchbox',
        phase,
        category: 'food',
        title: { vi: 'Ăn Hộp Cơm Tự Nấu (Mang theo)', en: 'Home-Cooked Lunchbox' },
        subtitle: {
          vi: life.broughtLunch
            ? 'Đã chuẩn bị tối qua — Ngon bổ rẻ 0 đồng!'
            : 'Chưa nấu tối qua (Hãy nấu tối nay cho mai!)',
          en: life.broughtLunch ? 'Prepped last night — Free & healthy!' : 'Not prepped last night',
        },
        costVnd: 0,
        durationMin: 20,
        oncePerPhase: true,
        exclusiveGroup: 'lunch',
        requiresBroughtLunch: true,
        effectsSummary: { vi: '0₫ • +58 No • +10 Tâm trạng', en: '0₫ • +58 Hunger • +10 Mood' },
        icon: 'lunchbox',
      },
      {
        id: 'eat_com_tam',
        phase,
        category: 'food',
        title: { vi: 'Cơm Tấm / Cơm Văn Phòng', en: 'Office Rice Plate' },
        subtitle: { vi: 'Suất cơm trưa quốc dân dưới sảnh tòa nhà', en: 'Solid cafeteria lunch' },
        costVnd: 35_000,
        durationMin: 25,
        oncePerPhase: true,
        exclusiveGroup: 'lunch',
        effectsSummary: { vi: '-35k • +52 No • +5 Tâm trạng', en: '-35k • +52 Hunger • +5 Mood' },
        icon: 'food',
      },
      {
        id: 'eat_team_hotpot',
        phase,
        category: 'food',
        title: { vi: 'Đi ăn Lẩu / Nướng cùng Team', en: 'Team Hotpot Lunch' },
        subtitle: { vi: 'Gắn kết đồng nghiệp cực mạnh nhưng tốn ví', en: 'Big team morale & mood boost' },
        costVnd: 110_000,
        durationMin: 45,
        oncePerPhase: true,
        exclusiveGroup: 'lunch',
        effectsSummary: { vi: '-110k • +72 No • +18 Tâm trạng • +14 Team', en: '-110k • +72 Hunger • +18 Mood • +14 Team' },
        icon: 'food',
      },
      {
        id: 'power_nap',
        phase,
        category: 'rest',
        title: { vi: 'Ngủ trưa 30 phút (Gối cổ)', en: '30m Power Nap' },
        subtitle: { vi: 'Tắt đèn phòng, hồi Tỉnh táo cực nhanh cho ca chiều', en: 'Recharge Energy for afternoon shift' },
        costVnd: 0,
        durationMin: 30,
        oncePerPhase: true,
        effectsSummary: { vi: '+34 Tỉnh táo • +10 Tâm trạng • +30p', en: '+34 Energy • +10 Mood • +30m' },
        icon: 'nap',
      },
      {
        id: 'boba_chat',
        phase,
        category: 'rest',
        title: { vi: 'Order Trà Sữa & Tám chuyện', en: 'Order Boba & Chat' },
        subtitle: { vi: 'Nghe drama công ty cùng chị Linh', en: 'De-stress & bond with team' },
        costVnd: 35_000,
        durationMin: 20,
        oncePerPhase: true,
        effectsSummary: { vi: '-35k • +18 Tâm trạng • +10 Team', en: '-35k • +18 Mood • +10 Team' },
        icon: 'boba',
      },
      {
        id: 'work_thru_lunch',
        phase,
        category: 'growth',
        title: { vi: 'Cày thêm việc xuyên trưa', en: 'Work Through Lunch' },
        subtitle: { vi: 'Đẩy KPI vượt tiến độ nhưng khá mệt', en: 'Boost KPI at energy cost' },
        costVnd: 0,
        durationMin: 25,
        oncePerPhase: true,
        effectsSummary: { vi: '+18 KPI • -16 Tỉnh • -12 Tâm trạng', en: '+18 KPI • -16 Energy • -12 Mood' },
        icon: 'work',
      },
      {
        id: 'start_afternoon',
        phase,
        category: 'transition',
        title: { vi: 'Vào Ca Chiều (13:30) →', en: 'Start Afternoon Shift (13:30) →' },
        subtitle: { vi: 'Quay lại bàn làm việc chiến tiếp đến 17:30', en: 'Back to 3D Office floor until 17:30' },
        costVnd: 0,
        durationMin: 0,
        oncePerPhase: false,
        effectsSummary: { vi: 'Chuyển sang Ca Chiều', en: 'Begin Afternoon Shift' },
        icon: 'door',
      },
    ];
  }

  // evening_home
  return [
    {
      id: 'dinner_cook',
      phase,
      category: 'food',
      title: { vi: 'Tự đi chợ nấu cơm tối', en: 'Cook Home Dinner' },
      subtitle: { vi: 'Tiết kiệm, ấm bụng sau ngày làm việc', en: 'Affordable & filling dinner' },
      costVnd: 30_000,
      durationMin: 35,
      oncePerPhase: true,
      exclusiveGroup: 'dinner',
      effectsSummary: { vi: '-30k • +58 No • +8 Tâm trạng', en: '-30k • +58 Hunger • +8 Mood' },
      icon: 'food',
    },
    {
      id: 'dinner_out',
      phase,
      category: 'food',
      title: { vi: 'Đặt app / Ăn quán ngoài phố', en: 'Order Delivery / Dine Out' },
      subtitle: { vi: 'Đỡ phải rửa bát, thư giãn đầu óc', en: 'No dishes, tasty recovery' },
      costVnd: 65_000,
      durationMin: 40,
      oncePerPhase: true,
      exclusiveGroup: 'dinner',
      effectsSummary: { vi: '-65k • +68 No • +14 Tâm trạng', en: '-65k • +68 Hunger • +14 Mood' },
      icon: 'food',
    },
    {
      id: 'prep_lunchbox',
      phase,
      category: 'food',
      title: { vi: 'Nấu sẵn Cơm Hộp trưa mai', en: 'Prep Tomorrow Lunchbox' },
      subtitle: { vi: 'Ngày mai đi làm ăn trưa miễn phí 0 đồng!', en: 'Unlocks free lunch tomorrow!' },
      costVnd: 25_000,
      durationMin: 30,
      oncePerPhase: true,
      effectsSummary: { vi: '-25k • Mở khóa Cơm hộp ngày mai', en: '-25k • Free Lunchbox tomorrow' },
      icon: 'lunchbox',
    },
    {
      id: 'evening_shower',
      phase,
      category: 'hygiene',
      title: { vi: 'Tắm nước nóng & Thay đồ ngủ', en: 'Hot Shower & Pajamas' },
      subtitle: { vi: 'Gột sạch bụi đường & áp lực văn phòng', en: 'Wash off the workday stress' },
      costVnd: 0,
      durationMin: 15,
      oncePerPhase: true,
      effectsSummary: { vi: '+36 Vệ sinh • +10 Tâm trạng', en: '+36 Hygiene • +10 Mood' },
      icon: 'shower',
    },
    {
      id: 'self_study',
      phase,
      category: 'growth',
      title: { vi: 'Học nâng trình chuyên môn (1h)', en: 'Upskill & Study (1h)' },
      subtitle: { vi: 'Cày thêm Career XP để sớm được thăng chức!', en: 'Gain +25 Career XP for faster promotion' },
      costVnd: 0,
      durationMin: 60,
      oncePerPhase: true,
      effectsSummary: { vi: '+25 Career XP • -12 Tỉnh táo', en: '+25 Career XP • -12 Energy' },
      icon: 'book',
    },
    {
      id: 'evening_relax',
      phase,
      category: 'rest',
      title: { vi: 'Cày phim / Chơi game thư giãn', en: 'Watch Shows & Chill' },
      subtitle: { vi: 'Giảm stress sâu nhưng coi chừng thức khuya!', en: '+24 Mood • Watch bedtime clock!' },
      costVnd: 0,
      durationMin: 50,
      oncePerPhase: true,
      effectsSummary: { vi: '+24 Tâm trạng • -6 Tỉnh táo • +50p', en: '+24 Mood • -6 Energy • +50m' },
      icon: 'tv',
    },
    {
      id: 'sleep_next_day',
      phase,
      category: 'transition',
      title: { vi: 'Lên giường Đi Ngủ → Ngày mới', en: 'Go to Sleep → Next Day' },
      subtitle: {
        vi:
          life.dayMinutes <= 1380
            ? 'Ngủ sớm trước 23:00 → Sáng mai Tỉnh táo 95%!'
            : 'Thức khuya rồi → Sáng mai sẽ hơi uể oải!',
        en:
          life.dayMinutes <= 1380
            ? 'Early sleep (<23:00) → Wake up at 95% Energy!'
            : 'Late bedtime → Groggy morning tomorrow!',
      },
      costVnd: 0,
      durationMin: 0,
      oncePerPhase: false,
      effectsSummary: { vi: 'Lưu tiến trình & Sang ngày tiếp theo', en: 'Save & Wake up at 06:30' },
      icon: 'sleep',
    },
  ];
}

function getDoneBucket(life: LifeState, phase: DayPhase): string[] {
  if (phase === 'morning_home') return life.morningDone;
  if (phase === 'commute_street') return life.commuteDone;
  if (phase === 'lunch_break') return life.lunchDone;
  if (phase === 'evening_home') return life.eveningDone;
  return [];
}

function withFeedback(
  life: LifeState,
  text: LocalizedText,
  tone: 'good' | 'warn' | 'bad'
): LifeState {
  lifeFeedbackSeq += 1;
  return {
    ...life,
    lastActionFeedback: { id: lifeFeedbackSeq, text, tone },
  };
}

export function completeWorkdayToEvening(
  prevSim: OfficeSimState,
  prevLife: LifeState,
  endMinutes: number
): { sim: OfficeSimState; life: LifeState } {
  const evaluation = evaluateShiftEnd(prevSim);
  let nextSim: OfficeSimState = {
    ...prevSim,
    lastEvaluation: evaluation,
    careerXp: prevSim.careerXp + evaluation.xpGained,
    wallet: prevSim.wallet + evaluation.netPayVnd + (prevLife.didOvertimeToday ? 200_000 : 0),
    warnings: evaluation.newWarnings,
    rankId: evaluation.newRankId,
    raiseNegotiatedThisDay: false,
  };

  if (evaluation.fired) {
    nextSim = {
      ...nextSim,
      status: 'game_over',
      gameOverEnding: 'kpi_low',
    };
    return {
      sim: nextSim,
      life: { ...prevLife, overtimePromptOpen: false },
    };
  }

  const nextLife: LifeState = withFeedback(
    {
      ...prevLife,
      phase: 'evening_home',
      dayMinutes: Math.max(1080, endMinutes), // >= 18:00
      overtimePromptOpen: false,
      activeAction: null,
      actor: {
        x: HOME_SPOTS.door.x,
        z: HOME_SPOTS.door.z - 0.5,
        rotY: Math.PI,
        walkCycle: 0,
        pose: 'stand',
      },
    },
    {
      vi: `Tan làm! Hạng ${evaluation.grade} • Nhận +${Math.round(
        evaluation.netPayVnd + (prevLife.didOvertimeToday ? 200_000 : 0)
      ).toLocaleString('vi-VN')}₫`,
      en: `Clocked out! Grade ${evaluation.grade} • +${Math.round(
        evaluation.netPayVnd + (prevLife.didOvertimeToday ? 200_000 : 0)
      ).toLocaleString('vi-VN')}₫`,
    },
    evaluation.grade === 'C' || evaluation.grade === 'F' ? 'warn' : 'good'
  );

  return { sim: nextSim, life: nextLife };
}

export function isActionBlockedByGroup(life: LifeState, action: LifeActionDef): boolean {
  if (!action.exclusiveGroup) return false;
  if (action.exclusiveGroup === 'breakfast') return life.ateBreakfast;
  if (action.exclusiveGroup === 'morning_coffee') return life.hasCoffeeBuff;
  if (action.exclusiveGroup === 'lunch') return life.ateLunch;
  if (action.exclusiveGroup === 'dinner') return life.ateDinner;
  return false;
}

export function performLifeAction(
  prevSim: OfficeSimState,
  prevLife: LifeState,
  actionId: string
): { sim: OfficeSimState; life: LifeState; dayAdvanced?: boolean } {
  const actions = getActionsForPhase(prevLife.phase, prevLife);
  const def = actions.find((a) => a.id === actionId);
  if (!def) return { sim: prevSim, life: prevLife };

  const done = getDoneBucket(prevLife, prevLife.phase);
  if (def.oncePerPhase && done.includes(def.id)) {
    return { sim: prevSim, life: prevLife };
  }

  if (isActionBlockedByGroup(prevLife, def)) {
    const groupMsgs: Record<NonNullable<LifeActionDef['exclusiveGroup']>, LocalizedText> = {
      breakfast: { vi: 'Bạn đã ăn sáng rồi, no căng bụng rồi!', en: 'You already had breakfast today!' },
      morning_coffee: { vi: 'Bạn đã mua cà phê sáng rồi!', en: 'You already grabbed morning coffee!' },
      lunch: { vi: 'Bạn đã ăn trưa rồi!', en: 'You already had lunch today!' },
      dinner: { vi: 'Bạn đã ăn tối rồi!', en: 'You already had dinner today!' },
    };
    return {
      sim: prevSim,
      life: withFeedback(prevLife, groupMsgs[def.exclusiveGroup!], 'warn'),
    };
  }

  if (def.requiresBroughtLunch && !prevLife.broughtLunch) {
    return {
      sim: prevSim,
      life: withFeedback(
        prevLife,
        { vi: 'Bạn chưa nấu cơm hộp tối qua!', en: 'You did not prep a lunchbox last night!' },
        'warn'
      ),
    };
  }

  if (def.costVnd > 0 && prevSim.wallet < def.costVnd) {
    return {
      sim: prevSim,
      life: withFeedback(
        prevLife,
        { vi: 'Ví không đủ tiền để chọn mục này!', en: 'Not enough money in wallet!' },
        'bad'
      ),
    };
  }

  let sim: OfficeSimState = {
    ...prevSim,
    wallet: prevSim.wallet - def.costVnd,
  };
  let life: LifeState = {
    ...prevLife,
    dayMinutes: prevLife.dayMinutes + def.durationMin,
    dailyExpensesVnd: prevLife.dailyExpensesVnd + def.costVnd,
  };

  if (def.oncePerPhase) {
    if (life.phase === 'morning_home') life.morningDone = [...life.morningDone, def.id];
    else if (life.phase === 'commute_street') life.commuteDone = [...life.commuteDone, def.id];
    else if (life.phase === 'lunch_break') life.lunchDone = [...life.lunchDone, def.id];
    else if (life.phase === 'evening_home') life.eveningDone = [...life.eveningDone, def.id];
  }

  let feedbackText: LocalizedText = def.effectsSummary;
  let feedbackTone: 'good' | 'warn' | 'bad' = 'good';
  let dayAdvanced = false;

  switch (def.id) {
    case 'wake_up':
      life.actor = {
        x: HOME_SPOTS.bed_side.x,
        z: HOME_SPOTS.bed_side.z,
        rotY: 0.4,
        walkCycle: 0,
        pose: 'stand',
      };
      break;
    case 'snooze_15m':
      sim.energy = clamp(sim.energy + 12, 0, 100);
      sim.stress = clamp(sim.stress - 5, 0, 100);
      break;
    case 'brush_wash':
      life.hygiene = clamp(life.hygiene + 28, 0, 100);
      break;
    case 'shower_dress':
      life.hygiene = clamp(life.hygiene + 36, 0, 100);
      sim.stress = clamp(sim.stress - 10, 0, 100);
      break;
    case 'cook_noodles':
      life.ateBreakfast = true;
      life.hunger = clamp(life.hunger + 38, 0, 100);
      sim.energy = clamp(sim.energy + 6, 0, 100);
      break;
    case 'leave_home':
      life.phase = 'commute_street';
      life.actor = {
        x: STREET_SPOTS.sidewalk_start.x,
        z: STREET_SPOTS.sidewalk_start.z,
        rotY: 0.1,
        walkCycle: 0,
        pose: 'stand',
      };
      feedbackText = {
        vi: 'Ra đường lúc ' + formatClock(life.dayMinutes) + ' — Nhớ kịp giờ 08:30!',
        en: 'Stepped out at ' + formatClock(life.dayMinutes) + ' — Aim for 08:30!',
      };
      break;

    case 'buy_banh_mi':
      life.ateBreakfast = true;
      life.hunger = clamp(life.hunger + 42, 0, 100);
      sim.energy = clamp(sim.energy + 8, 0, 100);
      break;
    case 'buy_pho':
      life.ateBreakfast = true;
      life.hunger = clamp(life.hunger + 64, 0, 100);
      sim.energy = clamp(sim.energy + 12, 0, 100);
      sim.stress = clamp(sim.stress - 12, 0, 100);
      break;
    case 'buy_street_coffee':
      life.hasCoffeeBuff = true;
      sim.energy = clamp(sim.energy + 22, 0, 100);
      break;
    case 'buy_specialty_coffee':
      life.hasCoffeeBuff = true;
      sim.energy = clamp(sim.energy + 35, 0, 100);
      sim.stress = clamp(sim.stress - 10, 0, 100);
      break;

    case 'commute_bus':
    case 'commute_motorbike':
    case 'commute_grab': {
      if (def.id === 'commute_grab') {
        sim.stress = clamp(sim.stress - 5, 0, 100);
      }
      life.phase = 'work_morning';
      sim.viewMode = 'roam';
      sim.status = 'playing';

      const late = Math.round(Math.max(0, life.dayMinutes - 510)); // 08:30 = 510
      life.lateMinutes = late;
      if (late === 0) {
        sim.kpiCurrent += 6;
        sim.stress = clamp(sim.stress - 5, 0, 100);
        feedbackText = {
          vi: `Chấm công đúng giờ (${formatClock(life.dayMinutes)})! +6 KPI`,
          en: `Clocked in on time (${formatClock(life.dayMinutes)})! +6 KPI`,
        };
      } else if (late <= 10) {
        sim.bossSuspicion = clamp(sim.bossSuspicion + 6, 0, 100);
        feedbackText = {
          vi: `Đi trễ ${late} phút! (+6 Nghi ngờ)`,
          en: `${late}m late! (+6 Suspicion)`,
        };
        feedbackTone = 'warn';
      } else {
        const fine = Math.min(sim.wallet, 50_000);
        sim.wallet -= fine;
        life.dailyExpensesVnd += fine;
        sim.bossSuspicion = clamp(sim.bossSuspicion + 14, 0, 100);
        feedbackText = {
          vi: `Trễ ${late}p! Bị HR phạt -50k & +14 Nghi ngờ`,
          en: `${late}m late! HR fine -50k & +14 Suspicion`,
        };
        feedbackTone = 'bad';
      }

      if (life.hygiene < 40) {
        sim.teamMorale = clamp(sim.teamMorale - 8, 0, 100);
        sim.bossSuspicion = clamp(sim.bossSuspicion + 6, 0, 100);
      }
      break;
    }

    case 'eat_lunchbox':
      life.ateLunch = true;
      life.broughtLunch = false;
      life.hunger = clamp(life.hunger + 58, 0, 100);
      sim.stress = clamp(sim.stress - 10, 0, 100);
      sim.energy = clamp(sim.energy + 10, 0, 100);
      break;
    case 'eat_com_tam':
      life.ateLunch = true;
      life.hunger = clamp(life.hunger + 52, 0, 100);
      sim.stress = clamp(sim.stress - 5, 0, 100);
      sim.energy = clamp(sim.energy + 8, 0, 100);
      break;
    case 'eat_team_hotpot':
      life.ateLunch = true;
      life.hunger = clamp(life.hunger + 72, 0, 100);
      sim.stress = clamp(sim.stress - 18, 0, 100);
      sim.teamMorale = clamp(sim.teamMorale + 14, 0, 100);
      sim.energy = clamp(sim.energy + 12, 0, 100);
      break;
    case 'power_nap':
      sim.energy = clamp(sim.energy + 34, 0, 100);
      sim.stress = clamp(sim.stress - 10, 0, 100);
      break;
    case 'boba_chat':
      sim.stress = clamp(sim.stress - 18, 0, 100);
      sim.teamMorale = clamp(sim.teamMorale + 10, 0, 100);
      break;
    case 'work_thru_lunch':
      sim.kpiCurrent += 18;
      sim.tasksCompleted += 1;
      sim.energy = clamp(sim.energy - 16, 0, 100);
      sim.stress = clamp(sim.stress + 12, 0, 100);
      feedbackTone = 'warn';
      break;
    case 'start_afternoon':
      life.phase = 'work_afternoon';
      life.dayMinutes = Math.max(810, life.dayMinutes); // 13:30
      sim.viewMode = 'roam';
      feedbackText = {
        vi: 'Vào Ca Chiều (13:30 → 17:30)! Chiến tiếp đạt KPI!',
        en: 'Afternoon Shift (13:30 → 17:30) started!',
      };
      break;

    case 'dinner_cook':
      life.ateDinner = true;
      life.hunger = clamp(life.hunger + 58, 0, 100);
      sim.stress = clamp(sim.stress - 8, 0, 100);
      break;
    case 'dinner_out':
      life.ateDinner = true;
      life.hunger = clamp(life.hunger + 68, 0, 100);
      sim.stress = clamp(sim.stress - 14, 0, 100);
      break;
    case 'prep_lunchbox':
      life.broughtLunch = true;
      break;
    case 'evening_shower':
      life.hygiene = clamp(life.hygiene + 36, 0, 100);
      sim.stress = clamp(sim.stress - 10, 0, 100);
      break;
    case 'self_study':
      sim.careerXp += 25;
      sim.energy = clamp(sim.energy - 12, 0, 100);
      sim.stress = clamp(sim.stress + 6, 0, 100);
      break;
    case 'evening_relax':
      sim.stress = clamp(sim.stress - 24, 0, 100);
      sim.energy = clamp(sim.energy - 6, 0, 100);
      break;

    case 'sleep_next_day': {
      const nextEnergy =
        life.dayMinutes <= 1380 ? 95 : life.dayMinutes <= 1425 ? 78 : 62;
      const nextDay = sim.day + 1;
      const baseCarry = toSaved3DProgress(sim, nextDay);
      sim = {
        ...createShiftState(nextDay, {
          ...baseCarry,
          stress: clamp(sim.stress - 30, 8, 55),
        }),
        energy: nextEnergy,
        viewMode: 'roam',
      };
      life = {
        ...createInitialLifeState(life.profession, {
          broughtLunch: life.broughtLunch,
          hunger: clamp(life.hunger - 22, 32, 75),
          hygiene: clamp(life.hygiene - 15, 35, 90),
        }),
      };
      dayAdvanced = true;
      feedbackText = {
        vi: `Chào buổi sáng Ngày ${nextDay} (06:30)! Tỉnh táo ${nextEnergy}%`,
        en: `Good morning Day ${nextDay} (06:30)! Energy ${nextEnergy}%`,
      };
      break;
    }
  }

  return {
    sim,
    life: withFeedback(life, feedbackText, feedbackTone),
    dayAdvanced,
  };
}

export function getActionTargetSpot(actionId: string): {
  x: number;
  z: number;
  facingRotY: number;
  effectColor: number;
  durationSec: number;
  performPose: ActorPose;
  instantTeleport?: boolean;
} {
  switch (actionId) {
    case 'wake_up':
      return { ...HOME_SPOTS.bed_side, facingRotY: 0, effectColor: 0xfbbf24, durationSec: 0.9, performPose: 'interact' };
    case 'snooze_15m':
      return { ...HOME_SPOTS.bed_sleep, facingRotY: 0, effectColor: 0x818cf8, durationSec: 1.5, performPose: 'sleep' };
    case 'brush_wash':
      return { ...HOME_SPOTS.mirror, facingRotY: -Math.PI / 2, effectColor: 0x38bdf8, durationSec: 1.9, performPose: 'interact' };
    case 'shower_dress':
    case 'evening_shower':
      return { ...HOME_SPOTS.mirror, facingRotY: -Math.PI / 2, effectColor: 0x38bdf8, durationSec: 2.1, performPose: 'interact' };
    case 'cook_noodles':
    case 'dinner_cook':
    case 'prep_lunchbox':
      return { ...HOME_SPOTS.kitchen, facingRotY: Math.PI / 2, effectColor: 0xf97316, durationSec: 2.1, performPose: 'interact' };
    case 'dinner_out':
      return { ...HOME_SPOTS.kitchen, facingRotY: Math.PI / 2, effectColor: 0xf97316, durationSec: 1.8, performPose: 'interact' };
    case 'self_study':
    case 'evening_relax':
      return { ...HOME_SPOTS.desk, facingRotY: Math.PI, effectColor: 0x34d399, durationSec: 2.0, performPose: 'interact' };
    case 'leave_home':
      return { ...HOME_SPOTS.door, facingRotY: 0, effectColor: 0x22d3ee, durationSec: 0.75, performPose: 'interact' };
    case 'sleep_next_day':
      return { ...HOME_SPOTS.bed_sleep, facingRotY: 0, effectColor: 0x6366f1, durationSec: 1.6, performPose: 'sleep' };
    case 'buy_banh_mi':
    case 'buy_pho':
      return { ...STREET_SPOTS.food_cart, facingRotY: Math.PI, effectColor: 0xf97316, durationSec: 2.0, performPose: 'interact' };
    case 'buy_street_coffee':
    case 'buy_specialty_coffee':
      return { ...STREET_SPOTS.coffee_kiosk, facingRotY: Math.PI, effectColor: 0xf59e0b, durationSec: 1.85, performPose: 'interact' };
    case 'commute_motorbike':
      return { ...STREET_SPOTS.scooter, facingRotY: Math.PI / 2, effectColor: 0x10b981, durationSec: 1.35, performPose: 'interact' };
    case 'commute_bus':
    case 'commute_grab':
      return { ...STREET_SPOTS.scooter, facingRotY: 0, effectColor: 0x10b981, durationSec: 1.25, performPose: 'interact' };
    case 'eat_lunchbox':
    case 'eat_com_tam':
      return { x: -7.8, z: -4.4, facingRotY: Math.PI, effectColor: 0xf97316, durationSec: 2.0, performPose: 'interact' };
    case 'eat_team_hotpot':
      return { x: 6.0, z: -4.4, facingRotY: Math.PI / 2, effectColor: 0xf97316, durationSec: 2.2, performPose: 'interact' };
    case 'power_nap':
    case 'boba_chat':
      return { x: -8.0, z: 5.2, facingRotY: 0, effectColor: 0xa78bfa, durationSec: 2.0, performPose: 'interact' };
    case 'work_thru_lunch':
      return { x: -5.5, z: 3.2, facingRotY: Math.PI, effectColor: 0x38bdf8, durationSec: 2.0, performPose: 'interact' };
    default:
      return { x: 0, z: 0, facingRotY: 0, effectColor: 0x34d399, durationSec: 1.1, performPose: 'interact', instantTeleport: true };
  }
}

export function startLifeAction(
  prevSim: OfficeSimState,
  prevLife: LifeState,
  actionId: string
): { sim: OfficeSimState; life: LifeState } {
  if (prevLife.activeAction) {
    return { sim: prevSim, life: prevLife };
  }
  const actions = getActionsForPhase(prevLife.phase, prevLife);
  const def = actions.find((a) => a.id === actionId);
  if (!def) return { sim: prevSim, life: prevLife };

  const done = getDoneBucket(prevLife, prevLife.phase);
  if (def.oncePerPhase && done.includes(def.id)) {
    return { sim: prevSim, life: prevLife };
  }
  if (isActionBlockedByGroup(prevLife, def)) {
    const groupMsgs: Record<NonNullable<LifeActionDef['exclusiveGroup']>, LocalizedText> = {
      breakfast: { vi: 'Bạn đã ăn sáng rồi!', en: 'Already had breakfast!' },
      morning_coffee: { vi: 'Bạn đã mua cà phê rồi!', en: 'Already had coffee!' },
      lunch: { vi: 'Bạn đã ăn trưa rồi!', en: 'Already had lunch!' },
      dinner: { vi: 'Bạn đã ăn tối rồi!', en: 'Already had dinner!' },
    };
    return { sim: prevSim, life: withFeedback(prevLife, groupMsgs[def.exclusiveGroup!], 'warn') };
  }
  if (def.requiresBroughtLunch && !prevLife.broughtLunch) {
    return {
      sim: prevSim,
      life: withFeedback(prevLife, { vi: 'Chưa nấu cơm hộp tối qua!', en: 'No lunchbox prepped!' }, 'warn'),
    };
  }
  if (def.costVnd > 0 && prevSim.wallet < def.costVnd) {
    return {
      sim: prevSim,
      life: withFeedback(prevLife, { vi: 'Ví không đủ tiền!', en: 'Insufficient funds!' }, 'bad'),
    };
  }

  const spot = getActionTargetSpot(def.id);
  let actor = { ...prevLife.actor };
  // Stand up beside bed before walking to any morning room station
  if (actor.pose === 'sleep' && def.id !== 'snooze_15m') {
    actor = { ...actor, x: HOME_SPOTS.bed_side.x, z: HOME_SPOTS.bed_side.z, pose: 'walk' };
  }

  const dist = Math.hypot(spot.x - actor.x, spot.z - actor.z);
  const stage: ActiveLifeAction['stage'] =
    spot.instantTeleport || dist <= 0.2 ? 'performing' : 'walking';
  if (stage === 'walking') {
    actor.pose = 'walk';
  } else {
    actor.pose = spot.performPose;
    actor.rotY = spot.facingRotY;
  }

  const activeAction: ActiveLifeAction = {
    actionId: def.id,
    label: def.title,
    targetX: spot.x,
    targetZ: spot.z,
    stage,
    elapsedSec: 0,
    durationSec: spot.durationSec,
    totalGameMin: def.durationMin,
    appliedGameMin: 0,
    effectColor: spot.effectColor,
  };

  return {
    sim: prevSim,
    life: { ...prevLife, actor, activeAction },
  };
}

export function stepLifeRealtime(
  prevSim: OfficeSimState,
  prevLife: LifeState,
  rawDt: number
): {
  sim: OfficeSimState;
  life: LifeState;
  completedActionId?: string;
  dayAdvanced?: boolean;
  effectColor?: number;
} {
  if (
    prevLife.phase === 'work_morning' ||
    prevLife.phase === 'work_afternoon' ||
    prevLife.overtimePromptOpen ||
    prevSim.status !== 'playing'
  ) {
    return { sim: prevSim, life: prevLife };
  }

  const dt = Math.min(0.1, Math.max(0, rawDt));
  if (dt === 0) return { sim: prevSim, life: prevLife };

  const scale = prevLife.timeScale;
  let sim = { ...prevSim };
  let life: LifeState = {
    ...prevLife,
    actor: { ...prevLife.actor },
    activeAction: prevLife.activeAction ? { ...prevLife.activeAction } : null,
  };

  if (!life.activeAction) {
    // Live ambient clock continuously ticks from 06:30 onward
    life.dayMinutes += dt * 1.8 * scale;
    life.hunger = clamp(life.hunger - 0.08 * dt * scale, 0, 100);

    // Auto-start afternoon at 13:30 if player lingered during lunch
    if (life.phase === 'lunch_break' && life.dayMinutes >= 810) {
      const done = performLifeAction(sim, life, 'start_afternoon');
      return { sim: done.sim, life: done.life, completedActionId: 'start_afternoon' };
    }
    // Past 00:30 AM -> pass out asleep into Day + 1
    if (life.phase === 'evening_home' && life.dayMinutes >= 1470) {
      const slept = performLifeAction(sim, life, 'sleep_next_day');
      return {
        sim: slept.sim,
        life: slept.life,
        completedActionId: 'sleep_next_day',
        dayAdvanced: slept.dayAdvanced,
        effectColor: 0x6366f1,
      };
    }

    return { sim, life };
  }

  const act = life.activeAction;
  if (act.stage === 'walking') {
    const dx = act.targetX - life.actor.x;
    const dz = act.targetZ - life.actor.z;
    const dist = Math.hypot(dx, dz);
    const speed = 4.4 * scale;

    if (dist <= 0.16) {
      life.actor.x = act.targetX;
      life.actor.z = act.targetZ;
      act.stage = 'performing';
      const targetSpot = getActionTargetSpot(act.actionId);
      life.actor.pose = targetSpot.performPose;
      life.actor.rotY = targetSpot.facingRotY;
    } else {
      const step = Math.min(dist, speed * dt);
      life.actor.x += (dx / dist) * step;
      life.actor.z += (dz / dist) * step;
      life.actor.rotY = Math.atan2(dx, dz);
      life.actor.walkCycle += dt * speed * 2.4;
      life.actor.pose = 'walk';
    }
    life.dayMinutes += dt * 0.6 * scale;
    if (life.phase === 'lunch_break') {
      sim = {
        ...sim,
        player: {
          ...sim.player,
          x: life.actor.x,
          z: life.actor.z,
          rotY: life.actor.rotY,
          targetPos: null,
        },
      };
    }
    return { sim, life };
  }

  // Performing animation + smooth proportional game clock progression
  const prevElapsed = act.elapsedSec;
  act.elapsedSec = Math.min(act.durationSec, act.elapsedSec + dt * scale);
  const deltaRatio = (act.elapsedSec - prevElapsed) / Math.max(0.1, act.durationSec);
  const deltaMin = act.totalGameMin * deltaRatio;
  act.appliedGameMin += deltaMin;
  life.dayMinutes += deltaMin;

  if (act.elapsedSec >= act.durationSec) {
    const wasLunch = prevLife.phase === 'lunch_break';
    // Rewind appliedGameMin so performLifeAction lands on the exact target clock time
    const rewoundLife: LifeState = {
      ...life,
      dayMinutes: life.dayMinutes - act.appliedGameMin,
      activeAction: null,
    };
    const finished = performLifeAction(sim, rewoundLife, act.actionId);
    const nextLife = { ...finished.life, activeAction: null };
    if (
      act.actionId !== 'sleep_next_day' &&
      act.actionId !== 'snooze_15m' &&
      nextLife.phase !== 'commute_street'
    ) {
      nextLife.actor = { ...nextLife.actor, pose: 'stand' };
    }
    const syncedSim = wasLunch
      ? {
          ...finished.sim,
          player: {
            ...finished.sim.player,
            x: nextLife.actor.x,
            z: nextLife.actor.z,
            rotY: nextLife.actor.rotY,
            targetPos: null,
          },
        }
      : finished.sim;
    return {
      sim: syncedSim,
      life: nextLife,
      completedActionId: act.actionId,
      dayAdvanced: finished.dayAdvanced,
      effectColor: act.effectColor,
    };
  }

  if (life.phase === 'lunch_break') {
    sim = {
      ...sim,
      player: {
        ...sim.player,
        x: life.actor.x,
        z: life.actor.z,
        rotY: life.actor.rotY,
        targetPos: null,
      },
    };
  }

  return { sim, life };
}

export function applyWorkPhaseTick(
  prevSim: OfficeSimState,
  prevLife: LifeState,
  dt: number
): {
  sim: OfficeSimState;
  life: LifeState;
  transition?: 'lunch' | 'overtime_prompt' | 'overtime_done';
} {
  if (prevLife.phase !== 'work_morning' && prevLife.phase !== 'work_afternoon') {
    return { sim: prevSim, life: prevLife };
  }
  if (prevLife.overtimePromptOpen) {
    return { sim: prevSim, life: prevLife };
  }

  // Morning (08:30->12:00 = 210m @ 3.5m/s = 60s), Afternoon (13:30->17:30 = 240m @ 3.8m/s = 63s)
  const minutesPerSec = prevLife.phase === 'work_morning' ? 3.5 : 3.8;
  const nextMinutes = prevLife.dayMinutes + minutesPerSec * dt;

  let hunger = clamp(prevLife.hunger - 0.36 * dt, 0, 100);
  const hygiene = clamp(prevLife.hygiene - 0.16 * dt, 0, 100);

  let energy = prevSim.energy;
  let stress = prevSim.stress;

  // Coffee buff restores a touch of energy drain in the morning
  if (prevLife.phase === 'work_morning' && prevLife.hasCoffeeBuff) {
    energy = clamp(energy + 0.25 * dt, 0, 100);
  }
  // Starving penalty
  if (hunger < 18) {
    energy = clamp(energy - 1.4 * dt, 0, 100);
    stress = clamp(stress + 1.2 * dt, 0, 100);
  }

  const nextLife: LifeState = {
    ...prevLife,
    dayMinutes: nextMinutes,
    hunger,
    hygiene,
  };

  // Keep simulation shiftSeconds safely below shiftDuration so stepSimulation doesn't prematurely end the day
  const safeShiftSeconds = Math.min(
    prevSim.shiftDuration - 5,
    prevLife.phase === 'work_morning'
      ? ((nextMinutes - 510) / 210) * 50
      : 50 + ((nextMinutes - 810) / 240) * 50
  );

  const nextSim: OfficeSimState = {
    ...prevSim,
    energy,
    stress,
    shiftSeconds: Math.max(0, safeShiftSeconds),
  };

  if (prevLife.phase === 'work_morning' && nextMinutes >= 720) {
    return {
      sim: nextSim,
      life: withFeedback(
        {
          ...nextLife,
          phase: 'lunch_break',
          dayMinutes: 720,
          actor: {
            x: nextSim.player.x,
            z: nextSim.player.z,
            rotY: nextSim.player.rotY,
            walkCycle: 0,
            pose: 'stand',
          },
        },
        { vi: '12:00 Rồi! Tới giờ nghỉ trưa & ăn cơm!', en: '12:00 PM! Lunch break time!' },
        'good'
      ),
      transition: 'lunch',
    };
  }

  if (prevLife.phase === 'work_afternoon' && !prevLife.didOvertimeToday && nextMinutes >= 1050) {
    return {
      sim: nextSim,
      life: { ...nextLife, dayMinutes: 1050, overtimePromptOpen: true },
      transition: 'overtime_prompt',
    };
  }

  if (prevLife.phase === 'work_afternoon' && prevLife.didOvertimeToday && nextMinutes >= 1140) {
    return {
      sim: nextSim,
      life: { ...nextLife, dayMinutes: 1140 },
      transition: 'overtime_done',
    };
  }

  return { sim: nextSim, life: nextLife };
}

export function getEndOfDayMilestones(sim: OfficeSimState) {
  return evaluateMilestoneEndings(sim);
}
