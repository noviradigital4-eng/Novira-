import { useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Crown,
  FolderKanban,
  Globe,
  Headphones,
  Home,
  LayoutGrid,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  Monitor,
  PenTool,
  Phone,
  Receipt,
  Settings,
  TrendingUp,
  User,
  Video,
} from 'lucide-react';
import {
  APPROACH_IMAGE,
  CASE_BRAND_IMAGE,
  CASE_MEDIA_IMAGE,
  CASE_STUDIES,
  CASE_WEB_IMAGE,
  CLIENT_AVATAR_IMAGE,
  CONTACT_INFO,
  HERO_IMAGE,
  HOME_SKYLINE_IMAGE,
  PORTAL_ACTIVITIES,
  PORTFOLIO_DREAM_IMAGE,
  PRICING_PLANS,
  SERVICES,
  SUPPORT_SPECIALIST_IMAGE,
  type CaseStudy,
  type PricingPlan,
  type ServiceItem,
} from '../data/agencyData';
import { NoviraLogo } from './NoviraLogo';
import { ResilientImage } from './ResilientImage';

interface ShowcasePhonesProps {
  onSelectService: (service: ServiceItem) => void;
  onSelectPlan: (plan: PricingPlan) => void;
  onSelectCaseStudy: (study: CaseStudy) => void;
  onOpenInquiry: () => void;
  onOpenPortal: (tab?: PortalTab) => void;
  onOpenControlPortal: () => void;
  onQuickLeadSubmit?: (lead: {
    name: string;
    email: string;
    packageName: string;
    message: string;
  }) => void;
  clientsCount: number;
  projectsCount: number;
  revenueLabel: string;
}

export type PortalTab = 'projects' | 'invoices' | 'support' | 'settings';

export function ShowcasePhones({
  onSelectService,
  onSelectPlan,
  onSelectCaseStudy,
  onOpenInquiry,
  onOpenPortal,
  onOpenControlPortal,
  onQuickLeadSubmit,
  clientsCount,
  projectsCount,
  revenueLabel,
}: ShowcasePhonesProps) {
  const [focusedScreen, setFocusedScreen] = useState<number>(0);
  const [portalTab, setPortalTab] = useState<PortalTab>('projects');
  const [quickName, setQuickName] = useState('');
  const [quickEmail, setQuickEmail] = useState('');
  const [quickMsg, setQuickMsg] = useState('');
  const [quickSent, setQuickSent] = useState(false);
  const [quickError, setQuickError] = useState('');

  const handleQuickSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!quickName.trim() || !quickEmail.includes('@') || !quickMsg.trim()) {
      setQuickError('Please fill name, valid email & message.');
      return;
    }
    setQuickError('');
    setQuickSent(true);
    onQuickLeadSubmit?.({
      name: quickName.trim(),
      email: quickEmail.trim(),
      packageName: 'Quick Contact Inquiry',
      message: quickMsg.trim(),
    });
  };

  const serviceRows = [
    { item: SERVICES[0], icon: Monitor },
    { item: SERVICES[2], icon: PenTool },
    { item: SERVICES[5], icon: TrendingUp },
    { item: SERVICES[3], icon: Video },
  ];

  return (
    <div className="space-y-4">
      {/* Compact Screen Switcher on Mobile/Tablet (< xl) */}
      <div className="flex xl:hidden flex-wrap items-center justify-center gap-1.5 pb-1">
        {['1. Home', '2. Services', '3. Portfolio', '4. Contact', '5. Portal'].map((label, idx) => (
          <button
            key={label}
            type="button"
            onClick={() => setFocusedScreen(idx)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-full border transition-colors cursor-pointer ${
              focusedScreen === idx
                ? 'bg-[#D4AF37] text-[#080809] border-[#D4AF37]'
                : 'bg-[#121215] text-[#C7C2B8] border-[#2C271E] hover:border-[#D4AF37]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* 5 Phones Side-by-Side (Exact Match to Screenshot Composition) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3.5 items-stretch">
        {/* ==================== SCREEN 1: HOME ==================== */}
        <div
          onClick={() => setFocusedScreen(0)}
          className={`relative flex flex-col justify-between bg-[#09090B] rounded-[28px] border-[3px] overflow-hidden shadow-2xl transition-colors duration-200 ${
            focusedScreen === 0
              ? 'border-[#C8A24A]'
              : 'border-[#2D2922] hover:border-[#7B6739]'
          }`}
        >
          <div>
            {/* Status Bar */}
            <div className="px-4 pt-2.5 pb-1.5 flex items-center justify-between text-[10px] font-mono text-[#E6E2D8]">
              <span>9:41</span>
              <div className="w-16 h-3 bg-black rounded-full border border-white/10" />
              <span>5G</span>
            </div>

            {/* App Header */}
            <div className="px-4 py-2 flex items-center justify-between border-b border-white/10 bg-[#09090B]">
              <div className="flex items-center gap-1.5">
                <NoviraLogo className="w-5 h-5" />
                <span className="text-xs font-extrabold tracking-wider text-white">NOVIRA</span>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setFocusedScreen(1);
                }}
                aria-label="Explore services"
                className="p-1 text-[#E6E2D8] hover:text-[#D4AF37] cursor-pointer"
              >
                <Menu className="w-4 h-4" />
              </button>
            </div>

            {/* Twilight City Skyline Photo Hero */}
            <div className="relative px-4 pt-5 pb-5 overflow-hidden bg-[#0D111E]">
              <ResilientImage
                src={HOME_SKYLINE_IMAGE}
                alt="City skyline at twilight with golden light trails"
                fallbackTitle="NOVIRA"
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-r from-[#070912]/90 via-[#070912]/65 to-[#070912]/35"
              />

              <div className="relative z-10">
                <h2 className="text-[19px] font-extrabold leading-[1.12] text-white drop-shadow">
                  Your Vision.
                  <br />
                  Our Digital
                  <br />
                  Expertise.
                </h2>
                <p className="mt-2.5 text-[10.5px] leading-snug text-[#F0ECE3]">
                  We help businesses build strong brands and grow in the digital world.
                </p>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenInquiry();
                  }}
                  className="relative z-20 mt-3.5 inline-flex items-center gap-1.5 px-4 py-1.5 text-[11px] font-bold text-[#080809] bg-gradient-to-r from-[#F3D16B] to-[#C8962E] hover:brightness-110 rounded-full transition-all cursor-pointer shadow"
                >
                  <span>Get Started</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>

            {/* 4 Square Icon Tiles */}
            <div className="px-3 py-3 grid grid-cols-4 gap-1.5 border-b border-white/10">
              {[
                { label: 'Our Services', icon: Globe, action: () => setFocusedScreen(1) },
                { label: 'Our Portfolio', icon: Briefcase, action: () => setFocusedScreen(2) },
                { label: 'Support', icon: Headphones, action: () => onOpenPortal('support') },
                { label: 'Contact Us', icon: Phone, action: onOpenInquiry },
              ].map((tile) => (
                <button
                  key={tile.label}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    tile.action();
                  }}
                  className="flex flex-col items-center justify-center p-2 rounded-lg bg-[#141418] hover:bg-[#1E1C16] border border-white/10 text-center transition-colors cursor-pointer"
                >
                  <tile.icon className="w-4 h-4 text-[#D4AF37] mb-1" strokeWidth={1.6} />
                  <span className="text-[8.5px] font-medium text-[#E6E2D8] leading-tight">
                    {tile.label}
                  </span>
                </button>
              ))}
            </div>

            {/* Trusted by Growing Businesses */}
            <div className="px-3.5 py-4">
              <p className="text-[11px] font-bold text-center text-white mb-2.5">
                Trusted by Growing
                <br />
                Businesses
              </p>
              <div className="grid grid-cols-4 gap-1.5 items-center">
                <div className="h-8 rounded bg-[#141418] border border-white/10 flex items-center justify-center">
                  <NoviraLogo className="w-4 h-4" />
                </div>
                <div className="h-8 rounded bg-[#1B6B36] flex items-center justify-center text-[9px] font-extrabold text-white tracking-tight">
                  KCB
                </div>
                <div className="h-8 rounded bg-white flex items-center justify-center text-[7.5px] font-extrabold text-[#1B6B36] px-1">
                  Safaricom
                </div>
                <div className="h-8 rounded bg-[#C8102E] flex items-center justify-center text-[7.5px] font-extrabold italic text-white">
                  Coca-Cola
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Nav Bar */}
          <div className="px-2 py-2 bg-[#060608] border-t border-white/10 grid grid-cols-5 text-center">
            {[
              { label: 'Home', icon: Home, idx: 0 },
              { label: 'Services', icon: LayoutGrid, idx: 1 },
              { label: 'Portfolio', icon: Briefcase, idx: 2 },
              { label: 'Contact', icon: Phone, idx: 3 },
              { label: 'Account', icon: User, idx: 4 },
            ].map((tab) => (
              <button
                key={tab.label}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setFocusedScreen(tab.idx);
                }}
                className={`flex flex-col items-center py-0.5 cursor-pointer ${
                  tab.idx === 0 ? 'text-[#D4AF37]' : 'text-[#8E897E] hover:text-white'
                }`}
              >
                <tab.icon className="w-3.5 h-3.5 mb-0.5" />
                <span className="text-[8px] font-medium">{tab.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* ==================== SCREEN 2: OUR SERVICES ==================== */}
        <div
          onClick={() => setFocusedScreen(1)}
          className={`relative flex flex-col justify-between bg-[#09090B] rounded-[28px] border-[3px] overflow-hidden shadow-2xl transition-colors duration-200 ${
            focusedScreen === 1
              ? 'border-[#C8A24A]'
              : 'border-[#2D2922] hover:border-[#7B6739]'
          }`}
        >
          <div>
            <div className="px-4 pt-2.5 pb-1.5 flex items-center justify-between text-[10px] font-mono text-[#E6E2D8]">
              <span>9:41</span>
              <div className="w-16 h-3 bg-black rounded-full border border-white/10" />
              <span>5G</span>
            </div>

            <div className="px-4 py-2 flex items-center gap-2 border-b border-white/10">
              <ChevronLeft className="w-3.5 h-3.5 text-[#D6D1C7]" />
              <span className="text-[11px] font-semibold text-white">Our Services</span>
            </div>

            {/* Studio Banner */}
            <div className="relative h-24 overflow-hidden border-b border-white/10">
              <ResilientImage
                src={HERO_IMAGE}
                alt="NOVIRA digital services workstation"
                fallbackTitle="Our Services"
                className="h-24 w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#09090B] via-[#09090B]/55 to-transparent p-3 flex flex-col justify-end">
                <div className="text-xs font-extrabold text-white">Our Services</div>
                <div className="text-[9px] text-[#D6D1C7]">
                  Professional solutions to grow your business.
                </div>
              </div>
            </div>

            {/* 4 Gold-Icon Service Rows */}
            <div className="p-2.5 space-y-1.5">
              {serviceRows.map(({ item, icon: Icon }) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectService(item);
                  }}
                  className="w-full flex items-center gap-2.5 p-2 rounded-lg bg-[#141418] hover:bg-[#1E1C16] border border-white/10 text-left transition-colors cursor-pointer"
                >
                  <div className="w-7 h-7 rounded-md bg-gradient-to-br from-[#F0CA5E] to-[#C8962E] text-[#080809] flex items-center justify-center shrink-0">
                    <Icon className="w-3.5 h-3.5" strokeWidth={2} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[10px] font-bold text-white leading-tight truncate">
                      {item.title}
                    </div>
                    <div className="text-[8.5px] text-[#A8A29E] leading-tight line-clamp-2 mt-0.5">
                      {item.shortDesc}
                    </div>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 text-[#8E897E] shrink-0" />
                </button>
              ))}
            </div>

            {/* Pricing Plans */}
            <div className="px-2.5 pb-3">
              <div className="text-[10.5px] font-bold text-white mb-2">Pricing Plans</div>
              <div className="grid grid-cols-3 gap-1.5 items-end">
                {PRICING_PLANS.map((plan) => (
                  <div
                    key={plan.id}
                    className={`p-2 rounded-lg border flex flex-col justify-between text-center ${
                      plan.popular
                        ? 'bg-[#17140C] border-[#D4AF37]'
                        : 'bg-[#141418] border-white/10'
                    }`}
                  >
                    <div>
                      {plan.popular && (
                        <div className="inline-flex items-center justify-center gap-0.5 text-[7px] font-bold text-[#080809] bg-[#D4AF37] rounded-sm px-1 py-0.5 mb-1 w-full">
                          <Crown className="w-2 h-2" /> Most Popular
                        </div>
                      )}
                      <div className="text-[9px] font-bold text-white">{plan.name}</div>
                      <div className="text-[10px] font-extrabold text-[#D4AF37] tabular-nums mt-0.5">
                        {plan.price}
                      </div>
                      <div className="text-[7.5px] text-[#8E897E]">{plan.cadence}</div>
                    </div>
                    <button
                      type="button"
                      aria-label={`Get started with ${plan.name} plan (${plan.price})`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectPlan(plan);
                      }}
                      className="relative z-20 mt-2 w-full py-1.5 text-[8.5px] font-bold text-[#080809] bg-gradient-to-r from-[#F0CA5E] to-[#C8962E] hover:brightness-110 rounded-full cursor-pointer"
                    >
                      Get Started
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* ==================== SCREEN 3: OUR PORTFOLIO ==================== */}
        <div
          onClick={() => setFocusedScreen(2)}
          className={`relative flex flex-col justify-between bg-[#09090B] rounded-[28px] border-[3px] overflow-hidden shadow-2xl transition-colors duration-200 ${
            focusedScreen === 2
              ? 'border-[#C8A24A]'
              : 'border-[#2D2922] hover:border-[#7B6739]'
          }`}
        >
          <div>
            <div className="px-4 pt-2.5 pb-1.5 flex items-center justify-between text-[10px] font-mono text-[#E6E2D8]">
              <span>9:41</span>
              <div className="w-16 h-3 bg-black rounded-full border border-white/10" />
              <span>5G</span>
            </div>

            <div className="px-4 py-2 flex items-center gap-2 border-b border-white/10">
              <ChevronLeft className="w-3.5 h-3.5 text-[#D6D1C7]" />
              <span className="text-[11px] font-semibold text-white">Our Portfolio</span>
            </div>

            {/* 2x3 Photo Portfolio Grid (Every Tile Has Real Photography) */}
            <div className="p-2.5 grid grid-cols-2 gap-1.5">
              {/* Tile 1: Laptop Web Design */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectCaseStudy(CASE_STUDIES[1]);
                }}
                className="group relative aspect-[4/3] rounded-md overflow-hidden border border-white/10 bg-[#141418] cursor-pointer"
              >
                <ResilientImage
                  src={CASE_WEB_IMAGE}
                  alt="Website Design Showcase"
                  fallbackTitle="Web Design"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </button>

              {/* Tile 2: Branding Stationery */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectCaseStudy(CASE_STUDIES[0]);
                }}
                className="group relative aspect-[4/3] rounded-md overflow-hidden border border-white/10 bg-[#141418] cursor-pointer"
              >
                <ResilientImage
                  src={CASE_BRAND_IMAGE}
                  alt="Branding Stationery Showcase"
                  fallbackTitle="Branding"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </button>

              {/* Tile 3: DREAM BIGGER Campaign Photo */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectCaseStudy(CASE_STUDIES[3]);
                }}
                className="group relative aspect-[4/3] rounded-md overflow-hidden border border-white/10 bg-[#141418] cursor-pointer text-left"
              >
                <ResilientImage
                  src={PORTFOLIO_DREAM_IMAGE}
                  alt="Dream Bigger Digital Campaign"
                  fallbackTitle="Dream Bigger"
                  className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#080809]/70 via-transparent to-transparent p-1.5 flex items-center">
                  <span className="text-[10px] font-extrabold text-[#F5D77A] leading-none drop-shadow">
                    DREAM
                    <br />
                    BIGGER
                  </span>
                </div>
              </button>

              {/* Tile 4: Studio Architecture Photo */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectCaseStudy(CASE_STUDIES[0]);
                }}
                className="group relative aspect-[4/3] rounded-md overflow-hidden border border-white/10 bg-[#141418] cursor-pointer"
              >
                <ResilientImage
                  src={APPROACH_IMAGE}
                  alt="NOVIRA Studio Strategy Session"
                  fallbackTitle="NOVIRA Studio"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-black/35 flex items-end p-1.5">
                  <span className="px-1.5 py-0.5 bg-[#080809]/85 border border-[#D4AF37]/60 text-[8px] font-extrabold tracking-widest text-[#D4AF37]">
                    NOVIRA
                  </span>
                </div>
              </button>

              {/* Tile 5: Cinema Camera Rig */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectCaseStudy(CASE_STUDIES[2]);
                }}
                className="group relative aspect-[4/3] rounded-md overflow-hidden border border-white/10 bg-[#141418] cursor-pointer"
              >
                <ResilientImage
                  src={CASE_MEDIA_IMAGE}
                  alt="Creative Media Film Production"
                  fallbackTitle="Creative Media"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </button>

              {/* Tile 6: Twilight Digital Presence Photo */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectCaseStudy(CASE_STUDIES[1]);
                }}
                className="group relative aspect-[4/3] rounded-md overflow-hidden border border-[#D4AF37]/35 bg-[#141418] cursor-pointer"
              >
                <ResilientImage
                  src={HOME_SKYLINE_IMAGE}
                  alt="NOVIRA Digital Experience"
                  fallbackTitle="NOVIRA"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-black/45 flex items-center justify-center">
                  <NoviraLogo className="w-7 h-7" />
                </div>
              </button>
            </div>

            {/* Let's Work Together CTA */}
            <div className="px-4 py-3 text-center">
              <div className="text-xs font-extrabold text-white">Let&apos;s Work Together</div>
              <p className="text-[9px] text-[#B8B3A8] mt-1">
                Turn your ideas into reality with NOVIRA.
              </p>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenInquiry();
                }}
                className="mt-2.5 w-full py-2 text-[10px] font-bold text-[#080809] bg-gradient-to-r from-[#F3D16B] to-[#C8962E] hover:brightness-110 rounded-full inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <span>Contact Us</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>

          <div className="px-2 py-2 bg-[#060608] border-t border-white/10 grid grid-cols-5 text-center">
            {[
              { label: 'Home', icon: Home, idx: 0 },
              { label: 'Services', icon: LayoutGrid, idx: 1 },
              { label: 'Portfolio', icon: Briefcase, idx: 2 },
              { label: 'Contact', icon: Phone, idx: 3 },
              { label: 'Account', icon: User, idx: 4 },
            ].map((tab) => (
              <button
                key={tab.label}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setFocusedScreen(tab.idx);
                }}
                className={`flex flex-col items-center py-0.5 cursor-pointer ${
                  tab.idx === 2 ? 'text-[#D4AF37]' : 'text-[#8E897E] hover:text-white'
                }`}
              >
                <tab.icon className="w-3.5 h-3.5 mb-0.5" />
                <span className="text-[8px] font-medium">{tab.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* ==================== SCREEN 4: CONTACT US ==================== */}
        <div
          onClick={() => setFocusedScreen(3)}
          className={`relative flex flex-col justify-between bg-[#09090B] rounded-[28px] border-[3px] overflow-hidden shadow-2xl transition-colors duration-200 ${
            focusedScreen === 3
              ? 'border-[#C8A24A]'
              : 'border-[#2D2922] hover:border-[#7B6739]'
          }`}
        >
          <div>
            <div className="px-4 pt-2.5 pb-1.5 flex items-center justify-between text-[10px] font-mono text-[#E6E2D8]">
              <span>9:41</span>
              <div className="w-16 h-3 bg-black rounded-full border border-white/10" />
              <span>5G</span>
            </div>

            <div className="px-4 py-2 flex items-center gap-2 border-b border-white/10">
              <ChevronLeft className="w-3.5 h-3.5 text-[#D6D1C7]" />
              <span className="text-[11px] font-semibold text-white">Contact Us</span>
            </div>

            {/* Get in Touch Header With Support Specialist Portrait */}
            <div className="relative h-28 overflow-hidden border-b border-white/10 bg-[#0D0D10]">
              <ResilientImage
                src={SUPPORT_SPECIALIST_IMAGE}
                alt="NOVIRA support specialist ready to assist"
                fallbackTitle="Get in Touch"
                className="w-full h-full object-cover object-top"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#09090B]/95 via-[#09090B]/60 to-transparent p-3.5 flex flex-col justify-center">
                <div className="text-sm font-extrabold text-white">Get in Touch</div>
                <div className="text-[9.5px] text-[#F5D77A] leading-tight mt-0.5 max-w-[110px]">
                  We&apos;d love to hear from you!
                </div>
              </div>
            </div>

            {/* Direct Contact Channels */}
            <div className="p-2.5 space-y-1.5">
              <a
                href={`mailto:${CONTACT_INFO.email}`}
                onClick={(e) => e.stopPropagation()}
                className="flex items-center gap-2.5 p-2 rounded-lg bg-[#141418] hover:border-[#D4AF37] border border-white/10 transition-colors"
              >
                <div className="w-7 h-7 rounded-md bg-[#C8A24A]/20 text-[#D4AF37] flex items-center justify-center shrink-0">
                  <Mail className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0">
                  <div className="text-[9.5px] font-bold text-white">Email Us</div>
                  <div className="text-[8.5px] text-[#B8B3A8] truncate">{CONTACT_INFO.email}</div>
                </div>
              </a>

              <div className="flex items-center gap-2.5 p-2 rounded-lg bg-[#141418] border border-white/10">
                <div className="w-7 h-7 rounded-md bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                  <MessageCircle className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0">
                  <div className="text-[9.5px] font-bold text-white">WhatsApp Us</div>
                  <div className="text-[8.5px] text-[#B8B3A8] tabular-nums">
                    {CONTACT_INFO.whatsapp}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2.5 p-2 rounded-lg bg-[#141418] border border-white/10">
                <div className="w-7 h-7 rounded-md bg-[#C8A24A]/20 text-[#D4AF37] flex items-center justify-center shrink-0">
                  <MapPin className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0">
                  <div className="text-[9.5px] font-bold text-white">Our Location</div>
                  <div className="text-[8.5px] text-[#B8B3A8]">{CONTACT_INFO.location}</div>
                </div>
              </div>
            </div>

            {/* Inline Message Form */}
            <div className="px-2.5 pb-3">
              <div className="text-[10.5px] font-bold text-white mb-1.5">Send a Message</div>
              {quickSent ? (
                <div className="p-3 rounded-lg bg-[#131712] border border-emerald-500/40 text-center space-y-1.5">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 mx-auto" />
                  <div className="text-[10px] font-bold text-white">Message Sent!</div>
                  <p className="text-[8.5px] text-[#B8B3A8]">
                    Our Nairobi team will reply shortly.
                  </p>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setQuickSent(false);
                      setQuickName('');
                      setQuickEmail('');
                      setQuickMsg('');
                    }}
                    className="text-[9px] text-[#D4AF37] underline cursor-pointer"
                  >
                    Send another
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={handleQuickSubmit}
                  onClick={(e) => e.stopPropagation()}
                  className="space-y-1.5"
                >
                  <input
                    type="text"
                    value={quickName}
                    onChange={(e) => setQuickName(e.target.value)}
                    placeholder="Your Name"
                    aria-label="Your Name"
                    className="w-full px-2.5 py-1.5 text-[10px] bg-[#141418] border border-white/10 rounded text-white placeholder:text-[#78716C] focus:outline-none focus:border-[#D4AF37]"
                  />
                  <input
                    type="email"
                    value={quickEmail}
                    onChange={(e) => setQuickEmail(e.target.value)}
                    placeholder="Your Email"
                    aria-label="Your Email"
                    className="w-full px-2.5 py-1.5 text-[10px] bg-[#141418] border border-white/10 rounded text-white placeholder:text-[#78716C] focus:outline-none focus:border-[#D4AF37]"
                  />
                  <textarea
                    rows={2}
                    value={quickMsg}
                    onChange={(e) => setQuickMsg(e.target.value)}
                    placeholder="Your Message"
                    aria-label="Your Message"
                    className="w-full px-2.5 py-1.5 text-[10px] bg-[#141418] border border-white/10 rounded text-white placeholder:text-[#78716C] focus:outline-none focus:border-[#D4AF37] resize-none"
                  />
                  {quickError && <div className="text-[8.5px] text-red-400">{quickError}</div>}
                  <button
                    type="submit"
                    className="w-full py-1.5 text-[10px] font-bold text-[#080809] bg-gradient-to-r from-[#F3D16B] to-[#C8962E] hover:brightness-110 rounded-full cursor-pointer"
                  >
                    Send Message
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>

        {/* ==================== SCREEN 5: CLIENT PORTAL ==================== */}
        <div
          onClick={() => setFocusedScreen(4)}
          className={`relative flex flex-col justify-between bg-[#09090B] rounded-[28px] border-[3px] overflow-hidden shadow-2xl transition-colors duration-200 ${
            focusedScreen === 4
              ? 'border-[#C8A24A]'
              : 'border-[#2D2922] hover:border-[#7B6739]'
          }`}
        >
          <div>
            <div className="px-4 pt-2.5 pb-1.5 flex items-center justify-between text-[10px] font-mono text-[#E6E2D8]">
              <span>9:41</span>
              <div className="w-16 h-3 bg-black rounded-full border border-white/10" />
              <span>5G</span>
            </div>

            <div className="px-4 py-2 flex items-center justify-between border-b border-white/10">
              <div className="flex items-center gap-1.5">
                <ArrowLeft className="w-3.5 h-3.5 text-[#D6D1C7]" />
                <span className="text-[11px] font-semibold text-white">Client Portal</span>
              </div>
              <div className="w-6 h-6 rounded-full overflow-hidden border border-[#D4AF37]">
                <ResilientImage
                  src={CLIENT_AVATAR_IMAGE}
                  alt="Washington profile avatar"
                  fallbackTitle="W"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            {/* Welcome Back, Washington! */}
            <div className="p-2.5">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenPortal();
                }}
                className="w-full text-left p-3 rounded-xl bg-gradient-to-r from-[#F3D16B] to-[#C8942B] text-[#080809] flex items-center justify-between cursor-pointer"
              >
                <div>
                  <div className="text-[12.5px] font-extrabold leading-tight">
                    Welcome Back,
                    <br />
                    Washington!
                  </div>
                  <div className="text-[8.5px] font-medium opacity-85 mt-1 leading-tight">
                    Manage your projects,
                    <br />
                    view updates and more.
                  </div>
                </div>
                <span className="w-6 h-6 rounded-full bg-[#080809] text-[#F3D16B] flex items-center justify-center shrink-0">
                  <ChevronRight className="w-3.5 h-3.5" />
                </span>
              </button>
            </div>

            {/* 2x2 Portal Action Tiles */}
            <div className="px-2.5 grid grid-cols-2 gap-1.5">
              {[
                { id: 'projects' as const, label: 'My Projects', icon: FolderKanban },
                { id: 'invoices' as const, label: 'Invoices', icon: Receipt },
                { id: 'support' as const, label: 'Support', icon: Headphones },
                { id: 'settings' as const, label: 'Settings', icon: Settings },
              ].map((tile) => {
                const active = portalTab === tile.id;
                return (
                  <button
                    key={tile.id}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPortalTab(tile.id);
                      onOpenPortal(tile.id);
                    }}
                    className={`p-2 rounded-lg border flex flex-col items-center justify-center text-center transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#1D1910] border-[#D4AF37] text-[#D4AF37]'
                        : 'bg-[#141418] border-white/10 text-[#E6E2D8] hover:border-[#D4AF37]/60'
                    }`}
                  >
                    <tile.icon className="w-4 h-4 mb-1 text-[#D4AF37]" strokeWidth={1.75} />
                    <span className="text-[9px] font-semibold">{tile.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Recent Activity */}
            <div className="p-2.5 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-white">
                  {portalTab === 'invoices'
                    ? 'Invoices'
                    : portalTab === 'support'
                    ? 'Support'
                    : 'Recent Activity'}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenPortal(portalTab);
                  }}
                  className="text-[8.5px] text-[#D4AF37] hover:underline cursor-pointer"
                >
                  View All →
                </button>
              </div>

              {PORTAL_ACTIVITIES.slice(0, 2).map((act) => (
                <button
                  key={act.id}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenPortal();
                  }}
                  className="w-full text-left flex items-center gap-2 p-2 rounded-lg bg-[#141418] hover:border-[#D4AF37]/60 border border-white/10 transition-colors cursor-pointer"
                >
                  <div
                    className={`w-6 h-6 rounded flex items-center justify-center shrink-0 ${
                      act.type === 'project'
                        ? 'bg-emerald-500/20 text-emerald-400'
                        : 'bg-blue-500/20 text-blue-400'
                    }`}
                  >
                    {act.type === 'project' ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : (
                      <Receipt className="w-3.5 h-3.5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-[9px] font-bold text-white truncate">{act.title}</div>
                    <div className="text-[7.5px] text-[#A8A29E] truncate">{act.detail}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Interactive Admin & Workers Control Dashboard Trigger */}
          <div className="px-2.5 pb-3 pt-1">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenControlPortal();
              }}
              className="w-full text-left p-2 rounded-xl bg-[#12110D] hover:bg-[#1A160E] border border-[#D4AF37]/40 hover:border-[#D4AF37] transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between text-[9px] font-bold text-[#D4AF37] mb-1.5">
                <span className="inline-flex items-center gap-1">
                  <Crown className="w-3 h-3" />
                  <span>Admin Dashboard</span>
                </span>
                <span className="text-[8px] underline">Control →</span>
              </div>
              <div className="grid grid-cols-3 gap-1 text-center">
                <div className="p-1.5 rounded bg-[#141418] border border-white/10">
                  <div className="text-[10px] font-extrabold text-white tabular-nums">
                    {clientsCount}
                  </div>
                  <div className="text-[7.5px] text-[#8E897E]">Clients</div>
                </div>
                <div className="p-1.5 rounded bg-[#141418] border border-white/10">
                  <div className="text-[10px] font-extrabold text-white tabular-nums">
                    {projectsCount}
                  </div>
                  <div className="text-[7.5px] text-[#8E897E]">Projects</div>
                </div>
                <div className="p-1.5 rounded bg-[#141418] border border-white/10">
                  <div className="text-[9.5px] font-extrabold text-emerald-400 tabular-nums">
                    {revenueLabel}
                  </div>
                  <div className="text-[7.5px] text-[#8E897E]">Revenue</div>
                </div>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
