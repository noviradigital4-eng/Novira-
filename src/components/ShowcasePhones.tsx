import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Circle,
  Code2,
  Crown,
  FolderKanban,
  Headphones,
  Lock,
  LogOut,
  Mail,
  MapPin,
  MessageCircle,
  MessageSquarePlus,
  Monitor,
  Palette,
  PenTool,
  Phone,
  Search,
  Send,
  Settings,
  Smartphone,
  TrendingUp,
  UserCheck,
  Video,
} from 'lucide-react';
import {
  CASE_STUDIES,
  CLIENT_AVATAR_IMAGE,
  CONTACT_INFO,
  HERO_IMAGE,
  HOME_SKYLINE_IMAGE,
  PRICING_PLANS,
  SERVICES,
  SUPPORT_SPECIALIST_IMAGE,
  TRUST_PILLARS,
  filterProjectsForClient,
  formatProjectDate,
  type CaseStudy,
  type ClientPortalSession,
  type ControlProject,
  type PricingPlan,
  type ProjectStatus,
  type ServiceId,
  type ServiceItem,
  type WorkCategory,
} from '../data/agencyData';
import { NoviraLogo } from './NoviraLogo';
import { ResilientImage } from './ResilientImage';
import { type InquirySubmitResult } from './InquiryModal';

export type PortalTab = 'projects' | 'support' | 'settings';

export const APP_PAGES = [
  { idx: 0, slug: 'home', label: 'Home' },
  { idx: 1, slug: 'services', label: 'Our Services' },
  { idx: 2, slug: 'portfolio', label: 'Our Portfolio' },
  { idx: 3, slug: 'contact', label: 'Contact Us' },
  { idx: 4, slug: 'client', label: 'Client Portal' },
] as const;

interface ShowcasePhonesProps {
  activePage: number;
  onSelectPage: (pageIdx: number) => void;
  onSelectService: (service: ServiceItem) => void;
  onSelectPlan: (plan: PricingPlan) => void;
  onSelectCaseStudy: (study: CaseStudy) => void;
  portfolioItems?: CaseStudy[];
  onOpenInquiry: () => void;
  onOpenMpesa: () => void;
  projects: ControlProject[];
  clientSession: ClientPortalSession | null;
  onClientSessionChange: (session: ClientPortalSession | null) => void;
  onGoogleClientSignIn?: () => Promise<void>;
  onLookupTrackingCode?: (code: string) => Promise<ControlProject | null>;
  onSignOutClient?: () => void;
  onAddProjectFollowUp: (projectId: string, author: string, message: string) => void;
  onQuickLeadSubmit: (lead: {
    name: string;
    email: string;
    phone?: string;
    packageName: string;
    message: string;
  }) => Promise<InquirySubmitResult | void> | InquirySubmitResult | void;
}

const SERVICE_ICONS: Record<ServiceId, typeof Monitor> = {
  'website-design': Monitor,
  'technology-solutions': Code2,
  branding: PenTool,
  'creative-media': Video,
  'graphic-design': Palette,
  'digital-marketing': TrendingUp,
};

export function ShowcasePhones({
  activePage,
  onSelectPage,
  onSelectService,
  onSelectPlan,
  onSelectCaseStudy,
  portfolioItems,
  onOpenInquiry,
  onOpenMpesa,
  projects,
  clientSession,
  onClientSessionChange,
  onGoogleClientSignIn,
  onLookupTrackingCode,
  onSignOutClient,
  onAddProjectFollowUp,
  onQuickLeadSubmit,
}: ShowcasePhonesProps) {
  // Contact page form state
  const [quickName, setQuickName] = useState('');
  const [quickEmail, setQuickEmail] = useState('');
  const [quickPhone, setQuickPhone] = useState('');
  const [quickMsg, setQuickMsg] = useState('');
  const [quickSubmitting, setQuickSubmitting] = useState(false);
  const [quickSent, setQuickSent] = useState(false);
  const [quickTrackingCode, setQuickTrackingCode] = useState('');
  const [quickWhatsappUrl, setQuickWhatsappUrl] = useState('');
  const [quickError, setQuickError] = useState('');

  // Portfolio filter state
  const [workFilter, setWorkFilter] = useState<WorkCategory>('all');

  // Embedded Client Portal state (strictly scoped to own applied projects, zero Invoices/Admin)
  const [portalTab, setPortalTab] = useState<PortalTab>('projects');
  const [lookupInput, setLookupInput] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [followUpDrafts, setFollowUpDrafts] = useState<Record<string, string>>({});
  const [expandedProjectId, setExpandedProjectId] = useState<string | null>(null);

  const ownProjects = useMemo(
    () => filterProjectsForClient(projects, clientSession),
    [projects, clientSession]
  );

  const filteredOwnProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return ownProjects;
    return ownProjects.filter(
      (proj) =>
        proj.id.toLowerCase().includes(q) ||
        proj.title.toLowerCase().includes(q) ||
        proj.discipline.toLowerCase().includes(q)
    );
  }, [ownProjects, searchQuery]);

  const activePortfolioSource = portfolioItems ?? CASE_STUDIES;

  const filteredCaseStudies = useMemo(() => {
    if (workFilter === 'all') return activePortfolioSource;
    return activePortfolioSource.filter((study) => study.category === workFilter);
  }, [workFilter, activePortfolioSource]);

  const handleQuickSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!quickName.trim() || !quickEmail.includes('@') || !quickMsg.trim()) {
      setQuickError('Please enter your name, valid email address, and message.');
      return;
    }
    setQuickError('');
    setQuickSubmitting(true);
    try {
      const result = await onQuickLeadSubmit({
        name: quickName.trim(),
        email: quickEmail.trim(),
        phone: quickPhone.trim() || undefined,
        packageName: 'Direct Consultation',
        message: quickMsg.trim(),
      });
      if (result && typeof result === 'object') {
        setQuickTrackingCode(result.trackingCode || '');
        setQuickWhatsappUrl(result.whatsappUrl || '');
      }
      setQuickSent(true);
    } catch {
      setQuickError('Could not send message right now. Please call 0118389239 or try again.');
    } finally {
      setQuickSubmitting(false);
    }
  };

  const handleLookupSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const raw = lookupInput.trim();
    const query = raw.toLowerCase();
    if (!query) {
      setLookupError('Please enter your Tracking Code (NV-...), Project ID, or Sign in with Google.');
      return;
    }

    const emailMatches = projects.filter(
      (proj) => proj.clientEmail?.trim().toLowerCase() === query
    );
    if (emailMatches.length > 0) {
      setLookupError('');
      setLookupInput('');
      setSearchQuery('');
      onClientSessionChange({
        email: emailMatches[0].clientEmail,
        name: emailMatches[0].client,
      });
      return;
    }

    const localMatch = projects.find(
      (proj) =>
        proj.id.trim().toLowerCase() === query ||
        proj.trackingCode?.trim().toLowerCase() === query
    );
    if (localMatch) {
      setLookupError('');
      setLookupInput('');
      setSearchQuery('');
      onClientSessionChange({
        projectId: localMatch.id,
        trackingCode: localMatch.trackingCode,
        name: localMatch.client,
      });
      return;
    }

    if (onLookupTrackingCode) {
      setLookupLoading(true);
      setLookupError('');
      try {
        const cloudProject = await onLookupTrackingCode(raw);
        if (cloudProject) {
          setLookupInput('');
          setSearchQuery('');
          onClientSessionChange({
            projectId: cloudProject.id,
            trackingCode: cloudProject.trackingCode,
            name: cloudProject.client,
          });
          return;
        }
      } catch {
        setLookupError('Unable to reach cloud portal right now. Please try again.');
        setLookupLoading(false);
        return;
      } finally {
        setLookupLoading(false);
      }
    }

    setLookupError(
      'No active project matched that Tracking Code yet. If you just submitted an inquiry, wait for approval or sign in with Google.'
    );
  };

  const handleSignOut = () => {
    setSearchQuery('');
    setExpandedProjectId(null);
    setLookupError('');
    if (onSignOutClient) {
      onSignOutClient();
    } else {
      onClientSessionChange(null);
    }
  };

  const handleFollowUpSubmit = (e: FormEvent, project: ControlProject) => {
    e.preventDefault();
    const note = (followUpDrafts[project.id] ?? '').trim();
    if (!note) return;
    onAddProjectFollowUp(
      project.id,
      project.client || ownProjects[0]?.client || clientSession?.name || 'Client',
      note
    );
    setFollowUpDrafts((prev) => ({ ...prev, [project.id]: '' }));
  };

  const getStatusClasses = (status: ProjectStatus) => {
    if (status === 'Completed') return 'text-emerald-400 bg-emerald-500/15 border-emerald-500/30';
    if (status === 'In Review') return 'text-[#F5D77A] bg-[#D4AF37]/15 border-[#D4AF37]/40';
    return 'text-sky-300 bg-sky-500/15 border-sky-500/30';
  };

  const displayOwner = ownProjects[0]?.client || clientSession?.name || 'Client';

  return (
    <div key={`page-${activePage}`} className="novira-stage-rise space-y-6">
      {/* ==================== PAGE 1: HOME ==================== */}
      {activePage === 0 && (
        <div className="space-y-6">
          {/* Full Hero Banner */}
          <section className="relative rounded-2xl border border-[#342B18] overflow-hidden bg-[#090A0E] min-h-[360px] lg:min-h-[420px] flex items-center">
            <ResilientImage
              src={HOME_SKYLINE_IMAGE}
              alt="City skyline at twilight with golden light trails"
              fallbackTitle="NOVIRA"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-[#060608]/95 via-[#060608]/80 to-[#060608]/40"
            />

            <div className="relative z-10 p-7 sm:p-10 lg:p-14 max-w-2xl space-y-5">
              <div className="space-y-2">
                <p
                  style={{ fontFamily: 'var(--font-script)' }}
                  className="text-2xl sm:text-3xl text-[#F6DC88] leading-none"
                >
                  Building Brands. Creating Growth.
                </p>
                <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-[1.08] text-balance">
                  Your Vision. Our Digital Expertise.
                </h1>
              </div>

              <p className="text-sm sm:text-base text-[#D6D1C7] leading-relaxed max-w-xl">
                NOVIRA Digital Solutions Agency builds high-converting websites, distinct brand
                identities, creative media campaigns, and scalable digital growth systems for
                ambitious businesses in Nairobi and worldwide.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={onOpenInquiry}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-bold text-[#070709] bg-gradient-to-r from-[#F6DC88] via-[#E0B94B] to-[#B98924] hover:brightness-110 rounded-lg transition-all cursor-pointer whitespace-nowrap"
                >
                  <span>Start a Project</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onSelectPage(1)}
                  className="px-5 py-3 text-sm font-semibold text-[#F5F2EB] bg-[#0B0C10]/85 border border-[#3B301B] hover:border-[#D4AF37] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  Explore Services &amp; Pricing
                </button>
              </div>
            </div>
          </section>

          {/* 4 Direct Portal Cards (Clean App Navigation) */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                title: 'Our Services',
                desc: 'Web design, branding, creative media & packages from KSh 5,000.',
                actionLabel: 'Open Services',
                onClick: () => onSelectPage(1),
                icon: Monitor,
              },
              {
                title: 'Our Portfolio',
                desc: 'Explore verified case studies and digital launches.',
                actionLabel: 'View Work',
                onClick: () => onSelectPage(2),
                icon: FolderKanban,
              },
              {
                title: 'Client Portal',
                desc: 'Track your applied projects, dates & team milestones privately.',
                actionLabel: 'Open Client Portal',
                onClick: () => onSelectPage(4),
                icon: Lock,
              },
              {
                title: 'M-Pesa Billing',
                desc: 'Fast mobile payments via Safaricom M-Pesa to 0118 389 239.',
                actionLabel: 'Pay via M-Pesa',
                onClick: onOpenMpesa,
                icon: Smartphone,
              },
            ].map((card) => (
              <button
                key={card.title}
                type="button"
                onClick={card.onClick}
                className="group p-5 rounded-xl bg-[#090A0E] border border-[#262015] hover:border-[#D4AF37]/70 text-left flex flex-col justify-between gap-4 transition-colors cursor-pointer"
              >
                <div className="space-y-2.5">
                  <div className="w-10 h-10 rounded-lg bg-[#14110A] border border-[#342B18] text-[#E5C158] flex items-center justify-center">
                    <card.icon className="w-5 h-5" />
                  </div>
                  <h2 className="font-display text-base font-bold text-[#F5F2EB]">{card.title}</h2>
                  <p className="text-xs text-[#9C9488] leading-relaxed">{card.desc}</p>
                </div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E5C158]">
                  <span>{card.actionLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                </div>
              </button>
            ))}
          </section>

          {/* Trusted Brands & Studio Pillars */}
          <section className="rounded-2xl bg-[#090A0E] border border-[#262015] p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-5 space-y-3">
              <div className="text-xs font-semibold text-[#8E897E]">
                Trusted by Growing Businesses
              </div>
              <div className="grid grid-cols-4 gap-2">
                <div className="h-10 rounded-lg bg-[#121318] border border-white/10 flex items-center justify-center">
                  <NoviraLogo className="w-5 h-5" />
                </div>
                <div className="h-10 rounded-lg bg-[#1B6B36] flex items-center justify-center text-xs font-extrabold text-white tracking-tight">
                  KCB
                </div>
                <div className="h-10 rounded-lg bg-white flex items-center justify-center text-[10px] font-extrabold text-[#1B6B36] px-1">
                  Safaricom
                </div>
                <div className="h-10 rounded-lg bg-[#C8102E] flex items-center justify-center text-[10px] font-extrabold italic text-white">
                  Coca-Cola
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-4 lg:border-l lg:border-[#221C11] lg:pl-6">
              {TRUST_PILLARS.map((pillar) => (
                <div key={pillar.title} className="space-y-1">
                  <div className="text-xs font-bold text-[#F5F2EB] leading-snug">
                    {pillar.title}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* ==================== PAGE 2: OUR SERVICES ==================== */}
      {activePage === 1 && (
        <div className="space-y-8">
          {/* Studio Services Banner */}
          <section className="relative rounded-2xl border border-[#342B18] overflow-hidden bg-[#090A0E] min-h-[220px] flex items-end">
            <ResilientImage
              src={HERO_IMAGE}
              alt="NOVIRA digital services workstation"
              fallbackTitle="Our Services"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#060608] via-[#060608]/75 to-transparent"
            />
            <div className="relative z-10 p-6 sm:p-8 flex flex-wrap items-end justify-between gap-4 w-full">
              <div className="space-y-1.5">
                <div className="text-xs font-mono text-[#E5C158]">NOVIRA Capabilities</div>
                <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-white">
                  Our Services &amp; Packages
                </h1>
                <p className="text-sm text-[#D6D1C7] max-w-xl">
                  Professional websites, brand systems, media production, and digital growth
                  tailored to convert visitors into customers.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenInquiry}
                className="px-5 py-2.5 text-xs sm:text-sm font-bold text-[#070709] bg-gradient-to-r from-[#F6DC88] via-[#E0B94B] to-[#B98924] hover:brightness-110 rounded-lg cursor-pointer whitespace-nowrap"
              >
                Request Custom Quote
              </button>
            </div>
          </section>

          {/* 6 Disciplines Grid */}
          <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {SERVICES.map((service) => {
              const Icon = SERVICE_ICONS[service.id] ?? Monitor;
              return (
                <button
                  key={service.id}
                  type="button"
                  onClick={() => onSelectService(service)}
                  className="group p-6 rounded-xl bg-[#090A0E] border border-[#262015] hover:border-[#D4AF37]/75 text-left flex flex-col justify-between gap-4 transition-colors cursor-pointer"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#F3D16B] to-[#C8962E] text-[#080809] flex items-center justify-center">
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="font-mono text-xs text-[#8E897E]">
                        {service.index} · {service.typicalTimeline}
                      </span>
                    </div>
                    <h2 className="font-display text-lg font-bold text-[#F5F2EB]">
                      {service.title}
                    </h2>
                    <p className="text-xs sm:text-sm text-[#A8A29E] leading-relaxed">
                      {service.shortDesc}
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E5C158]">
                    <span>Inspect Deliverables</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </button>
              );
            })}
          </section>

          {/* 3-Column Pricing Plans */}
          <section className="space-y-4">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
                Transparent Package Pricing
              </h2>
              <p className="text-xs sm:text-sm text-[#8E897E]">
                One-time investment packages with instant M-Pesa checkout and project tracking.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
              {PRICING_PLANS.map((plan) => (
                <div
                  key={plan.id}
                  className={`p-6 rounded-2xl border flex flex-col justify-between gap-6 ${
                    plan.popular
                      ? 'bg-[#120F09] border-[#D4AF37]'
                      : 'bg-[#090A0E] border-[#262015]'
                  }`}
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-lg font-bold text-white">{plan.name}</h3>
                      {plan.popular && (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-[#E5C158]">
                          <Crown className="w-3.5 h-3.5" />
                          <span>Most Popular</span>
                        </span>
                      )}
                    </div>

                    <div className="flex items-baseline gap-1.5">
                      <span className="font-display text-3xl font-extrabold text-[#F6DC88] tabular-nums">
                        {plan.price}
                      </span>
                      <span className="text-xs text-[#8E897E]">{plan.cadence}</span>
                    </div>

                    <p className="text-xs text-[#B8B3A8] leading-relaxed">{plan.summary}</p>

                    <ul className="space-y-2.5 pt-2 border-t border-[#221C11]">
                      {plan.features.map((feat) => (
                        <li
                          key={feat}
                          className="flex items-start gap-2.5 text-xs text-[#D6D1C7]"
                        >
                          <Check className="w-3.5 h-3.5 text-[#D4AF37] shrink-0 mt-0.5" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectPlan(plan)}
                    className={`w-full py-3 text-xs sm:text-sm font-bold rounded-lg transition-all cursor-pointer ${
                      plan.popular
                        ? 'text-[#070709] bg-gradient-to-r from-[#F6DC88] via-[#E0B94B] to-[#B98924] hover:brightness-110'
                        : 'text-[#E5C158] bg-[#14110A] border border-[#383020] hover:border-[#D4AF37]'
                    }`}
                  >
                    Get Started ({plan.price})
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* ==================== PAGE 3: OUR PORTFOLIO ==================== */}
      {activePage === 2 && (
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-mono text-[#E5C158]">Selected Work</div>
              <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-white">
                Our Portfolio
              </h1>
              <p className="text-sm text-[#9C9488]">
                Click any project below to explore the challenge, execution, and measurable results.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1 p-1 bg-[#090A0E] border border-[#262015] rounded-lg">
              {(
                [
                  'all',
                  'Website Design',
                  'Branding & Print',
                  'Creative Media',
                  'Digital Marketing',
                ] as const
              ).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setWorkFilter(cat)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    workFilter === cat
                      ? 'bg-[#17130B] text-[#F6DC88] border border-[#D4AF37]/40'
                      : 'text-[#8E897E] hover:text-white border border-transparent'
                  }`}
                >
                  {cat === 'all' ? 'All Work' : cat}
                </button>
              ))}
            </div>
          </div>

          {filteredCaseStudies.length === 0 ? (
            <div className="p-12 rounded-2xl bg-[#090A0E] border border-[#262015] text-center space-y-3">
              <div className="text-base font-bold text-white">
                Portfolio showcase is being updated
              </div>
              <p className="text-xs sm:text-sm text-[#9C9488] max-w-md mx-auto">
                Publish your verified client projects inside the Workers &amp; Control Portal or start a new custom project today.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {filteredCaseStudies.map((study) => (
                <button
                  key={study.id}
                  type="button"
                  onClick={() => onSelectCaseStudy(study)}
                  className="group rounded-2xl bg-[#090A0E] border border-[#262015] hover:border-[#D4AF37]/75 overflow-hidden text-left flex flex-col justify-between transition-colors cursor-pointer"
                >
                  <div className="aspect-[16/9] w-full overflow-hidden bg-[#121318] border-b border-[#1E1910]">
                    <ResilientImage
                      src={study.image}
                      alt={study.imageAlt || study.title}
                      fallbackTitle={study.client}
                      aspectClass="aspect-[16/9]"
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  </div>
                  <div className="p-6 space-y-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#8E897E]">
                      <span className="font-semibold text-[#F5F2EB]">{study.client}</span>
                      <span aria-hidden="true">·</span>
                      <span>{study.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-[#E5C158]">{study.year}</span>
                    </div>
                    <h2 className="font-display text-xl font-bold text-white">
                      {study.metricHeadline}
                    </h2>
                    <p className="text-xs sm:text-sm text-[#A8A29E] leading-relaxed">
                      {study.summary}
                    </p>
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E5C158] pt-1">
                      <span>Read Case Study</span>
                      <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}

          <div className="p-6 sm:p-8 rounded-2xl bg-[#090A0E] border border-[#342B18] flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-xl font-bold text-white">
                Let&apos;s Work Together
              </h3>
              <p className="text-xs sm:text-sm text-[#9C9488] mt-1">
                Turn your ideas into reality with NOVIRA.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenInquiry}
              className="inline-flex items-center gap-2 px-6 py-3 text-xs sm:text-sm font-bold text-[#070709] bg-gradient-to-r from-[#F6DC88] via-[#E0B94B] to-[#B98924] hover:brightness-110 rounded-lg cursor-pointer whitespace-nowrap"
            >
              <span>Start Your Project</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ==================== PAGE 4: CONTACT US ==================== */}
      {activePage === 3 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left: Studio Channels */}
          <div className="lg:col-span-5 rounded-2xl bg-[#090A0E] border border-[#262015] overflow-hidden flex flex-col justify-between">
            <div className="relative h-56 overflow-hidden border-b border-[#221C11]">
              <ResilientImage
                src={SUPPORT_SPECIALIST_IMAGE}
                alt="NOVIRA support specialist ready to assist"
                fallbackTitle="Get in Touch"
                className="w-full h-full object-cover object-top"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#090A0E] via-[#090A0E]/55 to-transparent p-6 flex flex-col justify-end">
                <div className="text-xs font-mono text-[#E5C158]">Nairobi Studio Desk</div>
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white mt-1">
                  Get in Touch
                </h1>
              </div>
            </div>

            <div className="p-6 space-y-3 flex-1">
              <a
                href={`mailto:${CONTACT_INFO.email}`}
                className="flex items-center gap-3.5 p-3.5 rounded-xl bg-[#0E1015] border border-[#241E14] hover:border-[#D4AF37] transition-colors"
              >
                <div className="w-9 h-9 rounded-lg bg-[#C8A24A]/15 text-[#E5C158] flex items-center justify-center shrink-0">
                  <Mail className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white">Email Us</div>
                  <div className="text-xs font-mono text-[#B8B3A8] truncate">
                    {CONTACT_INFO.email}
                  </div>
                </div>
              </a>

              <a
                href={`tel:${CONTACT_INFO.phone}`}
                className="flex items-center gap-3.5 p-3.5 rounded-xl bg-[#0E1015] border border-[#241E14] hover:border-[#D4AF37] transition-colors"
              >
                <div className="w-9 h-9 rounded-lg bg-[#C8A24A]/15 text-[#E5C158] flex items-center justify-center shrink-0">
                  <Phone className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white">Contact Number</div>
                  <div className="text-xs font-mono text-[#B8B3A8] tabular-nums">
                    {CONTACT_INFO.phone}
                  </div>
                </div>
              </a>

              <div className="flex items-center gap-3.5 p-3.5 rounded-xl bg-[#0E1015] border border-[#241E14]">
                <div className="w-9 h-9 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0">
                  <MessageCircle className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white">WhatsApp &amp; M-Pesa</div>
                  <div className="text-xs font-mono text-[#B8B3A8] tabular-nums">
                    {CONTACT_INFO.whatsapp}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3.5 p-3.5 rounded-xl bg-[#0E1015] border border-[#241E14]">
                <div className="w-9 h-9 rounded-lg bg-[#C8A24A]/15 text-[#E5C158] flex items-center justify-center shrink-0">
                  <MapPin className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white">Our Location</div>
                  <div className="text-xs text-[#B8B3A8]">{CONTACT_INFO.location}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Direct Inquiry Form */}
          <div className="lg:col-span-7 rounded-2xl bg-[#090A0E] border border-[#262015] p-6 sm:p-8 flex flex-col justify-center">
            {quickSent ? (
              <div className="py-10 text-center space-y-4">
                <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
                <h2 className="font-display text-2xl font-bold text-white">Message Sent!</h2>
                <p className="text-sm text-[#B8B3A8] max-w-md mx-auto">
                  Your consultation request has been saved to NOVIRA for {quickName}.
                </p>
                {quickTrackingCode && (
                  <div className="max-w-xs mx-auto p-3 rounded-xl bg-[#0B0C10] border border-[#342B18]">
                    <div className="text-[11px] text-[#8E897E]">Client Portal Tracking Code</div>
                    <div className="font-mono text-sm font-bold text-[#F6DC88] mt-0.5">
                      {quickTrackingCode}
                    </div>
                  </div>
                )}
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  {quickWhatsappUrl && (
                    <a
                      href={quickWhatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs sm:text-sm font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-500/40 hover:bg-emerald-500/25 rounded-lg"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>Ping on WhatsApp</span>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => onSelectPage(4)}
                    className="px-5 py-2.5 text-xs sm:text-sm font-bold text-[#070709] bg-gradient-to-r from-[#F6DC88] to-[#C8962E] rounded-lg cursor-pointer"
                  >
                    Open Client Portal
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickSent(false);
                      setQuickName('');
                      setQuickEmail('');
                      setQuickPhone('');
                      setQuickMsg('');
                      setQuickTrackingCode('');
                      setQuickWhatsappUrl('');
                    }}
                    className="px-5 py-2.5 text-xs sm:text-sm font-semibold text-[#D6D1C7] border border-[#342B18] hover:border-[#D4AF37] rounded-lg cursor-pointer"
                  >
                    Send Another Message
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleQuickSubmit} className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-xl font-bold text-white">Send a Message</h2>
                    <p className="text-xs text-[#8E897E] mt-0.5">
                      Tell us about your business goals or pick a package in the full brief modal.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenInquiry}
                    className="text-xs font-semibold text-[#E5C158] hover:underline cursor-pointer"
                  >
                    Open Full Project Brief →
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label
                      htmlFor="contact-page-name"
                      className="block text-xs font-medium text-[#D6D1C7] mb-1.5"
                    >
                      Your Name
                    </label>
                    <input
                      id="contact-page-name"
                      type="text"
                      value={quickName}
                      onChange={(e) => setQuickName(e.target.value)}
                      placeholder="Full Name"
                      className="w-full px-3.5 py-2.5 text-sm bg-[#050507] border border-[#2B2418] rounded-lg text-white placeholder:text-[#635D53] focus:outline-none focus:border-[#D4AF37]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="contact-page-email"
                      className="block text-xs font-medium text-[#D6D1C7] mb-1.5"
                    >
                      Your Email
                    </label>
                    <input
                      id="contact-page-email"
                      type="email"
                      value={quickEmail}
                      onChange={(e) => setQuickEmail(e.target.value)}
                      placeholder="you@company.com"
                      className="w-full px-3.5 py-2.5 text-sm bg-[#050507] border border-[#2B2418] rounded-lg text-white placeholder:text-[#635D53] focus:outline-none focus:border-[#D4AF37]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="contact-page-phone"
                      className="block text-xs font-medium text-[#D6D1C7] mb-1.5"
                    >
                      Phone (Optional)
                    </label>
                    <input
                      id="contact-page-phone"
                      type="tel"
                      value={quickPhone}
                      onChange={(e) => setQuickPhone(e.target.value)}
                      placeholder="07XX XXX XXX"
                      className="w-full px-3.5 py-2.5 text-sm bg-[#050507] border border-[#2B2418] rounded-lg text-white placeholder:text-[#635D53] focus:outline-none focus:border-[#D4AF37]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-page-msg"
                    className="block text-xs font-medium text-[#D6D1C7] mb-1.5"
                  >
                    Your Message
                  </label>
                  <textarea
                    id="contact-page-msg"
                    rows={4}
                    value={quickMsg}
                    onChange={(e) => setQuickMsg(e.target.value)}
                    placeholder="Share your goals, timeline, and services needed..."
                    className="w-full px-3.5 py-2.5 text-sm bg-[#050507] border border-[#2B2418] rounded-lg text-white placeholder:text-[#635D53] focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>

                {quickError && (
                  <p className="flex items-center gap-1.5 text-xs font-medium text-red-400">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{quickError}</span>
                  </p>
                )}

                <button
                  type="submit"
                  disabled={quickSubmitting}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-bold text-[#070709] bg-gradient-to-r from-[#F6DC88] via-[#E0B94B] to-[#B98924] hover:brightness-110 disabled:opacity-60 rounded-lg cursor-pointer"
                >
                  <span>{quickSubmitting ? 'Sending...' : 'Send Message'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ==================== PAGE 5: CLIENT PORTAL (Strictly Per-Client, No Invoices/Admin) ==================== */}
      {activePage === 4 && (
        <div className="rounded-2xl bg-[#090A0E] border border-[#342B18] overflow-hidden">
          <div className="px-6 sm:px-8 py-5 border-b border-[#221C11] bg-[#0B0C10] flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-xl sm:text-2xl font-bold text-[#F5F2EB]">
                Client Portal
              </h1>
              <p className="text-xs text-[#8E897E]">
                Private access strictly to your own applied projects, dates, and milestones.
              </p>
            </div>
            {clientSession && (
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#E5C158] bg-[#12100A] border border-[#342B18] hover:border-[#D4AF37] rounded-lg cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Switch Account</span>
              </button>
            )}
          </div>

          {!clientSession ? (
            <div className="p-6 sm:p-12 max-w-md mx-auto space-y-6">
              <div className="text-center space-y-2">
                <div className="w-12 h-12 rounded-xl bg-[#110F0A] border border-[#D4AF37]/50 text-[#E5C158] flex items-center justify-center mx-auto">
                  <Lock className="w-5 h-5" />
                </div>
                <h2 className="font-display text-xl font-bold text-white">
                  Access Your Applied Project
                </h2>
                <p className="text-xs text-[#9C9488] leading-relaxed">
                  Sign in with Google to sync your projects across any device, or enter your private
                  Tracking Code.
                </p>
              </div>

              {onGoogleClientSignIn && (
                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={() => void onGoogleClientSignIn()}
                    className="w-full py-3 px-4 text-sm font-bold text-[#080809] bg-gradient-to-r from-[#F6DC88] via-[#E0B94B] to-[#B98924] hover:brightness-110 rounded-lg cursor-pointer flex items-center justify-center gap-2"
                  >
                    <UserCheck className="w-4 h-4" />
                    <span>Sign in with Google</span>
                  </button>
                  <div className="flex items-center gap-3 text-[11px] text-[#6D675E]">
                    <span className="flex-1 h-[1px] bg-[#221C11]" />
                    <span>OR TRACK BY CODE</span>
                    <span className="flex-1 h-[1px] bg-[#221C11]" />
                  </div>
                </div>
              )}

              <form onSubmit={handleLookupSubmit} noValidate className="space-y-4">
                <div>
                  <label
                    htmlFor="embedded-client-lookup"
                    className="flex items-center gap-1.5 text-xs font-semibold text-[#D6D1C7] mb-1.5"
                  >
                    <UserCheck className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span>Tracking Code or Project ID</span>
                  </label>
                  <input
                    id="embedded-client-lookup"
                    type="text"
                    value={lookupInput}
                    onChange={(e) => setLookupInput(e.target.value)}
                    placeholder="NV-XXXXXXXXXX or PRJ-..."
                    className="w-full px-3.5 py-2.5 text-sm bg-[#050507] border border-[#2C281F] rounded-lg text-white placeholder:text-[#78716C] focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>

                {lookupError && (
                  <p className="flex items-start gap-1.5 text-xs font-medium text-red-400">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{lookupError}</span>
                  </p>
                )}

                <button
                  type="submit"
                  disabled={lookupLoading}
                  className="w-full py-2.5 text-sm font-bold text-[#E5C158] bg-[#14110A] border border-[#D4AF37]/50 hover:border-[#D4AF37] disabled:opacity-60 rounded-lg cursor-pointer"
                >
                  {lookupLoading ? 'Checking Cloud Records...' : 'Track Project'}
                </button>
              </form>

              <div className="pt-4 border-t border-[#221C11] text-center space-y-2.5">
                <p className="text-xs text-[#8E897E]">Haven&apos;t applied for a project yet?</p>
                <button
                  type="button"
                  onClick={onOpenInquiry}
                  className="px-5 py-2 text-xs font-bold text-[#E5C158] bg-[#14110A] border border-[#342B18] hover:border-[#D4AF37] rounded-lg cursor-pointer"
                >
                  Apply for a Project
                </button>
              </div>
            </div>
          ) : (
            <div className="p-6 sm:p-8 space-y-6">
              <div className="p-5 rounded-xl bg-gradient-to-r from-[#F0CA5E] to-[#C8962E] text-[#080809] flex items-center justify-between gap-4">
                <div>
                  <div className="font-display text-2xl font-extrabold">
                    Welcome Back, {displayOwner}!
                  </div>
                  <div className="text-xs sm:text-sm font-medium opacity-90 mt-0.5">
                    Viewing only your applied project milestones and updates.
                  </div>
                </div>
                <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-[#080809] shrink-0">
                  <ResilientImage
                    src={CLIENT_AVATAR_IMAGE}
                    alt={`${displayOwner} profile avatar`}
                    fallbackTitle={displayOwner.slice(0, 1).toUpperCase()}
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>

              {ownProjects.length > 1 && (
                <div className="relative max-w-sm">
                  <Search className="w-4 h-4 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter your applied projects..."
                    className="w-full pl-9 pr-3 py-2 text-xs bg-[#050507] border border-[#2C281F] rounded-lg text-white placeholder:text-[#78716C] focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
              )}

              <div className="grid grid-cols-3 gap-2.5">
                {[
                  {
                    id: 'projects' as const,
                    label: `My Projects (${filteredOwnProjects.length})`,
                    icon: FolderKanban,
                  },
                  { id: 'support' as const, label: 'Support', icon: Headphones },
                  { id: 'settings' as const, label: 'Account', icon: Settings },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setPortalTab(tab.id)}
                    className={`p-3 rounded-lg border flex items-center justify-center gap-2 text-xs font-semibold transition-colors cursor-pointer ${
                      portalTab === tab.id
                        ? 'bg-[#1D1910] border-[#D4AF37] text-[#D4AF37]'
                        : 'bg-[#0E1015] border-[#26231D] text-[#D6D1C7] hover:border-[#D4AF37]/50'
                    }`}
                  >
                    <tab.icon className="w-4 h-4 shrink-0 text-[#D4AF37]" />
                    <span className="truncate">{tab.label}</span>
                  </button>
                ))}
              </div>

              {portalTab === 'projects' && (
                <div className="space-y-4">
                  {filteredOwnProjects.length === 0 ? (
                    <div className="p-8 rounded-xl bg-[#050507] border border-[#222018] text-center space-y-3">
                      <p className="text-sm font-semibold text-white">
                        No applied projects found for this account
                      </p>
                      <button
                        type="button"
                        onClick={onOpenInquiry}
                        className="px-4 py-2 text-xs font-bold text-[#080809] bg-[#D4AF37] rounded-lg cursor-pointer"
                      >
                        Apply for a Project
                      </button>
                    </div>
                  ) : (
                    filteredOwnProjects.map((project) => {
                      const isExpanded =
                        expandedProjectId === project.id || filteredOwnProjects.length === 1;
                      return (
                        <div
                          key={project.id}
                          className="p-5 rounded-xl bg-[#050507] border border-[#262219] space-y-4"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="space-y-1.5">
                              <div className="flex flex-wrap items-center gap-2 text-xs text-[#A8A29E]">
                                <span className="font-mono font-bold text-[#D4AF37]">
                                  {project.id}
                                </span>
                                <span>·</span>
                                <span className="font-semibold text-white">{project.client}</span>
                                <span>·</span>
                                <span>{project.discipline}</span>
                              </div>
                              <h3 className="font-display text-base font-bold text-[#F5F2EB]">
                                {project.title}
                              </h3>
                              <p className="text-xs text-[#A8A29E]">
                                Specialist: <span className="text-[#E6E2D8]">{project.assignee}</span>
                              </p>
                              <div className="flex flex-wrap items-center gap-2 pt-0.5 text-xs">
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#0E1015] border border-[#26231D] text-[#D6D1C7]">
                                  <Calendar className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                                  <span className="text-[#A8A29E]">Start:</span>
                                  <span className="font-medium text-white">
                                    {formatProjectDate(project.startDate)}
                                  </span>
                                </span>
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#0E1015] border border-[#26231D] text-[#D6D1C7]">
                                  <Calendar className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                                  <span className="text-[#A8A29E]">End:</span>
                                  <span className="font-medium text-white">
                                    {formatProjectDate(project.endDate)}
                                  </span>
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center gap-2.5">
                              <span
                                className={`px-3 py-1 text-xs font-bold rounded-full border ${getStatusClasses(
                                  project.status
                                )}`}
                              >
                                {project.status}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedProjectId(
                                    expandedProjectId === project.id ? null : project.id
                                  )
                                }
                                className="px-3 py-1 text-xs font-semibold text-[#D4AF37] bg-[#14110A] border border-[#383020] hover:border-[#D4AF37] rounded-full cursor-pointer"
                              >
                                {isExpanded ? 'Hide Details' : 'Follow Up'}
                              </button>
                            </div>
                          </div>

                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-[#A8A29E]">Completion Progress</span>
                              <span className="font-bold text-[#D4AF37] tabular-nums">
                                {project.progress}%
                              </span>
                            </div>
                            <div className="h-2 w-full rounded-full bg-[#19191D] overflow-hidden">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-[#F3D16B] to-[#C8962E] transition-all duration-300"
                                style={{ width: `${project.progress}%` }}
                              />
                            </div>
                          </div>

                          {isExpanded && (
                            <div className="pt-3 border-t border-[#1E1C16] space-y-4">
                              <div>
                                <div className="text-xs font-semibold text-[#D6D1C7] mb-2">
                                  Project Milestones
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                  {project.milestones.map((m) => (
                                    <div
                                      key={m.label}
                                      className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs ${
                                        m.done
                                          ? 'bg-[#121612] border-emerald-500/25 text-[#E6E2D8]'
                                          : 'bg-[#0E1015] border-[#26231D] text-[#A8A29E]'
                                      }`}
                                    >
                                      {m.done ? (
                                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                                      ) : (
                                        <Circle className="w-3.5 h-3.5 text-[#78716C] shrink-0" />
                                      )}
                                      <span>{m.label}</span>
                                    </div>
                                  ))}
                                </div>
                              </div>

                              <div className="space-y-2.5">
                                <div className="flex items-center justify-between">
                                  <span className="text-xs font-semibold text-[#D6D1C7]">
                                    Updates &amp; Follow-Up Messages
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onAddProjectFollowUp(
                                        project.id,
                                        project.client || displayOwner,
                                        'Requested latest progress update on current milestone.'
                                      )
                                    }
                                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#D4AF37] hover:underline cursor-pointer"
                                  >
                                    <MessageSquarePlus className="w-3.5 h-3.5" />
                                    <span>Quick Request Update</span>
                                  </button>
                                </div>

                                <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                                  {project.updates.map((upd) => (
                                    <div
                                      key={upd.id}
                                      className={`p-2.5 rounded-lg border text-xs ${
                                        upd.role === 'Client'
                                          ? 'bg-[#1A160D] border-[#D4AF37]/35'
                                          : 'bg-[#0E1015] border-[#26231D]'
                                      }`}
                                    >
                                      <div className="flex items-center justify-between gap-2 mb-1">
                                        <span className="font-bold text-white">
                                          {upd.author}{' '}
                                          <span className="font-normal text-[10px] text-[#D4AF37]">
                                            ({upd.role})
                                          </span>
                                        </span>
                                        <span className="text-[10px] text-[#8E897E]">{upd.time}</span>
                                      </div>
                                      <p className="text-[#D6D1C7] leading-relaxed">{upd.message}</p>
                                    </div>
                                  ))}
                                </div>

                                <form
                                  onSubmit={(e) => handleFollowUpSubmit(e, project)}
                                  className="flex gap-2"
                                >
                                  <input
                                    type="text"
                                    value={followUpDrafts[project.id] ?? ''}
                                    onChange={(e) =>
                                      setFollowUpDrafts((prev) => ({
                                        ...prev,
                                        [project.id]: e.target.value,
                                      }))
                                    }
                                    placeholder="Write a follow-up question or feedback for your designer..."
                                    className="flex-1 px-3 py-2 text-xs bg-[#0E1015] border border-[#2C281F] rounded-lg text-white placeholder:text-[#78716C] focus:outline-none focus:border-[#D4AF37]"
                                  />
                                  <button
                                    type="submit"
                                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-[#080809] bg-gradient-to-r from-[#F3D16B] to-[#C8962E] rounded-lg hover:brightness-110 cursor-pointer shrink-0"
                                  >
                                    <Send className="w-3.5 h-3.5" />
                                    <span>Send</span>
                                  </button>
                                </form>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {portalTab === 'support' && (
                <div className="p-5 rounded-xl bg-[#050507] border border-[#222018] flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-bold text-[#F5F2EB]">
                      24/7 Priority Client Support
                    </div>
                    <div className="text-xs text-[#A8A29E] mt-0.5">
                      Nairobi Studio Desk · {CONTACT_INFO.phone} · {CONTACT_INFO.email} · {CONTACT_INFO.whatsapp}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectPage(3)}
                    className="px-4 py-2 text-xs font-bold text-[#080809] bg-[#D4AF37] rounded-lg cursor-pointer"
                  >
                    Message Support
                  </button>
                </div>
              )}

              {portalTab === 'settings' && (
                <div className="p-5 rounded-xl bg-[#050507] border border-[#222018] space-y-2 text-xs text-[#B8B3A8]">
                  <div>
                    Signed In Account:{' '}
                    <span className="text-white font-semibold">{displayOwner}</span>
                    {clientSession.email && (
                      <span className="text-[#D4AF37]"> ({clientSession.email})</span>
                    )}
                    {clientSession.projectId && (
                      <span className="text-[#D4AF37]"> ({clientSession.projectId})</span>
                    )}
                  </div>
                  <div>Only projects applied under your account are visible in this portal.</div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
