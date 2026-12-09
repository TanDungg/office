import { CharacterId, LocalizedText } from '../engine/types';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pickOne<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function shuffle<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export interface CodeBugRound {
  id: string;
  fileName: string;
  lines: string[];
  buggyLineIndex: number;
  hint: LocalizedText;
  kpiReward: number;
}

const CODE_FN_NAMES = [
  'calcBonus',
  'applyPromo',
  'chargeWallet',
  'fetchUserOrder',
  'syncStockQty',
  'verifyToken',
];

export function generateCodeBugRound(): CodeBugRound {
  const fn = pickOne(CODE_FN_NAMES);
  const val = randInt(5, 35) * 10;
  const pattern = randInt(0, 7);

  if (pattern === 0) {
    return {
      id: `bug_${Date.now()}_${Math.random()}`,
      fileName: 'billing.ts',
      lines: [
        `function ${fn}(amount: number) {`,
        `  if (amount <= 0) return 0;`,
        `  const res = amount * 0.15;`,
        `  console.log(res); // missing return!`,
        `}`,
      ],
      buggyLineIndex: 3,
      hint: { vi: 'Thiếu return res — hàm trả về undefined!', en: 'Missing return statement!' },
      kpiReward: 18,
    };
  }
  if (pattern === 1) {
    return {
      id: `bug_${Date.now()}_${Math.random()}`,
      fileName: 'auth.ts',
      lines: [
        `export function ${fn}(role: string) {`,
        `  const isAdmin = role === 'owner';`,
        `  if (role = 'admin') return true; // '=' assigns!`,
        `  return isAdmin;`,
        `}`,
      ],
      buggyLineIndex: 2,
      hint: { vi: 'Dùng "=" gán biến thay vì "===" khiến ai cũng là Admin!', en: 'Used assignment "=" instead of "==="!' },
      kpiReward: 18,
    };
  }
  if (pattern === 2) {
    return {
      id: `bug_${Date.now()}_${Math.random()}`,
      fileName: 'orders.repo.ts',
      lines: [
        `async function ${fn}(code: string) {`,
        `  const table = 'orders';`,
        `  const sql = \`SELECT * FROM \${table} WHERE id = '\${code}'\`;`,
        `  return db.query(sql);`,
        `}`,
      ],
      buggyLineIndex: 2,
      hint: { vi: 'Lỗi SQL Injection do nối chuỗi trực tiếp!', en: 'SQL Injection via string interpolation!' },
      kpiReward: 20,
    };
  }
  if (pattern === 3) {
    return {
      id: `bug_${Date.now()}_${Math.random()}`,
      fileName: 'cart.ts',
      lines: [
        `function ${fn}(items: number[]) {`,
        `  let total = 0;`,
        `  for (let i = 0; i <= items.length; i++) {`,
        `    total += items[i];`,
        `  }`,
        `}`,
      ],
      buggyLineIndex: 2,
      hint: { vi: 'Lỗi Off-by-one (<= length) làm total thành NaN!', en: 'Off-by-one <= items.length produces NaN!' },
      kpiReward: 18,
    };
  }
  if (pattern === 4) {
    return {
      id: `bug_${Date.now()}_${Math.random()}`,
      fileName: 'worker.ts',
      lines: [
        `async function ${fn}(id: string) {`,
        `  const row = await cache.get(id);`,
        `  const fee = row ? ${val} : 0;`,
        `  const saved = db.save({ id, fee }); // forgot await!`,
        `  return saved;`,
      ],
      buggyLineIndex: 3,
      hint: { vi: 'Quên await db.save() nên trả về Promise rỗng!', en: 'Missing await on db.save()!' },
      kpiReward: 18,
    };
  }
  if (pattern === 5) {
    return {
      id: `bug_${Date.now()}_${Math.random()}`,
      fileName: 'profile.ts',
      lines: [
        `function ${fn}(user?: { name?: string }) {`,
        `  const fallback = 'Guest';`,
        `  const upper = user.name.toUpperCase();`,
        `  return upper || fallback;`,
        `}`,
      ],
      buggyLineIndex: 2,
      hint: { vi: 'Thiếu Optional Chaining (?.) gây crash khi user null!', en: 'Missing optional chaining (?.) crashes on undefined!' },
      kpiReward: 18,
    };
  }
  if (pattern === 6) {
    return {
      id: `bug_${Date.now()}_${Math.random()}`,
      fileName: 'retry.ts',
      lines: [
        `function ${fn}(tries = 3) {`,
        `  while (tries > 0) {`,
        `    pingServer(${val});`,
        `  } // tries never decrements!`,
        `  return true;`,
      ],
      buggyLineIndex: 1,
      hint: { vi: 'Vòng lặp vô tận while(tries > 0) treo CPU 100%!', en: 'Infinite while loop freezes CPU at 100%!' },
      kpiReward: 19,
    };
  }

  return {
    id: `bug_${Date.now()}_${Math.random()}`,
    fileName: 'secrets.ts',
    lines: [
      `export function ${fn}() {`,
      `  const env = process.env.NODE_ENV;`,
      `  const apiKey = 'sk_live_9981_SECRET_KEY';`,
      `  return { env, apiKey };`,
      `}`,
    ],
    buggyLineIndex: 2,
    hint: { vi: 'Hardcode API Key bí mật trực tiếp trong source code!', en: 'Hardcoded secret API key in source!' },
    kpiReward: 20,
  };
}

export interface ServerNode {
  id: string;
  label: string;
  cpuPct: number;
  hot: boolean;
  fixed: boolean;
}

export interface ServerRackRound {
  id: string;
  nodes: ServerNode[];
  hotCount: number;
  kpiReward: number;
}

const SERVER_LABELS = ['API-1', 'DB-MAIN', 'AUTH', 'REDIS', 'PAY-GW', 'CDN', 'QUEUE', 'MAIL', 'LOG'];

export function generateServerRackRound(): ServerRackRound {
  const hotTargetCount = randInt(2, 3);
  const pickedHot = new Set(shuffle(SERVER_LABELS).slice(0, hotTargetCount));
  const nodes: ServerNode[] = SERVER_LABELS.map((label) => {
    const isHot = pickedHot.has(label);
    return {
      id: label,
      label,
      cpuPct: isHot ? randInt(94, 99) : randInt(16, 46),
      hot: isHot,
      fixed: false,
    };
  });

  return {
    id: `srv_${Date.now()}_${Math.random()}`,
    nodes,
    hotCount: hotTargetCount,
    kpiReward: 22,
  };
}

export interface VatInvoiceRound {
  id: string;
  vendor: string;
  taxCode: string;
  vatRate: number;
  subtotalVnd: number;
  vatVnd: number;
  totalVnd: number;
  isValid: boolean;
  clue: LocalizedText;
  kpiReward: number;
}

const VAT_VENDORS = [
  'Công ty CP Hạ Tầng Số VN',
  'TNHH Thiết Bị Văn Phòng An Phát',
  'CloudData Services Việt Nam',
  'Nhà hàng Phố Cổ Catering',
  'Logistics Express Sài Gòn',
  'TNHH Nội Thất Công Sở Xanh',
  'FPT Telecom Doanh Nghiệp',
  'TNHH In Ấn Minh Khôi',
];

export function generateVatInvoiceRound(): VatInvoiceRound {
  const vendor = pickOne(VAT_VENDORS);
  const vatRate = pickOne([8, 10]);
  const subtotalVnd = randInt(2, 24) * 500_000;
  const exactVat = Math.round((subtotalVnd * vatRate) / 100);
  const exactTotal = subtotalVnd + exactVat;

  const isValid = Math.random() < 0.5;
  let taxCode = `03${randInt(10000000, 99999999)}`;
  let vatVnd = exactVat;
  let totalVnd = exactTotal;
  let clue: LocalizedText = {
    vi: `Hóa đơn chuẩn 100% (${vatRate}% VAT = ${exactVat.toLocaleString('vi-VN')}₫)`,
    en: `Valid invoice (${vatRate}% VAT matches total)`,
  };

  if (!isValid) {
    const flaw = randInt(0, 2);
    if (flaw === 0) {
      vatVnd = exactVat + pickOne([-150_000, 100_000, 250_000]);
      totalVnd = subtotalVnd + vatVnd;
      clue = {
        vi: `Thuế VAT ${vatRate}% phải là ${exactVat.toLocaleString('vi-VN')}₫, hóa đơn ghi ${vatVnd.toLocaleString('vi-VN')}₫!`,
        en: `Expected ${vatRate}% VAT of ${exactVat.toLocaleString('vi-VN')}, invoice shows wrong VAT!`,
      };
    } else if (flaw === 1) {
      totalVnd = exactTotal + pickOne([200_000, -100_000, 500_000]);
      clue = {
        vi: `Tổng cộng sai! ${subtotalVnd.toLocaleString('vi-VN')} + ${exactVat.toLocaleString('vi-VN')} ≠ ${totalVnd.toLocaleString('vi-VN')}`,
        en: 'Invoice grand total does not equal subtotal + VAT!',
      };
    } else {
      taxCode = '0318-THIẾU';
      clue = {
        vi: 'Mã số thuế (MST) bị lỗi hoặc thiếu chữ số hợp lệ!',
        en: 'Invalid or incomplete company Tax ID!',
      };
    }
  }

  return {
    id: `vat_${Date.now()}_${Math.random()}`,
    vendor,
    taxCode,
    vatRate,
    subtotalVnd,
    vatVnd,
    totalVnd,
    isValid,
    clue,
    kpiReward: 18,
  };
}

export interface ExpenseVoucherRound {
  id: string;
  requesterId: CharacterId;
  category: LocalizedText;
  amountVnd: number;
  limitVnd: number;
  receiptAttached: boolean;
  shouldApprove: boolean;
  clue: LocalizedText;
  kpiReward: number;
}

const EXPENSE_REQUESTERS: CharacterId[] = [
  'intern_nam',
  'peer_linh',
  'lead_tuan',
  'hr_lan',
  'client_bao',
];

const EXPENSE_CATS: Array<{ label: LocalizedText; limitVnd: number }> = [
  { label: { vi: 'Đặt xe đi gặp khách', en: 'Client Taxi Ride' }, limitVnd: 1_000_000 },
  { label: { vi: 'Tiếp khách & Café', en: 'Client Hospitality' }, limitVnd: 2_000_000 },
  { label: { vi: 'Mua bản quyền phần mềm', en: 'Software License' }, limitVnd: 3_000_000 },
  { label: { vi: 'Văn phòng phẩm Team', en: 'Office Supplies' }, limitVnd: 1_500_000 },
];

export function generateExpenseVoucherRound(): ExpenseVoucherRound {
  const requesterId = pickOne(EXPENSE_REQUESTERS);
  const cat = pickOne(EXPENSE_CATS);
  const shouldApprove = Math.random() < 0.5;

  let receiptAttached = true;
  let amountVnd = Math.round((cat.limitVnd * randInt(4, 9)) / 10 / 50_000) * 50_000;
  let clue: LocalizedText = {
    vi: 'Đủ chứng từ hóa đơn & nằm trong hạn mức quy chế!',
    en: 'Receipt attached and within company spending cap!',
  };

  if (!shouldApprove) {
    if (Math.random() < 0.5) {
      receiptAttached = false;
      clue = {
        vi: 'Không có hóa đơn chứng từ — Không được giải ngân!',
        en: 'Missing receipt — out-of-policy payout!',
      };
    } else {
      amountVnd = cat.limitVnd + randInt(2, 6) * 250_000;
      clue = {
        vi: `Vượt hạn mức chi (${cat.limitVnd.toLocaleString('vi-VN')}₫)! Cần Giám đốc ký thêm.`,
        en: `Exceeds policy limit (${cat.limitVnd.toLocaleString('vi-VN')})!`,
      };
    }
  }

  return {
    id: `exp_${Date.now()}_${Math.random()}`,
    requesterId,
    category: cat.label,
    amountVnd,
    limitVnd: cat.limitVnd,
    receiptAttached,
    shouldApprove,
    clue,
    kpiReward: 18,
  };
}

export interface AdSetItem {
  id: string;
  name: string;
  platform: string;
  spendLabel: string;
  roas: number;
  paused: boolean;
}

export interface AdsCampaignRound {
  id: string;
  ads: AdSetItem[];
  kpiReward: number;
}

const AD_NAMES = [
  'Video Hook 3s',
  'Reels UGC Review',
  'Carousel Bestseller',
  'Lookalike 1% VIP',
  'Flash Sale 12H',
  'Remarketing Cart',
];

export function generateAdsCampaignRound(): AdsCampaignRound {
  const names = shuffle(AD_NAMES).slice(0, 4);
  const losingIdx = randInt(0, 3);
  let winningIdx = randInt(0, 3);
  if (winningIdx === losingIdx) winningIdx = (losingIdx + 1) % 4;

  const ads: AdSetItem[] = names.map((name, i) => {
    let roas: number;
    if (i === losingIdx) {
      roas = Number((randInt(5, 16) / 10).toFixed(1));
    } else if (i === winningIdx) {
      roas = Number((randInt(25, 52) / 10).toFixed(1));
    } else {
      roas = Number((randInt(8, 44) / 10).toFixed(1));
      if (roas >= 1.9 && roas <= 2.1) roas = 2.4;
    }

    return {
      id: `ad_${i}`,
      name,
      platform: pickOne(['TikTok', 'Meta', 'Google']),
      spendLabel: `${randInt(3, 18) * 100}k/d`,
      roas,
      paused: false,
    };
  });

  return {
    id: `ads_${Date.now()}_${Math.random()}`,
    ads,
    kpiReward: 22,
  };
}

export interface SocialCommentItem {
  id: string;
  author: string;
  text: LocalizedText;
  isSpam: boolean;
  hidden: boolean;
}

export interface ModerationRound {
  id: string;
  comments: SocialCommentItem[];
  spamCount: number;
  kpiReward: number;
}

const GOOD_COMMENTS: Array<{ author: string; text: LocalizedText }> = [
  {
    author: 'trang_nguyen',
    text: { vi: 'Shop tư vấn mình size M với ạ, hàng đẹp quá!', en: 'Can you help me pick size M? Looks great!' },
  },
  {
    author: 'minh_khoa98',
    text: { vi: 'Mình đặt hôm qua nay nhận được rồi, đóng gói kỹ lắm!', en: 'Delivered fast today, super neat packaging!' },
  },
  {
    author: 'ngoc_lan_hn',
    text: { vi: 'Có giao hỏa tốc trong chiều nay ở Quận 1 không shop?', en: 'Do you offer same-day express shipping?' },
  },
  {
    author: 'huy_le',
    text: { vi: 'Xài 2 tuần thấy rất êm, sẽ ủng hộ thêm màu đen.', en: 'Used for 2 weeks, really solid quality!' },
  },
  {
    author: 'thao_vy',
    text: { vi: 'Check tin nhắn giùm em với ạ, em muốn đổi địa chỉ.', en: 'Please check DM, I want to update my address.' },
  },
];

const SPAM_COMMENTS: Array<{ author: string; text: LocalizedText }> = [
  {
    author: 'bot_vay_nhanh',
    text: { vi: 'Vay vốn 0% lãi suất nhận ngay sau 5p click link bio!!', en: 'FREE CRYPTO GIVEAWAY! Click link in bio NOW!!' },
  },
  {
    author: 'clone_8821',
    text: { vi: 'Shop lừa đảo bán hàng fake rác rưởi đừng ai mua!!!', en: 'TOTAL SCAM FAKE TRASH DO NOT BUY!!!' },
  },
  {
    author: 'seeder_vip',
    text: { vi: 'Tuyển CTV gõ captcha ngày kiếm 800k ib Zalo 09xx...', en: 'Make $500/day from home DM me immediately!!' },
  },
  {
    author: 'troll_999',
    text: { vi: 'Đồ dởm vãi chưởng admin óc cá suốt ngày spam quảng cáo', en: 'Garbage product, clueless admin spamming ads!' },
  },
  {
    author: 'bet_win_88',
    text: { vi: 'Nổ hũ uy tín xanh chín hoàn trả 200% bấm trang cá nhân!', en: '100% WIN CASINO BONUS check my profile link!' },
  },
];

export function generateModerationRound(): ModerationRound {
  const goods = shuffle(GOOD_COMMENTS)
    .slice(0, 2)
    .map((c, idx) => ({ ...c, id: `good_${idx}`, isSpam: false, hidden: false }));
  const spams = shuffle(SPAM_COMMENTS)
    .slice(0, 2)
    .map((c, idx) => ({ ...c, id: `spam_${idx}`, isSpam: true, hidden: false }));

  return {
    id: `mod_${Date.now()}_${Math.random()}`,
    comments: shuffle([...goods, ...spams]),
    spamCount: spams.length,
    kpiReward: 20,
  };
}
