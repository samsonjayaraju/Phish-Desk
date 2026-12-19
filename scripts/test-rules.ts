// Quick sanity check of the rules engine and URL normalizer: npm run test:rules
import assert from 'node:assert/strict';
import { analyze } from '../server/rules.js';
import { normalizeUrl, parseUrl } from '../server/normalize.js';

const n = (s: string) => normalizeUrl(parseUrl(s)!);
assert.equal(n('https://www.Internshala-Careers.xyz/apply?utm_source=whatsapp'), 'internshala-careers.xyz/apply');
assert.equal(n('internshala-careers.xyz/apply/'), 'internshala-careers.xyz/apply');
assert.equal(n('http://site.com/a?b=2&a=1#frag'), 'site.com/a?a=1&b=2');
assert.equal(parseUrl('not a link'), null);

const cases: [string, string, string[]][] = [
  ['Congratulations! Selected for internship, stipend Rs 25,000. No interview required. Pay registration fee of Rs 999 within 24 hours', 'https://internshala-careers.xyz/apply',
    ['payment_request', 'urgency', 'too_good', 'suspicious_tld', 'lookalike_domain']],
  ['Verify your bank account number and OTP', 'http://nsp-scholarship2026.top/verify', ['sensitive_info', 'suspicious_tld', 'lookalike_domain', 'no_https']],
  ['Offer here', 'https://bit.ly/x', ['url_shortener']],
  ['Login at', 'http://192.168.1.4/login', ['ip_or_at_in_url', 'no_https']],
  ['Google STEP internship applications open', 'https://careers.google.com/jobs', []],
  ['Contact hr.tcs.recruit@gmail.com on WhatsApp', '', ['off_platform_contact']],
  ['Apply', 'https://amaz0n-jobs.com', ['lookalike_domain']],
  ['Apply', 'https://www.amazon.in/jobs', []],
];
for (const [text, url, expected] of cases) {
  const got = analyze(text, parseUrl(url)).flags.map((f) => f.rule).sort();
  assert.deepEqual(got, [...expected].sort(), `${text} | ${url}`);
}
console.log('rules + normalizer: all checks passed');
