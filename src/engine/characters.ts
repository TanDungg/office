import { CharacterId, LocalizedText } from './types';

export interface CharacterProfile {
  id: CharacterId;
  name: LocalizedText;
  role: LocalizedText;
  portraitSrc: string;
  trait: LocalizedText;
  catchphrase: LocalizedText;
  bio: LocalizedText;
  tip: LocalizedText;
  accentBg: string;
  accentRing: string;
  badgeText: string;
  gradientClass: string;
}

export const CHARACTERS: Record<CharacterId, CharacterProfile> = {
  boss_minh: {
    id: 'boss_minh',
    name: { vi: 'Sếp Minh', en: 'Boss Minh' },
    role: { vi: 'CEO / Founder', en: 'CEO / Founder' },
    portraitSrc: './characters/boss_minh.jpg',
    trait: {
      vi: 'Tầm nhìn lớn • Mê họp đột xuất',
      en: 'Big Vision • Surprise Meetings',
    },
    catchphrase: {
      vi: '“Không OT đâu, nhưng anh ghi nhận tinh thần chiến binh!”',
      en: '“No OT budget, yet I truly value your warrior grit!”',
    },
    bio: {
      vi: 'Sáng lập startup từ một quán cà phê với 2 slide PowerPoint và niềm tin mãnh liệt vào AI. Luôn nảy ra ý tưởng mới lúc 17:45 chiều thứ Sáu.',
      en: 'Founded the startup in a café with two slides and fierce faith in AI buzzwords. Always gets brilliant ideas at 5:45 PM on Fridays.',
    },
    tip: {
      vi: 'Quá chiều sếp sẽ biến bạn thành trợ lý 24/7 (Sếp = 100). Quá cứng rắn dễ lọt danh sách cắt giảm.',
      en: 'Agree too often and you become a 24/7 shadow (Boss = 100). Push back carelessly and risk layoff.',
    },
    accentBg: 'bg-amber-500/15',
    accentRing: 'ring-amber-400/40',
    badgeText: 'text-amber-300',
    gradientClass: 'from-amber-500/30 via-slate-900/70 to-slate-950',
  },
  hr_lan: {
    id: 'hr_lan',
    name: { vi: 'Chị Lan HR', en: 'Lan (HR)' },
    role: { vi: 'Nhân sự & Văn hóa', en: 'People & Culture' },
    portraitSrc: './characters/hr_lan.jpg',
    trait: {
      vi: 'Nụ cười thân thiện • Nắm mọi hồ sơ',
      en: 'Warm Smile • Holds Every File',
    },
    catchphrase: {
      vi: '“Công ty mình là một gia đình, em yên tâm khảo sát ẩn danh nhé!”',
      en: '“We are a family here—this SSO survey is 100% anonymous!”',
    },
    bio: {
      vi: 'Người tổ chức sinh nhật, thu quỹ ăn vặt và cũng là người gửi lịch họp "trao đổi 15 phút" vào cuối chiều thứ Sáu.',
      en: 'Organizes birthday cakes, collects snack pools, and sends those dreaded "15-minute quick sync" invites at 5 PM.',
    },
    tip: {
      vi: 'Cân bằng giữa văn hóa công ty và ranh giới cá nhân. Đừng để Team chạm 100 vì ăn chơi quá đà.',
      en: 'Balance culture events with real work—letting Team hit 100 gets you a stern HR tea chat.',
    },
    accentBg: 'bg-rose-500/15',
    accentRing: 'ring-rose-400/40',
    badgeText: 'text-rose-300',
    gradientClass: 'from-rose-500/30 via-slate-900/70 to-slate-950',
  },
  lead_tuan: {
    id: 'lead_tuan',
    name: { vi: 'Anh Tuấn Lead', en: 'Tuan (Tech Lead)' },
    role: { vi: 'Trưởng nhóm Kỹ thuật', en: 'Engineering Lead' },
    portraitSrc: './characters/lead_tuan.jpg',
    trait: {
      vi: 'Ít nói • Dị ứng họp dài & ồn ào',
      en: 'Low-key • Allergic to Long Calls',
    },
    catchphrase: {
      vi: '“Cái này sửa 5 phút là xong... nhưng mà nợ kỹ thuật tính sau.”',
      en: '“Quick 5-minute fix... we will deal with tech debt next quarter.”',
    },
    bio: {
      vi: 'Sống bằng cà phê đen và tai nghe chống ồn. Giỏi chuyên môn nhưng thỉnh thoảng hơi thực dụng với biểu đồ tiến độ.',
      en: 'Runs on black coffee and noise-cancelling headphones. Deeply skilled, though occasionally pragmatic about sprint charts.',
    },
    tip: {
      vi: 'Giữ KPI ổn định khi làm việc cùng anh Tuấn, nhưng nhớ bảo vệ sức khỏe tinh thần khi có sự cố.',
      en: 'Keep KPI healthy around Tuan, and watch your Sanity whenever a hotfix strikes.',
    },
    accentBg: 'bg-cyan-500/15',
    accentRing: 'ring-cyan-400/40',
    badgeText: 'text-cyan-300',
    gradientClass: 'from-cyan-500/30 via-slate-900/70 to-slate-950',
  },
  peer_linh: {
    id: 'peer_linh',
    name: { vi: 'Linh Đồng Nghiệp', en: 'Linh (Teammate)' },
    role: { vi: 'Product & Trà sữa', en: 'Product & Boba Club' },
    portraitSrc: './characters/peer_linh.jpg',
    trait: {
      vi: 'Trùm tin hành lang • Tín đồ trà sữa',
      en: 'Gossip Radar • Boba Captain',
    },
    catchphrase: {
      vi: '“Ê nghe đồn gì chưa? Chiều đặt trà sữa full topping không?”',
      en: '“Did you hear the rumor? Ordering boba with extra pearls?”',
    },
    bio: {
      vi: 'Cầu nối thông tin nhanh nhất tầng văn phòng. Biết tin sáp nhập, tăng lương và giảm giá Shopee trước cả thông báo chính thức.',
      en: 'The fastest information network on the floor. Knows merger rumors and flash sales hours before official emails.',
    },
    tip: {
      vi: 'Linh giúp hồi Tinh thần và tăng gắn kết Team, nhưng hóng drama quá mức sẽ hụt KPI.',
      en: 'Linh rescues your Sanity and Team score, though too much gossip slows your KPI.',
    },
    accentBg: 'bg-violet-500/15',
    accentRing: 'ring-violet-400/40',
    badgeText: 'text-violet-300',
    gradientClass: 'from-violet-500/30 via-slate-900/70 to-slate-950',
  },
  intern_nam: {
    id: 'intern_nam',
    name: { vi: 'Bé Nam Intern', en: 'Nam (Intern)' },
    role: { vi: 'Thực tập sinh Gen Z', en: 'Gen Z Intern' },
    portraitSrc: './characters/intern_nam.jpg',
    trait: {
      vi: 'Nhiệt tình • Hay tạo sự cố bất ngờ',
      en: 'Eager • Chaos Magnet',
    },
    catchphrase: {
      vi: '“Anh/chị ơi, hình như em vừa bấm nhầm nút xóa trên hệ thống...”',
      en: '“Hey... I think I just clicked delete on staging by accident...”',
    },
    bio: {
      vi: 'Mới bước chân vào nghề với balo đầy nhiệt huyết, dùng AI viết báo cáo dài 12 trang và thỉnh thoảng quên tắt mic khi họp tổng.',
      en: 'Fresh out of college with boundless enthusiasm, 12-page AI reports, and an unmuted mic during All-Hands.',
    },
    tip: {
      vi: 'Bao che cho Nam giúp tăng tình đồng đội, nhưng có thể khiến bạn mất ngủ sửa hậu quả.',
      en: 'Covering for Nam earns fierce loyalty, at the cost of your afternoon Sanity.',
    },
    accentBg: 'bg-emerald-500/15',
    accentRing: 'ring-emerald-400/40',
    badgeText: 'text-emerald-300',
    gradientClass: 'from-emerald-500/30 via-slate-900/70 to-slate-950',
  },
  client_bao: {
    id: 'client_bao',
    name: { vi: 'Anh Bảo Khách Hàng', en: 'Bao (VIP Client)' },
    role: { vi: 'Đối tác chiến lược', en: 'Key Account Client' },
    portraitSrc: './characters/client_bao.jpg',
    trait: {
      vi: 'Chốt đơn nhanh • Đổi ý lúc 16:55',
      en: 'VIP Spender • 4:55 PM Requests',
    },
    catchphrase: {
      vi: '“Mấy cái này nhỏ xíu mà, team em làm tặng anh luôn nhé!”',
      en: '“These five features are tiny—throw them in free for me, yeah?”',
    },
    bio: {
      vi: 'Khách hàng mang lại 40% doanh thu cho startup nên lời nói có trọng lượng ngang sếp tổng. Thích gọi video không báo trước.',
      en: 'Accounts for 40% of startup revenue, so his whims carry CEO authority. Loves unscheduled video calls.',
    },
    tip: {
      vi: 'Chiều khách quá sẽ làm đồng nghiệp kiệt sức. Hãy biết khi nào cần từ chối khéo.',
      en: 'Saying yes to every freebie drains Team and Sanity—know when to push back politely.',
    },
    accentBg: 'bg-orange-500/15',
    accentRing: 'ring-orange-400/40',
    badgeText: 'text-orange-300',
    gradientClass: 'from-orange-500/30 via-slate-900/70 to-slate-950',
  },
  finance_mai: {
    id: 'finance_mai',
    name: { vi: 'Chị Mai Kế Toán', en: 'Mai (Finance)' },
    role: { vi: 'Kiểm soát chi phí', en: 'Finance & Payroll' },
    portraitSrc: './characters/finance_mai.jpg',
    trait: {
      vi: 'Soi từng hóa đơn • Kín tiếng đáng gờm',
      en: 'Receipt Hawk • Quiet Powerhouse',
    },
    catchphrase: {
      vi: '“Không có hóa đơn đỏ thì chị không duyệt hoàn ứng được đâu em.”',
      en: '“No official tax receipt, no reimbursement—company policy.”',
    },
    bio: {
      vi: 'Người giữ két sắt công ty và nắm toàn bộ bảng lương. Ít khi to tiếng nhưng chỉ một cái đánh dấu đỏ của chị có thể làm bạn mất thưởng.',
      en: 'Guardian of the company vault and payroll sheets. Quietly wields a red highlighter that decides your expense approvals.',
    },
    tip: {
      vi: 'Tuân thủ quy trình giúp ghi điểm với quản lý, nhưng đôi lúc bạn sẽ phải tốn công đối soát.',
      en: 'Playing by Finance rules wins trust, though chasing receipts taxes your Sanity.',
    },
    accentBg: 'bg-teal-500/15',
    accentRing: 'ring-teal-400/40',
    badgeText: 'text-teal-300',
    gradientClass: 'from-teal-500/30 via-slate-900/70 to-slate-950',
  },
  guard_hung: {
    id: 'guard_hung',
    name: { vi: 'Chú Hùng Bảo Vệ', en: 'Uncle Hung (Security)' },
    role: { vi: 'Trùm cuối tầng hầm', en: 'Basement Gatekeeper' },
    portraitSrc: './characters/guard_hung.jpg',
    trait: {
      vi: 'Hiền hậu • Nắm mọi góc đỗ xe VIP',
      en: 'Kind-hearted • Knows Every Shortcut',
    },
    catchphrase: {
      vi: '“Đi làm sớm thế cháu? Làm ly cà phê sữa cho tỉnh rồi lên!”',
      en: '“Early shift again, kid? Grab an iced coffee before heading up!”',
    },
    bio: {
      vi: 'Người đầu tiên bạn gặp mỗi sáng và người cuối cùng khóa cửa khi bạn OT. Một ly cà phê cho chú có giá trị hơn ngàn lời xin phép.',
      en: 'First face you greet in the morning and last to lock up after crunch nights. One iced coffee buys VIP parking.',
    },
    tip: {
      vi: 'Quý trọng chú Hùng luôn đem lại cơ hội hồi phục Tinh thần và giữ hòa khí văn phòng.',
      en: 'Treating Uncle Hung kindly often brings surprise Sanity and Team boosts.',
    },
    accentBg: 'bg-sky-500/15',
    accentRing: 'ring-sky-400/40',
    badgeText: 'text-sky-300',
    gradientClass: 'from-sky-500/30 via-slate-900/70 to-slate-950',
  },
};

export const CHARACTER_LIST: CharacterProfile[] = Object.values(CHARACTERS);
