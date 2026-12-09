import { CharacterId, LocalizedText } from '../engine/types';

export interface EmailCase {
  id: string;
  fromName: string;
  fromEmail: string;
  subject: LocalizedText;
  body: LocalizedText;
  attachmentNote?: LocalizedText;
  isScamOrInvalid: boolean;
  clue: LocalizedText;
  kpiReward: number;
}

export interface DebugPuzzle {
  id: string;
  title: LocalizedText;
  codeLines: string[];
  prompt: LocalizedText;
  options: Array<{ label: LocalizedText; isCorrect: boolean }>;
  explanation: LocalizedText;
  kpiReward: number;
}

export interface SpreadsheetRow {
  label: LocalizedText;
  planned: number;
  actual: number;
  displayedDiff: number;
  expectedDiff: number;
  isBuggy: boolean;
}

export interface SpreadsheetPuzzle {
  id: string;
  title: LocalizedText;
  rows: SpreadsheetRow[];
  buggyRowIndex: number;
  options: Array<{ value: number; isCorrect: boolean }>;
  kpiReward: number;
}

export interface ChatReplyOption {
  label: LocalizedText;
  kpiDelta: number;
  stressDelta: number;
  suspicionDelta: number;
  teamDelta: number;
  feedback: LocalizedText;
}

export interface ChatInterrupt {
  id: string;
  characterId: CharacterId;
  channel: LocalizedText;
  message: LocalizedText;
  replies: ChatReplyOption[];
}

export interface ChillPost {
  id: string;
  author: string;
  tag: LocalizedText;
  content: LocalizedText;
  likes: number;
}

export const EMAIL_CASES: EmailCase[] = [
  {
    id: 'mail_scam_ceo_giftcard',
    fromName: 'Boss Minh (Urgent)',
    fromEmail: 'minh.ceo@st4rtup-vn.co',
    subject: {
      vi: 'KHẨN: Mua giúp anh 5 thẻ quà tặng đối tác',
      en: 'URGENT: Buy 5 client gift cards ASAP',
    },
    body: {
      vi: 'Em ơi anh đang họp ngoài đường, mua gấp giúp anh 5 mã thẻ trị giá 10 triệu gửi qua mail này nhé. Chiều anh hoàn ứng!',
      en: 'Hey, stuck in an off-site! Buy $400 in gift cards and reply with codes right away. Will reimburse tonight!',
    },
    attachmentNote: {
      vi: 'Lưu ý: Domain gửi từ st4rtup-vn.co',
      en: 'Notice sender domain: st4rtup-vn.co',
    },
    isScamOrInvalid: true,
    clue: {
      vi: 'Tên miền giả mạo (st4rtup-vn.co thay vì @startup.vn) + chiêu lừa mua thẻ quà tặng!',
      en: 'Spoofed domain (st4rtup-vn.co instead of @startup.vn) + classic gift-card scam!',
    },
    kpiReward: 18,
  },
  {
    id: 'mail_valid_server_bill',
    fromName: 'Chị Mai Kế Toán',
    fromEmail: 'mai.finance@startup.vn',
    subject: {
      vi: 'Duyệt hóa đơn Cloud Server tháng 12',
      en: 'Approve December Cloud Server Invoice',
    },
    body: {
      vi: 'Gửi em hóa đơn AWS tháng 12 là 12.500.000₫ (khớp đúng dự toán 13.000.000₫ đã được anh Tuấn Lead ký duyệt). Em xác nhận giúp chị nhé.',
      en: 'Attached AWS bill is $1,250—under the $1,300 approved budget and signed off by Tech Lead Tuan. Please confirm.',
    },
    attachmentNote: {
      vi: 'Đính kèm: AWS_Dec_Signed_Tuan.pdf',
      en: 'Attachment: AWS_Dec_Signed_Tuan.pdf',
    },
    isScamOrInvalid: false,
    clue: {
      vi: 'Email nội bộ @startup.vn chuẩn, số tiền trong hạn mức và đã có Lead duyệt.',
      en: 'Verified internal @startup.vn address, within budget, and Lead approved.',
    },
    kpiReward: 16,
  },
  {
    id: 'mail_invalid_math_invoice',
    fromName: 'Vendor Minh Phát',
    fromEmail: 'billing@minhphat.vn',
    subject: {
      vi: 'Thanh toán đợt 2 thiết bị văn phòng',
      en: 'Office Equipment Batch #2 Payment',
    },
    body: {
      vi: 'Bàn công thái học: 4 cái x 3.000.000₫ = 12.000.000₫. Ghế lưới: 2 cái x 2.000.000₫ = 4.000.000₫. Tổng cộng cần thanh toán: 18.500.000₫.',
      en: 'Standing desks: 4 x $300 = $1,200. Chairs: 2 x $200 = $400. Total amount due: $1,850.',
    },
    attachmentNote: {
      vi: 'Kiểm tra phép cộng trước khi duyệt!',
      en: 'Check invoice math before approving!',
    },
    isScamOrInvalid: true,
    clue: {
      vi: 'Cộng sai! 12tr + 4tr = 16 triệu (hoặc $1,200 + $400 = $1,600), không phải 18.5tr!',
      en: 'Math mismatch! $1,200 + $400 = $1,600, not $1,850!',
    },
    kpiReward: 20,
  },
  {
    id: 'mail_scam_hr_password',
    fromName: 'HR Security Portal',
    fromEmail: 'hr-update@mail-verify-pass.xyz',
    subject: {
      vi: 'BẮT BUỘC: Đổi mật khẩu lương thưởng trong 15 phút',
      en: 'MANDATORY: Reset Payroll Password in 15 mins',
    },
    body: {
      vi: 'Tài khoản nhân sự của bạn sắp bị khóa. Bấm vào link lạ bên dưới và nhập mật khẩu Slack + mã OTP ngân hàng để xác minh.',
      en: 'Your payroll account will lock soon. Click below and enter your Slack password + bank OTP to verify.',
    },
    isScamOrInvalid: true,
    clue: {
      vi: 'Lừa đảo Phishing rõ ràng: đòi mật khẩu + OTP ngân hàng từ domain .xyz lạ!',
      en: 'Clear phishing: asking for Slack password + bank OTP from an .xyz domain!',
    },
    kpiReward: 18,
  },
  {
    id: 'mail_valid_client_contract',
    fromName: 'Anh Bảo Khách Hàng',
    fromEmail: 'bao.vip@megacorp.vn',
    subject: {
      vi: 'Xác nhận gia hạn hợp đồng Q1',
      en: 'Q1 Retainer Renewal Confirmation',
    },
    body: {
      vi: 'Bên anh đã ký phụ lục gia hạn gói Enterprise: 100.000.000₫/quý, giữ nguyên scope cũ không phát sinh. Em chuyển giúp sang Kế toán xuất hóa đơn nhé.',
      en: 'Signed the Q1 Enterprise renewal: $10,000/quarter, exact same scope. Please forward to Finance for billing.',
    },
    attachmentNote: {
      vi: 'Đính kèm: Signed_Contract_Q1.pdf',
      en: 'Attachment: Signed_Contract_Q1.pdf',
    },
    isScamOrInvalid: false,
    clue: {
      vi: 'Hợp đồng đúng đối tác VIP, scope rõ ràng và điều khoản chuẩn.',
      en: 'Legitimate VIP client renewal with clean terms and signed PDF.',
    },
    kpiReward: 18,
  },
  {
    id: 'mail_invalid_overcap_grab',
    fromName: 'Bé Nam Intern',
    fromEmail: 'nam.intern@startup.vn',
    subject: {
      vi: 'Xin duyệt hoàn tiền ăn liên hoan nhóm 8 triệu',
      en: 'Reimburse $800 Private Party Tab',
    },
    body: {
      vi: 'Hôm qua em rủ bạn đại học đi ăn buffet hết 8.000.000₫, em xin xuất hóa đơn tiếp khách công ty mà chưa báo trước sếp nhé.',
      en: 'Took my college friends out for a $800 steak dinner—filing it under client entertainment without prior approval!',
    },
    isScamOrInvalid: true,
    clue: {
      vi: 'Chi sai mục đích cá nhân & vượt hạn mức không có phê duyệt trước!',
      en: 'Personal dinner disguised as client expense without pre-approval!',
    },
    kpiReward: 17,
  },
  {
    id: 'mail_valid_intern_leave',
    fromName: 'Chị Lan HR',
    fromEmail: 'lan.hr@startup.vn',
    subject: {
      vi: 'Xác nhận lịch nghỉ phép nửa ngày của Linh',
      en: 'Confirm Linh’s Half-Day PTO',
    },
    body: {
      vi: 'Linh đã bàn giao đầy đủ task Sprint sang cho bạn và gửi đơn trước 3 ngày theo đúng quy định. Xác nhận duyệt đơn giúp chị nhé.',
      en: 'Linh handed off all sprint tasks and submitted PTO 3 days early per policy. Please sign off.',
    },
    isScamOrInvalid: false,
    clue: {
      vi: 'Đúng quy trình HR: báo trước 3 ngày và đã bàn giao đủ việc.',
      en: 'Follows HR policy: 3-day notice plus full task handoff.',
    },
    kpiReward: 15,
  },
  {
    id: 'mail_scam_fake_tax',
    fromName: 'Tổng Cục Thuế (Auto)',
    fromEmail: 'notice@tax-refund-fast99.top',
    subject: {
      vi: 'Hoàn thuế thu nhập cá nhân 15.000.000₫ ngay hôm nay',
      en: 'Instant $1,500 Tax Refund Claim Today',
    },
    body: {
      vi: 'Công ty có khoản hoàn thuế khẩn cấp. Tải file "HoanThue_2026.exe" về máy công ty để nhận tiền trong 5 phút.',
      en: 'Urgent corporate tax refund! Run "TaxRefund_2026.exe" on your office laptop to claim within 5 minutes.',
    },
    isScamOrInvalid: true,
    clue: {
      vi: 'Cảnh báo mã độc (.exe) từ domain .top giả mạo cơ quan thuế!',
      en: 'Malware trap (.exe executable) from a fake .top domain!',
    },
    kpiReward: 20,
  },
  {
    id: 'mail_valid_design_handoff',
    fromName: 'Linh Đồng Nghiệp',
    fromEmail: 'linh.pm@startup.vn',
    subject: {
      vi: 'Chốt màn hình Checkout bản v2.1',
      en: 'Sign-off: Checkout UI v2.1',
    },
    body: {
      vi: 'File Figma đã chốt với khách hàng và QA kiểm tra đủ trạng thái lỗi, rỗng. Em xác nhận đưa vào Sprint tuần này nhé.',
      en: 'Figma screens are approved by client and QA checked empty/error states. Ready to move into this week’s sprint.',
    },
    isScamOrInvalid: false,
    clue: {
      vi: 'Thông tin đầy đủ từ PM nội bộ @startup.vn, sẵn sàng triển khai.',
      en: 'Clean internal PM handoff from @startup.vn with QA sign-off.',
    },
    kpiReward: 16,
  },
  {
    id: 'mail_invalid_double_bill',
    fromName: 'Dịch vụ Giao Nước',
    fromEmail: 'sales@aquafast.vn',
    subject: {
      vi: 'Thu tiền 20 bình nước tháng 12 (Lần 2)',
      en: 'Water Delivery Bill #2 for December',
    },
    body: {
      vi: 'Đính kèm hóa đơn #INV-882. Ghi chú nội bộ Kế toán: Đã thanh toán chuyển khoản ngày 02/12 rồi nhưng vendor gửi lại đòi thu tiếp.',
      en: 'Invoice #INV-882 attached. Finance note: Already paid via wire on Dec 2, vendor is double-billing.',
    },
    isScamOrInvalid: true,
    clue: {
      vi: 'Hóa đơn trùng! Khoản #INV-882 đã được thanh toán từ đầu tháng rồi.',
      en: 'Duplicate invoice! #INV-882 was already paid earlier this month.',
    },
    kpiReward: 19,
  },
  {
    id: 'mail_valid_security_badge',
    fromName: 'Chú Hùng Bảo Vệ',
    fromEmail: 'security@startup.vn',
    subject: {
      vi: 'Cấp lại thẻ từ thang máy cho nhân sự mới',
      en: 'Elevator Access Card Request',
    },
    body: {
      vi: 'Chú Hùng xin phép cấp thẻ tầng 5 cho bạn thực tập sinh mới có xác nhận của chị Lan HR. Xác nhận mở quyền giúp chú nhé.',
      en: 'Issuing Floor 5 keycard for the new intern—already verified by HR Lan. Please approve access.',
    },
    isScamOrInvalid: false,
    clue: {
      vi: 'Yêu cầu nội bộ hợp lệ, đã có HR xác minh danh tính.',
      en: 'Valid internal access request verified by HR.',
    },
    kpiReward: 15,
  },
  {
    id: 'mail_invalid_fake_domain_boss',
    fromName: 'Sếp Minh',
    fromEmail: 'minh@startup-vn.support',
    subject: {
      vi: 'Gửi toàn bộ file danh sách khách hàng VIP',
      en: 'Export full VIP client database',
    },
    body: {
      vi: 'Xuất giúp anh file CSV chứa SĐT và email toàn bộ khách hàng VIP gửi sang Gmail cá nhân mới của anh nhé, đừng báo qua Slack.',
      en: 'Export all VIP customer phone numbers & emails as CSV to my personal Gmail—and do not mention it on Slack.',
    },
    isScamOrInvalid: true,
    clue: {
      vi: 'Dấu hiệu đánh cắp dữ liệu + email giả mạo (startup-vn.support) + dặn giữ bí mật!',
      en: 'Data exfiltration red flags: fake domain + secrecy request!',
    },
    kpiReward: 21,
  },
  {
    id: 'mail_valid_qa_release',
    fromName: 'Anh Tuấn Lead',
    fromEmail: 'tuan.lead@startup.vn',
    subject: {
      vi: 'Phê duyệt Release v1.8 lên Production',
      en: 'Production Release v1.8 Sign-off',
    },
    body: {
      vi: 'Toàn bộ 42 test case tự động đã xanh 100%, staging chạy ổn 24h không lỗi. Em bấm duyệt để team đẩy bản mới nhé.',
      en: 'All 42 automated tests are green and staging ran clean for 24h. Ready for release approval.',
    },
    isScamOrInvalid: false,
    clue: {
      vi: 'Email chuẩn từ Tech Lead, đã qua staging và pass 100% test.',
      en: 'Legitimate Tech Lead sign-off with 100% passing tests.',
    },
    kpiReward: 17,
  },
  {
    id: 'mail_invalid_unapproved_saas',
    fromName: 'Tool AI Pro',
    fromEmail: 'billing@super-ai-trial.biz',
    subject: {
      vi: 'Gia hạn tự động gói Doanh Nghiệp 25.000.000₫',
      en: 'Auto-Renewal Notice: $2,500 Enterprise Plan',
    },
    body: {
      vi: 'Tài khoản dùng thử miễn phí đã hết hạn, hệ thống chuẩn bị trừ 25 triệu từ thẻ công ty dù chưa có ai ký hợp đồng.',
      en: 'Free trial ended; charging $2,500 to company card automatically without any signed purchase order.',
    },
    isScamOrInvalid: true,
    clue: {
      vi: 'Gói dùng thử chưa hề được duyệt mua! Phải từ chối & hủy ngay tránh mất tiền oan.',
      en: 'Unapproved trial auto-charge! Reject & cancel before losing $2,500.',
    },
    kpiReward: 19,
  },
];

export const DEBUG_PUZZLES: DebugPuzzle[] = [
  {
    id: 'dbg_discount',
    title: { vi: 'Lỗi tính tiền Giảm giá 20%', en: '20% Discount Bug' },
    codeLines: [
      'function getFinalPrice(price) {',
      '  const discount = price * 0.2;',
      '  return price + discount; // <-- BUG!',
      '}',
    ],
    prompt: {
      vi: 'Khách được giảm 20% nhưng hóa đơn lại... tăng thêm 20%! Sửa dòng lỗi thế nào?',
      en: 'Customers got a 20% discount, yet the bill went UP 20%! How do you fix line 3?',
    },
    options: [
      { label: { vi: 'return price - discount;', en: 'return price - discount;' }, isCorrect: true },
      { label: { vi: 'return price * 2;', en: 'return price * 2;' }, isCorrect: false },
      { label: { vi: 'return discount;', en: 'return discount;' }, isCorrect: false },
    ],
    explanation: {
      vi: 'Giảm giá phải lấy giá gốc TRỪ đi phần giảm (price - discount).',
      en: 'A discount must SUBTRACT from price (price - discount).',
    },
    kpiReward: 18,
  },
  {
    id: 'dbg_pass_check',
    title: { vi: 'Lỗi chấm điểm Đạt KPI', en: 'KPI Pass Threshold Bug' },
    codeLines: [
      'function isPassed(kpi, target) {',
      '  if (kpi < target) {',
      '    return "PASSED";',
      '  }',
      '  return "FAILED";',
      '}',
    ],
    prompt: {
      vi: 'Ai làm ít hơn chỉ tiêu lại báo ĐẠT, làm đủ lại báo RỚT! Sửa điều kiện `if` thế nào?',
      en: 'Low performers are passing while top performers fail! How should line 2 be fixed?',
    },
    options: [
      { label: { vi: 'if (kpi >= target)', en: 'if (kpi >= target)' }, isCorrect: true },
      { label: { vi: 'if (kpi == 0)', en: 'if (kpi == 0)' }, isCorrect: false },
      { label: { vi: 'if (kpi < 0)', en: 'if (kpi < 0)' }, isCorrect: false },
    ],
    explanation: {
      vi: 'Phải đạt từ mức chỉ tiêu trở lên (kpi >= target) mới PASSED.',
      en: 'Passing requires kpi >= target, not kpi < target.',
    },
    kpiReward: 18,
  },
  {
    id: 'dbg_avg_salary',
    title: { vi: 'Lỗi chia trung bình Lương', en: 'Average Salary Bug' },
    codeLines: [
      'const salaries = [10, 15, 20]; // 3 people',
      'const total = 10 + 15 + 20;',
      'const avg = total / 2; // <-- BUG!',
    ],
    prompt: {
      vi: 'Phòng có 3 người nhưng báo cáo lương trung bình lại cao bất thường. Sửa chỗ nào?',
      en: 'Three employees in the room, yet average pay looks way too high! Fix line 3:',
    },
    options: [
      { label: { vi: 'total / salaries.length (chia 3)', en: 'total / salaries.length (divide by 3)' }, isCorrect: true },
      { label: { vi: 'total * 3', en: 'total * 3' }, isCorrect: false },
      { label: { vi: 'total - 2', en: 'total - 2' }, isCorrect: false },
    ],
    explanation: {
      vi: 'Trung bình cộng của 3 người phải chia cho 3 (salaries.length), không phải chia 2.',
      en: 'Average of 3 salaries must divide by 3 (salaries.length), not 2.',
    },
    kpiReward: 17,
  },
  {
    id: 'dbg_missing_return',
    title: { vi: 'Hàm tính Thưởng trả về undefined', en: 'Bonus Function Returns Nothing' },
    codeLines: [
      'function calcBonus(sales) {',
      '  const bonus = sales * 0.1;',
      '  console.log(bonus); // <-- BUG!',
      '}',
    ],
    prompt: {
      vi: 'Nhân viên bán được hàng nhưng cuối tháng bảng lương hiện `undefined`! Thiếu gì?',
      en: 'Sales reps closed deals, but payroll shows `undefined`! What is missing?',
    },
    options: [
      { label: { vi: 'Thêm dòng: return bonus;', en: 'Add: return bonus;' }, isCorrect: true },
      { label: { vi: 'Xóa const bonus', en: 'Delete const bonus' }, isCorrect: false },
      { label: { vi: 'Đổi 0.1 thành 0', en: 'Change 0.1 to 0' }, isCorrect: false },
    ],
    explanation: {
      vi: 'console.log chỉ in ra màn hình, hàm phải có `return bonus;` mới trả giá trị.',
      en: 'console.log only prints to logs; the function needs `return bonus;`.',
    },
    kpiReward: 17,
  },
  {
    id: 'dbg_free_ship',
    title: { vi: 'Miễn phí ship cho đơn lớn', en: 'Free Shipping Logic' },
    codeLines: [
      'const order = 600;',
      '// Free ship if order >= 500 AND user is VIP',
      'const freeShip = order >= 500 || isVip;',
    ],
    prompt: {
      vi: 'Yêu cầu: Phải ĐỒNG THỜI đơn >= 500 VÀ là khách VIP mới miễn phí ship, nhưng khách thường vẫn được free!',
      en: 'Rule: Free shipping ONLY if order >= 500 AND isVip, yet non-VIPs get it free! Fix:',
    },
    options: [
      { label: { vi: 'Đổi || thành &&', en: 'Change || to &&' }, isCorrect: true },
      { label: { vi: 'Đổi >= thành <', en: 'Change >= to <' }, isCorrect: false },
      { label: { vi: 'Xóa isVip', en: 'Remove isVip' }, isCorrect: false },
    ],
    explanation: {
      vi: '`||` là HOẶC, còn điều kiện ĐỒNG THỜI phải dùng `&&` (VÀ).',
      en: '`||` means OR; requiring both conditions needs `&&` (AND).',
    },
    kpiReward: 19,
  },
  {
    id: 'dbg_infinite_loop',
    title: { vi: 'Vòng lặp Treo Server', en: 'Server Hang Infinite Loop' },
    codeLines: [
      'let retries = 3;',
      'while (retries > 0) {',
      '  sendEmail();',
      '  // thiếu cập nhật biến retries!',
      '}',
    ],
    prompt: {
      vi: 'Hệ thống gửi 10.000 email spam trong 1 giây làm sập server! Thiếu dòng nào trong vòng lặp?',
      en: 'Server sent 10,000 duplicate emails in 1 second! What line is missing inside the loop?',
    },
    options: [
      { label: { vi: 'retries = retries - 1;', en: 'retries = retries - 1;' }, isCorrect: true },
      { label: { vi: 'retries = retries + 1;', en: 'retries = retries + 1;' }, isCorrect: false },
      { label: { vi: 'retries = 3;', en: 'retries = 3;' }, isCorrect: false },
    ],
    explanation: {
      vi: 'Phải giảm `retries` sau mỗi lần chạy để vòng lặp dừng lại khi về 0.',
      en: 'Decrement `retries` each iteration so the loop eventually stops at 0.',
    },
    kpiReward: 20,
  },
  {
    id: 'dbg_tax_formula',
    title: { vi: 'Sai công thức Thuế VAT 10%', en: '10% VAT Calculation Bug' },
    codeLines: [
      'const subtotal = 1000;',
      'const totalWithTax = subtotal + 10; // <-- BUG!',
    ],
    prompt: {
      vi: 'Thuế VAT là 10% giá trị đơn hàng nhưng code lại chỉ cộng thêm đúng 10 đồng!',
      en: 'VAT is 10% of subtotal, yet code only adds a flat $10! Fix line 2:',
    },
    options: [
      { label: { vi: 'subtotal * 1.10', en: 'subtotal * 1.10' }, isCorrect: true },
      { label: { vi: 'subtotal / 10', en: 'subtotal / 10' }, isCorrect: false },
      { label: { vi: 'subtotal - 10', en: 'subtotal - 10' }, isCorrect: false },
    ],
    explanation: {
      vi: 'Cộng thêm 10% tương đương nhân với 1.10 (subtotal + subtotal * 0.10).',
      en: 'Adding 10% equals multiplying subtotal by 1.10.',
    },
    kpiReward: 16,
  },
  {
    id: 'dbg_array_index',
    title: { vi: 'Lấy phần tử cuối danh sách', en: 'Get Last Item in List' },
    codeLines: [
      'const items = ["A", "B", "C"]; // length = 3',
      'const last = items[items.length]; // undefined!',
    ],
    prompt: {
      vi: 'Chỉ số mảng bắt đầu từ 0 nên `items[3]` bị lỗi `undefined`. Lấy phần tử cuối đúng cách?',
      en: 'Arrays are 0-indexed so `items[3]` is `undefined`. How do you grab the last item?',
    },
    options: [
      { label: { vi: 'items[items.length - 1]', en: 'items[items.length - 1]' }, isCorrect: true },
      { label: { vi: 'items[items.length + 1]', en: 'items[items.length + 1]' }, isCorrect: false },
      { label: { vi: 'items[1]', en: 'items[1]' }, isCorrect: false },
    ],
    explanation: {
      vi: 'Mảng dài 3 có vị trí 0, 1, 2 → phần tử cuối là `items.length - 1`.',
      en: 'Length 3 means indices 0, 1, 2 → last index is `items.length - 1`.',
    },
    kpiReward: 18,
  },
  {
    id: 'dbg_auth_check',
    title: { vi: 'Lỗ hổng Quyền Admin', en: 'Admin Permission Bypass' },
    codeLines: [
      'if (user.role = "admin") { // <-- BUG!',
      '  allowDeleteDatabase();',
      '}',
    ],
    prompt: {
      vi: 'Mọi nhân viên thường đều có quyền xóa Database vì dùng nhầm dấu gán `=`!',
      en: 'Every normal user can delete the database because of `=` assignment! Fix line 1:',
    },
    options: [
      { label: { vi: 'if (user.role === "admin")', en: 'if (user.role === "admin")' }, isCorrect: true },
      { label: { vi: 'if (user.role != "admin")', en: 'if (user.role != "admin")' }, isCorrect: false },
      { label: { vi: 'if ("admin")', en: 'if ("admin")' }, isCorrect: false },
    ],
    explanation: {
      vi: 'Phép so sánh phải dùng `===`, dấu `=` đơn sẽ gán luôn role thành "admin"!',
      en: 'Comparison requires `===`; single `=` mutates role to "admin" and always evaluates true!',
    },
    kpiReward: 21,
  },
  {
    id: 'dbg_swap_vars',
    title: { vi: 'Đổi chỗ 2 biến bị mất dữ liệu', en: 'Variable Swap Overwrite' },
    codeLines: [
      'let a = 5, b = 9;',
      'a = b; // a = 9',
      'b = a; // b = 9 (mất số 5!)',
    ],
    prompt: {
      vi: 'Muốn đổi giá trị `a` và `b` cho nhau mà không mất số 5 thì cần làm gì?',
      en: 'Swapping `a` and `b` overwrote 5! How do you preserve it?',
    },
    options: [
      { label: { vi: 'Lưu tạm: const temp = a; a = b; b = temp;', en: 'Use temp: const temp = a; a = b; b = temp;' }, isCorrect: true },
      { label: { vi: 'Đổi thứ tự: b = a; a = b;', en: 'Reverse order: b = a; a = b;' }, isCorrect: false },
      { label: { vi: 'Đặt a = 0; b = 0;', en: 'Set a = 0; b = 0;' }, isCorrect: false },
    ],
    explanation: {
      vi: 'Cần biến tạm `temp` giữ giá trị ban đầu của `a` trước khi gán `b` vào `a`.',
      en: 'Store `a` in `temp` before overwriting `a` with `b`.',
    },
    kpiReward: 17,
  },
  {
    id: 'dbg_string_add',
    title: { vi: 'Cộng lương bị ghép chuỗi', en: 'String Concatenation Payroll Bug' },
    codeLines: [
      'const base = "500";',
      'const bonus = 100;',
      'const pay = base + bonus; // "500100"!!',
    ],
    prompt: {
      vi: 'Lương 500 + thưởng 100 lại thành "500100"! Kế toán sắp ngất rồi, sửa sao?',
      en: 'Salary "500" + bonus 100 became "500100"! How do you fix line 3?',
    },
    options: [
      { label: { vi: 'Number(base) + bonus', en: 'Number(base) + bonus' }, isCorrect: true },
      { label: { vi: 'base + String(bonus)', en: 'base + String(bonus)' }, isCorrect: false },
      { label: { vi: 'base * 100', en: 'base * 100' }, isCorrect: false },
    ],
    explanation: {
      vi: 'Chuyển chuỗi "500" thành số bằng `Number(base)` trước khi cộng.',
      en: 'Convert string "500" to a number via `Number(base)` before adding.',
    },
    kpiReward: 18,
  },
  {
    id: 'dbg_div_zero',
    title: { vi: 'Lỗi chia cho 0 (Infinity)', en: 'Divide by Zero Crash' },
    codeLines: [
      'function calcCostPerUser(cost, users) {',
      '  return cost / users;',
      '}',
    ],
    prompt: {
      vi: 'Khi chưa có user nào (`users = 0`), báo cáo hiện `Infinity` làm hỏng biểu đồ!',
      en: 'With 0 users (`users = 0`), the dashboard crashes with `Infinity`! Best guard?',
    },
    options: [
      { label: { vi: 'if (users <= 0) return 0;', en: 'if (users <= 0) return 0;' }, isCorrect: true },
      { label: { vi: 'return cost * 0;', en: 'return cost * 0;' }, isCorrect: false },
      { label: { vi: 'users = -1;', en: 'users = -1;' }, isCorrect: false },
    ],
    explanation: {
      vi: 'Chặn trường hợp mẫu số `users <= 0` trả về `0` an toàn.',
      en: 'Guard against `users <= 0` by returning `0` safely.',
    },
    kpiReward: 17,
  },
];

const EXCEL_TITLES: LocalizedText[] = [
  { vi: 'Đối soát Ngân sách Q4 (Đơn vị: Triệu ₫)', en: 'Q4 Budget Audit (Unit: $100)' },
  { vi: 'Báo cáo Chi phí Vận hành Tháng 12', en: 'Dec Operations Cost Audit' },
  { vi: 'Bảng Tổng hợp KPI Doanh thu Tuần', en: 'Weekly Revenue vs Plan Audit' },
];

const EXCEL_ROW_NAMES: LocalizedText[] = [
  { vi: 'Cloud Server', en: 'Cloud Server' },
  { vi: 'Quảng cáo Ads', en: 'Paid Ads' },
  { vi: 'Quà & Trà sữa', en: 'Pantry & Perks' },
  { vi: 'Thiết bị Dev', en: 'Dev Hardware' },
  { vi: 'Tiếp khách VIP', en: 'VIP Client Ops' },
  { vi: 'Phần mềm SaaS', en: 'SaaS Licenses' },
];

let sheetSeq = 1;

export function generateSpreadsheetPuzzle(rng: () => number = Math.random): SpreadsheetPuzzle {
  sheetSeq += 1;
  const title = EXCEL_TITLES[Math.floor(rng() * EXCEL_TITLES.length) % EXCEL_TITLES.length];
  const buggyRowIndex = Math.floor(rng() * 4) % 4;
  const pickedNames = [...EXCEL_ROW_NAMES].sort(() => rng() - 0.5).slice(0, 4);

  const rows: SpreadsheetRow[] = pickedNames.map((label, idx) => {
    const planned = 20 + Math.floor(rng() * 65);
    const actual = 15 + Math.floor(rng() * 70);
    const expectedDiff = actual - planned;
    const isBuggy = idx === buggyRowIndex;
    const wrongDelta = (rng() < 0.5 ? 1 : -1) * (4 + Math.floor(rng() * 12));
    const displayedDiff = isBuggy ? expectedDiff + wrongDelta : expectedDiff;

    return {
      label,
      planned,
      actual,
      displayedDiff,
      expectedDiff,
      isBuggy,
    };
  });

  const correctVal = rows[buggyRowIndex].expectedDiff;
  const distractor1 = correctVal + 5;
  const distractor2 = correctVal - 6;
  const options = [
    { value: correctVal, isCorrect: true },
    { value: distractor1, isCorrect: false },
    { value: distractor2, isCorrect: false },
  ].sort(() => rng() - 0.5);

  return {
    id: `excel_${sheetSeq}`,
    title,
    rows,
    buggyRowIndex,
    options,
    kpiReward: 20,
  };
}

export const CHAT_INTERRUPTS: ChatInterrupt[] = [
  {
    id: 'chat_boss_friday',
    characterId: 'boss_minh',
    channel: { vi: 'Sếp Minh • DM', en: 'Boss Minh • DM' },
    message: {
      vi: 'Em ơi khách VIP đòi sửa gấp màu giao diện trước 5h chiều nay, làm kịp không?',
      en: 'VIP client wants a full UI color tweak before 5 PM today. Can you make it?',
    },
    replies: [
      {
        label: { vi: 'Nhận luôn sếp ơi! (+KPI, +Stress)', en: 'On it Boss! (+KPI, +Stress)' },
        kpiDelta: 14,
        stressDelta: 10,
        suspicionDelta: -10,
        teamDelta: 4,
        feedback: { vi: 'Sếp cực hài lòng! (+14 KPI)', en: 'Boss is thrilled! (+14 KPI)' },
      },
      {
        label: { vi: 'Xin dời sang sáng mai cho chuẩn', en: 'Negotiate for tomorrow AM' },
        kpiDelta: 4,
        stressDelta: -4,
        suspicionDelta: 6,
        teamDelta: 6,
        feedback: { vi: 'Giữ được nhịp làm việc ổn định.', en: 'Balanced scope safely.' },
      },
    ],
  },
  {
    id: 'chat_nam_wipe',
    characterId: 'intern_nam',
    channel: { vi: 'Bé Nam • Khẩn cấp', en: 'Nam • Urgent DM' },
    message: {
      vi: 'Anh/chị ơi cứu em! Em lỡ xóa mất file báo cáo nháp của cả nhóm rồi!',
      en: 'Help! I accidentally deleted the team’s shared draft folder!',
    },
    replies: [
      {
        label: { vi: 'Chỉ Nam cách khôi phục ngay', en: 'Walk Nam through restore' },
        kpiDelta: 12,
        stressDelta: 6,
        suspicionDelta: -4,
        teamDelta: 12,
        feedback: { vi: 'Cứu file kịp phút chót! Team rất quý bạn.', en: 'Saved the files! Team loves you.' },
      },
      {
        label: { vi: 'Nhắc Nam tự đọc lại tài liệu', en: 'Tell Nam to check docs' },
        kpiDelta: 2,
        stressDelta: -2,
        suspicionDelta: 0,
        teamDelta: -8,
        feedback: { vi: 'Tiết kiệm sức nhưng Nam hơi hoảng.', en: 'Saved energy, Nam panicked a bit.' },
      },
    ],
  },
  {
    id: 'chat_linh_boba',
    characterId: 'peer_linh',
    channel: { vi: '#trà-sữa-chiều', en: '#afternoon-boba' },
    message: {
      vi: 'Chiều nay quán trà sữa giảm 50%! Order chung 1 ly cho tỉnh táo không bạn ơi?',
      en: 'Boba shop is 50% off! Want in on the group order to survive the afternoon?',
    },
    replies: [
      {
        label: { vi: 'Chốt ngay 1 ly ít đường! (-Stress)', en: 'Count me in! (-Stress)' },
        kpiDelta: 0,
        stressDelta: -14,
        suspicionDelta: 4,
        teamDelta: 10,
        feedback: { vi: 'Tinh thần lên hương! (-14 Stress)', en: 'Mood boosted! (-14 Stress)' },
      },
      {
        label: { vi: 'Thôi mình đang chạy KPI gấp', en: 'Pass, crunching KPI!' },
        kpiDelta: 8,
        stressDelta: 3,
        suspicionDelta: -6,
        teamDelta: -4,
        feedback: { vi: 'Tập trung cao độ! (+8 KPI)', en: 'Laser focused! (+8 KPI)' },
      },
    ],
  },
  {
    id: 'chat_tuan_pr',
    characterId: 'lead_tuan',
    channel: { vi: 'Anh Tuấn Lead • #dev', en: 'Tuan • #engineering' },
    message: {
      vi: 'Nhớ kiểm tra kỹ pull request của Nam trước khi merge nhé, hôm qua cậu ấy đẩy nhầm key test.',
      en: 'Double-check Nam’s PR before merging—yesterday he almost pushed a test API key.',
    },
    replies: [
      {
        label: { vi: 'Ok anh, em review từng dòng!', en: 'Reviewing line-by-line!' },
        kpiDelta: 13,
        stressDelta: 5,
        suspicionDelta: -8,
        teamDelta: 6,
        feedback: { vi: 'Bắt được 2 lỗi tiềm ẩn! (+13 KPI)', en: 'Caught 2 subtle bugs! (+13 KPI)' },
      },
      {
        label: { vi: 'Để Nam tự chạy tool check trước', en: 'Ask Nam to run linter first' },
        kpiDelta: 6,
        stressDelta: -2,
        suspicionDelta: 0,
        teamDelta: 2,
        feedback: { vi: 'Phân công hợp lý.', en: 'Smart delegation.' },
      },
    ],
  },
  {
    id: 'chat_hr_survey',
    characterId: 'hr_lan',
    channel: { vi: 'Chị Lan HR', en: 'Lan (HR)' },
    message: {
      vi: 'Em điền giúp chị khảo sát mức độ hài lòng công việc 1 phút nhé, sếp đang cần số liệu họp.',
      en: 'Got 1 minute for the pulse survey? Leadership needs the numbers before 4 PM.',
    },
    replies: [
      {
        label: { vi: 'Góp ý xây dựng tích cực', en: 'Give constructive feedback' },
        kpiDelta: 8,
        stressDelta: 2,
        suspicionDelta: -6,
        teamDelta: 6,
        feedback: { vi: 'Chị Lan cảm ơn rối rít!', en: 'HR appreciates your thoughtful input!' },
      },
      {
        label: { vi: 'Tick nhanh cho xong việc', en: 'Quick-click 5 stars' },
        kpiDelta: 4,
        stressDelta: -3,
        suspicionDelta: -3,
        teamDelta: 0,
        feedback: { vi: 'Xong trong 5 giây.', en: 'Done in 5 seconds.' },
      },
    ],
  },
  {
    id: 'chat_bao_demo',
    characterId: 'client_bao',
    channel: { vi: 'Anh Bảo VIP', en: 'Bao (VIP Client)' },
    message: {
      vi: 'Bên anh muốn xem thử số liệu tăng trưởng tuần này ngay bây giờ, em gửi tóm tắt 3 dòng nhé!',
      en: 'Send me a 3-line summary of this week’s growth metrics right now please!',
    },
    replies: [
      {
        label: { vi: 'Gửi ngay bảng số liệu chuẩn', en: 'Send crisp metric summary' },
        kpiDelta: 15,
        stressDelta: 6,
        suspicionDelta: -8,
        teamDelta: 4,
        feedback: { vi: 'Khách VIP khen chuyên nghiệp! (+15 KPI)', en: 'VIP Client impressed! (+15 KPI)' },
      },
      {
        label: { vi: 'Xin thêm 30 phút đối soát kỹ', en: 'Ask 30m to verify data' },
        kpiDelta: 7,
        stressDelta: 0,
        suspicionDelta: 4,
        teamDelta: 4,
        feedback: { vi: 'An toàn nhưng khách hơi sốt ruột.', en: 'Safe numbers, client waits.' },
      },
    ],
  },
];

export const CHILL_POSTS: ChillPost[] = [
  {
    id: 'chill_1',
    author: '@dev_khong_ngu',
    tag: { vi: 'Meme Công Sở', en: 'Office Meme' },
    content: {
      vi: 'Thứ Hai: "Tuần này quyết tâm làm xong sớm". Thứ Sáu 16:55: "Anh ơi fix nhẹ xíu trước khi deploy nhé!" 💀',
      en: 'Monday: "Zero stress week." Friday 4:55 PM: "Hey quick 5-minute hotfix before deploy!" 💀',
    },
    likes: 1240,
  },
  {
    id: 'chill_2',
    author: '@hoang_tra_sua',
    tag: { vi: 'Flash Sale', en: 'Flash Deal' },
    content: {
      vi: 'Voucher freeship trà sữa kem cheese còn 3 phút! Uống một ngụm là quên hết deadline! 🧋',
      en: 'Cheese-foam boba flash sale ends in 3 minutes! One sip erases all sprint stress! 🧋',
    },
    likes: 856,
  },
  {
    id: 'chill_3',
    author: '@cat_in_hoodie',
    tag: { vi: 'Video Thư Giãn', en: 'Cute Pets' },
    content: {
      vi: 'Mèo mướp ngủ gật trên bàn phím laptop giống hệt bạn lúc họp 2 tiếng chiều thứ Tư 🐱',
      en: 'Chubby tabby cat sleeping on a warm laptop—literally you during a 2-hour Wednesday sync 🐱',
    },
    likes: 3420,
  },
  {
    id: 'chill_4',
    author: '@alt_tab_master',
    tag: { vi: 'Bí kíp Sinh tồn', en: 'Pro Tip' },
    content: {
      vi: 'Luôn mở sẵn 1 file Excel đầy số liệu ở tab kế bên. Nghe tiếng bước chân Sếp là bấm [Tab] trong 0.2 giây! 📊',
      en: 'Always keep a busy spreadsheet tab open. Hear footsteps? Hit [Tab] in 0.2 seconds! 📊',
    },
    likes: 5190,
  },
  {
    id: 'chill_5',
    author: '@dalat_chill',
    tag: { vi: 'Du lịch', en: 'Travel' },
    content: {
      vi: 'Review homestay săn mây Đà Lạt cuối tuần: Tắt Slack, hít thở không khí lạnh 16 độ 🌲',
      en: 'Weekend cabin in the pine hills: Slack muted, hot cocoa, crisp 16°C mountain breeze 🌲',
    },
    likes: 2110,
  },
  {
    id: 'chill_6',
    author: '@hr_tu_tam',
    tag: { vi: 'Chuyện văn phòng', en: 'Office Lore' },
    content: {
      vi: 'Khi công ty bảo "Chúng ta là một gia đình" nghĩa là cuối tuần này có khả năng phải dọn nhà giúp sếp 😂',
      en: 'When the all-hands deck says "We are family", check your weekend calendar immediately 😂',
    },
    likes: 4080,
  },
];
