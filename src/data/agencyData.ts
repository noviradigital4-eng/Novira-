import heroNoviraStudioImg from '../assets/images/hero_novira_studio_1796198999388.jpg';
import aboutAgencyCraftImg from '../assets/images/about_agency_craft_1796199000613.jpg';
import caseBrandIdentityImg from '../assets/images/case_brand_identity_1796198999290.jpg';
import caseWebPlatformImg from '../assets/images/case_web_platform_1796199000024.jpg';
import caseCreativeMediaImg from '../assets/images/case_creative_media_1796199000308.jpg';
import homeSkylineTwilightImg from '../assets/images/home_skyline_twilight_1796202156801.jpg';
import contactSupportSpecialistImg from '../assets/images/contact_support_specialist_1796202158438.jpg';
import portfolioDreamBiggerImg from '../assets/images/portfolio_dream_bigger_1796202157920.jpg';
import portalClientAvatarImg from '../assets/images/portal_client_avatar_1796202157834.jpg';

export type ServiceId =
  | 'website-design'
  | 'branding'
  | 'graphic-design'
  | 'creative-media'
  | 'technology-solutions'
  | 'digital-marketing';

export interface ServiceItem {
  id: ServiceId;
  index: string;
  title: string;
  shortDesc: string;
  outcome: string;
  typicalTimeline: string;
  deliverables: string[];
  featuredSpan?: boolean;
}

export interface PricingPlan {
  id: string;
  name: string;
  price: string;
  cadence: string;
  popular?: boolean;
  summary: string;
  features: string[];
}

export type WorkCategory =
  | 'all'
  | 'Website Design'
  | 'Branding & Print'
  | 'Creative Media'
  | 'Digital Marketing';

export interface CaseStudy {
  id: string;
  client: string;
  sector: string;
  category: Exclude<WorkCategory, 'all'>;
  serviceId: ServiceId;
  year: string;
  metricHeadline: string;
  title: string;
  summary: string;
  image: string;
  imageAlt: string;
  challenge: string;
  execution: string;
  results: { label: string; value: string }[];
}

export interface PortalActivity {
  id: string;
  title: string;
  detail: string;
  time: string;
  type: 'project' | 'payment';
}

export const HERO_IMAGE = heroNoviraStudioImg;
export const APPROACH_IMAGE = aboutAgencyCraftImg;
export const CASE_WEB_IMAGE = caseWebPlatformImg;
export const CASE_BRAND_IMAGE = caseBrandIdentityImg;
export const CASE_MEDIA_IMAGE = caseCreativeMediaImg;
export const HOME_SKYLINE_IMAGE = homeSkylineTwilightImg;
export const SUPPORT_SPECIALIST_IMAGE = contactSupportSpecialistImg;
export const PORTFOLIO_DREAM_IMAGE = portfolioDreamBiggerImg;
export const CLIENT_AVATAR_IMAGE = portalClientAvatarImg;

export const HEADER_HIGHLIGHTS = [
  'Web Design & Development',
  'Graphic Design',
  'Digital Marketing',
  'Creative Media',
  'Business Solutions',
];

export const PRICING_PLANS: PricingPlan[] = [
  {
    id: 'basic',
    name: 'Basic',
    price: 'KSh 5,000',
    cadence: '/one-time',
    summary: 'Essential brand presence and starter web landing page for emerging businesses.',
    features: [
      'Custom 1-page responsive landing site',
      'Core brand color & logo styling',
      'WhatsApp & email lead integration',
      'Mobile optimization & SSL launch',
    ],
  },
  {
    id: 'business',
    name: 'Business',
    price: 'KSh 10,000',
    cadence: '/one-time',
    popular: true,
    summary: 'Full multi-page website, graphic collateral, and search visibility for growing brands.',
    features: [
      'Up to 5 custom designed web pages',
      'Brand identity & social graphic kit',
      'On-page SEO & Google Business setup',
      'Client contact & booking automation',
    ],
  },
  {
    id: 'premium',
    name: 'Premium',
    price: 'KSh 20,000',
    cadence: '/one-time',
    summary: 'End-to-end digital flagship, creative media production, and client portal systems.',
    features: [
      'Custom web application & client portal',
      'Complete brand guidelines & print suite',
      'Creative media & promotional motion kit',
      'Priority 24/7 support & analytics setup',
    ],
  },
];

export const SERVICES: ServiceItem[] = [
  {
    id: 'website-design',
    index: '01',
    title: 'Website Design & Development',
    shortDesc: 'Modern, fast and responsive websites built to convert visitors into customers.',
    outcome: 'Establish a credible online presence with sub-second mobile speed and clear lead capture.',
    typicalTimeline: '2–5 Weeks',
    deliverables: [
      'Responsive UI/UX design for mobile & desktop',
      'Custom frontend & CMS development',
      'WhatsApp, payment & CRM lead integrations',
      'Technical SEO & performance optimization',
    ],
    featuredSpan: true,
  },
  {
    id: 'branding',
    index: '02',
    title: 'Branding & Identity',
    shortDesc: 'Memorable brand systems, logos, and visual standards that set your business apart.',
    outcome: 'Command instant recognition and customer trust across digital and physical channels.',
    typicalTimeline: '2–4 Weeks',
    deliverables: [
      'Logo suite, monogram & typography system',
      'Color architecture & brand guidelines book',
      'Business stationery & packaging mockups',
      'Brand voice & positioning framework',
    ],
  },
  {
    id: 'graphic-design',
    index: '03',
    title: 'Graphic Design',
    shortDesc: 'Creative designs that stand out across print, packaging, pitch decks, and social.',
    outcome: 'Keep every flyer, banner, proposal, and social post visually consistent and sharp.',
    typicalTimeline: '1–3 Weeks',
    deliverables: [
      'Company profiles & investor pitch decks',
      'Social media campaign visual templates',
      'Print brochures, packaging & signage',
      'Event & promotional collateral',
    ],
  },
  {
    id: 'creative-media',
    index: '04',
    title: 'Creative Media',
    shortDesc: 'Videos, animations & content creation tailored for high-engagement digital feeds.',
    outcome: 'Tell your brand story with cinema-grade product visuals and promotional motion.',
    typicalTimeline: '2–4 Weeks',
    deliverables: [
      'Brand films & commercial video shoots',
      'Motion graphics & animated promo reels',
      'Product & studio photography library',
      'Multi-format exports for web & social ads',
    ],
  },
  {
    id: 'technology-solutions',
    index: '05',
    title: 'Business & Tech Solutions',
    shortDesc: 'Client portals, automated invoicing, dashboards, and custom workflow software.',
    outcome: 'Streamline client management, project tracking, and payments inside one reliable system.',
    typicalTimeline: '4–8 Weeks',
    deliverables: [
      'Custom client portals & admin dashboards',
      'Automated invoicing & M-Pesa workflows',
      'Support ticketing & project status tracking',
      'Secure cloud hosting & API integrations',
    ],
  },
  {
    id: 'digital-marketing',
    index: '06',
    title: 'Digital Marketing',
    shortDesc: 'Grow your audience and boost sales with targeted search, social, and funnel strategy.',
    outcome: 'Generate predictable leads and measurable return on ad spend every month.',
    typicalTimeline: 'Ongoing Sprints',
    deliverables: [
      'Meta, Google & TikTok performance campaigns',
      'Search engine optimization & local ranking',
      'Conversion funnel & landing page testing',
      'Monthly growth & ROI reporting',
    ],
    featuredSpan: true,
  },
];

export const CASE_STUDIES: CaseStudy[] = [
  {
    id: 'aether-consulting',
    client: 'Aether Advisory Group',
    sector: 'Corporate & Print Branding',
    category: 'Branding & Print',
    serviceId: 'branding',
    year: '2025',
    metricHeadline: '+142% Qualified Client Inquiries in 6 Months',
    title: 'Black & gold corporate identity, tactile stationery, and executive guidelines',
    summary:
      'Crafted a bold luxury identity system spanning embossed stationery, brand manuals, and executive presentation decks.',
    image: caseBrandIdentityImg,
    imageAlt: 'NOVIRA corporate brand identity stationery and guidelines book',
    challenge:
      'Outdated visual materials made it difficult for the firm to stand out during high-value corporate pitches.',
    execution:
      'NOVIRA created a unified monogram, typography hierarchy, and print-ready collateral system built for executive authority.',
    results: [
      { label: 'Proposal Win Rate', value: '48% (up from 21%)' },
      { label: 'Inbound Inquiries', value: '+142% in 6 Months' },
      { label: 'Avg. Deal Value', value: '+38% YoY' },
    ],
  },
  {
    id: 'nordic-residence',
    client: 'Krono Living Spaces',
    sector: 'Real Estate & Architecture',
    category: 'Website Design',
    serviceId: 'website-design',
    year: '2025',
    metricHeadline: '3.4x Increase in Online Booking Requests',
    title: 'Responsive flagship website and integrated consultation booking flow',
    summary:
      'Designed and built a fast, mobile-first showcase platform with instant inquiry routing and portfolio galleries.',
    image: caseWebPlatformImg,
    imageAlt: 'Modern responsive architectural website displayed on sleek laptop',
    challenge:
      'Slow mobile load speeds and buried contact pages caused visitors to leave before booking.',
    execution:
      'We engineered a crisp web platform loading under 1 second with direct WhatsApp and email inquiry integration.',
    results: [
      { label: 'Viewing Bookings', value: '3.4x Lift' },
      { label: 'Mobile Load Speed', value: '0.7s' },
      { label: 'Organic Traffic', value: '+210% YoY' },
    ],
  },
  {
    id: 'form-sculptural',
    client: 'Vespera Studio',
    sector: 'Commercial Media & Launch',
    category: 'Creative Media',
    serviceId: 'creative-media',
    year: '2026',
    metricHeadline: '4.2M Campaign Views Across Launch Reels',
    title: 'Commercial video production, lighting direction, and digital launch campaign',
    summary:
      'Produced high-impact brand film assets and social campaign edits that drove rapid product awareness.',
    image: caseCreativeMediaImg,
    imageAlt: 'Commercial cinema camera dolly rig in studio lighting setup',
    challenge:
      'Needed studio-quality video and motion assets to elevate brand perception ahead of a major launch.',
    execution:
      'Our creative media crew shot and graded hero commercials plus vertical campaign cuts optimized for mobile feeds.',
    results: [
      { label: 'Campaign Reach', value: '4.2M Views' },
      { label: 'Return on Ad Spend', value: '4.8x ROAS' },
      { label: 'Launch Sell-Through', value: '11 Days' },
    ],
  },
  {
    id: 'meridian-logistics',
    client: 'Meridian Logistics KE',
    sector: 'Digital Marketing & Portal Tech',
    category: 'Digital Marketing',
    serviceId: 'digital-marketing',
    year: '2026',
    metricHeadline: 'KSh 850K+ Monthly Recurring Portal Revenue',
    title: 'Client portal automation, invoice tracking, and performance lead funnels',
    summary:
      'Delivered an integrated client portal and targeted search marketing engine connecting 245+ active business accounts.',
    image: portfolioDreamBiggerImg,
    imageAlt: 'NOVIRA digital growth campaign featuring smiling brand ambassador',
    challenge:
      'Manual spreadsheet invoicing and inconsistent social campaigns slowed down client onboarding.',
    execution:
      'NOVIRA deployed a centralized client portal paired with high-intent search and social conversion funnels.',
    results: [
      { label: 'Active Clients', value: '245 Accounts' },
      { label: 'Cost Per Lead', value: '-41% Lower' },
      { label: 'Portal Revenue', value: 'KSh 850K' },
    ],
  },
];

export const PORTAL_ACTIVITIES: PortalActivity[] = [
  {
    id: 'act-1',
    title: 'Website Project',
    detail: 'Completed · Responsive flagship live',
    time: '2 days ago',
    type: 'project',
  },
  {
    id: 'act-3',
    title: 'Brand Identity Kit',
    detail: 'In Review · Logo & stationery proofs uploaded',
    time: '5 days ago',
    type: 'project',
  },
];

export const CONTACT_INFO = {
  email: 'noviradigital4@gmail.com',
  phone: '0118389239',
  whatsapp: '+254 118 389 239',
  mpesaNumber: '0118 389 239',
  mpesaRecipient: 'Christine Nasiloli Matendechere',
  location: 'Nairobi, Kenya',
};

export const TRUST_PILLARS = [
  { title: 'Fast & Reliable Solutions', subtitle: 'On-time delivery built for speed' },
  { title: 'Secure & Trusted Platform', subtitle: 'Protected client data & portals' },
  { title: '24/7 Support', subtitle: 'Dedicated team across channels' },
  { title: 'Grow Your Business with NOVIRA', subtitle: 'Measurable digital ROI' },
];

export type ProjectStatus = 'In Progress' | 'In Review' | 'Completed';

export interface AgencyWorker {
  id: string;
  name: string;
  role: string;
  specialty: string;
  availability: 'Active' | 'Available' | 'In Sprint';
}

export interface ProjectMilestone {
  label: string;
  done: boolean;
}

export interface ProjectFollowUp {
  id: string;
  author: string;
  role: 'Client' | 'NOVIRA Team';
  message: string;
  time: string;
}

export interface ControlProject {
  id: string;
  title: string;
  client: string;
  clientEmail?: string;
  trackingCode?: string;
  assignee: string;
  discipline: string;
  startDate: string;
  endDate: string;
  valueKsh: number;
  status: ProjectStatus;
  progress: number;
  milestones: ProjectMilestone[];
  updates: ProjectFollowUp[];
}

export function formatProjectDate(dateStr: string): string {
  if (!dateStr) return 'TBD';
  const isoMatch = /^\d{4}-\d{2}-\d{2}$/.test(dateStr);
  const parsed = isoMatch ? new Date(`${dateStr}T00:00:00`) : new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export interface ClientPortalSession {
  email?: string;
  projectId?: string;
  trackingCode?: string;
  name?: string;
}

export function filterProjectsForClient(
  projects: ControlProject[],
  session: ClientPortalSession | null
): ControlProject[] {
  if (!session) return [];
  const normEmail = session.email?.trim().toLowerCase();
  const normId = session.projectId?.trim().toLowerCase();
  const normCode = session.trackingCode?.trim().toLowerCase();
  if (!normEmail && !normId && !normCode) return [];

  return projects.filter((proj) => {
    const emailMatches =
      Boolean(normEmail) && proj.clientEmail?.trim().toLowerCase() === normEmail;
    const idMatches = Boolean(normId) && proj.id.trim().toLowerCase() === normId;
    const codeMatches = Boolean(normCode) && proj.trackingCode?.trim().toLowerCase() === normCode;
    return emailMatches || idMatches || codeMatches;
  });
}

export interface ControlClientLead {
  id: string;
  name: string;
  email: string;
  phone?: string;
  packageName: string;
  discipline?: string;
  message: string;
  source: string;
  trackingCode?: string;
  status: 'New Inquiry' | 'Active Client' | 'Onboarding';
}

export interface ControlInvoice {
  id: string;
  client: string;
  description: string;
  amountKsh: number;
  method: 'M-Pesa';
  date: string;
  status: 'Paid' | 'Pending';
}

export const AGENCY_WORKERS: AgencyWorker[] = [
  {
    id: 'w-1',
    name: 'Washington Cris',
    role: 'Founder & Lead Director',
    specialty: 'Brand Strategy, Web Systems & Client Delivery',
    availability: 'Active',
  },
];

export const INITIAL_CONTROL_PROJECTS: ControlProject[] = [];

export const INITIAL_CONTROL_CLIENTS: ControlClientLead[] = [];

export const INITIAL_CONTROL_INVOICES: ControlInvoice[] = [];


