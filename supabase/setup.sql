-- One-shot setup for the Supabase SQL editor: schema + demo data.
-- Paste this whole file into Supabase → SQL Editor → Run.

-- PhishDesk schema: reports are grouped by normalized link (or message hash when there's no link).
-- The verdict lives on the group, so one reviewer decision resolves every report in it.

create extension if not exists pgcrypto;

create table if not exists public.groups (
  id              uuid primary key default gen_random_uuid(),
  group_key       text not null unique,          -- normalized URL, or 'msg:<hash>'
  url             text,
  domain          text,
  category        text not null default 'other',
  report_count    int  not null default 0,
  max_risk        int  not null default 0,
  status          text not null default 'submitted' check (status in ('submitted','under_review','resolved')),
  verdict         text check (verdict in ('safe','suspicious','scam')),
  reviewer_note   text,
  reviewed_by     text,
  reviewed_at     timestamptz,
  first_viewed_at timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create table if not exists public.reports (
  id             uuid primary key default gen_random_uuid(),
  tracking_code  text not null unique,
  group_id       uuid not null references public.groups(id) on delete cascade,
  message_text   text not null,
  raw_url        text,
  category       text not null default 'other',
  risk_score     int  not null default 0,
  flags          jsonb not null default '[]'::jsonb,
  screenshot_url text,
  created_at     timestamptz not null default now()
);

create index if not exists reports_group_id_idx on public.reports(group_id);
create index if not exists groups_queue_idx on public.groups(status, report_count desc, max_risk desc);
create index if not exists groups_verdict_idx on public.groups(verdict);

-- Only the Hono API (direct Postgres connection) touches these tables.
-- RLS on with no policies = the public Data API (anon / publishable key) can't read or write them.
alter table public.groups  enable row level security;
alter table public.reports enable row level security;

-- Demo data: a grouped internship scam (4 reports, 3 link spellings), confirmed scams on the alert board,
-- open items for the reviewer queue, and one safe verdict. Safe to re-run: it wipes demo tables first.
truncate public.reports, public.groups cascade;

with g as (
  insert into public.groups (group_key, url, domain, category, report_count, max_risk, status, verdict, reviewer_note, reviewed_by, reviewed_at, first_viewed_at, created_at, updated_at) values
  ('internshala-careers.xyz/apply', 'https://internshala-careers.xyz/apply', 'internshala-careers.xyz', 'internship', 4, 100, 'submitted', null, null, null, null, null, now() - interval '2 days', now() - interval '3 hours'),
  ('nsp-scholarship2026.top/verify', 'http://nsp-scholarship2026.top/verify', 'nsp-scholarship2026.top', 'scholarship', 3, 100, 'resolved', 'scam', 'Fake National Scholarship Portal. The real one is scholarships.gov.in and never asks for a fee or OTP.', 'reviewer@phishdesk.demo', now() - interval '1 day', now() - interval '1 day', now() - interval '5 days', now() - interval '1 day'),
  ('bit.ly/tcs-offer-26', 'https://bit.ly/tcs-offer-26', 'bit.ly', 'job', 2, 85, 'resolved', 'scam', 'Short link redirects to a fake TCS offer letter page that collects a "security deposit". TCS never charges candidates.', 'reviewer@phishdesk.demo', now() - interval '20 hours', now() - interval '20 hours', now() - interval '4 days', now() - interval '20 hours'),
  ('amaz0n-workfromhome.click/join', 'https://amaz0n-workfromhome.click/join', 'amaz0n-workfromhome.click', 'job', 2, 100, 'resolved', 'scam', 'Task-based "work from home" scam using a fake Amazon domain. Victims are asked to pay to unlock tasks.', 'reviewer@phishdesk.demo', now() - interval '6 hours', now() - interval '7 hours', now() - interval '3 days', now() - interval '6 hours'),
  ('examfee-refund.in/claim', 'https://examfee-refund.in/claim', 'examfee-refund.in', 'fee', 2, 75, 'under_review', null, null, null, null, now() - interval '2 hours', now() - interval '1 day', now() - interval '2 hours'),
  ('careers.google.com/jobs/results', 'https://careers.google.com/jobs/results', 'careers.google.com', 'internship', 1, 0, 'resolved', 'safe', 'Official Google careers page. Safe to apply.', 'reviewer@phishdesk.demo', now() - interval '2 days', now() - interval '2 days', now() - interval '6 days', now() - interval '2 days'),
  ('msg:seedhostelfee01', null, null, 'fee', 1, 75, 'submitted', null, null, null, null, null, now() - interval '5 hours', now() - interval '5 hours'),
  ('gdrive-forms.online/scholarship', 'https://gdrive-forms.online/scholarship', 'gdrive-forms.online', 'scholarship', 1, 60, 'resolved', 'suspicious', 'Unverified form collecting student details. No fee asked, but avoid sharing ID documents.', 'reviewer@phishdesk.demo', now() - interval '30 hours', now() - interval '30 hours', now() - interval '2 days', now() - interval '30 hours')
  returning id, group_key
)
insert into public.reports (tracking_code, group_id, message_text, raw_url, category, risk_score, flags, created_at)
select v.code, g.id, v.msg, v.url, v.cat, v.score, v.flags::jsonb, now() - v.ago::interval
from (values
  ('PD-DEMO01', 'internshala-careers.xyz/apply', 'Congratulations! You have been selected for a paid internship with stipend Rs 25,000/month. No interview required. Pay registration fee of Rs 999 within 24 hours to confirm your seat: https://internshala-careers.xyz/apply', 'https://internshala-careers.xyz/apply', 'internship', 100,
   '[{"rule":"payment_request","label":"Asks you to pay","explanation":"Real internships, jobs and scholarships don''t charge a registration, processing or security fee.","weight":30},{"rule":"urgency","label":"Creates false urgency","explanation":"Scammers rush you so you act before thinking or checking with anyone.","weight":15},{"rule":"too_good","label":"Too good to be true","explanation":"Huge pay with no interview or no experience is a classic bait. Genuine offers have a selection process.","weight":20},{"rule":"suspicious_tld","label":"Unusual domain ending","explanation":"Cheap domain endings like .xyz, .top or .click are heavily used for throwaway scam sites.","weight":15},{"rule":"lookalike_domain","label":"Lookalike or fake brand domain","explanation":"The link imitates a known brand or government site but isn''t the official domain.","weight":25}]', '2 days'),
  ('PD-DEMO02', 'internshala-careers.xyz/apply', 'Internshala HR here. Your internship is confirmed, just pay Rs 999 registration fee on GPay. Link: www.Internshala-Careers.xyz/apply?utm_source=whatsapp', 'www.Internshala-Careers.xyz/apply?utm_source=whatsapp', 'internship', 85,
   '[{"rule":"payment_request","label":"Asks you to pay","explanation":"Real internships, jobs and scholarships don''t charge a registration, processing or security fee.","weight":30},{"rule":"off_platform_contact","label":"Contact only via WhatsApp/Telegram or personal email","explanation":"Real recruiters use official company email and portals, not just a WhatsApp number or a Gmail address.","weight":15},{"rule":"suspicious_tld","label":"Unusual domain ending","explanation":"Cheap domain endings like .xyz, .top or .click are heavily used for throwaway scam sites.","weight":15},{"rule":"lookalike_domain","label":"Lookalike or fake brand domain","explanation":"The link imitates a known brand or government site but isn''t the official domain.","weight":25}]', '1 day'),
  ('PD-DEMO03', 'internshala-careers.xyz/apply', 'Last chance! Only 3 seats left for the work from home internship. Register now at internshala-careers.xyz/apply/ and pay the training fee.', 'internshala-careers.xyz/apply/', 'internship', 85,
   '[{"rule":"payment_request","label":"Asks you to pay","explanation":"Real internships, jobs and scholarships don''t charge a registration, processing or security fee.","weight":30},{"rule":"urgency","label":"Creates false urgency","explanation":"Scammers rush you so you act before thinking or checking with anyone.","weight":15},{"rule":"suspicious_tld","label":"Unusual domain ending","explanation":"Cheap domain endings like .xyz, .top or .click are heavily used for throwaway scam sites.","weight":15},{"rule":"lookalike_domain","label":"Lookalike or fake brand domain","explanation":"The link imitates a known brand or government site but isn''t the official domain.","weight":25}]', '10 hours'),
  ('PD-DEMO04', 'internshala-careers.xyz/apply', 'Hi, selected students must complete payment of Rs 999 today. Contact HR on WhatsApp 98xxxxxx10. https://internshala-careers.xyz/apply', 'https://internshala-careers.xyz/apply', 'internship', 100,
   '[{"rule":"payment_request","label":"Asks you to pay","explanation":"Real internships, jobs and scholarships don''t charge a registration, processing or security fee.","weight":30},{"rule":"urgency","label":"Creates false urgency","explanation":"Scammers rush you so you act before thinking or checking with anyone.","weight":15},{"rule":"off_platform_contact","label":"Contact only via WhatsApp/Telegram or personal email","explanation":"Real recruiters use official company email and portals, not just a WhatsApp number or a Gmail address.","weight":15},{"rule":"suspicious_tld","label":"Unusual domain ending","explanation":"Cheap domain endings like .xyz, .top or .click are heavily used for throwaway scam sites.","weight":15},{"rule":"lookalike_domain","label":"Lookalike or fake brand domain","explanation":"The link imitates a known brand or government site but isn''t the official domain.","weight":25}]', '3 hours'),
  ('PD-DEMO05', 'nsp-scholarship2026.top/verify', 'NSP Scholarship 2026: your Rs 48,000 scholarship is approved. Verify your bank account number and OTP at http://nsp-scholarship2026.top/verify before midnight.', 'http://nsp-scholarship2026.top/verify', 'scholarship', 95,
   '[{"rule":"urgency","label":"Creates false urgency","explanation":"Scammers rush you so you act before thinking or checking with anyone.","weight":15},{"rule":"sensitive_info","label":"Asks for OTP, bank or ID details","explanation":"No genuine organisation asks for your OTP, password, PIN, card or Aadhaar details over a message.","weight":30},{"rule":"suspicious_tld","label":"Unusual domain ending","explanation":"Cheap domain endings like .xyz, .top or .click are heavily used for throwaway scam sites.","weight":15},{"rule":"lookalike_domain","label":"Lookalike or fake brand domain","explanation":"The link imitates a known brand or government site but isn''t the official domain.","weight":25},{"rule":"no_https","label":"Not a secure (https) link","explanation":"The link uses plain http, so data you enter isn''t encrypted. Legit forms almost always use https.","weight":10}]', '5 days'),
  ('PD-DEMO06', 'nsp-scholarship2026.top/verify', 'Scholarship credited! Pay processing fee Rs 200 and share Aadhaar to release funds: nsp-scholarship2026.top/verify', 'nsp-scholarship2026.top/verify', 'scholarship', 100,
   '[{"rule":"payment_request","label":"Asks you to pay","explanation":"Real internships, jobs and scholarships don''t charge a registration, processing or security fee.","weight":30},{"rule":"sensitive_info","label":"Asks for OTP, bank or ID details","explanation":"No genuine organisation asks for your OTP, password, PIN, card or Aadhaar details over a message.","weight":30},{"rule":"suspicious_tld","label":"Unusual domain ending","explanation":"Cheap domain endings like .xyz, .top or .click are heavily used for throwaway scam sites.","weight":15},{"rule":"lookalike_domain","label":"Lookalike or fake brand domain","explanation":"The link imitates a known brand or government site but isn''t the official domain.","weight":25}]', '4 days'),
  ('PD-DEMO07', 'nsp-scholarship2026.top/verify', 'Dear student, scholarship form closes in 2 hours. Fill now: http://nsp-scholarship2026.top/verify?ref=college', 'http://nsp-scholarship2026.top/verify?ref=college', 'scholarship', 65,
   '[{"rule":"urgency","label":"Creates false urgency","explanation":"Scammers rush you so you act before thinking or checking with anyone.","weight":15},{"rule":"suspicious_tld","label":"Unusual domain ending","explanation":"Cheap domain endings like .xyz, .top or .click are heavily used for throwaway scam sites.","weight":15},{"rule":"lookalike_domain","label":"Lookalike or fake brand domain","explanation":"The link imitates a known brand or government site but isn''t the official domain.","weight":25},{"rule":"no_https","label":"Not a secure (https) link","explanation":"The link uses plain http, so data you enter isn''t encrypted. Legit forms almost always use https.","weight":10}]', '3 days'),
  ('PD-DEMO08', 'bit.ly/tcs-offer-26', 'TCS offer letter ready. Guaranteed placement! Pay refundable deposit of Rs 4,500 to receive joining kit. Details: https://bit.ly/tcs-offer-26', 'https://bit.ly/tcs-offer-26', 'job', 65,
   '[{"rule":"payment_request","label":"Asks you to pay","explanation":"Real internships, jobs and scholarships don''t charge a registration, processing or security fee.","weight":30},{"rule":"too_good","label":"Too good to be true","explanation":"Huge pay with no interview or no experience is a classic bait. Genuine offers have a selection process.","weight":20},{"rule":"url_shortener","label":"Hidden link (URL shortener)","explanation":"Shortened links hide where they really go. Expand them before clicking.","weight":15}]', '4 days'),
  ('PD-DEMO09', 'bit.ly/tcs-offer-26', 'Congratulations you are shortlisted for TCS. Contact hr.tcs.recruit@gmail.com. Offer: bit.ly/tcs-offer-26', 'bit.ly/tcs-offer-26', 'job', 50,
   '[{"rule":"too_good","label":"Too good to be true","explanation":"Huge pay with no interview or no experience is a classic bait. Genuine offers have a selection process.","weight":20},{"rule":"off_platform_contact","label":"Contact only via WhatsApp/Telegram or personal email","explanation":"Real recruiters use official company email and portals, not just a WhatsApp number or a Gmail address.","weight":15},{"rule":"url_shortener","label":"Hidden link (URL shortener)","explanation":"Shortened links hide where they really go. Expand them before clicking.","weight":15}]', '2 days'),
  ('PD-DEMO10', 'amaz0n-workfromhome.click/join', 'Part time job from home, earn Rs 3000 daily! Just like YouTube videos. Join on Telegram: https://amaz0n-workfromhome.click/join', 'https://amaz0n-workfromhome.click/join', 'job', 75,
   '[{"rule":"too_good","label":"Too good to be true","explanation":"Huge pay with no interview or no experience is a classic bait. Genuine offers have a selection process.","weight":20},{"rule":"off_platform_contact","label":"Contact only via WhatsApp/Telegram or personal email","explanation":"Real recruiters use official company email and portals, not just a WhatsApp number or a Gmail address.","weight":15},{"rule":"suspicious_tld","label":"Unusual domain ending","explanation":"Cheap domain endings like .xyz, .top or .click are heavily used for throwaway scam sites.","weight":15},{"rule":"lookalike_domain","label":"Lookalike or fake brand domain","explanation":"The link imitates a known brand or government site but isn''t the official domain.","weight":25}]', '3 days'),
  ('PD-DEMO11', 'amaz0n-workfromhome.click/join', 'Amazon WFH task: deposit Rs 500 via UPI to unlock premium tasks, withdraw Rs 2,000 immediately. amaz0n-workfromhome.click/join', 'amaz0n-workfromhome.click/join', 'job', 85,
   '[{"rule":"payment_request","label":"Asks you to pay","explanation":"Real internships, jobs and scholarships don''t charge a registration, processing or security fee.","weight":30},{"rule":"urgency","label":"Creates false urgency","explanation":"Scammers rush you so you act before thinking or checking with anyone.","weight":15},{"rule":"suspicious_tld","label":"Unusual domain ending","explanation":"Cheap domain endings like .xyz, .top or .click are heavily used for throwaway scam sites.","weight":15},{"rule":"lookalike_domain","label":"Lookalike or fake brand domain","explanation":"The link imitates a known brand or government site but isn''t the official domain.","weight":25}]', '1 day'),
  ('PD-DEMO12', 'examfee-refund.in/claim', 'Your semester exam fee refund of Rs 2,350 is pending. Enter debit card number and OTP within 12 hours to claim: https://examfee-refund.in/claim', 'https://examfee-refund.in/claim', 'fee', 45,
   '[{"rule":"urgency","label":"Creates false urgency","explanation":"Scammers rush you so you act before thinking or checking with anyone.","weight":15},{"rule":"sensitive_info","label":"Asks for OTP, bank or ID details","explanation":"No genuine organisation asks for your OTP, password, PIN, card or Aadhaar details over a message.","weight":30}]', '1 day'),
  ('PD-DEMO13', 'examfee-refund.in/claim', 'Exam cell: refund claim closes today. examfee-refund.in/claim', 'examfee-refund.in/claim', 'fee', 15,
   '[{"rule":"urgency","label":"Creates false urgency","explanation":"Scammers rush you so you act before thinking or checking with anyone.","weight":15}]', '8 hours'),
  ('PD-DEMO14', 'careers.google.com/jobs/results', 'Google STEP internship applications are open for 2nd year students. Apply on careers.google.com/jobs/results', 'careers.google.com/jobs/results', 'internship', 0, '[]', '6 days'),
  ('PD-DEMO15', 'msg:seedhostelfee01', 'Hostel warden: pay pending hostel fee Rs 12,000 via UPI to 98xxxxxx21@ybl urgently or your room will be cancelled. Do not visit office.', null, 'fee', 45,
   '[{"rule":"payment_request","label":"Asks you to pay","explanation":"Real internships, jobs and scholarships don''t charge a registration, processing or security fee.","weight":30},{"rule":"urgency","label":"Creates false urgency","explanation":"Scammers rush you so you act before thinking or checking with anyone.","weight":15}]', '5 hours'),
  ('PD-DEMO16', 'gdrive-forms.online/scholarship', 'Merit scholarship for CSE students, fill the form with your Aadhaar copy: https://gdrive-forms.online/scholarship', 'https://gdrive-forms.online/scholarship', 'scholarship', 45,
   '[{"rule":"sensitive_info","label":"Asks for OTP, bank or ID details","explanation":"No genuine organisation asks for your OTP, password, PIN, card or Aadhaar details over a message.","weight":30},{"rule":"suspicious_tld","label":"Unusual domain ending","explanation":"Cheap domain endings like .xyz, .top or .click are heavily used for throwaway scam sites.","weight":15}]', '2 days')
) as v(code, gkey, msg, url, cat, score, flags, ago)
join g on g.group_key = v.gkey;

-- Keep group counters consistent with the reports above.
update public.groups g set
  report_count = (select count(*) from public.reports r where r.group_id = g.id),
  max_risk     = (select coalesce(max(risk_score), 0) from public.reports r where r.group_id = g.id);
