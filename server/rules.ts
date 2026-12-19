// Rule-based scam detector. Pure function: no I/O, easy to test and explain.

export type Flag = { rule: string; label: string; explanation: string; weight: number };
export type Risk = 'low' | 'medium' | 'high';
export type Analysis = { score: number; risk: Risk; flags: Flag[] };

type Rule = {
  rule: string;
  label: string;
  explanation: string;
  weight: number;
  test: (text: string, url: URL | null) => boolean;
};

const SHORTENERS = ['bit.ly', 'tinyurl.com', 'cutt.ly', 't.ly', 'goo.gl', 'is.gd', 'rb.gy', 'shorturl.at', 'ow.ly', 'tiny.cc', 'rebrand.ly', 'buff.ly'];
const BAD_TLDS = ['xyz', 'top', 'click', 'buzz', 'live', 'icu', 'online', 'site', 'rest', 'monster', 'cfd', 'sbs', 'loan', 'work', 'support'];
const BRANDS = ['google', 'microsoft', 'amazon', 'infosys', 'tcs', 'wipro', 'accenture', 'internshala', 'linkedin', 'naukri', 'paytm', 'sbi', 'hdfc', 'icici', 'aicte', 'ugc', 'nsp', 'scholarships'];
const OFFICIAL_SUFFIXES = ['.gov.in', '.nic.in', '.ac.in', '.edu', '.edu.in'];

const any = (text: string, patterns: RegExp[]) => patterns.some((p) => p.test(text));

const RULES: Rule[] = [
  {
    rule: 'payment_request',
    label: 'Asks you to pay',
    explanation: "Real internships, jobs and scholarships don't charge a registration, processing or security fee.",
    weight: 30,
    test: (t) =>
      any(t, [
        /registration (fee|charge|amount)/i,
        /processing (fee|charge)/i,
        /(security|refundable) deposit/i,
        /(pay|deposit|transfer)\s*(only\s*)?(rs\.?|inr|₹)\s*\d/i,
        /(rs\.?|inr|₹)\s*\d[\d,]*\s*(\/-)?\s*(only\s*)?(to|for)\s*(register|confirm|book|secure|activate)/i,
        /(training|kit|verification|application|confirmation) (fee|charge)/i,
        /complete (the |your )?payment/i,
        /\bupi\b|google ?pay|phonepe|paytm/i,
      ]),
  },
  {
    rule: 'urgency',
    label: 'Creates false urgency',
    explanation: 'Scammers rush you so you act before thinking or checking with anyone.',
    weight: 15,
    test: (t) =>
      any(t, [
        /within \d+\s*(hours?|hrs?|minutes?|mins?)/i,
        /last (chance|date|day) (is )?today/i,
        /\b(urgent(ly)?|immediately|asap|hurry|act now|expires? (today|soon|tonight))\b/i,
        /only \d+ (seats?|slots?|spots?) (left|remaining)/i,
        /limited (seats?|slots?|time)/i,
        /closes? (in \d+\s*\w+|today|tonight)/i,
        /\b(by|before) (midnight|tonight|today)\b/i,
        /(pay|payment|complete|register|apply|claim)[^.\n]{0,40}\b(today|tonight)\b/i,
      ]),
  },
  {
    rule: 'sensitive_info',
    label: 'Asks for OTP, bank or ID details',
    explanation: 'No genuine organisation asks for your OTP, password, PIN, card or Aadhaar details over a message.',
    weight: 30,
    test: (t) =>
      any(t, [
        /\botp\b|one[- ]time password/i,
        /\b(password|passcode|pin)\b/i,
        /(bank|account) (details|number|no\.?)|ifsc/i,
        /\b(aadhaar|aadhar|pan card|cvv|card number|debit card|credit card)\b/i,
      ]),
  },
  {
    rule: 'too_good',
    label: 'Too good to be true',
    explanation: 'Huge pay with no interview or no experience is a classic bait. Genuine offers have a selection process.',
    weight: 20,
    test: (t) =>
      any(t, [
        /no (interview|experience|test)( required| needed)?/i,
        /(guaranteed|100%) (job|placement|selection|scholarship|income)/i,
        /(earn|stipend|salary)[^.\n]{0,25}(₹|rs\.?|inr)\s*\d{2,3}[,.]?\d{3}/i,
        /(work from home|part[- ]time)[^.\n]{0,40}(earn|daily|per day)/i,
        /you (have been|are|were) (selected|shortlisted|chosen)/i,
        /congratulations/i,
      ]),
  },
  {
    rule: 'off_platform_contact',
    label: 'Contact only via WhatsApp/Telegram or personal email',
    explanation: 'Real recruiters use official company email and portals, not just a WhatsApp number or a Gmail address.',
    weight: 15,
    test: (t) =>
      any(t, [
        /\b(whatsapp|telegram|wa\.me|t\.me)\b/i,
        /(hr|recruit\w*|hiring|careers?)[\w.-]*@(gmail|yahoo|outlook|hotmail|rediffmail)\.com/i,
      ]),
  },
  {
    rule: 'url_shortener',
    label: 'Hidden link (URL shortener)',
    explanation: "Shortened links hide where they really go. Expand them before clicking.",
    weight: 15,
    test: (_t, u) => !!u && SHORTENERS.includes(u.hostname),
  },
  {
    rule: 'ip_or_at_in_url',
    label: 'Link uses an IP address or a trick character',
    explanation: "Real sites use a domain name. An IP address or an '@' in a link is used to disguise the real destination.",
    weight: 25,
    test: (_t, u) => !!u && (/^\d{1,3}(\.\d{1,3}){3}$/.test(u.hostname) || u.username !== '' || u.href.split('?')[0].includes('@')),
  },
  {
    rule: 'suspicious_tld',
    label: 'Unusual domain ending',
    explanation: 'Cheap domain endings like .xyz, .top or .click are heavily used for throwaway scam sites.',
    weight: 15,
    test: (_t, u) => !!u && BAD_TLDS.includes(u.hostname.split('.').pop() || ''),
  },
  {
    rule: 'lookalike_domain',
    label: 'Lookalike or fake brand domain',
    explanation: "The link imitates a known brand or government site but isn't the official domain.",
    weight: 25,
    test: (_t, u) => {
      if (!u) return false;
      const h = u.hostname;
      if (h.includes('xn--')) return true; // punycode: letters from other alphabets
      if (OFFICIAL_SUFFIXES.some((s) => h.endsWith(s))) return false;
      const registrable = h.split('.').slice(-2).join('.');
      const deLeet = h.replace(/0/g, 'o').replace(/1/g, 'l').replace(/3/g, 'e').replace(/5/g, 's');
      const tokens = deLeet.split(/[.-]/);
      return BRANDS.some((b) => {
        const mentions = b.length >= 5 ? deLeet.includes(b) : tokens.includes(b);
        const official = [`${b}.com`, `${b}.in`, `${b}.co.in`, `${b}.gov.in`, `${b}.org`];
        return mentions && !official.includes(registrable) && !official.some((o) => h.endsWith('.' + o));
      });
    },
  },
  {
    rule: 'no_https',
    label: 'Not a secure (https) link',
    explanation: "The link uses plain http, so data you enter isn't encrypted. Legit forms almost always use https.",
    weight: 10,
    test: (_t, u) => !!u && u.protocol === 'http:',
  },
];

export function riskFromScore(score: number): Risk {
  return score >= 60 ? 'high' : score >= 30 ? 'medium' : 'low';
}

export function analyze(text: string, url: URL | null): Analysis {
  const flags: Flag[] = [];
  for (const r of RULES) {
    try {
      if (r.test(text, url)) flags.push({ rule: r.rule, label: r.label, explanation: r.explanation, weight: r.weight });
    } catch {
      /* a broken rule must never break submission */
    }
  }
  const score = Math.min(100, flags.reduce((s, f) => s + f.weight, 0));
  return { score, risk: riskFromScore(score), flags };
}
