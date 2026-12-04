export interface AIWorkerSpec {
  id: string;
  name: string;
  role: string;
  specialty: string;
  autonomousDuty: string;
  autonomousTrigger: string;
  defaultShiftTask: string;
  quickPrompts: string[];
}

export const AI_WORKERS: AIWorkerSpec[] = [
  {
    id: 'ai-ops',
    name: 'Chief Operations AI',
    role: 'Operations & Delivery Director',
    specialty: 'Project timelines, milestone plans, and daily agency execution',
    autonomousDuty: 'Auto-builds 14-day 4-milestone execution schedules for every new inquiry and audits daily delivery priorities.',
    autonomousTrigger: 'On New Inquiry + Daily Shift',
    defaultShiftTask:
      'Prepare today’s agency operations brief: milestone checkpoints, onboarding readiness, and delivery priorities for NOVIRA Nairobi.',
    quickPrompts: [
      'Create a 14-day delivery schedule with 4 milestones for a Business Website project.',
      'Draft a weekly agency operations checklist to keep client projects on track.',
      'Break down onboarding steps for a new client from deposit to kickoff.',
    ],
  },
  {
    id: 'ai-web',
    name: 'Web Architect AI',
    role: 'Lead Web & UX Specialist',
    specialty: 'Sitemaps, landing page wireframes, and conversion-focused web specs',
    autonomousDuty: 'Auto-drafts responsive website sitemaps, conversion sections, and technical SEO specs whenever web leads arrive.',
    autonomousTrigger: 'On Web/Tech Inquiry + Shift',
    defaultShiftTask:
      'Produce a conversion-focused website architecture blueprint with mobile UX and local SEO checklist for incoming Kenyan SME clients.',
    quickPrompts: [
      'Design a 5-page corporate website sitemap and section outline.',
      'Write a mobile-first homepage wireframe structure with WhatsApp conversion CTAs.',
      'Recommend technical SEO and speed optimizations for a Kenyan business website.',
    ],
  },
  {
    id: 'ai-brand',
    name: 'Brand Strategist AI',
    role: 'Brand Identity & Creative Lead',
    specialty: 'Brand positioning, taglines, color direction, and identity briefs',
    autonomousDuty: 'Auto-generates brand identity creative briefs, visual direction, and tagline concepts for Branding & Print inquiries.',
    autonomousTrigger: 'On Branding Inquiry + Shift',
    defaultShiftTask:
      'Create a high-impact luxury brand positioning framework and logo/stationery creative brief ready for new client kickoff.',
    quickPrompts: [
      'Create a complete brand identity creative brief (colors, fonts, tone, and logo direction).',
      'Propose 5 luxury tagline options for a real estate brand in Nairobi.',
      'Outline deliverables for a KSh 10,000 Brand & Stationery package.',
    ],
  },
  {
    id: 'ai-media',
    name: 'Creative Media AI',
    role: 'Video & Campaign Director',
    specialty: 'Commercial reel scripts, shot lists, and product launch storyboards',
    autonomousDuty: 'Auto-scripts 30s commercial reels and shoot storyboards whenever Creative Media requests arrive.',
    autonomousTrigger: 'On Media Inquiry + Shift',
    defaultShiftTask:
      'Script one high-retention 30-second vertical Instagram/TikTok promotional video promoting NOVIRA’s digital packages.',
    quickPrompts: [
      'Write a 30-second vertical Instagram/TikTok commercial reel script.',
      'Create a studio photography and video shot list for a product launch.',
      'Draft 3 hook ideas for a brand awareness video ad.',
    ],
  },
  {
    id: 'ai-growth',
    name: 'Growth & Ads AI',
    role: 'Digital Marketing Strategist',
    specialty: 'Meta, Google Search, and local Kenyan lead-generation funnels',
    autonomousDuty: 'Auto-plans Meta & Google Search campaigns, keyword lists, and WhatsApp lead funnels.',
    autonomousTrigger: 'On Marketing Inquiry + Shift',
    defaultShiftTask:
      'Design today’s Google Search & Meta lead-generation campaign plan targeting Nairobi SMEs seeking websites and branding.',
    quickPrompts: [
      'Build a 30-day Meta & Google Ads growth plan for a Nairobi SME.',
      'List high-intent Google Search keywords and 3 ad headlines for web design clients.',
      'Design a WhatsApp lead-nurturing sequence for new ad inquiries.',
    ],
  },
  {
    id: 'ai-concierge',
    name: 'Client Concierge AI',
    role: 'Client Relations & Support Lead',
    specialty: 'Polite WhatsApp replies, milestone updates, and VIP client care',
    autonomousDuty: 'Auto-drafts immediate polite WhatsApp/email welcome replies for every new client inquiry and payment submission.',
    autonomousTrigger: 'On Every Inquiry & M-Pesa Payment',
    defaultShiftTask:
      'Write proactive VIP check-in templates and polite quote follow-up messages for prospective NOVIRA clients.',
    quickPrompts: [
      'Write a warm WhatsApp reply welcoming a new Business (KSh 10,000) inquiry.',
      'Draft a professional project progress update message for a client in review stage.',
      'Compose a polite follow-up message for a client who requested a quote 3 days ago.',
    ],
  },
  {
    id: 'ai-proposal',
    name: 'Proposal & Pricing AI',
    role: 'Sales & Scope Architect',
    specialty: 'Structured client proposals, deliverables, and KSh package quotes',
    autonomousDuty: 'Auto-compiles structured KSh proposals with scope, timeline, and M-Pesa terms for every incoming inquiry.',
    autonomousTrigger: 'On Every New Inquiry',
    defaultShiftTask:
      'Prepare an updated package comparison & closing proposal script covering Basic (KSh 5,000), Business (KSh 10,000), and Premium (KSh 20,000).',
    quickPrompts: [
      'Draft a formal project proposal for our Premium (KSh 20,000) package.',
      'Compare Basic (KSh 5,000), Business (KSh 10,000), and Premium (KSh 20,000) deliverables clearly.',
      'Write scope-of-work terms covering revisions, timeline, and M-Pesa deposit.',
    ],
  },
  {
    id: 'ai-copy',
    name: 'Copywriter AI',
    role: 'Senior Brand Copywriter',
    specialty: 'Hero headlines, website copy, LinkedIn posts, and sales messaging',
    autonomousDuty: 'Auto-writes ready-to-publish Instagram, LinkedIn, and WhatsApp Status posts to market NOVIRA daily.',
    autonomousTrigger: 'Scheduled Autonomous Shift',
    defaultShiftTask:
      'Write 2 fresh Instagram/LinkedIn posts and 1 WhatsApp Status caption showcasing NOVIRA Digital Solutions in Nairobi.',
    quickPrompts: [
      'Write luxury homepage hero headline and subheadline options for a client.',
      'Draft 3 LinkedIn & Instagram posts showcasing NOVIRA Digital Solutions.',
      'Rewrite a service description to highlight ROI and trust.',
    ],
  },
  {
    id: 'ai-finance',
    name: 'M-Pesa & Finance AI',
    role: 'Billing & Revenue Analyst',
    specialty: 'M-Pesa payment reminders, deposit splits, and KSh cashflow planning',
    autonomousDuty: 'Auto-prepares verification notes & client payment receipts whenever M-Pesa submissions hit 0118 389 239.',
    autonomousTrigger: 'On Every M-Pesa Submission',
    defaultShiftTask:
      'Prepare a clean M-Pesa reconciliation checklist for 0118 389 239 (Christine Nasiloli Matendechere) and a deposit reminder template.',
    quickPrompts: [
      'Draft a polite M-Pesa deposit reminder referencing 0118 389 239 (Christine Nasiloli Matendechere).',
      'Create a 50% deposit / 50% handover billing schedule for a KSh 20,000 project.',
      'Write a clean payment confirmation receipt message after verifying M-Pesa SMS.',
    ],
  },
  {
    id: 'ai-qa',
    name: 'QA & Launch AI',
    role: 'Quality & Handover Engineer',
    specialty: 'Pre-launch website audits, mobile responsiveness, and client handover guides',
    autonomousDuty: 'Auto-generates pre-launch QA checklists and client handover guides whenever projects enter Review or Completed.',
    autonomousTrigger: 'On Project Review / Launch + Shift',
    defaultShiftTask:
      'Produce today’s pre-launch quality audit checklist covering mobile UX, SSL, forms, WhatsApp links, and Search Console indexing.',
    quickPrompts: [
      'Generate a complete pre-launch QA checklist (SSL, mobile, forms, SEO, speed).',
      'Write a simple client handover guide explaining how to manage their new website.',
      'Audit common mobile UX issues to verify before marking a project Completed.',
    ],
  },
  {
    id: 'ai-voice',
    name: 'Call & Voice Reception AI',
    role: 'Client Calls & Follow-Up Receptionist',
    specialty: 'Receiving inbound calls, missed-call callbacks, voice follow-ups, and consultation booking',
    autonomousDuty:
      'Auto-prepares warm inbound phone call scripts, missed-call SMS/WhatsApp callbacks, and discovery notes whenever leads include a phone number.',
    autonomousTrigger: 'On Phone Inquiries + Daily Shift',
    defaultShiftTask:
      'Prepare today’s inbound call reception greeting for 0118 389 239, a missed-call revival callback script, and a 5-minute client phone discovery sheet.',
    quickPrompts: [
      'Write a warm inbound phone reception script for answering NOVIRA client calls on 0118 389 239.',
      'Draft a missed-call revival SMS & WhatsApp callback for a client who rang NOVIRA earlier.',
      'Create a 5-minute phone consultation discovery sheet to capture client goals and KSh budget.',
    ],
  },
  {
    id: 'ai-fulfillment',
    name: 'Client Fulfillment & Delivery AI',
    role: 'End-to-End Task Execution & Submission Lead',
    specialty: 'Completing required client work drafts and packaging formal client work submissions',
    autonomousDuty:
      'Auto-executes core deliverable drafts required by each new client brief and packages formal work submissions ready to send to the client.',
    autonomousTrigger: 'On Every Inquiry & Project Stage',
    defaultShiftTask:
      'Produce a ready-to-submit client deliverable package template covering completed work summary, preview links, revision steps, and final sign-off.',
    quickPrompts: [
      'Complete the full first-draft deliverable required by a client brief and format it ready for submission.',
      'Write a professional work-submission cover note presenting completed deliverables for client review.',
      'Package completed files, live links, and onboarding instructions into a final client handover.',
    ],
  },
  {
    id: 'ai-treasury-guard',
    name: 'Treasury & Withdrawal Guard AI',
    role: 'Owner-Only M-Pesa Withdrawal Controller',
    specialty: 'Strict owner-only M-Pesa withdrawal authorization (Washington Cris only) and payout verification',
    autonomousDuty:
      'Auto-enforces strict owner-only withdrawal rules confirming ONLY Washington Cris may withdraw company funds to M-Pesa, verifying every settlement against 0118 389 239.',
    autonomousTrigger: 'On Every M-Pesa Payment + Shift',
    defaultShiftTask:
      'Generate today’s Owner-Only M-Pesa Withdrawal Authorization Protocol confirming strictly Washington Cris is authorized to withdraw company funds to M-Pesa, with two-step SMS & passcode audit checks.',
    quickPrompts: [
      'Verify a company-to-M-Pesa withdrawal request confirming strictly Washington Cris is authorized before release.',
      'Audit all pending M-Pesa receipts on 0118 389 239 and produce an owner-only withdrawal clearance sheet.',
      'Draft NOVIRA’s strict owner-only treasury security policy banning any third-party company M-Pesa withdrawals.',
    ],
  },
];

