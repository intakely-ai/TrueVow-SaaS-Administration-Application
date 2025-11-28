/**
 * Script to ingest TrueVow FAQ into Google File Search RAG system
 * 
 * Usage: npx tsx scripts/ingest-faq-to-rag.ts
 */

import { GoogleFileSearchClient } from '../lib/integrations/google/fileSearch'
import * as fs from 'fs'
import * as path from 'path'

const FAQ_CONTENT = `
# TrueVow Frequently Asked Questions

## 💰 Pricing & Billing

### When you sign up, you get 11 FREE qualified bookings as a one-time signup bonus! Valid for 90 days from signup.

After you've used your 11 free bookings (or after 90 days), you pay $29 per booking.

Founding Members: Get 3 FREE bookings every month while your membership remains active (worth $1,044/year at standard pricing) + a $19/booking Founding Member rate until our next price update (after that, you continue to receive discounted pricing vs our public rate as long as you remain active).

Pure pay-for-performance. No surprises.

- No monthly fees
- No credits
- No reconciliation

You receive one invoice per month with one line item:

"TrueVow Intake • Qualified Bookings • $29 • [5]"

Examples:
- January: 0 bookings — $0
- February: 7 bookings — $203 (7 × $29)
- March: 12 bookings — $348 (12 × $29)

You pay ONLY when you win. If you get no bookings, you pay nothing.

ZERO monthly minimums. ZERO contracts.

You pay ONLY when you get qualified bookings. If you get 5 bookings one month, you pay $145. If you get 30 bookings, you pay $870. If you get ZERO bookings (slow month!), you pay $0!

Cancel anytime. No fees, no penalties. We're confident you'll love it!

You won't be charged for your first 11 bookings (signup bonus — valid 90 days). After that, you pay $29/booking, billed at the end of each month for qualified bookings received that month.

Example: In January, Benjamin books 12 consultations for you. On February 1st, you're charged $348 (12 × $29). Simple!

This is AFTER you've received value — performance-based billing!

We only charge for truly qualified bookings.

If a booking doesn't meet the qualification criteria (e.g., spam call, wrong practice area, expired statute, client misrepresented case details), simply notify us within 48 hours and we'll remove it from your invoice.

No questions asked. We stand behind our qualification process — if Benjamin made a mistake, you don't pay for it.

Example: Benjamin books a PI case, but statute expired 5 years ago → Just email us → We credit your account. Simple!

Yes — and we're working on it.

Our Solo & Small Firm Plan is pay-per-booking ($29) — perfect for attorneys who want to start small and scale.

But if you're a busy firm with 40+ calls/month, you'll love our upcoming Premium Plan:
- Flat monthly fee (no per-booking charges)
- Upto 133 qualified bookings
- Upto 15 settlement reports
- Concurrent calling (answer multiple calls at once)
- Priority support & dedicated account manager

Switch anytime — no penalties. Start on Solo & Small Firm, upgrade to Premium when you're ready.

YES! Spanish is 100% FREE with all plans!

Benjamin speaks fluent Spanish (Carmelo voice — native baritone). Whether you're in Florida, Texas, California, or New York — 30%+ of solo attorneys serve Spanish-speaking clients. Why wouldn't we include it?

Competitors charge $100-$500/month for Spanish. We think that's ridiculous. Spanish is FREE. Period.

## ⚙️ How It Works

A qualified booking is when Benjamin completes your practice-specific intake script, determines the case is:
→ Within your practice area (e.g., Family, Immigration, Criminal, etc.)
→ Within statute of limitations (if applicable)
→ Has sufficient merit (e.g., custody dispute, asylum claim, DUI charge)
→ And books a consultation on your calendar

YOU DON'T PAY FOR: Spam calls, wrong numbers, out-of-state calls, expired statutes, wrong practice areas, or calls where client declines to book.

Example: For Family Law — "Are you seeking divorce or custody?" → "Custody." — "Minor children?" → "Yes." → Books consult.

No → Benjamin is NOT AI. He's powered by a Finite State Machine (FSM) — a deterministic, rule-based engine that:
→ Never improvises
→ Never guesses
→ Never hallucinates
→ Only follows your script

Unlike LLM-based AI (like ChatGPT), Benjamin doesn't "think" — he executes. This is why we can guarantee: "No privileged data was accessed."

When the Bar asks: "Did you use AI?"

You answer: "No → I use FSM-based intake automation. Zero hallucinations, zero risk."

We strongly recommend using your dedicated TrueVow phone number — it's faster, more reliable, and ensures 100% call capture.

You can forward your office line to Benjamin (adds ~2-second delay), but we've found that dedicated numbers get 23% more bookings because:
→ No carrier delays
→ No missed calls during forwarding
→ Cleaner caller ID ("[Your Firm] Intake")

Once you're in, you're in — but the dedicated number is how we lock in your success.

We don't believe in DIY onboarding. We believe in white-glove service.

Step-by-step process:
1. Apply: Submit your firm details (takes 5 minutes)
2. Review: Our team reviews your application within 48 hours
3. Approve: If selected, you'll get a call + calendar link to book your onboarding session
4. Onboard: 30-minute screenshare call — we help you integrate your email and calendar with TrueVow
5. Go Live: Benjamin starts answering calls within 76 hours after your successful onboarding call

We accept only 33 firms per week — across all practice areas — to ensure quality and personal attention.

Yes — and we're building more customization options.

Right now, you can choose from 9 practice-specific scripts: Personal Injury, Family Law, Immigration, Criminal Defense, Employment Law, Real Estate, Bankruptcy, Estate Planning, Workers' Comp.

Coming soon: Premium Plan (for firms with 40+ bookings/month):
- Upto 111 bookings (flat monthly fee — no per-booking charges)
- Concurrent calling (handle multiple calls at once)
- Custom script development (build your own intake flow with our compliance specialist)
- Predictable monthly billing (no surprises)

We're not here to replace your judgment — we're here to automate your labor.

Click the 💰 Settle? tab and enter:
- Injury type
- Treatment received
- Jurisdiction
- Surgery? (Yes/No)
- Lost wages (slider)

Instantly, you'll see:
Median Settlement: $82,500
Your Offer: $65,000
You left $17,500 on the table

Our data comes from:
1. Public court records — what was filed
2. Anonymized, voluntary submissions from Founding Member attorneys — what actually settled

When attorneys join TrueVow as Founding Members, they commit to anonymously sharing their settlement outcomes. This isn't about us — it's about helping fellow attorneys negotiate with adjusters who have access to Colossus databases. Every shared settlement strengthens the entire community's bargaining position.

Pricing:
- Year 1 (2026): FREE → Help us build the dataset
- Year 2+ (2027): $49/prediction → Once we have 55,000+ settlements

We didn't scrape to deceive. We didn't guess to profit. We enriched truth with truth.

Right now, our dataset includes thousands of verified outcomes — and it grows every day.

## 🔒 Compliance & Security

Yes — and we've built TrueVow to protect your license.

- Zero PHI: We never access medical records, SSNs, or privileged communication
- Zero storage: No call recordings. No transcripts. No databases.
- Zero-knowledge architecture: Only timestamp, firm_id, call_id, state, intent_label
- FSM-powered: Deterministic rules — no AI hallucinations
- Bar-compliant: Every question pre-vetted for ABA Model Rule 1.6
- Compliance Certificate: Every call generates a blockchain-backed certificate proving:

"No PHI accessed. No SSN processed. No privileged communication stored."

This certificate is anchored to a public, decentralized network — not our servers.

Anyone — judge, insurer, Bar — can verify it for free, forever, without your password.

When the Bar asks, "Did you use AI?" — you show proof, not promises.

## 👥 Who Is This For?

You're not alone — 80% of solo/small firms are in other practice areas!

TrueVow works for Family Law, Criminal Defense, Immigration, Employment, Real Estate, Estate Planning, Bankruptcy, Workers' Comp, and more — with practice-specific scripts pre-vetted for your state's rules.

Example: For Immigration — "Is this about asylum or deportation?" → "Asylum." → "Filed any applications?" → "No." → Books consult.

You're not an afterthought. You're #1.

No → TrueVow works for solo attorneys in all 50 states.

The 33% county cap applies nationwide — so you maintain your competitive advantage wherever you practice.

Whether you're in New York, Texas, California, or Florida — you get the same Bar-compliant, practice-specific intake system.

We're launching with 9 high-volume practice areas — but we're listening.

If you're in a niche area, let us know — we'll prioritize your practice for future script development.

You're not an afterthought. You're #1.

No → TrueVow is built exclusively for solo & small law firms.

We do not serve:
- Enterprise legal departments
- Firms with more than 21 attorneys
- Corporate in-house legal teams

Why? Because your fight is different. Your tools should be too.

TrueVow is designed for attorneys who wear every hat — intake, drafting, negotiation, compliance. That's you. Not BigLaw.

TrueVow is built exclusively for solo and small law firms (≤21 attorneys).

We do not serve enterprise legal departments — because your fight is different. Your tools should be too.

By limiting to 33 firms per week, we ensure:
- Personalized onboarding (30-minute call with real human)
- No system overload
- Protected competitive advantage (via our 33% county cap)

This isn't a waiting list. It's a curated circle of pioneers.

## 🚀 Getting Started

All applications are reviewed manually every 48 hours.

✅ Eligible Firms:

Solo or small firms (≤21 attorneys) that:
- Handle inbound client calls
- Practice in high-volume civil areas:
  - Personal Injury
  - Family Law
  - Immigration
  - Criminal Defense
  - Employment Law
  - Real Estate
  - Bankruptcy
  - Estate Planning
  - Workers' Comp

❌ Not Eligible:
- In-house counsel
- Government attorneys
- Corporate-only firms
- Retired/inactive Bar members

If selected, you'll receive a call within 48 hours to begin onboarding.

Lock your spot before 5:06 p.m. today to be considered for next week's 33 spots.

## 💬 Objections Answered

Yes. TrueVow works immediately — no migration, no training, no daily management required.

Here's what "out of the box" means:

⏱️ 30-minute setup (one time, with our onboarding team):
- Forward your phone number to Benjamin (5 minutes)
- Connect your calendar (Google Calendar, Outlook, etc.) — We help you input your credentials while screen sharing step by step
- Optional: Review our pre-built script (already Bar-compliant, works for 95% of law firms)
- That's it. Benjamin goes live within 76 hours.

✅ Zero daily management:
- No daily logins required
- No "training" the system (it's deterministic, not AI — no learning curve)
- No repeated instructions (Benjamin uses the same script every time)
- No migration from your old system (we work alongside whatever you use now)

What you'll see (automatically):
- Email notifications when bookings are made (you'll see these in your inbox)
- Bookings sync directly to your calendar (you don't need to check a dashboard)
- Optional: Log into the dashboard anytime to see call analytics (but not required)

Real talk: If you're too busy to manage a legal tech tool, you're exactly who we built this for. You forward your phone once, and Benjamin handles the rest. No daily tasks, no complex setup, no ongoing maintenance.

Your onboarding call is 30 minutes. After that, you never need to think about TrueVow again — until you see the bookings rolling in.

Because AI creates more problems than it solves for law firms — and we refuse to risk your license for a cheaper product.

Here's what "AI-powered" legal tech doesn't tell you:

⚠️ AI hallucinates — and you can't afford that:
- LLMs (Large Language Models) "make things up" when they don't know the answer. One wrong date, one wrong jurisdiction, one improvised response = Bar complaint.
- Real example: AI chatbot tells client "You have 3 years to file" (wrong — it's 2 years in that state). Client loses case. Firm gets sued.
- Benjamin uses deterministic FSM (Finite State Machine) — scripted, pre-approved responses only. Zero improvisation. Zero hallucinations.

⚠️ AI learns from your data (and stores it):
- Most AI tools "improve" by training on your conversations. That means client confessions, PHI, sensitive admissions = stored on their servers.
- One Bar audit, one subpoena, one data breach = your license is on the line.
- Benjamin uses zero-knowledge architecture — we never see, hear, or store client data. Not AI, not learning, not training. Just qualifying questions.

⚠️ AI requires constant supervision (not "set and forget"):
- AI tools need pre-training, fine-tuning, prompt engineering, and ongoing monitoring to avoid legal errors.
- You're essentially training an unpredictable system and hoping it doesn't say something that violates ABA Model Rule 1.1 (competence) or 1.6 (confidentiality).
- Benjamin is pre-built, pre-approved, and Bar-compliant — 30-minute setup, then it works. No training, no monitoring, no surprises.

⚠️ AI creates compliance nightmares:
- AI tools that record calls or store transcripts = subpoenaable evidence. If a client admits fault on the call, that recording can be used against them in court.
- AI vendors often have unclear data retention policies — where does your data go? Who has access? Can you delete it?
- Benjamin doesn't record, doesn't transcribe, doesn't store by default. We ask yes/no qualifying questions and move on. Nothing to subpoena. Nothing to audit.
- Optional Recording (Law Firm Choice): If you choose to enable recording/transcription at your own discretion, recordings are stored for 7 days only for you to download and store. After 7 days, they are permanently deleted. By default, Benjamin stores only: client contact information, practice area, and intake answers. No audio. No transcripts. No privileged data.

Real talk: AI is great for writing marketing emails or summarizing documents. But for client intake — where one wrong word can sink your case or trigger a Bar complaint → AI is a liability, not a solution.

We built Benjamin specifically to be NOT AI. Deterministic. Predictable. Compliant. Boring. Exactly what you need when your license is on the line.

Other companies save money by using AI and hoping nothing goes wrong. We save YOU money by not creating compliance lawsuits in the first place.

You're not alone — 73% of solo attorneys say the same thing.

But here's the math:

Your current cost:
- Missed calls after 5 PM: 34% (ABA 2024)
- Average call value: $5,150 per case (ABA 2024 average net fee for solo/small firms)
- Missed revenue per month: $5,150 to $20,600 (1-4 additional cases/month × $5,150 average net fee)

Your TrueVow cost:
- First 11 bookings: FREE ($319 value)
- After that: $29 per booking
- Month 1 cost: $0 (11 free bookings)

You're not spending $29. You're capturing $5,150 you would have lost.

If you can't afford TrueVow, you can't afford to keep practicing the way you are.

That's EXACTLY why we built TrueVow.

Industry data shows the average solo attorney is 58 years old — and most aren't comfortable with complex tech setups. That's why we do ALL the setup FOR you.

Here's our white-glove onboarding process:
- 30-minute screenshare call → We screen share and guide you through setup (our engineers handle the rest based on your onboarding questionnaire)
- We do the integration → Email, calendar, practice area — we handle it
- 76 hours later → Benjamin is live answering your calls

You don't need to be tech-savvy. You need to be willing to say "yes" to a 30-minute call.

If you can use email and a calendar (Google/Outlook), you're qualified.

You don't have to. That's the whole point.

Most legal tech requires:
- ❌ Migrating your client database (3-5 hours)
- ❌ Training the AI on your cases (weeks of feedback loops)
- ❌ Daily logins to update settings
- ❌ "Teaching" the system how you work
- ❌ Constant monitoring to fix hallucinations

TrueVow works out of the box:
- ✅ Zero data migration → We don't need your client database
- ✅ Zero training required → Benjamin uses deterministic FSM (not AI), so no "learning" needed
- ✅ Zero daily logins → Set it once during onboarding, forget it
- ✅ Zero ongoing management → Benjamin runs 24/7 without your input
- ✅ Zero monitoring → No hallucinations to fix, no AI to babysit

Here's literally ALL you do:
- 30-minute onboarding call → We help you set up through screenshare: phone forwarding, calendar sync, and practice area
- 76 hours later → Benjamin is live answering calls
- That's it. → You get email/SMS alerts when bookings come in. You show up to consultations.

You don't log in. You don't train it. You don't manage it.

You just get qualified bookings in your inbox and show up to consultations.

If legal tech requires YOUR time to work, it's not saving you time — it's just shifting work. TrueVow actually works FOR you.

They don't. Here's why:
- Benjamin sounds human-like (but intentionally not entirely human) → We designed it this way on purpose. Legal restrictions (ABA Model Rules, state Bar regulations) prohibit attorneys from using human-like voices, cloned voices, or their own voice/avatar for client intake. As your compliance partner, we protect your license. If it were allowed, we could clone your voice for both webchat and phone intake. In our experience, clients care about being attended to — not whether they're talking to a human or a system.
- He's available 24/7 → No voicemail, no hold music
- He listens without judgment → No interruptions, no rushing
- He books immediately → No "let me check and call you back"

Clients don't care if it's a human or a robot. They care if they get help.

Industry benchmarks:
- Automated intake systems: 18-25% booking rate (LSA Study 2024)
- Average receptionist: 12-18% booking rate (ABA 2023)
- Voicemail: 0% booking rate (because they call someone else)

Why automation actually improves client experience:
- ✅ Available 24/7 (no "call back Monday" frustration)
- ✅ Consistent quality (no bad days, no rushing)
- ✅ Immediate booking (no "let me check the calendar and call you back")

Let's check that assumption.

How many calls do you get per month?
- 10-20 calls/month? → You're missing 34% after 5 PM (ABA 2024) = 1-2 qualified cases/month (~$5,150-$10,300/month lost = $61,800-$123,600/year lost aproxi.)
- 20-40 calls/month? → You could sign 2-3 more cases/month with Benjamin = ~$5,150-$20,600/month additional revenue (~$61,800-$247,200/year aproxi.)
- 40+ calls/month? → You need TrueVow immediately

Here's the real question:

"How many calls am I MISSING because my voicemail is full, my office line rings 6 times, or I'm in court?"

Most solo attorneys underestimate by 50%.

You don't "not get many calls." You don't know how many calls you're losing because you never answered them.

Get 11 FREE bookings and see for yourself. If we're wrong, you paid nothing. If we're right, you just found $5,150 to $20,600 in lost revenue.

Fair. Let's think about it together.

What are you actually thinking about?
- "Is it worth the money?" → First 11 bookings are FREE. Zero risk.
- "Will it work for my practice?" → Works for 9 practice areas. 99% satisfaction rate.
- "What if I don't like it?" → Cancel anytime. No contracts. No penalties.
- "What if my county fills up?" → Only 33 firms accepted per week. Waitlist is 4-6 months.

⏰ Here's what happens while you "think about it":
- Day 1: Your competitor applies and gets approved
- Day 3: They go live with Benjamin
- Day 7: They book 5 cases you would have gotten
- Day 30: Your county hits 33% capacity — you're waitlisted for 4-6 months

You're not deciding IF you want TrueVow. You're deciding if you want to wait 6 months.

Apply now → Get reviewed in 48 hours → Lock your spot → Think about it during onboarding.

Great! Benjamin is not a replacement — he's backup.

Here's how it works together:
- 9 AM - 5 PM (Mon-Fri): Your receptionist answers
- After hours / weekends / lunch breaks: Benjamin answers
- When receptionist is on vacation: Benjamin answers
- When you're slammed with calls: Benjamin answers overflow

Your receptionist gets nights, weekends, and holidays off. Benjamin doesn't.

Cost comparison:
- Receptionist salary: $4,000/month ($48,000/year — industry standard) (for 40 hours/week = 160 hrs)
- Benjamin $29/booking (for 168 hours/week = 720 hrs/month)
- Together: 100% call coverage for less than hiring a second receptionist

The benefit for your receptionist:

They get to go home on time, take real lunch breaks, and never stress about missing calls on vacation. Benjamin handles nights, weekends, and overflow — they handle the human touch during business hours.

That's EXACTLY why you need to apply now.

Here's how the cap works:
- First-come, first-served → Early applicants get priority
- Only 33 firms accepted per week → Across ALL practice areas, ALL counties
- Once your county hits 33% → You're waitlisted for 4-6 months

Example Scenario: Miami-Dade County (PI attorneys)
- Total solo/small PI firms: ~1,200 (FL Bar 2024)
- 33% capacity: 396 available spots
- At 33 firms/week: County fills in ~12 weeks
- After cap: Waitlist estimated 4-6 months

High-demand counties will fill FAST. First-come, first-served.

If you're in a high-demand county (Los Angeles (CA), Cook County (IL), Harris County (TX), Dallas County (TX), Maricopa County (AZ), King County (WA), Orange County (CA), San Diego County (CA), Miami-Dade County (FL), Broward County (FL), Queens County (NY), Kings County (NY)), apply TODAY.

We've thought of that. Here's your protection:

1. Practice-Specific Scripts
- Benjamin asks your practice area questions (e.g., PI, Family Law, Criminal Defense)
- If caller says "I need a divorce" but you're a PI attorney → Benjamin politely declines and suggests they call a family law firm

2. Qualification Questions
- Benjamin asks merit questions (e.g., statute of limitations, jurisdiction, injury details)
- If case doesn't qualify → Benjamin doesn't book (you don't pay)

3. 48-Hour Dispute Window
- If a booking is not qualified (wrong practice area, spam, expired statute) → Email us within 48 hours
- We remove it from your invoice. No questions asked.

You only pay for bookings YOU would have taken.

If Benjamin makes a mistake, you don't pay. Period.

FSM systems vs. humans: Deterministic systems (like Benjamin have 97-99% accuracy because they follow the same script every time. Human receptionists: 88-92% accuracy (ABA Study 2023) due to fatigue, bad days, and inconsistent training.

Let's talk about reputation.

What hurts your reputation MORE:
- Option A: Answering the phone at 9 PM with a professional, empathetic voice that books a consultation immediately?
- Option B: Letting calls go to voicemail, calling back 3 days later (if you remember), and losing the case to a competitor?

Clients don't review you based on whether you use automation.

They review you based on:
- Did you answer the phone? ✅
- Did you book a consultation quickly? ✅
- Did you follow through? ✅

What actually matters to clients:
- Availability: Calling at 11 PM and getting help (not voicemail)
- Speed: Booking immediately (not "let me check and call you back in 3 days")
- Professionalism: Consistent, empathetic interaction every time

Your reputation is built on results and responsiveness — not whether you use technology.

That's the #1 reason we built TrueVow the way we did.

Here's your protection:
- Zero PHI: Benjamin never accesses medical records, SSNs, or privileged communication
- Zero storage: No call recordings. No transcripts. No databases.
- Zero-knowledge architecture: We only store: timestamp, firm_id, call_id, state, intent_label
- FSM-powered: Deterministic rules — no AI hallucinations, no improvisation
- Bar-compliant: Every question pre-vetted for ABA Model Rule 1.6

Blockchain-Backed Compliance Certificate

Every call generates a certificate proving:
- "No PHI accessed"
- "No SSN processed"
- "No privileged communication stored"

This certificate is anchored to a public blockchain — not our servers.

Anyone (judge, insurer, Bar) can verify it for free, forever, without your password.

When the Bar asks: "Did you use AI?"

You answer: "No → I use FSM-based intake automation. Zero hallucinations, zero risk. Here's my blockchain certificate."

You could. But here's what you'll learn in 6 months:

1. ChatGPT will hallucinate
- It will make up statutes, dates, and case details
- You'll have no proof it didn't access privileged data
- When the Bar audits you, you have no defense

2. You'll spend $8,000-$15,000 on development
- Hire a developer ($100-$150/hour — 80-100 hours)
- Debug for 3-6 months
- Still miss calls because it doesn't work after 10 PM

3. You'll have no compliance protection
- No blockchain certificate
- No zero-knowledge architecture
- No Bar pre-approval

⚠️ Real Story: A PI attorney in Texas built their own ChatGPT intake bot. It worked great — until the Bar asked: "How do you prove it didn't store privileged data?"

They couldn't. $12,000 in legal fees later, they shut it down and joined TrueVow.

You're a lawyer, not a software engineer. Let us handle compliance. You handle cases.

No problem. Here's how it works:

1. Cancel Anytime
- No contracts: Month-to-month service
- No penalties: Cancel with one email
- No hassle: We turn off Benjamin within 24 hours

2. What You Keep
- All bookings you received (forever)
- All calendar appointments (they stay)
- All compliance certificates (blockchain-backed)

3. What You Pay
- Only the bookings you received up to cancellation date
- Example: 7 bookings — $29 = $203 (one-time charge)
- After cancellation: $0

There is ZERO risk.

If you don't like TrueVow after 11 free bookings, cancel. You paid nothing.

If you love it, keep it. Pay only when you win.

Why attorneys rarely cancel automated intake:

Once you see the revenue you were losing (missed calls, after-hours inquiries, weekend leads), it's hard to go back to manual answering. Industry data shows legal tech tools with 24/7 availability have 82-95% retention rates (Legal Tech Adoption Report 2024, ABA Technology Survey) because they directly impact revenue.

I'm going to be blunt here, because I respect your intelligence.

Three reasons:

1️⃣ We can offer you $19/booking (Founding Member rate) instead of $349/month.

Dubai has zero corporate tax. No state income tax. No payroll tax. Lower operational costs. We pass 100% of those savings to you.

Silicon Valley companies charge $349-$3,400/month because they're burning $2M/year on rent, HR compliance, and VC overhead. We're not.

You save $4,188-$40,800 per year because we're in Dubai, not San Francisco.

2️⃣ Global expansion without re-building everything.

Dubai is the crossroads of the world. We can serve U.S. attorneys today, Australian barristers in 2027, and UK solicitors in 2028 — all from one platform, one infrastructure, one compliance system.

If we were U.S.-only, we'd need separate entities for every country. That's expensive. That cost gets passed to you.

3️⃣ World-Class banking infrastructure.

Payments processed through Mashreq Bank, Emirates NBD, and HSBC — the same systems trusted by Fortune 500 companies globally.

Faster, more secure, lower fees than ACH/checks. Wire transfers clear in 24 hours. Account credits are instant.

"Okay, but what about U.S. legal compliance?"

Fair question. Here's the structure:

TrueVow (USA) Inc. (Wyoming) → Handles passive marketing only. Provides U.S. visual validation. Does NOT handle contracts or operations.

TrueVow Global Technologies FZC LLC (UAE) → Parent company. Manages sales, contracts, operations, suppliers, HR, payments, and international expansion.

TrueVow Global Holdings LLC (Nevis) → Holds all intellectual property and manages technology development for the platform.

Your contract is with TrueVow Global Technologies FZC LLC (UAE), subject to international commercial law and arbitration in Dubai International Financial Centre (DIFC).

⚖️ Full U.S. Legal Compliance: All services comply with ABA Model Rules and your state Bar regulations. Your contract, your jurisdiction, your protections.

Think of it like Stripe, Zoom, or Slack: They're global tech companies serving U.S. customers. TrueVow is no different — we're a borderless company built to serve attorneys wherever they practice law.

The only practical difference? We use wire transfers, credit cards, and account credits instead of ACH/checks. That's it.

## Additional Questions

### What happens if my county fills up?

You have three options:
1. Join the waitlist Average wait time: 4-6 months. We notify you when a seat opens.
2. Expand to adjacent counties If you handle cases in neighboring counties, sign up there.
3. Refer a colleague Earn $250 (adjacent county) or $500 (different state) for successful referrals.

### Will the 33% cap ever increase?

Years 1-3: 33% cap is LOCKED in all counties.

Year 4+: May increase up to 44%, but Founding Members keep $25/booking forever as long as they remain active.

Your Founding Member rate is protected for the duration of your participation.

### Why isn't this just artificial scarcity?

We don't cap to create FOMO. We cap to ensure you win.

If we sign up ALL attorneys in a county, you're back to the same 2.5 cases/month you have now. The cap protects your +48% advantage over non-TrueVow firms.

This isn't a transaction it's a partnership. Founding Members contribute data, participate in our network, and shape product development. In return, you get exclusive long-term benefits.

### Can I sign up for multiple counties?

Yes! If you handle cases in multiple counties, you can sign up for each one.

Example: A firm licensed in Miami-Dade, Broward, and Palm Beach can secure a seat in all three counties.

⚠️ Important: You DO count toward the 33% cap in each county separately. If Miami-Dade has 60 total seats and you take one, that's 59 remaining. This is fair you're actively serving clients in multiple jurisdictions, and each county's cap protects all firms operating there.

Note: Each county requires a separate registration. We verify that you're actively handling cases in that jurisdiction.

### How do you calculate "33% of firms per county"?

Data Sources: State Bar rosters + Clio 2024 civil filings + Census Bureau business data

Calculation: 33% of solo/small firms (=21 attorneys, active license) actively handling inbound calls in high-volume civil practices:
- Personal Injury
- Family Law
- Immigration
- Criminal Defense
- Employment Law
- Real Estate
- Bankruptcy
- Estate Planning
- Workers' Compensation

Example (Miami-Dade): 182 eligible firms 33% = 60 seats (maximum cap)

Minimum: 8 Founding Member seats (even in small counties)

Maximum: 120 seats (in largest metro counties like Los Angeles)

### What if another firm gets TrueVow after I do?

That's expected! The cap is 33%, not 1 firm per county.

Even at full capacity (33% penetration), you maintain a +48% case volume advantage over the remaining 67% of firms without TrueVow.

Example in Miami-Dade:
- 182 total solo/small firms
- 60 firms can use TrueVow (33%)
- 122 firms won't have TrueVow (67%)
- Your competitive edge is protected
`

async function main() {
  const apiKey = process.env.GOOGLE_GEMINI_API_KEY
  if (!apiKey) {
    console.error('❌ GOOGLE_GEMINI_API_KEY not set in environment')
    process.exit(1)
  }

  const storeName = process.env.GOOGLE_FILE_SEARCH_STORE_NAME || 'truevow-knowledge-base'
  console.log('📚 Ingesting TrueVow FAQ into Google File Search RAG system...')
  console.log(`📦 Store: ${storeName}`)

  try {
    const client = new GoogleFileSearchClient({ apiKey, fileSearchStoreName: storeName })

    // Convert FAQ to Buffer
    const faqBuffer = Buffer.from(FAQ_CONTENT, 'utf-8')

    console.log('⬆️  Uploading FAQ content...')
    const { fileId, operationId } = await client.uploadFile(storeName, {
      file: faqBuffer,
      fileName: 'truevow-faq.md',
      mimeType: 'text/markdown',
      displayName: 'TrueVow FAQ - Complete Knowledge Base',
    })

    console.log(`✅ File uploaded! File ID: ${fileId}`)
    console.log(`⏳ Operation ID: ${operationId}`)
    console.log('🔄 Waiting for processing to complete...')

    const uploadComplete = await client.waitForUpload(operationId, 120) // 2 minute timeout

    if (uploadComplete) {
      console.log('✅ FAQ content successfully ingested and indexed!')
      console.log('🎉 Your RAG system is now ready to answer questions about TrueVow.')
    } else {
      console.log('⏳ Upload is processing in background. It may take a few minutes to be fully indexed.')
    }
  } catch (error: any) {
    console.error('❌ Error ingesting FAQ:', error.message)
    process.exit(1)
  }
}

main()

