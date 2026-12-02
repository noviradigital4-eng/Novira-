import { useEffect, useState } from 'react';
import {
  Check,
  FolderKanban,
  Headphones,
  Rocket,
  ShieldCheck,
  Smartphone,
  TrendingUp,
} from 'lucide-react';
import {
  HEADER_HIGHLIGHTS,
  INITIAL_CONTROL_CLIENTS,
  INITIAL_CONTROL_INVOICES,
  INITIAL_CONTROL_PROJECTS,
  TRUST_PILLARS,
  type CaseStudy,
  type ControlClientLead,
  type ControlInvoice,
  type ControlProject,
  type PricingPlan,
  type ProjectStatus,
  type ServiceId,
  type ServiceItem,
} from './data/agencyData';
import { NoviraLogo } from './components/NoviraLogo';
import { ShowcasePhones } from './components/ShowcasePhones';
import { ServiceDetailModal } from './components/ServiceDetailModal';
import { CaseStudyModal } from './components/CaseStudyModal';
import { InquiryModal } from './components/InquiryModal';
import { PortalModal, type PortalTab } from './components/PortalModal';
import { ControlPortalModal } from './components/ControlPortalModal';
import { PaymentModal, type PaymentTarget } from './components/PaymentModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';

export default function App() {
  const [activeService, setActiveService] = useState<ServiceItem | null>(null);
  const [activeCaseStudy, setActiveCaseStudy] = useState<CaseStudy | null>(null);
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [portalOpen, setPortalOpen] = useState(false);
  const [portalInitialTab, setPortalInitialTab] = useState<PortalTab>('projects');
  const [controlOpen, setControlOpen] = useState(false);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [paymentTarget, setPaymentTarget] = useState<PaymentTarget | null>(null);

  useEffect(() => {
    const canonicalUrl = `${window.location.origin}${window.location.pathname}`;
    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl;

    let ogUrl = document.querySelector<HTMLMetaElement>('meta[property="og:url"]');
    if (!ogUrl) {
      ogUrl = document.createElement('meta');
      ogUrl.setAttribute('property', 'og:url');
      document.head.appendChild(ogUrl);
    }
    ogUrl.content = canonicalUrl;
  }, []);

  const [selectedPlan, setSelectedPlan] = useState('Business (KSh 10,000)');
  const [selectedServices, setSelectedServices] = useState<ServiceId[]>([
    'website-design',
    'branding',
  ]);
  const [inquiryNote, setInquiryNote] = useState('');

  // Shared live state for Workers & Control Portal
  const [controlProjects, setControlProjects] = useState<ControlProject[]>(
    INITIAL_CONTROL_PROJECTS
  );
  const [controlClients, setControlClients] = useState<ControlClientLead[]>(
    INITIAL_CONTROL_CLIENTS
  );
  const [controlInvoices, setControlInvoices] = useState<ControlInvoice[]>(
    INITIAL_CONTROL_INVOICES
  );

  const totalClientsCount = 242 + controlClients.length;
  const activeProjectsCount =
    controlProjects.filter((p) => p.status !== 'Completed').length + 9;
  const paidInvoicesSum = controlInvoices
    .filter((inv) => inv.status === 'Paid')
    .reduce((acc, inv) => acc + inv.amountKsh, 0);
  const revenueLabel = `KSh ${Math.round((825000 + paidInvoicesSum) / 1000)}K`;

  const handleOpenInquiryWithPlan = (plan: PricingPlan) => {
    const amountNum = Number(plan.price.replace(/[^\d]/g, '')) || 10000;
    setSelectedPlan(`${plan.name} (${plan.price})`);
    setPaymentTarget({
      title: `${plan.name} Package (${plan.price})`,
      amountKsh: amountNum,
      clientName: 'Washington',
    });
  };

  const handleIncludeService = (serviceId: ServiceId) => {
    setSelectedServices((prev) => (prev.includes(serviceId) ? prev : [...prev, serviceId]));
    setInquiryOpen(true);
  };

  const handleStartSimilar = (serviceId: ServiceId, clientRef: string) => {
    setSelectedServices((prev) => (prev.includes(serviceId) ? prev : [...prev, serviceId]));
    setInquiryNote(`We are interested in a project similar to ${clientRef}.`);
    setInquiryOpen(true);
  };

  const handleAddInquiryToPortal = (lead: {
    name: string;
    email: string;
    packageName: string;
    message: string;
  }) => {
    const newClient: ControlClientLead = {
      id: `CL-${243 + controlClients.length}`,
      name: lead.name,
      email: lead.email,
      packageName: lead.packageName,
      message: lead.message,
      source: 'Website Inquiry',
      status: 'New Inquiry',
    };
    setControlClients((prev) => [newClient, ...prev]);
  };

  const handlePaymentComplete = (result: {
    invoiceId?: string;
    title: string;
    amountKsh: number;
    method: 'M-Pesa';
    clientName: string;
    reference: string;
  }) => {
    if (result.invoiceId) {
      setControlInvoices((prev) =>
        prev.map((inv) =>
          inv.id === result.invoiceId
            ? { ...inv, status: 'Paid', method: result.method, date: 'Just now' }
            : inv
        )
      );
    } else {
      const newInv: ControlInvoice = {
        id: `NV-${2041 + controlInvoices.length}`,
        client: result.clientName,
        description: `${result.title} (${result.reference})`,
        amountKsh: result.amountKsh,
        method: result.method,
        date: 'Just now',
        status: 'Paid',
      };
      setControlInvoices((prev) => [newInv, ...prev]);
    }
  };

  const handleCycleProjectStatus = (id: string) => {
    const order: ProjectStatus[] = ['In Progress', 'In Review', 'Completed'];
    setControlProjects((prev) =>
      prev.map((proj) => {
        if (proj.id !== id) return proj;
        const nextIdx = (order.indexOf(proj.status) + 1) % order.length;
        const nextStatus = order[nextIdx];
        const nextProgress =
          nextStatus === 'Completed' ? 100 : nextStatus === 'In Review' ? 80 : 45;
        const nextMilestones = proj.milestones.map((m, idx) => ({
          ...m,
          done:
            nextStatus === 'Completed'
              ? true
              : nextStatus === 'In Review'
              ? idx < proj.milestones.length - 1
              : idx < 2,
        }));
        return {
          ...proj,
          status: nextStatus,
          progress: nextProgress,
          milestones: nextMilestones,
        };
      })
    );
  };

  const handleAddProjectUpdate = (
    projectId: string,
    author: string,
    role: 'Client' | 'NOVIRA Team',
    message: string
  ) => {
    setControlProjects((prev) =>
      prev.map((proj) =>
        proj.id === projectId
          ? {
              ...proj,
              updates: [
                ...proj.updates,
                {
                  id: `u-${Date.now()}`,
                  author,
                  role,
                  message,
                  time: 'Just now',
                },
              ],
            }
          : proj
      )
    );
  };

  const handleApproveLead = (id: string) => {
    setControlClients((prev) =>
      prev.map((c) => (c.id === id ? { ...c, status: 'Active Client' } : c))
    );
  };

  const handleToggleInvoiceStatus = (id: string) => {
    setControlInvoices((prev) =>
      prev.map((inv) =>
        inv.id === id
          ? { ...inv, status: inv.status === 'Paid' ? 'Pending' : 'Paid' }
          : inv
      )
    );
  };

  const trustIcons = [Rocket, ShieldCheck, Headphones, TrendingUp];

  return (
    <div className="min-h-screen flex flex-col justify-center bg-[#060607] text-[#F5F2EB] relative overflow-x-hidden">
      {/* Sweeping Golden Silk Wave Backdrop Matching Reference Screenshot */}
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 w-full h-full opacity-55"
      >
        <defs>
          <linearGradient id="silk-gold-1" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#8E671D" stopOpacity="0.45" />
            <stop offset="50%" stopColor="#D4AF37" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#060607" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="silk-gold-2" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#D4AF37" stopOpacity="0.35" />
            <stop offset="55%" stopColor="#9A7222" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#060607" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d="M-60,120 C240,20 420,240 760,110 C1060,0 1280,140 1500,60 L1500,320 C1240,220 980,360 660,260 C340,160 140,340 -60,280 Z"
          fill="url(#silk-gold-1)"
        />
        <path
          d="M-60,640 C260,520 520,760 880,620 C1160,510 1320,660 1500,560 L1500,920 L-60,920 Z"
          fill="url(#silk-gold-2)"
        />
      </svg>

      <main className="relative z-10 w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 flex flex-col justify-between gap-6">
        {/* Top Header Signature Row */}
        <header className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-5 flex items-center gap-4 sm:gap-5">
            <NoviraLogo className="w-14 h-14 sm:w-20 sm:h-20 shrink-0" />
            <div className="h-14 w-[2px] bg-[#C8A24A]" aria-hidden="true" />
            <div>
              <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-[0.04em] text-[#E5B842] leading-none">
                NOVIRA
              </h1>
              <p className="mt-1 text-sm sm:text-base font-medium text-[#F5F2EB]">
                Digital Solutions Agency
              </p>
            </div>
          </div>

          <div className="lg:col-span-4 lg:text-center">
            <p
              style={{ fontFamily: 'var(--font-script)' }}
              className="text-3xl sm:text-4xl font-semibold text-[#F5F2EB] leading-[1.02]"
            >
              Building Brands.
              <br />
              Creating Growth.
            </p>
            <svg
              viewBox="0 0 220 14"
              className="w-44 h-3 mt-1 lg:mx-auto text-[#D4AF37]"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M4 10C68 3 145 2 216 7"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </svg>
          </div>

          <ul className="lg:col-span-3 space-y-1 text-xs sm:text-[13px] text-[#F5F2EB]">
            {HEADER_HIGHLIGHTS.map((item) => (
              <li key={item} className="flex items-center gap-2">
                <span className="w-4 h-4 rounded-full bg-[#D4AF37] text-[#080809] flex items-center justify-center shrink-0">
                  <Check className="w-2.5 h-2.5" strokeWidth={3} aria-hidden="true" />
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </header>

        {/* Centerpiece: 5 Interactive Mobile App Screens Side-by-Side */}
        <ShowcasePhones
          onSelectService={(service) => setActiveService(service)}
          onSelectPlan={handleOpenInquiryWithPlan}
          onSelectCaseStudy={(study) => setActiveCaseStudy(study)}
          onOpenInquiry={() => {
            setInquiryNote('');
            setInquiryOpen(true);
          }}
          onOpenPortal={(tab) => {
            setPortalInitialTab(tab ?? 'projects');
            setPortalOpen(true);
          }}
          onOpenControlPortal={() => setControlOpen(true)}
          onQuickLeadSubmit={handleAddInquiryToPortal}
          clientsCount={totalClientsCount}
          projectsCount={activeProjectsCount}
          revenueLabel={revenueLabel}
        />

        {/* Bottom Trust Pillars, Workers Control Portal Trigger & Gold App Action Bar */}
        <footer className="pt-2 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 flex-1">
            {TRUST_PILLARS.map((pillar, idx) => {
              const Icon = trustIcons[idx];
              return (
                <div
                  key={pillar.title}
                  className="flex items-center gap-3 xl:border-r xl:border-[#383123] xl:last:border-r-0 xl:pr-4"
                >
                  <Icon className="w-6 h-6 text-[#D4AF37] shrink-0" strokeWidth={1.75} />
                  <span className="text-xs sm:text-sm font-semibold text-[#F5F2EB] leading-snug">
                    {pillar.title}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                setPortalInitialTab('projects');
                setPortalOpen(true);
              }}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 text-xs sm:text-sm font-bold text-[#F5F2EB] bg-[#141418] border border-[#383020] hover:border-[#D4AF37] rounded-full transition-colors cursor-pointer whitespace-nowrap"
            >
              <FolderKanban className="w-4 h-4 text-[#D4AF37]" aria-hidden="true" />
              <span>Client Portal</span>
            </button>

            <button
              type="button"
              onClick={() => setControlOpen(true)}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 text-xs sm:text-sm font-bold text-[#D4AF37] bg-[#141418] border border-[#D4AF37]/60 hover:bg-[#1E1A11] hover:border-[#D4AF37] rounded-full transition-colors cursor-pointer whitespace-nowrap"
            >
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>Workers &amp; Control Portal</span>
            </button>

            <PWAInstallButton />

            <button
              type="button"
              onClick={() =>
                setPaymentTarget({
                  title: 'Business Package (KSh 10,000)',
                  amountKsh: 10000,
                  clientName: 'Washington',
                })
              }
              className="inline-flex items-center justify-center gap-2 px-5 py-3 text-xs sm:text-sm font-bold text-[#D4AF37] bg-[#141418] border border-[#D4AF37]/60 hover:bg-[#1E1A11] hover:border-[#D4AF37] rounded-full transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Pay via M-Pesa</span>
              <Smartphone className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </footer>
      </main>

      <OfflineIndicator />

      {/* Interactive Modals */}
      <ServiceDetailModal
        service={activeService}
        onClose={() => setActiveService(null)}
        onSelectForBrief={handleIncludeService}
      />

      <CaseStudyModal
        caseStudy={activeCaseStudy}
        onClose={() => setActiveCaseStudy(null)}
        onStartSimilar={handleStartSimilar}
      />

      <InquiryModal
        isOpen={inquiryOpen}
        onClose={() => setInquiryOpen(false)}
        initialPlan={selectedPlan}
        initialServices={selectedServices}
        initialNote={inquiryNote}
        onInquirySubmitted={handleAddInquiryToPortal}
        onProceedToPayment={(info) => setPaymentTarget(info)}
      />

      <PortalModal
        isOpen={portalOpen}
        onClose={() => setPortalOpen(false)}
        initialTab={portalInitialTab}
        onOpenSupportTicket={() => {
          setInquiryNote('Support request from client via NOVIRA Client Portal.');
          setInquiryOpen(true);
        }}
        onOpenControlPortal={() => setControlOpen(true)}
        projects={controlProjects}
        onAddProjectFollowUp={(projectId, author, message) =>
          handleAddProjectUpdate(projectId, author, 'Client', message)
        }
        invoices={controlInvoices}
        onPayInvoice={(inv) =>
          setPaymentTarget({
            invoiceId: inv.id,
            title: `Invoice #${inv.id} · ${inv.description}`,
            amountKsh: inv.amountKsh,
            clientName: inv.client,
          })
        }
        clientsCount={totalClientsCount}
        projectsCount={activeProjectsCount}
        revenueLabel={revenueLabel}
      />

      <ControlPortalModal
        isOpen={controlOpen}
        onClose={() => setControlOpen(false)}
        onSwitchToClientPortal={() => {
          setPortalInitialTab('projects');
          setPortalOpen(true);
        }}
        adminToken={adminToken}
        onAdminTokenChange={setAdminToken}
        projects={controlProjects}
        onAddProject={(project) => setControlProjects((prev) => [project, ...prev])}
        onCycleProjectStatus={handleCycleProjectStatus}
        onAddTeamReply={(projectId, author, message) =>
          handleAddProjectUpdate(projectId, author, 'NOVIRA Team', message)
        }
        clients={controlClients}
        onApproveLead={handleApproveLead}
        invoices={controlInvoices}
        onToggleInvoiceStatus={handleToggleInvoiceStatus}
      />

      <PaymentModal
        isOpen={Boolean(paymentTarget)}
        onClose={() => setPaymentTarget(null)}
        target={paymentTarget}
        onPaymentComplete={handlePaymentComplete}
      />
    </div>
  );
}
