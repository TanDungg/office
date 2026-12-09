import { CharacterId, LocalizedText } from '../engine/types';
import {
  DEBUG_PUZZLES,
  DebugPuzzle,
  generateSpreadsheetPuzzle,
  SpreadsheetPuzzle,
} from '../game3d/workTasksData';

export { DEBUG_PUZZLES, generateSpreadsheetPuzzle };
export type { DebugPuzzle, SpreadsheetPuzzle };

export interface TacticalChoice {
  label: LocalizedText;
  kpiDelta: number;
  stressDelta: number;
  suspicionDelta: number;
  teamDelta: number;
  feedback: LocalizedText;
}

// ==========================================
// 1. ENGINEERING (IT Lập trình / DevOps)
// ==========================================

export interface PrReviewCase {
  id: string;
  author: string;
  branch: string;
  title: LocalizedText;
  diffLines: string[];
  shouldApprove: boolean;
  explanation: LocalizedText;
  kpiReward: number;
}

export const PR_REVIEW_CASES: PrReviewCase[] = [
  {
    id: 'pr_secret_key',
    author: 'intern_nam',
    branch: 'feat/payment-vnpay',
    title: { vi: 'PR #412: Thêm cấu hình cổng VNPay', en: 'PR #412: Add VNPay Gateway Config' },
    diffLines: [
      '+ const VNPAY_TMN = "PROD_29481";',
      '+ const VNPAY_SECRET = "sk_live_9918273645abcd";',
      '+ export const payConfig = { VNPAY_TMN, VNPAY_SECRET };',
    ],
    shouldApprove: false,
    explanation: {
      vi: 'Lộ Secret Key live cứng ngay trong source frontend! Phải đưa vào biến môi trường server.',
      en: 'Hardcoded live secret key in frontend repo! Must live in server env vars.',
    },
    kpiReward: 20,
  },
  {
    id: 'pr_param_sql',
    author: 'lead_tuan',
    branch: 'fix/user-lookup',
    title: { vi: 'PR #415: Truy vấn tài khoản an toàn', en: 'PR #415: Safe Account Query' },
    diffLines: [
      '- db.query("SELECT * FROM users WHERE email = \'" + email + "\'")',
      '+ db.prepare("SELECT id, username FROM users WHERE email = ?").get(email)',
    ],
    shouldApprove: true,
    explanation: {
      vi: 'Chuẩn! Chuyển sang parameterized query chống SQL Injection và không SELECT password_hash.',
      en: 'Clean parameterized query preventing SQL injection without leaking sensitive fields.',
    },
    kpiReward: 18,
  },
  {
    id: 'pr_sql_concat',
    author: 'intern_nam',
    branch: 'feat/search-orders',
    title: { vi: 'PR #418: API Tìm kiếm đơn hàng', en: 'PR #418: Order Search Endpoint' },
    diffLines: [
      '+ const sql = `SELECT * FROM orders WHERE code LIKE \'%${req.query.q}%\'`;',
      '+ return db.raw(sql);',
    ],
    shouldApprove: false,
    explanation: {
      vi: 'Nguy hiểm SQL Injection khi nối thẳng req.query.q vào chuỗi SQL!',
      en: 'Direct SQL injection risk from interpolating req.query.q into raw SQL!',
    },
    kpiReward: 22,
  },
  {
    id: 'pr_cleanup_timer',
    author: 'peer_linh',
    branch: 'fix/toast-cleanup',
    title: { vi: 'PR #421: Dọn timer khi unmount Toast', en: 'PR #421: Cleanup Toast Interval' },
    diffLines: [
      '+ useEffect(() => {',
      '+   const id = window.setInterval(pollStatus, 5000);',
      '+   return () => window.clearInterval(id);',
      '+ }, []);',
    ],
    shouldApprove: true,
    explanation: {
      vi: 'Tốt! Đã có hàm cleanup clearInterval tránh memory leak khi đổi màn hình.',
      en: 'Great! Returning clearInterval prevents memory leaks on unmount.',
    },
    kpiReward: 18,
  },
  {
    id: 'pr_missing_await',
    author: 'intern_nam',
    branch: 'fix/save-profile',
    title: { vi: 'PR #425: Lưu hồ sơ trước khi chuyển trang', en: 'PR #425: Save Before Redirect' },
    diffLines: [
      '+ async function onSubmit(data) {',
      '+   api.updateProfile(data);',
      '+   navigate("/home");',
      '+ }',
    ],
    shouldApprove: false,
    explanation: {
      vi: 'Thiếu `await` trước api.updateProfile(data) nên trang chuyển hướng trước khi API lưu xong!',
      en: 'Missing `await` before api.updateProfile(data)—redirect fires before save finishes!',
    },
    kpiReward: 20,
  },
  {
    id: 'pr_zod_validate',
    author: 'lead_tuan',
    branch: 'chore/strict-zod',
    title: { vi: 'PR #429: Validate payload nạp ví', en: 'PR #429: Validate Wallet Topup' },
    diffLines: [
      '+ const schema = z.object({ amount: z.number().int().positive().max(50_000_000) });',
      '+ const parsed = schema.parse(req.body);',
    ],
    shouldApprove: true,
    explanation: {
      vi: 'Chặt chẽ! Chặn số âm và giới hạn hạn mức bằng Zod trước khi xử lý.',
      en: 'Solid validation! Rejects negative/float amounts with clear upper bounds.',
    },
    kpiReward: 18,
  },
];

export interface OpsIncidentCase {
  id: string;
  severity: 'SEV-1' | 'SEV-2';
  service: string;
  metrics: string;
  prompt: LocalizedText;
  choices: TacticalChoice[];
}

export const OPS_INCIDENT_CASES: OpsIncidentCase[] = [
  {
    id: 'ops_cpu_spike',
    severity: 'SEV-1',
    service: 'api-checkout',
    metrics: 'CPU 98% • p99 Latency 4.2s • 502 Errors: 14%',
    prompt: {
      vi: 'Server thanh toán vừa vọt CPU 98% sau bản deploy 10 phút trước!',
      en: 'Checkout API CPU spiked to 98% right after a deploy 10 mins ago!',
    },
    choices: [
      {
        label: { vi: 'Rollback ngay về tag ổn định trước & lấy heap dump', en: 'Rollback to previous stable release & capture dump' },
        kpiDelta: 24,
        stressDelta: 4,
        suspicionDelta: -8,
        teamDelta: 6,
        feedback: { vi: 'Hệ thống hồi phục sau 45s! (+24 KPI)', en: 'Recovered in 45s! (+24 KPI)' },
      },
      {
        label: { vi: 'Im lặng tắt cảnh báo Slack rồi restart từng pod cầu may', en: 'Mute Slack alerts and blindly restart pods' },
        kpiDelta: 0,
        stressDelta: 12,
        suspicionDelta: 14,
        teamDelta: -8,
        feedback: { vi: 'Lỗi tái phát sau 2 phút, khách hàng la ó!', en: 'Issue returned in 2 mins, customers angry!' },
      },
      {
        label: { vi: 'Scale nóng thêm node tạm + mở War Room với Tech Lead', en: 'Autoscale temp nodes + call Lead for root cause' },
        kpiDelta: 18,
        stressDelta: 7,
        suspicionDelta: -4,
        teamDelta: 8,
        feedback: { vi: 'Giữ được uptime và cả team cùng tìm ra bug! (+18 KPI)', en: 'Saved uptime with team support! (+18 KPI)' },
      },
    ],
  },
  {
    id: 'ops_db_lock',
    severity: 'SEV-1',
    service: 'postgres-primary',
    metrics: 'Active Connections: 198/200 • Deadlock detected',
    prompt: {
      vi: 'Database chính bị kẹt connection pool do script báo cáo chạy full table scan!',
      en: 'Primary DB connection pool exhausted due to an unindexed report query!',
    },
    choices: [
      {
        label: { vi: 'Kill query chạy lâu & chuyển báo cáo sang Read-Replica', en: 'Terminate blocking query & route reports to Read-Replica' },
        kpiDelta: 25,
        stressDelta: 3,
        suspicionDelta: -7,
        teamDelta: 5,
        feedback: { vi: 'Xử lý chuẩn SRE! Connection pool thông thoáng (+25 KPI)', en: 'Textbook SRE fix! Pool cleared (+25 KPI)' },
      },
      {
        label: { vi: 'Reboot cứng toàn bộ Postgres Primary giữa giờ cao điểm', en: 'Hard reboot Postgres Primary mid-peak' },
        kpiDelta: 0,
        stressDelta: 14,
        suspicionDelta: 16,
        teamDelta: -10,
        feedback: { vi: 'Rớt kết nối toàn công ty 5 phút! (+16 Nghi ngờ)', en: 'Company-wide 5m outage! (+16 Suspicion)' },
      },
    ],
  },
  {
    id: 'ops_redis_cache',
    severity: 'SEV-2',
    service: 'redis-session',
    metrics: 'Memory 99% • Cache Hit Rate dropped 94% → 12%',
    prompt: {
      vi: 'Redis hết RAM do ai đó set key session không có TTL (hạn hết hạn)!',
      en: 'Redis OOM because session keys were written without TTL expiration!',
    },
    choices: [
      {
        label: { vi: 'Bật volatile-lru policy + vá code đặt TTL 24h', en: 'Enable eviction policy + patch 24h TTL on session keys' },
        kpiDelta: 22,
        stressDelta: 4,
        suspicionDelta: -6,
        teamDelta: 5,
        feedback: { vi: 'Cache Hit Rate phục hồi về 92%! (+22 KPI)', en: 'Cache hit rate restored! (+22 KPI)' },
      },
      {
        label: { vi: 'Xóa sạch FLUSHALL Redis làm toàn bộ user bị văng đăng nhập', en: 'Run FLUSHALL wiping every active user session' },
        kpiDelta: 6,
        stressDelta: 10,
        suspicionDelta: 10,
        teamDelta: -6,
        feedback: { vi: 'Hết OOM nhưng CSKH ngập ticket khiếu nại!', en: 'OOM fixed but Support flooded with logout tickets!' },
      },
    ],
  },
  {
    id: 'ops_ssl_expiry',
    severity: 'SEV-2',
    service: 'api-gateway',
    metrics: 'Certbot Alert: SSL expires in 4 hours',
    prompt: {
      vi: 'Chứng chỉ SSL domain chính chuẩn bị hết hạn trong 4 tiếng nữa!',
      en: 'Main API TLS certificate expires in 4 hours!',
    },
    choices: [
      {
        label: { vi: 'Gia hạn certbot ngay & kiểm tra cron auto-renew', en: 'Renew SSL cert now & fix auto-renew cron' },
        kpiDelta: 20,
        stressDelta: 2,
        suspicionDelta: -6,
        teamDelta: 4,
        feedback: { vi: 'Chặn kịp sự cố bảo mật trước khi xảy ra! (+20 KPI)', en: 'Prevented outage proactively! (+20 KPI)' },
      },
      {
        label: { vi: 'Để mai tính, chắc không sao đâu', en: 'Ignore until tomorrow morning' },
        kpiDelta: 0,
        stressDelta: 10,
        suspicionDelta: 15,
        teamDelta: -5,
        feedback: { vi: 'Tối app khách hàng báo lỗi đỏ chứng chỉ!', en: 'App threw red SSL warnings tonight!' },
      },
    ],
  },
];

// ==========================================
// 2. FINANCE / ACCOUNTING (Kế toán / Tài chính)
// ==========================================

export interface VatInvoiceCase {
  id: string;
  vendorName: string;
  taxCode: string;
  vatRate: number; // 8 or 10 (%)
  subtotalVnd: number;
  statedVatVnd: number;
  statedTotalVnd: number;
  isValid: boolean;
  clue: LocalizedText;
  kpiReward: number;
}

export const VAT_INVOICE_CASES: VatInvoiceCase[] = [
  {
    id: 'vat_valid_cloud',
    vendorName: 'Viettel IDC Cloud',
    taxCode: '0100109106',
    vatRate: 10,
    subtotalVnd: 12_000_000,
    statedVatVnd: 1_200_000,
    statedTotalVnd: 13_200_000,
    isValid: true,
    clue: {
      vi: 'MST 10 số hợp lệ, thuế VAT 10% đúng chuẩn (1.200.000₫) → Tổng 13.200.000₫ khớp.',
      en: 'Valid 10-digit Tax ID, 10% VAT math exact ($1,200 + $120 = $1,320).',
    },
    kpiReward: 19,
  },
  {
    id: 'vat_bad_math_8pct',
    vendorName: 'Công ty VPP Ánh Dương',
    taxCode: '0314829104',
    vatRate: 8,
    subtotalVnd: 5_000_000,
    statedVatVnd: 500_000,
    statedTotalVnd: 5_500_000,
    isValid: false,
    clue: {
      vi: 'Hóa đơn ghi thuế suất 8% nhưng lại tính tiền VAT 10% (500k thay vì 400k)!',
      en: 'Invoice declares 8% VAT rate yet charged 10% (500k instead of 400k)!',
    },
    kpiReward: 22,
  },
  {
    id: 'vat_missing_taxcode',
    vendorName: 'Cửa hàng Tạp Hóa Tự Phát',
    taxCode: '010293 (Thiếu số)',
    vatRate: 10,
    subtotalVnd: 4_500_000,
    statedVatVnd: 450_000,
    statedTotalVnd: 4_950_000,
    isValid: false,
    clue: {
      vi: 'Mã số thuế doanh nghiệp Việt Nam phải đủ 10 hoặc 13 ký tự! Hóa đơn này không hợp lệ khấu trừ.',
      en: 'Incomplete Tax ID! Vietnamese VAT Tax IDs must be 10 or 13 digits.',
    },
    kpiReward: 20,
  },
  {
    id: 'vat_valid_8pct_stationery',
    vendorName: 'Siêu thị Điện Máy Xanh B2B',
    taxCode: '0310618188',
    vatRate: 8,
    subtotalVnd: 10_000_000,
    statedVatVnd: 800_000,
    statedTotalVnd: 10_800_000,
    isValid: true,
    clue: {
      vi: 'Hóa đơn điện tử đủ MST 10 số, 8% của 10tr = 800k → Tổng 10.800.000₫ chính xác!',
      en: 'Valid e-invoice: 8% VAT on 10M = 800k, total 10.8M matches!',
    },
    kpiReward: 18,
  },
  {
    id: 'vat_total_mismatch',
    vendorName: 'Công ty Sự Kiện Sao Mai',
    taxCode: '0309988776',
    vatRate: 10,
    subtotalVnd: 20_000_000,
    statedVatVnd: 2_000_000,
    statedTotalVnd: 23_500_000,
    isValid: false,
    clue: {
      vi: 'Cộng sai tổng thanh toán! 20.000.000 + 2.000.000 = 22.000.000₫, không phải 23.500.000₫!',
      en: 'Invoice total mismatch! 20M + 2M = 22M, not 23.5M!',
    },
    kpiReward: 22,
  },
  {
    id: 'vat_valid_agency',
    vendorName: 'Nova Digital Agency JSC',
    taxCode: '0315223344',
    vatRate: 10,
    subtotalVnd: 15_000_000,
    statedVatVnd: 1_500_000,
    statedTotalVnd: 16_500_000,
    isValid: true,
    clue: {
      vi: 'Khớp số liệu hoàn toàn (15tr + 1.5tr = 16.5tr). Được phép hạch toán chi phí hợp lệ.',
      en: 'All figures match (15M + 1.5M = 16.5M). Valid tax deduction.',
    },
    kpiReward: 18,
  },
];

export interface ExpenseClaimCase {
  id: string;
  requesterId: CharacterId;
  category: LocalizedText;
  amountVnd: number;
  note: LocalizedText;
  receiptAttached: boolean;
  shouldApprove: boolean;
  clue: LocalizedText;
  kpiReward: number;
}

export const EXPENSE_CLAIM_CASES: ExpenseClaimCase[] = [
  {
    id: 'exp_grab_ot',
    requesterId: 'peer_linh',
    category: { vi: 'Taxi về nhà sau 21h OT', en: 'Late Night OT Ride' },
    amountVnd: 145_000,
    note: {
      vi: 'Ở lại trực chiến chiến dịch Flash Sale tới 21:30, có hóa đơn điện tử Grab.',
      en: 'Worked until 9:30 PM on Flash Sale release; Grab e-receipt attached.',
    },
    receiptAttached: true,
    shouldApprove: true,
    clue: {
      vi: 'Đúng chính sách OT sau 21h và có hóa đơn đính kèm đầy đủ.',
      en: 'Meets post-9 PM OT policy with valid e-receipt.',
    },
    kpiReward: 18,
  },
  {
    id: 'exp_no_receipt_vip',
    requesterId: 'intern_nam',
    category: { vi: 'Tiếp khách không rõ đối tác', en: 'Unverified Client Dinner' },
    amountVnd: 4_800_000,
    note: {
      vi: 'Đi ăn lẩu với "bạn bên đối tác", làm mất hóa đơn đỏ, xin duyệt thanh toán tiền mặt.',
      en: 'Hotpot dinner, lost VAT receipt, requesting cash reimbursement.',
    },
    receiptAttached: false,
    shouldApprove: false,
    clue: {
      vi: 'Khoản > 200k bắt buộc phải có hóa đơn tài chính và danh sách đối tác duyệt trước!',
      en: 'Expenses over policy threshold require VAT invoice and pre-approval!',
    },
    kpiReward: 20,
  },
  {
    id: 'exp_team_coffee_valid',
    requesterId: 'lead_tuan',
    category: { vi: 'Trà chiều Sprint Review (12 người)', en: 'Sprint Review Refreshments (12 pax)' },
    amountVnd: 540_000,
    note: {
      vi: '45k/người (trong định mức 50k/người), có hóa đơn VAT cửa hàng và chữ ký Manager.',
      en: '45k/person (under 50k limit), VAT receipt and Manager sign-off attached.',
    },
    receiptAttached: true,
    shouldApprove: true,
    clue: {
      vi: 'Đúng định mức 50k/người, đủ chứng từ và người duyệt.',
      en: 'Within 50k/head cap with full invoice & approval.',
    },
    kpiReward: 18,
  },
  {
    id: 'exp_personal_gadget',
    requesterId: 'client_bao',
    category: { vi: 'Mua tai nghe chống ồn cá nhân', en: 'Personal Noise-Canceling Headphones' },
    amountVnd: 6_500_000,
    note: {
      vi: 'Đặt mua từ tài khoản cá nhân ngoài quy trình mua sắm IT, không có PO duyệt.',
      en: 'Purchased personally bypassing IT procurement, no Purchase Order.',
    },
    receiptAttached: true,
    shouldApprove: false,
    clue: {
      vi: 'Tài sản thiết bị > 3tr phải đi qua quy trình PO của phòng IT & Thu mua!',
      en: 'Hardware > 3M requires official IT Purchase Order!',
    },
    kpiReward: 20,
  },
];

// ==========================================
// 3. MARKETING / GROWTH (Performance & Brand)
// ==========================================

export interface AdsCampaignCase {
  id: string;
  platform: 'Meta Ads' | 'TikTok Ads' | 'Google Search';
  goal: LocalizedText;
  adSets: Array<{
    name: string;
    spendVnd: number;
    ctr: string;
    roas: number;
  }>;
  choices: TacticalChoice[];
}

export const ADS_CAMPAIGN_CASES: AdsCampaignCase[] = [
  {
    id: 'ads_flash_sale',
    platform: 'Meta Ads',
    goal: { vi: 'Mục tiêu: Hòa vốn ROAS >= 2.5 • Ngân sách ngày 5.000.000₫', en: 'Target ROAS >= 2.5 • Daily Budget 5M' },
    adSets: [
      { name: 'Set A: Lookalike Buyers 1%', spendVnd: 2_000_000, ctr: '3.2%', roas: 4.1 },
      { name: 'Set B: Broad Video 18-35', spendVnd: 2_200_000, ctr: '0.6%', roas: 0.8 },
      { name: 'Set C: Retargeting Giỏ Hàng', spendVnd: 800_000, ctr: '4.5%', roas: 5.4 },
    ],
    choices: [
      {
        label: { vi: 'Tắt ngay Set B (ROAS 0.8) & dồn ngân sách sang Set A + Retargeting C', en: 'Pause Set B (0.8 ROAS) & scale Set A + Retargeting C' },
        kpiDelta: 24,
        stressDelta: 3,
        suspicionDelta: -8,
        teamDelta: 5,
        feedback: { vi: 'ROAS tổng tăng từ 2.4 lên 4.4 ngay trong chiều! (+24 KPI)', en: 'Blended ROAS surged to 4.4! (+24 KPI)' },
      },
      {
        label: { vi: 'Tăng x2 tiền cho Set B vì tiêu được nhiều tiền nhất', en: 'Double budget on Set B because it spends fastest' },
        kpiDelta: 0,
        stressDelta: 10,
        suspicionDelta: 14,
        teamDelta: -5,
        feedback: { vi: 'Đốt sạch 4 triệu vào nhóm lỗ ROAS 0.8! Sếp Mai kế toán gào thét!', en: 'Burned budget on a 0.8 ROAS loser!' },
      },
    ],
  },
  {
    id: 'ads_tiktok_fatigue',
    platform: 'TikTok Ads',
    goal: { vi: 'Cảnh báo: Frequency chạm 4.8 • CPA tăng 65% trong 3 ngày qua', en: 'Alert: Frequency 4.8 • CPA jumped +65%' },
    adSets: [
      { name: 'Video UGC Hook #1 (Cũ 3 tuần)', spendVnd: 3_000_000, ctr: '0.9%', roas: 1.4 },
      { name: 'Video Unboxing POV (Mới test)', spendVnd: 700_000, ctr: '3.8%', roas: 3.6 },
    ],
    choices: [
      {
        label: { vi: 'Creative Fatigue rồi! Nhân bản Video Unboxing POV + làm 3 hook 3s mới', en: 'Creative fatigue! Scale POV video & test 3 fresh 3s hooks' },
        kpiDelta: 23,
        stressDelta: 4,
        suspicionDelta: -7,
        teamDelta: 6,
        feedback: { vi: 'CPA giảm ngay 38%, cứu kịp KPI tuần! (+23 KPI)', en: 'CPA dropped 38%! (+23 KPI)' },
      },
      {
        label: { vi: 'Giữ nguyên Video #1, chỉ đổi tên chiến dịch cho hên', en: 'Keep stale Video #1 and only rename campaign' },
        kpiDelta: 0,
        stressDelta: 9,
        suspicionDelta: 12,
        teamDelta: -4,
        feedback: { vi: 'Chi phí chuyển đổi tiếp tục leo thang!', en: 'CPA kept climbing!' },
      },
    ],
  },
  {
    id: 'ads_search_wasted',
    platform: 'Google Search',
    goal: { vi: 'Phát hiện 40% click đến từ từ khóa "tải crack miễn phí"', en: '40% spend wasted on "free cracked download" queries' },
    adSets: [
      { name: 'Exact Match Brand', spendVnd: 1_200_000, ctr: '8.4%', roas: 6.0 },
      { name: 'Broad Match Phần Mềm', spendVnd: 1_800_000, ctr: '2.1%', roas: 0.5 },
    ],
    choices: [
      {
        label: { vi: 'Thêm danh sách Negative Keywords ("crack", "miễn phí") & thu hẹp Phrase Match', en: 'Add Negative Keywords ("crack", "free") & switch to Phrase Match' },
        kpiDelta: 24,
        stressDelta: 3,
        suspicionDelta: -7,
        teamDelta: 4,
        feedback: { vi: 'Tiết kiệm ngay 40% ngân sách rò rỉ! (+24 KPI)', en: 'Saved 40% wasted ad spend! (+24 KPI)' },
      },
      {
        label: { vi: 'Kệ, có nhiều click là báo cáo đẹp rồi', en: 'Leave it, raw clicks look nice on slides' },
        kpiDelta: 0,
        stressDelta: 8,
        suspicionDelta: 13,
        teamDelta: -6,
        feedback: { vi: 'Traffic rác 0 đơn hàng, Sales than trời!', en: 'Zero-conversion junk traffic!' },
      },
    ],
  },
];

export interface ContentBriefCase {
  id: string;
  product: LocalizedText;
  targetAudience: LocalizedText;
  options: Array<{
    label: LocalizedText;
    isWinning: boolean;
    reason: LocalizedText;
  }>;
  kpiReward: number;
}

export const CONTENT_BRIEF_CASES: ContentBriefCase[] = [
  {
    id: 'cnt_coffee_office',
    product: { vi: 'Cold Brew Đóng Chai Giao Sáng', en: 'Morning Bottled Cold Brew' },
    targetAudience: { vi: 'Dân văn phòng 23-32 tuổi hay buồn ngủ đầu ca', en: 'Sleepy office workers aged 23-32' },
    options: [
      {
        label: {
          vi: '"9h sáng mắt díp vì 3 cuộc họp? Mở nắp Cold Brew ủ 18 tiếng — Tỉnh liền sau 5 phút!"',
          en: '"9 AM meeting zombie? Crack an 18h-steeped Cold Brew — sharp focus in 5 mins!"',
        },
        isWinning: true,
        reason: {
          vi: 'Đánh trúng nỗi đau 9h sáng của dân công sở + nêu rõ USP ủ 18h hợp lệ!',
          en: 'Nails real 9 AM office pain point + clean USP!',
        },
      },
      {
        label: {
          vi: '"Uống 1 chai đảm bảo chữa khỏi 100% bệnh mất ngủ & tăng IQ gấp 10 lần!!!"',
          en: '"Guaranteed 100% medical cure for fatigue & 10x your IQ overnight!!!"',
        },
        isWinning: false,
        reason: {
          vi: 'Vi phạm nặng chính sách Quảng cáo (cam kết y tế/phóng đại quá mức) — Chết tài khoản ngay!',
          en: 'Violates Ad Policy with exaggerated medical claims — instant account ban!',
        },
      },
      {
        label: {
          vi: '"Cà phê nước màu nâu có vị cà phê dùng để uống hàng ngày."',
          en: '"Brown liquid beverage that tastes like coffee for drinking."',
        },
        isWinning: false,
        reason: {
          vi: 'Quá nhạt nhẽo, không có hook 3 giây đầu, khách hàng lướt qua ngay!',
          en: 'Zero hook or insight—users scroll right past!',
        },
      },
    ],
    kpiReward: 20,
  },
  {
    id: 'cnt_ergo_chair',
    product: { vi: 'Ghế Công Thái Học Pro', en: 'Ergonomic Office Chair Pro' },
    targetAudience: { vi: 'Dev & Designer ngồi code/vẽ 9 tiếng/ngày', en: 'Devs & Designers sitting 9h/day' },
    options: [
      {
        label: {
          vi: '"Thắt lưng 26 tuổi nhưng đau như 62? Thử tựa lưng 3 vùng nâng đỡ cột sống chuẩn chỉnh."',
          en: '"26 years old with a 62-year-old lower back? Meet adaptive 3-zone lumbar support."',
        },
        isWinning: true,
        reason: {
          vi: 'Insight "lưng 26 nhưng đau như 62" cực kỳ viral đúng tệp Dev/Design!',
          en: 'Relatable spine-pain hook drives huge CTR among desk workers!',
        },
      },
      {
        label: {
          vi: '"Bạn béo và gù lưng xấu xí quá đúng không? Mua ghế ngay đi!"',
          en: '"You look hunched and ugly right now! Buy this chair immediately!"',
        },
        isWinning: false,
        reason: {
          vi: 'Body-shaming vi phạm chính sách nền tảng và gây phẫn nộ thương hiệu!',
          en: 'Personal attribute shaming violates ad policies & hurts brand!',
        },
      },
    ],
    kpiReward: 20,
  },
  {
    id: 'cnt_saas_b2b',
    product: { vi: 'Phần Mềm Chấm Công & Tính Lương Tự Động', en: 'Automated Payroll SaaS' },
    targetAudience: { vi: 'HR & Kế toán SME 30-150 nhân sự', en: 'HR & Finance teams at SMEs' },
    options: [
      {
        label: {
          vi: '"Hết cảnh ngày mùng 5 thức đêm soi 100 sheet Excel tính lương — Xuất phiếu lương 1 click!"',
          en: '"Stop spending payday nights debugging 100 Excel payroll sheets — 1-click payslips!"',
        },
        isWinning: true,
        reason: {
          vi: 'Đúng nỗi đau ngày tính lương của HR/Kế toán B2B!',
          en: 'Directly addresses B2B HR/Accounting payday pain!',
        },
      },
      {
        label: {
          vi: '"Phần mềm sử dụng công nghệ blockchain AI lượng tử 4.0 đột phá kỷ nguyên."',
          en: '"Quantum blockchain AI 4.0 synergy paradigm shift tool."',
        },
        isWinning: false,
        reason: {
          vi: 'Toàn từ sáo rỗng (buzzword), khách B2B không hiểu giải quyết được việc gì!',
          en: 'Pure buzzwords with zero concrete value prop!',
        },
      },
    ],
    kpiReward: 19,
  },
];

export interface SocialPrCase {
  id: string;
  characterId: CharacterId;
  channel: LocalizedText;
  comment: LocalizedText;
  replies: TacticalChoice[];
}

export const SOCIAL_PR_CASES: SocialPrCase[] = [
  {
    id: 'pr_angry_shipping',
    characterId: 'client_bao',
    channel: { vi: 'Fanpage • 420 lượt phẫn nộ', en: 'Fanpage • 420 Angry Reactions' },
    comment: {
      vi: 'Đặt đơn 4 ngày chưa thấy giao mà inbox page chỉ thấy bot trả lời tự động?! Làm ăn kiểu gì vậy?',
      en: 'Ordered 4 days ago, no delivery and your page only spams bot replies?! Terrible service!',
    },
    replies: [
      {
        label: {
          vi: 'Công khai xin lỗi chân thành, ghim mã voucher bù + inbox CSKH xử lý hỏa tốc trong 15p',
          en: 'Sincere public apology, direct CSKH follow-up within 15m + apology voucher',
        },
        kpiDelta: 22,
        stressDelta: 4,
        suspicionDelta: -6,
        teamDelta: 8,
        feedback: { vi: 'Khách hàng hạ hỏa và đổi thành review 5 sao! (+22 KPI)', en: 'Turned angry customer into a 5-star fan! (+22 KPI)' },
      },
      {
        label: {
          vi: 'Ẩn bình luận & block nick khách hàng cho sạch tường nhà',
          en: 'Hide comment and block the customer account',
        },
        kpiDelta: 0,
        stressDelta: 12,
        suspicionDelta: 15,
        teamDelta: -10,
        feedback: { vi: 'Khách chụp màn hình bóc phốt sang group 500k thành viên! Thảm họa PR!', en: 'Customer screenshotted the block and went viral! PR disaster!' },
      },
    ],
  },
  {
    id: 'pr_kol_drama',
    characterId: 'hr_lan',
    channel: { vi: 'TikTok Trend • Clip review trái chiều', en: 'TikTok • Viral Mixed Review' },
    comment: {
      vi: 'Một KOC 200k follow vừa đăng clip chê bao bì giao hàng bị móp khi vận chuyển.',
      en: 'A 200k-follower creator posted a clip about dented shipping boxes.',
    },
    replies: [
      {
        label: {
          vi: 'Duet cảm ơn góp ý, gửi hộp phiên bản chống sốc mới + tặng cộng đồng mã giảm giá',
          en: 'Gracious Duet thanking feedback, ship upgraded box + community promo code',
        },
        kpiDelta: 24,
        stressDelta: 5,
        suspicionDelta: -8,
        teamDelta: 10,
        feedback: { vi: 'Biến khủng hoảng thành chiến dịch viral tích cực! (+24 KPI)', en: 'Flipped criticism into viral brand goodwill! (+24 KPI)' },
      },
      {
        label: {
          vi: 'Thuê seeding vào chửi ngược lại KOC đó câu view', en: 'Hire comment bots to attack the creator back',
        },
        kpiDelta: 0,
        stressDelta: 11,
        suspicionDelta: 14,
        teamDelta: -9,
        feedback: { vi: 'Bị bóc seeding bẩn, rớt uy tín thương hiệu!', en: 'Caught astroturfing—brand trust tanked!' },
      },
    ],
  },
];
