import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  Briefcase,
  Check,
  FolderKanban,
  Home,
  LayoutGrid,
  Lock,
  PhoneCall,
  Share2,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import {
  AGENCY_WORKERS,
  CASE_STUDIES,
  INITIAL_CONTROL_CLIENTS,
  INITIAL_CONTROL_INVOICES,
  INITIAL_CONTROL_PROJECTS,
  type AgencyWorker,
  type CaseStudy,
  type ClientPortalSession,
  type ControlClientLead,
  type ControlInvoice,
  type ControlProject,
  type PricingPlan,
  type ProjectStatus,
  type ServiceId,
  type ServiceItem,
} from './data/agencyData';
import {
  auth,
  isVerifiedAdminUser,
  signInWithGooglePopup,
  signOutFirebase,
} from './lib/firebase';
import {
  addPortfolioCaseStudyInFirestore,
  addProjectFollowUpInFirestore,
  addWorkerInFirestore,
  approveLeadInFirestore,
  clearAllOperationalRecordsInFirestore,
  createAdminProjectInFirestore,
  createInquiryInFirestore,
  createMpesaSubmissionInFirestore,
  cycleProjectStatusInFirestore,
  deletePortfolioCaseStudyInFirestore,
  lookupClientTrackerByCode,
  removeWorkerInFirestore,
  setHideSamplePortfolioInFirestore,
  subscribeAdminDashboard,
  subscribeClientOwnProjects,
  subscribePortfolioConfig,
  subscribePortfolioFromFirestore,
  toggleMpesaStatusInFirestore,
} from './lib/noviraStore';
import { NoviraLogo } from './components/NoviraLogo';
import { APP_PAGES, ShowcasePhones } from './components/ShowcasePhones';
import { ServiceDetailModal } from './components/ServiceDetailModal';
import { CaseStudyModal } from './components/CaseStudyModal';
import { InquiryModal, type InquirySubmitResult } from './components/InquiryModal';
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
  const [clientSession, setClientSession] = useState<ClientPortalSession | null>(null);
  const [paymentTarget, setPaymentTarget] = useState<PaymentTarget | null>(null);
  const [shareCopied, setShareCopied] = useState(false);

  const [activePage, setActivePage] = useState<number>(() => {
    if (typeof window === 'undefined') return 0;
    const params = new URLSearchParams(window.location.search);
    if (params.get('portal') === 'open') return 4;
    const pageSlug = params.get('page')?.toLowerCase();
    const matched = APP_PAGES.find((p) => p.slug === pageSlug);
    return matched ? matched.idx : 0;
  });

  useEffect(() => {
    const slug = APP_PAGES[activePage]?.slug ?? 'home';
    const nextUrl =
      slug === 'home'
        ? window.location.pathname
        : `${window.location.pathname}?page=${encodeURIComponent(slug)}`;
    window.history.replaceState(null, '', nextUrl);

    const canonicalUrl = `${window.location.origin}${nextUrl}`;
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
  }, [activePage]);

  const handleSelectPage = (pageIdx: number) => {
    setActivePage(pageIdx);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleShareApp = async () => {
    const slug = APP_PAGES[activePage]?.slug ?? 'home';
    const shareUrl =
      slug === 'home'
        ? `${window.location.origin}${window.location.pathname}`
        : `${window.location.origin}${window.location.pathname}?page=${encodeURIComponent(slug)}`;
    const shareData = {
      title:
        slug === 'home'
          ? 'NOVIRA – Digital Solutions Agency'
          : `NOVIRA – ${APP_PAGES[activePage]?.label ?? 'Digital Solutions Agency'}`,
      text: 'Explore NOVIRA – Website Design, Branding, Creative Media & Digital Growth in Nairobi.',
      url: shareUrl,
    };

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share(shareData);
        return;
      } catch {
        // Fallback to copying link if user cancels or platform restricts Web Share
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareCopied(true);
      window.setTimeout(() => setShareCopied(false), 2400);
    } catch {
      setShareCopied(false);
    }
  };

  const [selectedPlan, setSelectedPlan] = useState('Business (KSh 10,000)');
  const [selectedServices, setSelectedServices] = useState<ServiceId[]>([
    'website-design',
    'branding',
  ]);
  const [inquiryNote, setInquiryNote] = useState('');

  // Shared live state for Workers & Control Portal + Cloud Firestore Sync
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [controlWorkers, setControlWorkers] = useState<AgencyWorker[]>(AGENCY_WORKERS);
  const [controlProjects, setControlProjects] = useState<ControlProject[]>(
    INITIAL_CONTROL_PROJECTS
  );
  const [clientCloudProjects, setClientCloudProjects] = useState<ControlProject[]>([]);
  const [trackedProject, setTrackedProject] = useState<ControlProject | null>(null);
  const [controlClients, setControlClients] = useState<ControlClientLead[]>(
    INITIAL_CONTROL_CLIENTS
  );
  const [controlInvoices, setControlInvoices] = useState<ControlInvoice[]>(
    INITIAL_CONTROL_INVOICES
  );
  const [firestorePortfolio, setFirestorePortfolio] = useState<CaseStudy[]>([]);
  const [serverPortfolio, setServerPortfolio] = useState<CaseStudy[]>([]);
  const [hideSamplePortfolio, setHideSamplePortfolio] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('novira_hide_sample_portfolio') === '1';
  });

  const isAdminFirebase = isVerifiedAdminUser(firebaseUser);
  const firebaseAdminEmail = isAdminFirebase ? (firebaseUser?.email ?? null) : null;

  useEffect(() => {
    const unsubPortfolio = subscribePortfolioFromFirestore(setFirestorePortfolio);
    const unsubPortfolioConfig = subscribePortfolioConfig((cloudHide) => {
      if (cloudHide) {
        setHideSamplePortfolio(true);
      }
    });

    const loadPublicPortfolio = async () => {
      try {
        const res = await fetch('/api/portfolio');
        if (!res.ok) return;
        const data = (await res.json()) as {
          items?: CaseStudy[];
          hideSamplePortfolio?: boolean;
        };
        if (Array.isArray(data.items)) {
          setServerPortfolio(data.items);
        }
        if (typeof data.hideSamplePortfolio === 'boolean') {
          setHideSamplePortfolio((prev) => prev || data.hideSamplePortfolio === true);
        }
      } catch {
        // Ignore network error on initial load
      }
    };
    void loadPublicPortfolio();

    return () => {
      unsubPortfolio();
      unsubPortfolioConfig();
    };
  }, []);

  useEffect(() => {
    if (!adminToken || isAdminFirebase) return;
    let cancelled = false;

    const syncAdminWorkspace = async () => {
      try {
        const res = await fetch('/api/admin/workspace', {
          headers: { Authorization: `Bearer ${adminToken}` },
        });
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as {
          workers?: AgencyWorker[];
          clients?: ControlClientLead[];
          projects?: ControlProject[];
          invoices?: ControlInvoice[];
          portfolioItems?: CaseStudy[];
          hideSamplePortfolio?: boolean;
        };
        if (cancelled) return;
        if (Array.isArray(data.workers) && data.workers.length > 0) {
          setControlWorkers(data.workers);
        }
        if (Array.isArray(data.clients)) setControlClients(data.clients);
        if (Array.isArray(data.projects)) setControlProjects(data.projects);
        if (Array.isArray(data.invoices)) setControlInvoices(data.invoices);
        if (Array.isArray(data.portfolioItems)) setServerPortfolio(data.portfolioItems);
        if (typeof data.hideSamplePortfolio === 'boolean') {
          setHideSamplePortfolio(data.hideSamplePortfolio);
        }
      } catch {
        // Ignore transient poll errors
      }
    };

    void syncAdminWorkspace();
    const intervalId = window.setInterval(
      () => void syncAdminWorkspace(),
      controlOpen ? 10000 : 30000
    );
    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [adminToken, isAdminFirebase, controlOpen]);

  useEffect(() => {
    let unsubAdmin: (() => void) | null = null;
    let unsubClient: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      if (unsubAdmin) {
        unsubAdmin();
        unsubAdmin = null;
      }
      if (unsubClient) {
        unsubClient();
        unsubClient = null;
      }
      setFirebaseUser(user);

      if (isVerifiedAdminUser(user) && user) {
        try {
          const idToken = await user.getIdToken();
          setAdminToken(idToken);
        } catch {
          // Ignore token retrieval error
        }
        unsubAdmin = subscribeAdminDashboard({
          onWorkers: (cloudWorkers) => {
            setControlWorkers(cloudWorkers.length > 0 ? cloudWorkers : AGENCY_WORKERS);
          },
          onInquiries: setControlClients,
          onProjects: setControlProjects,
          onInvoices: setControlInvoices,
        });
      } else if (user?.emailVerified && user.email) {
        setClientSession({
          email: user.email,
          name: user.displayName || user.email.split('@')[0],
        });
        unsubClient = subscribeClientOwnProjects(
          user.email.trim().toLowerCase(),
          setClientCloudProjects
        );
      } else {
        setClientCloudProjects([]);
      }
    });

    return () => {
      unsubAuth();
      unsubAdmin?.();
      unsubClient?.();
    };
  }, []);

  const visibleProjects = useMemo(() => {
    const map = new Map<string, ControlProject>();
    for (const p of controlProjects) map.set(p.id, p);
    for (const p of clientCloudProjects) map.set(p.id, p);
    if (trackedProject) map.set(trackedProject.id, trackedProject);
    return Array.from(map.values());
  }, [controlProjects, clientCloudProjects, trackedProject]);

  const publishedPortfolio = useMemo(() => {
    const map = new Map<string, CaseStudy>();
    for (const item of serverPortfolio) map.set(item.id, item);
    for (const item of firestorePortfolio) map.set(item.id, item);
    return Array.from(map.values());
  }, [serverPortfolio, firestorePortfolio]);

  const visiblePortfolio = useMemo(() => {
    if (hideSamplePortfolio) return publishedPortfolio;
    return [...publishedPortfolio, ...CASE_STUDIES];
  }, [publishedPortfolio, hideSamplePortfolio]);

  const handleGoogleAdminSignOut = async () => {
    if (isVerifiedAdminUser(firebaseUser)) {
      await signOutFirebase();
    }
  };

  const handleGoogleClientSignIn = async () => {
    const user = await signInWithGooglePopup();
    if (user.email) {
      setClientSession({
        email: user.email,
        name: user.displayName || user.email.split('@')[0],
      });
    }
  };

  const handleSignOutClient = () => {
    setClientSession(null);
    setTrackedProject(null);
    setClientCloudProjects([]);
    if (firebaseUser && !isVerifiedAdminUser(firebaseUser)) {
      void signOutFirebase();
    }
  };

  const handleLookupTrackingCode = async (code: string) => {
    let proj: ControlProject | null = null;
    try {
      proj = await lookupClientTrackerByCode(code);
    } catch {
      proj = null;
    }
    if (!proj) {
      try {
        const res = await fetch(`/api/client/track/${encodeURIComponent(code.trim())}`);
        if (res.ok) {
          proj = (await res.json()) as ControlProject;
        }
      } catch {
        proj = null;
      }
    }
    if (proj) {
      setTrackedProject(proj);
    }
    return proj;
  };

  const handleOpenInquiryWithPlan = (plan: PricingPlan) => {
    const amountNum = Number(plan.price.replace(/[^\d]/g, '')) || 10000;
    setSelectedPlan(`${plan.name} (${plan.price})`);
    setPaymentTarget({
      title: `${plan.name} Package (${plan.price})`,
      amountKsh: amountNum,
      clientName: clientSession?.name || '',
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

  const handleAddInquiryToPortal = async (lead: {
    name: string;
    email: string;
    phone?: string;
    packageName: string;
    discipline?: string;
    message: string;
  }): Promise<InquirySubmitResult> => {
    const normalizedEmail = lead.email.trim();
    const { trackingCode, projectId } = await createInquiryInFirestore({
      name: lead.name,
      email: normalizedEmail,
      phone: lead.phone,
      packageName: lead.packageName,
      discipline: lead.discipline,
      message: lead.message,
      source: 'Website Inquiry',
      assignee: controlWorkers[0]?.name ?? 'Washington Cris',
    });

    let whatsappUrl = '';
    let emailSent = false;
    try {
      const notifyRes = await fetch('/api/notify-inquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: lead.name,
          email: normalizedEmail,
          phone: lead.phone,
          packageName: lead.packageName,
          discipline: lead.discipline,
          message: lead.message,
          trackingCode,
        }),
      });
      if (notifyRes.ok) {
        const notifyData = (await notifyRes.json()) as {
          whatsappUrl?: string;
          emailSent?: boolean;
        };
        whatsappUrl = notifyData.whatsappUrl ?? '';
        emailSent = Boolean(notifyData.emailSent);
      }
    } catch {
      // Notification failure does not fail saved inquiry
    }

    if (!isAdminFirebase) {
      const newClient: ControlClientLead = {
        id: `CL-${243 + controlClients.length}`,
        name: lead.name,
        email: normalizedEmail,
        phone: lead.phone,
        packageName: lead.packageName,
        discipline: lead.discipline,
        message: lead.message,
        source: 'Website Inquiry',
        trackingCode,
        status: 'New Inquiry',
      };
      setControlClients((prev) => [newClient, ...prev]);

      if (!projectId) {
        const today = new Date();
        const targetEnd = new Date(today);
        targetEnd.setDate(targetEnd.getDate() + 14);
        const priceMatch = lead.packageName.match(/(\d[\d,]*)/);
        const parsedAmount = priceMatch ? Number(priceMatch[1].replace(/,/g, '')) : 10000;

        const appliedProject: ControlProject = {
          id: trackingCode,
          trackingCode,
          title: `${lead.packageName} Project`,
          client: lead.name,
          clientEmail: normalizedEmail,
          assignee: controlWorkers[0]?.name ?? 'Washington Cris',
          discipline: lead.discipline ?? 'Digital Solutions',
          startDate: today.toISOString().split('T')[0],
          endDate: targetEnd.toISOString().split('T')[0],
          valueKsh: parsedAmount,
          status: 'In Progress',
          progress: 15,
          milestones: [
            { label: 'Application Received', done: true },
            { label: 'Discovery & Brief Review', done: false },
            { label: 'Design & Build', done: false },
            { label: 'Final Delivery', done: false },
          ],
          updates: [
            {
              id: `u-app-${Date.now()}`,
              author: lead.name,
              role: 'Client',
              message: lead.message,
              time: 'Just now',
            },
          ],
        };
        setControlProjects((prev) => [appliedProject, ...prev]);
      }
    }

    setClientSession({
      email: normalizedEmail,
      projectId: projectId || trackingCode,
      trackingCode,
      name: lead.name,
    });

    return { trackingCode, whatsappUrl, emailSent };
  };

  const handlePaymentComplete = async (result: {
    invoiceId?: string;
    title: string;
    amountKsh: number;
    method: 'M-Pesa';
    clientName: string;
    reference: string;
    phone?: string;
  }): Promise<{ whatsappUrl?: string }> => {
    await createMpesaSubmissionInFirestore({
      client: result.clientName,
      description: `${result.title} (${result.reference})`,
      reference: result.reference,
      phone: result.phone,
      amountKsh: result.amountKsh,
      dateLabel: 'Awaiting M-Pesa SMS check',
    });

    let whatsappUrl = '';
    try {
      const notifyRes = await fetch('/api/notify-mpesa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientName: result.clientName,
          title: result.title,
          amountKsh: result.amountKsh,
          reference: result.reference,
          phone: result.phone,
        }),
      });
      if (notifyRes.ok) {
        const notifyData = (await notifyRes.json()) as { whatsappUrl?: string };
        whatsappUrl = notifyData.whatsappUrl ?? '';
      }
    } catch {
      // Notification fallback handled cleanly
    }

    if (!isAdminFirebase) {
      if (result.invoiceId) {
        setControlInvoices((prev) =>
          prev.map((inv) =>
            inv.id === result.invoiceId
              ? {
                  ...inv,
                  status: 'Pending',
                  method: result.method,
                  date: `Awaiting check (${result.reference})`,
                }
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
          date: 'Awaiting M-Pesa SMS check',
          status: 'Pending',
        };
        setControlInvoices((prev) => [newInv, ...prev]);
      }
    }

    return { whatsappUrl };
  };

  const applyServerWorkspaceSnapshot = (data: {
    workers?: AgencyWorker[];
    clients?: ControlClientLead[];
    projects?: ControlProject[];
    invoices?: ControlInvoice[];
    portfolioItems?: CaseStudy[];
    hideSamplePortfolio?: boolean;
  }) => {
    if (Array.isArray(data.workers) && data.workers.length > 0) setControlWorkers(data.workers);
    if (Array.isArray(data.clients)) setControlClients(data.clients);
    if (Array.isArray(data.projects)) setControlProjects(data.projects);
    if (Array.isArray(data.invoices)) setControlInvoices(data.invoices);
    if (Array.isArray(data.portfolioItems)) setServerPortfolio(data.portfolioItems);
    if (typeof data.hideSamplePortfolio === 'boolean') {
      setHideSamplePortfolio(data.hideSamplePortfolio);
    }
  };

  const syncWorkspaceAction = (url: string, method: string, body?: unknown) => {
    if (!adminToken) return;
    void fetch(url, {
      method,
      headers: {
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        Authorization: `Bearer ${adminToken}`,
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) applyServerWorkspaceSnapshot(data);
      })
      .catch(() => {
        // Local optimistic state already applied
      });
  };

  const handleClearDemoData = () => {
    if (isAdminFirebase) {
      void clearAllOperationalRecordsInFirestore();
    }
    syncWorkspaceAction('/api/admin/workspace/records', 'DELETE');
    setControlProjects([]);
    setControlClients([]);
    setControlInvoices([]);
    setClientCloudProjects([]);
    setTrackedProject(null);
    setClientSession(null);
  };

  const handleAddWorker = (worker: AgencyWorker) => {
    if (isAdminFirebase) {
      void addWorkerInFirestore(worker);
    }
    syncWorkspaceAction('/api/admin/workspace/workers', 'POST', worker);
    if (!isAdminFirebase) {
      setControlWorkers((prev) => [...prev, worker]);
    }
  };

  const handleRemoveWorker = (workerId: string) => {
    if (workerId === 'w-1') return;
    if (isAdminFirebase) {
      void removeWorkerInFirestore(workerId);
    }
    syncWorkspaceAction(`/api/admin/workspace/workers/${encodeURIComponent(workerId)}`, 'DELETE');
    if (!isAdminFirebase) {
      setControlWorkers((prev) => prev.filter((w) => w.id !== workerId));
    }
  };

  const handleAddProject = (project: ControlProject) => {
    if (isAdminFirebase) {
      void createAdminProjectInFirestore(project);
    }
    syncWorkspaceAction('/api/admin/workspace/projects', 'POST', project);
    if (!isAdminFirebase) {
      setControlProjects((prev) => [project, ...prev]);
    }
  };

  const triggerProjectAutopilotEvent = (
    proj: ControlProject,
    nextStatus: ProjectStatus,
    nextProgress: number
  ) => {
    if (!adminToken || (nextStatus !== 'In Review' && nextStatus !== 'Completed')) return;
    void fetch('/api/admin/autopilot/project-event', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        projectId: proj.id,
        title: proj.title,
        client: proj.client,
        discipline: proj.discipline,
        status: nextStatus,
        progress: nextProgress,
      }),
    }).catch(() => {
      // Autopilot trigger runs best-effort in background
    });
  };

  const handleCycleProjectStatus = (id: string) => {
    const order: ProjectStatus[] = ['In Progress', 'In Review', 'Completed'];
    const target = controlProjects.find((p) => p.id === id);
    if (target) {
      const nextIdx = (order.indexOf(target.status) + 1) % order.length;
      const nextStatus = order[nextIdx];
      const nextProgress =
        nextStatus === 'Completed' ? 100 : nextStatus === 'In Review' ? 80 : 45;
      triggerProjectAutopilotEvent(target, nextStatus, nextProgress);
    }

    if (isAdminFirebase) {
      if (target) {
        void cycleProjectStatusInFirestore(target);
      }
      return;
    }

    syncWorkspaceAction(`/api/admin/workspace/projects/${encodeURIComponent(id)}/cycle`, 'POST');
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
    const canWriteCloud =
      isAdminFirebase ||
      (Boolean(firebaseUser?.emailVerified) &&
        clientCloudProjects.some((p) => p.id === projectId));

    if (canWriteCloud) {
      void addProjectFollowUpInFirestore(projectId, author, role, message);
      return;
    }

    if (role === 'NOVIRA Team' && adminToken) {
      syncWorkspaceAction(
        `/api/admin/workspace/projects/${encodeURIComponent(projectId)}/updates`,
        'POST',
        { author, role, message }
      );
    } else if (role === 'Client') {
      const trackCode = trackedProject?.trackingCode || clientSession?.trackingCode || projectId;
      void fetch(`/api/client/track/${encodeURIComponent(trackCode)}/updates`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ author, message }),
      }).catch(() => {
        // Local update still applied immediately
      });
    }

    const newUpd = {
      id: `u-${Date.now()}`,
      author,
      role,
      message,
      time: 'Just now',
    };
    setControlProjects((prev) =>
      prev.map((proj) =>
        proj.id === projectId ? { ...proj, updates: [...proj.updates, newUpd] } : proj
      )
    );
    setTrackedProject((prev) =>
      prev && prev.id === projectId ? { ...prev, updates: [...prev.updates, newUpd] } : prev
    );
  };

  const handleApproveLead = (id: string) => {
    if (isAdminFirebase) {
      const target = controlClients.find((c) => c.id === id);
      if (target) {
        void approveLeadInFirestore(target, controlWorkers[0]?.name ?? 'Washington Cris');
      }
      return;
    }
    syncWorkspaceAction(`/api/admin/workspace/clients/${encodeURIComponent(id)}/approve`, 'POST');
    setControlClients((prev) =>
      prev.map((c) => (c.id === id ? { ...c, status: 'Active Client' } : c))
    );
  };

  const handleToggleInvoiceStatus = (id: string) => {
    if (isAdminFirebase) {
      const target = controlInvoices.find((inv) => inv.id === id);
      if (target) {
        void toggleMpesaStatusInFirestore(target);
      }
      return;
    }
    syncWorkspaceAction(`/api/admin/workspace/invoices/${encodeURIComponent(id)}/toggle`, 'POST');
    setControlInvoices((prev) =>
      prev.map((inv) =>
        inv.id === id
          ? {
              ...inv,
              status: inv.status === 'Paid' ? 'Pending' : 'Paid',
              date: inv.status === 'Paid' ? 'Awaiting M-Pesa SMS check' : 'Verified via M-Pesa SMS',
            }
          : inv
      )
    );
  };

  const handleToggleHideSamplePortfolio = () => {
    const next = !hideSamplePortfolio;
    setHideSamplePortfolio(next);
    if (typeof window !== 'undefined') {
      localStorage.setItem('novira_hide_sample_portfolio', next ? '1' : '0');
    }
    syncWorkspaceAction('/api/admin/workspace/portfolio-config', 'POST', {
      hideSamplePortfolio: next,
    });
    if (isAdminFirebase) {
      void setHideSamplePortfolioInFirestore(next);
    }
  };

  const handleAddPortfolioItem = async (study: Omit<CaseStudy, 'id'>) => {
    if (isAdminFirebase) {
      await addPortfolioCaseStudyInFirestore(study);
      return;
    }
    if (!adminToken) {
      throw new Error('Unlock Workers & Control Portal first.');
    }
    const res = await fetch('/api/admin/workspace/portfolio', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify(study),
    });
    if (!res.ok) {
      throw new Error('Failed to publish case study.');
    }
    const data = await res.json();
    applyServerWorkspaceSnapshot(data);
  };

  const handleDeletePortfolioItem = async (id: string) => {
    const existsInFirestore = firestorePortfolio.some((item) => item.id === id);
    if (isAdminFirebase && existsInFirestore) {
      await deletePortfolioCaseStudyInFirestore(id);
    }
    if (adminToken) {
      const res = await fetch(`/api/admin/workspace/portfolio/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.ok) {
        const data = await res.json();
        applyServerWorkspaceSnapshot(data);
      }
    }
  };

  const mobileNavIcons = [Home, LayoutGrid, Briefcase, PhoneCall, Lock];

  return (
    <div className="min-h-screen flex flex-col bg-[#060607] text-[#F5F2EB] relative overflow-x-hidden">
      {/* Top Champagne-Gold Architectural Horizon Hairline */}
      <div
        aria-hidden="true"
        className="fixed top-0 inset-x-0 z-40 h-[1px] bg-gradient-to-r from-transparent via-[#F6DC88]/75 to-transparent pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[linear-gradient(rgba(212,175,55,0.018)_1px,transparent_1px),linear-gradient(90deg,rgba(212,175,55,0.018)_1px,transparent_1px)] bg-[size:48px_48px]"
      />

      {/* Sweeping Golden Silk Wave Backdrop */}
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 w-full h-full opacity-45"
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

      {/* Clean 3-Zone Top App Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-[#221C11] bg-[#060607]/90 backdrop-blur-md">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Mark */}
          <button
            type="button"
            onClick={() => handleSelectPage(0)}
            className="flex items-center gap-3 shrink-0 cursor-pointer"
          >
            <NoviraLogo className="w-9 h-9 shrink-0" />
            <span className="font-display text-xl sm:text-2xl font-extrabold tracking-[0.06em] text-[#E5B842] whitespace-nowrap">
              NOVIRA
            </span>
          </button>

          {/* Zone 2: Single-Line Page Navigation */}
          <nav
            aria-label="Primary App Navigation"
            className="hidden md:flex items-center gap-6"
          >
            {APP_PAGES.map((page) => {
              const isActive = activePage === page.idx;
              return (
                <button
                  key={page.slug}
                  type="button"
                  onClick={() => handleSelectPage(page.idx)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative py-1.5 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isActive
                      ? 'text-[#F6DC88]'
                      : 'text-[#B8B3A8] hover:text-white'
                  }`}
                >
                  {page.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 inset-x-0 h-[2px] rounded-full bg-gradient-to-r from-[#F6DC88] to-[#C8962E]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Primary CTA */}
          <button
            type="button"
            onClick={() => {
              setInquiryNote('');
              setInquiryOpen(true);
            }}
            className="px-4 sm:px-5 py-2 text-xs sm:text-sm font-bold text-[#070709] bg-gradient-to-r from-[#F6DC88] via-[#E0B94B] to-[#B98924] hover:brightness-110 rounded-lg transition-all cursor-pointer whitespace-nowrap shrink-0"
          >
            Start a Project
          </button>
        </div>
      </header>

      <main className="relative z-10 flex-1 w-full max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-24 md:py-8 flex flex-col justify-between gap-10">
        {/* Active Separate Front Page (One Page At A Time) */}
        <ShowcasePhones
          activePage={activePage}
          onSelectPage={handleSelectPage}
          onSelectService={(service) => setActiveService(service)}
          onSelectPlan={handleOpenInquiryWithPlan}
          onSelectCaseStudy={(study) => setActiveCaseStudy(study)}
          portfolioItems={visiblePortfolio}
          onOpenInquiry={() => {
            setInquiryNote('');
            setInquiryOpen(true);
          }}
          onOpenMpesa={() =>
            setPaymentTarget({
              title: 'Business Package (KSh 10,000)',
              amountKsh: 10000,
              clientName: clientSession?.name || '',
            })
          }
          projects={visibleProjects}
          clientSession={clientSession}
          onClientSessionChange={setClientSession}
          onGoogleClientSignIn={handleGoogleClientSignIn}
          onLookupTrackingCode={handleLookupTrackingCode}
          onSignOutClient={handleSignOutClient}
          onAddProjectFollowUp={(projectId, author, message) =>
            handleAddProjectUpdate(projectId, author, 'Client', message)
          }
          onQuickLeadSubmit={handleAddInquiryToPortal}
        />

        {/* Clean Studio Footer */}
        <footer className="pt-6 border-t border-[#221C11] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs sm:text-sm font-semibold text-[#F5F2EB]">
              NOVIRA – Digital Solutions Agency
            </div>
            <p className="text-xs text-[#8E897E]">
              Building Brands. Creating Growth. · Nairobi, Kenya · Directed by Washington Cris
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => handleSelectPage(4)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold text-[#F5F2EB] bg-[#0B0C10] border border-[#383020] hover:border-[#D4AF37] rounded-full transition-colors cursor-pointer whitespace-nowrap"
            >
              <FolderKanban className="w-3.5 h-3.5 text-[#D4AF37]" aria-hidden="true" />
              <span>Client Portal</span>
            </button>

            <button
              type="button"
              onClick={() => setControlOpen(true)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold text-[#E5C158] bg-[#0B0C10] border border-[#D4AF37]/60 hover:bg-[#16130C] hover:border-[#F6DC88] rounded-full transition-colors cursor-pointer whitespace-nowrap"
            >
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Workers &amp; Control Portal</span>
            </button>

            <PWAInstallButton />

            <button
              type="button"
              onClick={handleShareApp}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold text-[#F5F2EB] bg-[#0B0C10] border border-[#383020] hover:border-[#D4AF37] rounded-full transition-colors cursor-pointer whitespace-nowrap"
            >
              {shareCopied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                  <span className="text-emerald-300">Link Copied</span>
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5 text-[#D4AF37]" aria-hidden="true" />
                  <span>Share Link</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() =>
                setPaymentTarget({
                  title: 'Business Package (KSh 10,000)',
                  amountKsh: 10000,
                  clientName: clientSession?.name || '',
                })
              }
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold text-[#D4AF37] bg-[#141418] border border-[#D4AF37]/60 hover:bg-[#1E1A11] hover:border-[#D4AF37] rounded-full transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Pay via M-Pesa</span>
              <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </footer>
      </main>

      {/* Mobile Bottom App Tab Bar */}
      <nav
        aria-label="Mobile App Navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[#221C11] bg-[#060607]/95 backdrop-blur-md grid grid-cols-5"
      >
        {APP_PAGES.map((page, idx) => {
          const Icon = mobileNavIcons[idx];
          const isActive = activePage === page.idx;
          const shortLabel =
            page.idx === 1
              ? 'Services'
              : page.idx === 2
              ? 'Portfolio'
              : page.idx === 3
              ? 'Contact'
              : page.idx === 4
              ? 'Portal'
              : 'Home';
          return (
            <button
              key={page.slug}
              type="button"
              onClick={() => handleSelectPage(page.idx)}
              aria-current={isActive ? 'page' : undefined}
              className={`min-h-[54px] flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                isActive ? 'text-[#F6DC88]' : 'text-[#8E897E]'
              }`}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
              <span>{shortLabel}</span>
            </button>
          );
        })}
      </nav>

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
        onOpenPortal={() => {
          setInquiryOpen(false);
          handleSelectPage(4);
        }}
      />

      <PortalModal
        isOpen={portalOpen}
        onClose={() => setPortalOpen(false)}
        initialTab={portalInitialTab}
        onOpenSupportTicket={() => {
          setInquiryNote('Support request from client via NOVIRA Client Portal.');
          setInquiryOpen(true);
        }}
        onOpenApplyModal={() => {
          setInquiryNote('');
          setInquiryOpen(true);
        }}
        projects={visibleProjects}
        clientSession={clientSession}
        onClientSessionChange={setClientSession}
        onAddProjectFollowUp={(projectId, author, message) =>
          handleAddProjectUpdate(projectId, author, 'Client', message)
        }
      />

      <ControlPortalModal
        isOpen={controlOpen}
        onClose={() => setControlOpen(false)}
        onSwitchToClientPortal={() => {
          setControlOpen(false);
          handleSelectPage(4);
        }}
        adminToken={adminToken}
        onAdminTokenChange={setAdminToken}
        firebaseAdminEmail={firebaseAdminEmail}
        onGoogleAdminSignOut={handleGoogleAdminSignOut}
        workers={controlWorkers}
        onAddWorker={handleAddWorker}
        onRemoveWorker={handleRemoveWorker}
        projects={controlProjects}
        onAddProject={handleAddProject}
        onCycleProjectStatus={handleCycleProjectStatus}
        onAddTeamReply={(projectId, author, message) =>
          handleAddProjectUpdate(projectId, author, 'NOVIRA Team', message)
        }
        clients={controlClients}
        onApproveLead={handleApproveLead}
        invoices={controlInvoices}
        onToggleInvoiceStatus={handleToggleInvoiceStatus}
        onClearDemoData={handleClearDemoData}
        portfolioItems={publishedPortfolio}
        hideSamplePortfolio={hideSamplePortfolio}
        onToggleHideSamplePortfolio={handleToggleHideSamplePortfolio}
        onAddPortfolioItem={handleAddPortfolioItem}
        onDeletePortfolioItem={handleDeletePortfolioItem}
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
