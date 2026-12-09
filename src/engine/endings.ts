import { EndingId, LocalizedText, StatKey } from './types';

export interface EndingDefinition {
  id: EndingId;
  stat: StatKey;
  boundary: 'low' | 'high';
  title: LocalizedText;
  description: LocalizedText;
  hint: LocalizedText;
  accentClass: string;
}

export const ENDINGS: Record<EndingId, EndingDefinition> = {
  kpi_low: {
    id: 'kpi_low',
    stat: 'kpi',
    boundary: 'low',
    title: {
      vi: 'Trượt Thử Việc Không Kèn Không Trống',
      en: 'Silent Probation Termination',
    },
    description: {
      vi: 'Dashboard KPI đỏ rực như đèn giao thông giờ cao điểm. HR gửi lịch họp 15 phút cuối ngày và mời bạn bàn giao laptop kèm lời chúc "tìm được môi trường phù hợp hơn".',
      en: 'Your KPI dashboard glowed redder than rush-hour brake lights. HR scheduled a 15-minute "quick sync" at 5:30 PM to collect your badge and laptop.',
    },
    hint: {
      vi: 'Để KPI < 70% hoặc nhận đủ 3 cảnh cáo HR',
      en: 'Miss KPI (< 70%) or accumulate 3 HR warnings',
    },
    accentClass: 'from-rose-500/25 to-orange-500/10 border-rose-400/40',
  },
  kpi_high: {
    id: 'kpi_high',
    stat: 'kpi',
    boundary: 'high',
    title: {
      vi: 'Năng Suất Quá Đáng — Gục Tại Bàn',
      en: 'Victim of Your Own Competence',
    },
    description: {
      vi: 'Bạn làm việc nhanh gấp 3 người thường nên sếp quyết định... khỏi tuyển thêm ai nữa, dồn hết 4 dự án lên vai bạn. Bạn gục mặt xuống bàn phím ngay trước giờ demo.',
      en: 'You shipped three times faster than everyone else—so leadership cancelled new headcount and dumped four projects on you. You collapsed onto your mechanical keyboard.',
    },
    hint: {
      vi: 'Hết ca với KPI ≥ 160% và Stress ≥ 70%',
      en: 'Finish shift with KPI ≥ 160% and Stress ≥ 70%',
    },
    accentClass: 'from-amber-500/25 to-red-500/10 border-amber-400/40',
  },
  sanity_low: {
    id: 'sanity_low',
    stat: 'sanity',
    boundary: 'low',
    title: {
      vi: 'Burnout Lúc 2 Giờ Sáng',
      en: '2 AM Resignation Email',
    },
    description: {
      vi: 'Sau tin nhắn "fix nhẹ thôi em" thứ 14 trong tuần, mắt bạn giật liên hồi. Bạn mở email, gõ vỏn vẹn "Em xin nghỉ từ ngày mai" rồi tắt nguồn điện thoại đi ngủ.',
      en: 'After the 14th "quick 5-minute fix" this week, your eye started twitching. You sent a two-line resignation email at 2 AM and turned your phone off.',
    },
    hint: {
      vi: 'Để Stress chạm 100% hoặc Năng lượng cạn về 0%',
      en: 'Let Stress hit 100% or Energy drain to 0%',
    },
    accentClass: 'from-purple-500/25 to-rose-500/10 border-purple-400/40',
  },
  sanity_high: {
    id: 'sanity_high',
    stat: 'sanity',
    boundary: 'high',
    title: {
      vi: 'Giác Ngộ — Bỏ Phố Về Trồng Rau',
      en: 'Enlightened & Off the Grid',
    },
    description: {
      vi: 'Tâm hồn bạn bình yên đến mức không còn bận tâm deadline là gì. Bạn chốt đơn bán hết đồ công nghệ, lên Đà Lạt mở tiệm cà phê mèo và chặn toàn bộ group Slack.',
      en: 'You achieved pure inner peace—so pure that deadlines stopped existing to you. You sold your dual monitors, moved to the hills, and opened a cozy cat café.',
    },
    hint: {
      vi: 'Đạt KPI ≥ 100% khi hết ca với Stress ≤ 20% và Năng lượng ≥ 65%',
      en: 'Hit KPI ≥ 100% at shift end with Stress ≤ 20% & Energy ≥ 65%',
    },
    accentClass: 'from-emerald-500/25 to-teal-500/10 border-emerald-400/40',
  },
  boss_low: {
    id: 'boss_low',
    stat: 'boss',
    boundary: 'low',
    title: {
      vi: 'Lọt Top Danh Sách Layoff Quý Này',
      en: 'First Name on the Layoff Sheet',
    },
    description: {
      vi: 'Trong buổi "tái cấu trúc để tối ưu vận hành", tên bạn đứng đầu bảng. Sếp Minh vỗ vai: "Công ty rất trân trọng đóng góp của em, nhưng mùa đông gọi vốn đang về".',
      en: 'During the "strategic restructuring for agility", your name topped the spreadsheet. Boss Minh patted your shoulder: "It is not performance, it is runway."',
    },
    hint: {
      vi: 'Để Nghi ngờ của Sếp Minh chạm 100%',
      en: 'Let Boss Minh suspicion reach 100%',
    },
    accentClass: 'from-red-500/25 to-slate-800/40 border-red-400/40',
  },
  boss_high: {
    id: 'boss_high',
    stat: 'boss',
    boundary: 'high',
    title: {
      vi: 'Cánh Tay Phải Trực Chiến 24/7',
      en: '24/7 Executive Shadow',
    },
    description: {
      vi: 'Sếp tin bạn tuyệt đối đến mức không thể tự đặt vé máy bay hay chọn font slide nếu thiếu bạn. Mùng 1 Tết sếp vẫn gọi hỏi pass Wi-Fi văn phòng — bạn mất hoàn toàn đời tư.',
      en: 'Boss Minh trusts only you—even to pick slide fonts and order airport rides. When he calls at midnight on New Year’s Eve for a deck tweak, your private life is officially gone.',
    },
    hint: {
      vi: 'Đạt hạng S (KPI ≥ 135%), 0 lần bị bắt và Nghi ngờ ≤ 10%',
      en: 'Earn Grade S (KPI ≥ 135%) with 0 caught & Suspicion ≤ 10%',
    },
    accentClass: 'from-yellow-500/25 to-amber-500/10 border-yellow-400/40',
  },
  team_low: {
    id: 'team_low',
    stat: 'team',
    boundary: 'low',
    title: {
      vi: 'Cô Độc Giữa Văn Phòng Mở',
      en: 'Exiled in Open-Plan Silence',
    },
    description: {
      vi: 'Không ai review code, không ai rủ đặt trà sữa, mail nhờ hỗ trợ bị "đã xem" 3 ngày liền. Bạn tắc mọi đầu việc và buộc phải tự viết đơn xin chuyển kiếp.',
      en: 'Nobody reviews your PRs, nobody adds you to the boba order, and your Slack pings sit unread for days. Completely blocked, you pack your desk plant and leave.',
    },
    hint: {
      vi: 'Để Tinh thần Team tụt về 0%',
      en: 'Let Team morale drop to 0%',
    },
    accentClass: 'from-indigo-500/25 to-slate-800/40 border-indigo-400/40',
  },
  team_high: {
    id: 'team_high',
    stat: 'team',
    boundary: 'high',
    title: {
      vi: 'Chủ Tịch Hội Trà Sữa & Drama',
      en: 'Chief Boba & Gossip Officer',
    },
    description: {
      vi: 'Bạn thân với cả tầng từ bảo vệ đến pantry, biết mọi tin đồn trước khi HR thông báo. Tiếc là HR mời lên uống trà thật vì bạn dành 6 tiếng mỗi ngày để tổ chức ăn vặt.',
      en: 'Everyone loves you—from security to pantry staff—and you know every rumor before HR does. Unfortunately HR invites you for a real chat about your 6-hour snack breaks.',
    },
    hint: {
      vi: 'Hết ca với Tinh thần Team ≥ 90% và xong ít nhất 3 đầu việc',
      en: 'Finish shift with Team Morale ≥ 90% and ≥ 3 tasks done',
    },
    accentClass: 'from-pink-500/25 to-violet-500/10 border-pink-400/40',
  },
};

export const ENDING_LIST: EndingDefinition[] = Object.values(ENDINGS);
