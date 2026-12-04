import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Bot,
  Briefcase,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Crown,
  Eye,
  EyeOff,
  FolderKanban,
  KeyRound,
  Layers,
  Lock,
  Pause,
  Play,
  Plus,
  Receipt,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
  Zap,
} from 'lucide-react';
import {
  CLIENT_AVATAR_IMAGE,
  formatProjectDate,
  type AgencyWorker,
  type CaseStudy,
  type ControlClientLead,
  type ControlInvoice,
  type ControlProject,
  type ProjectStatus,
  type ServiceId,
  type WorkCategory,
} from '../data/agencyData';
import { AI_WORKERS } from '../data/aiWorkers';
import { NoviraLogo } from './NoviraLogo';
import { PortalShell } from './PortalShell';
import { ResilientImage } from './ResilientImage';

interface ControlPortalModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSwitchToClientPortal: () => void;
  adminToken: string | null;
  onAdminTokenChange: (token: string | null) => void;
  firebaseAdminEmail?: string | null;
  onGoogleAdminSignOut?: () => Promise<void>;
  workers: AgencyWorker[];
  onAddWorker: (worker: AgencyWorker) => void;
  onRemoveWorker: (workerId: string) => void;
  projects: ControlProject[];
  onAddProject: (project: ControlProject) => void;
  onCycleProjectStatus: (id: string) => void;
  onAddTeamReply: (projectId: string, author: string, message: string) => void;
  clients: ControlClientLead[];
  onApproveLead: (id: string) => void;
  invoices: ControlInvoice[];
  onToggleInvoiceStatus: (id: string) => void;
  onClearDemoData: () => void;
  portfolioItems?: CaseStudy[];
  hideSamplePortfolio?: boolean;
  onToggleHideSamplePortfolio?: () => void;
  onAddPortfolioItem?: (study: Omit<CaseStudy, 'id'>) => Promise<void>;
  onDeletePortfolioItem?: (id: string) => Promise<void>;
}

type ControlTab =
  | 'overview'
  | 'ai-workers'
  | 'workers'
  | 'clients'
  | 'invoices'
  | 'portfolio';
type ProjectFilter = 'ALL' | ProjectStatus;
type ClientFilter = 'ALL' | ControlClientLead['status'];

interface AutonomousTaskLog {
  id: string;
  workerId: string;
  workerName: string;
  workerRole: string;
  triggerType:
    | 'New Inquiry'
    | 'M-Pesa Payment'
    | 'Project Stage'
    | 'Scheduled Shift'
    | 'Manual Shift'
    | 'Manual Directive';
  subject: string;
  output: string;
  status: 'Completed' | 'Needs API Key' | 'Failed';
  createdAt: string;
}

interface AutopilotStatus {
  enabled: boolean;
  intervalMinutes: number;
  lastShiftAt: string | null;
  nextShiftAt: string | null;
  quotaCooldownUntil?: string | null;
  runningShift: boolean;
  geminiConfigured: boolean;
  logs: AutonomousTaskLog[];
}

export function ControlPortalModal({
  isOpen,
  onClose,
  onSwitchToClientPortal,
  adminToken,
  onAdminTokenChange,
  firebaseAdminEmail,
  onGoogleAdminSignOut,
  workers,
  onAddWorker,
  onRemoveWorker,
  projects,
  onAddProject,
  onCycleProjectStatus,
  onAddTeamReply,
  clients,
  onApproveLead,
  invoices,
  onToggleInvoiceStatus,
  onClearDemoData,
  portfolioItems = [],
  hideSamplePortfolio = false,
  onToggleHideSamplePortfolio,
  onAddPortfolioItem,
  onDeletePortfolioItem,
}: ControlPortalModalProps) {
  const [activeTab, setActiveTab] = useState<ControlTab>('overview');
  const [showNewTaskForm, setShowNewTaskForm] = useState(false);
  const [showAddWorkerForm, setShowAddWorkerForm] = useState(false);

  const getDefaultStartDate = () => new Date().toISOString().split('T')[0];
  const getDefaultEndDate = () => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return d.toISOString().split('T')[0];
  };

  // New project state
  const [taskTitle, setTaskTitle] = useState('');
  const [taskClient, setTaskClient] = useState('');
  const [taskClientEmail, setTaskClientEmail] = useState('');
  const [taskAssignee, setTaskAssignee] = useState(workers[0]?.name ?? 'Washington Cris');
  const [taskDiscipline, setTaskDiscipline] = useState('Website Design');
  const [taskValue, setTaskValue] = useState('10000');
  const [taskStartDate, setTaskStartDate] = useState(getDefaultStartDate);
  const [taskEndDate, setTaskEndDate] = useState(getDefaultEndDate);
  const [taskFormError, setTaskFormError] = useState('');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  // New worker state
  const [workerName, setWorkerName] = useState('');
  const [workerRole, setWorkerRole] = useState('');
  const [workerSpecialty, setWorkerSpecialty] = useState('');
  const [workerFormError, setWorkerFormError] = useState('');

  // Filtering state
  const [projectFilter, setProjectFilter] = useState<ProjectFilter>('ALL');
  const [projectSearch, setProjectSearch] = useState('');
  const [clientFilter, setClientFilter] = useState<ClientFilter>('ALL');
  const [clientSearch, setClientSearch] = useState('');

  // AI Workers state
  const [selectedAiWorkerId, setSelectedAiWorkerId] = useState<string>(AI_WORKERS[0].id);
  const [aiTaskPrompt, setAiTaskPrompt] = useState('');
  const [aiContextRef, setAiContextRef] = useState<string>('NONE');
  const [aiOutput, setAiOutput] = useState('');
  const [aiError, setAiError] = useState('');
  const [aiRunning, setAiRunning] = useState(false);
  const [aiCopied, setAiCopied] = useState(false);

  // Autonomous AI Workforce state
  const [autopilotStatus, setAutopilotStatus] = useState<AutopilotStatus | null>(null);
  const [autopilotBusy, setAutopilotBusy] = useState(false);
  const [autopilotMsg, setAutopilotMsg] = useState('');
  const [copiedLogId, setCopiedLogId] = useState<string | null>(null);
  const [postProjectMap, setPostProjectMap] = useState<Record<string, string>>({});
  const [postedLogId, setPostedLogId] = useState<string | null>(null);

  // Admin auth state
  const [authLoading, setAuthLoading] = useState(true);
  const [authConfigured, setAuthConfigured] = useState(true);
  const [envConfigured, setEnvConfigured] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  // Portfolio publisher state
  const [caseClient, setCaseClient] = useState('');
  const [caseSector, setCaseSector] = useState('');
  const [caseCategory, setCaseCategory] = useState<Exclude<WorkCategory, 'all'>>('Website Design');
  const [caseYear, setCaseYear] = useState('2026');
  const [caseMetric, setCaseMetric] = useState('');
  const [caseTitle, setCaseTitle] = useState('');
  const [caseSummary, setCaseSummary] = useState('');
  const [caseChallenge, setCaseChallenge] = useState('');
  const [caseExecution, setCaseExecution] = useState('');
  const [caseImageUrl, setCaseImageUrl] = useState('');
  const [caseFormError, setCaseFormError] = useState('');
  const [caseSaving, setCaseSaving] = useState(false);

  // Change password state
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmNewPw, setConfirmNewPw] = useState('');
  const [changePwError, setChangePwError] = useState('');
  const [changePwSuccess, setChangePwSuccess] = useState('');

  useEffect(() => {
    if (workers.length > 0 && !workers.some((w) => w.name === taskAssignee)) {
      setTaskAssignee(workers[0].name);
    }
  }, [workers, taskAssignee]);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;

    const checkAuth = async () => {
      if (!adminToken) {
        setAuthLoading(true);
      }
      setAuthError('');
      try {
        const statusRes = await fetch('/api/admin/status');
        const statusData = (await statusRes.json()) as {
          configured?: boolean;
          envConfigured?: boolean;
        };
        if (cancelled) return;
        setAuthConfigured(Boolean(statusData.configured));
        setEnvConfigured(Boolean(statusData.envConfigured));

        if (adminToken) {
          const verifyRes = await fetch('/api/admin/verify', {
            headers: { Authorization: `Bearer ${adminToken}` },
          });
          if (!cancelled && !verifyRes.ok) {
            onAdminTokenChange(null);
          }
        }
      } catch {
        if (!cancelled) {
          setAuthError('Unable to reach authentication server.');
        }
      } finally {
        if (!cancelled) {
          setAuthLoading(false);
        }
      }
    };

    void checkAuth();
    return () => {
      cancelled = true;
    };
  }, [isOpen, adminToken, onAdminTokenChange]);

  useEffect(() => {
    if (!isOpen || !adminToken) return;
    let cancelled = false;

    const fetchAutopilot = async () => {
      try {
        const resp = await fetch('/api/admin/autopilot/status', {
          headers: { Authorization: `Bearer ${adminToken}` },
        });
        if (!resp.ok || cancelled) return;
        const data = (await resp.json()) as AutopilotStatus;
        if (!cancelled) {
          setAutopilotStatus(data);
        }
      } catch {
        // Ignore transient network errors during background poll
      }
    };

    void fetchAutopilot();
    const intervalMs = autopilotStatus?.runningShift ? 2500 : activeTab === 'ai-workers' ? 10000 : 25000;
    const timer = window.setInterval(() => {
      void fetchAutopilot();
    }, intervalMs);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [isOpen, adminToken, activeTab, autopilotStatus?.runningShift]);

  const filteredProjects = useMemo(() => {
    const q = projectSearch.trim().toLowerCase();
    return projects.filter((p) => {
      const matchesStatus = projectFilter === 'ALL' || p.status === projectFilter;
      const matchesQuery =
        !q ||
        p.id.toLowerCase().includes(q) ||
        p.title.toLowerCase().includes(q) ||
        p.client.toLowerCase().includes(q) ||
        p.assignee.toLowerCase().includes(q) ||
        (p.clientEmail?.toLowerCase().includes(q) ?? false);
      return matchesStatus && matchesQuery;
    });
  }, [projects, projectFilter, projectSearch]);

  const filteredClients = useMemo(() => {
    const q = clientSearch.trim().toLowerCase();
    return clients.filter((c) => {
      const matchesStatus = clientFilter === 'ALL' || c.status === clientFilter;
      const matchesQuery =
        !q ||
        c.id.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.packageName.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [clients, clientFilter, clientSearch]);

  const ownerWorker = workers[0] ?? {
    id: 'w-1',
    name: 'Washington Cris',
    role: 'Founder & Lead Director',
    specialty: 'Brand Strategy, Web Systems & Client Delivery',
    availability: 'Active' as const,
  };

  const handleSetupSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (passwordInput.length < 6) {
      setAuthError('Password must be at least 6 characters.');
      return;
    }
    if (passwordInput !== confirmPasswordInput) {
      setAuthError('Passwords do not match.');
      return;
    }
    setAuthError('');
    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/admin/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error ?? 'Failed to set admin password.');
        if (res.status === 409) setAuthConfigured(true);
        return;
      }
      setPasswordInput('');
      setConfirmPasswordInput('');
      setAuthConfigured(true);
      onAdminTokenChange(data.token);
    } catch {
      setAuthError('Network error while setting password.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!passwordInput) {
      setAuthError('Please enter your admin password.');
      return;
    }
    setAuthError('');
    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error ?? 'Incorrect admin password.');
        return;
      }
      setPasswordInput('');
      onAdminTokenChange(data.token);
    } catch {
      setAuthError('Network error while unlocking portal.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLockPortal = async () => {
    if (adminToken && !firebaseAdminEmail) {
      try {
        await fetch('/api/admin/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${adminToken}` },
        });
      } catch {
        // Clear local memory token regardless
      }
    }
    if (onGoogleAdminSignOut) {
      try {
        await onGoogleAdminSignOut();
      } catch {
        // Ignore sign out error
      }
    }
    setShowChangePassword(false);
    setPasswordInput('');
    onAdminTokenChange(null);
  };

  const handleChangePasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setChangePwError('');
    setChangePwSuccess('');
    if (!currentPw) {
      setChangePwError('Enter your current password.');
      return;
    }
    if (newPw.length < 6) {
      setChangePwError('New password must be at least 6 characters.');
      return;
    }
    if (newPw !== confirmNewPw) {
      setChangePwError('New passwords do not match.');
      return;
    }
    try {
      const res = await fetch('/api/admin/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken ?? ''}`,
        },
        body: JSON.stringify({ currentPassword: currentPw, newPassword: newPw }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setChangePwError(data.error ?? 'Unable to update password.');
        return;
      }
      onAdminTokenChange(data.token);
      setCurrentPw('');
      setNewPw('');
      setConfirmNewPw('');
      setChangePwSuccess('Password updated.');
    } catch {
      setChangePwError('Network error updating password.');
    }
  };

  // Real computed operational telemetry (zero fake data)
  const totalClients = clients.length;
  const activatedClientsCount = clients.filter((c) => c.status === 'Active Client').length;
  const inProgressCount = projects.filter((p) => p.status === 'In Progress').length;
  const inReviewCount = projects.filter((p) => p.status === 'In Review').length;
  const completedCount = projects.filter((p) => p.status === 'Completed').length;
  const activeProjectsCount = inProgressCount + inReviewCount;
  const avgCompletionPct =
    projects.length > 0
      ? Math.round(projects.reduce((acc, p) => acc + p.progress, 0) / projects.length)
      : 0;

  const contractedPipelineKsh = projects.reduce((acc, p) => acc + p.valueKsh, 0);
  const paidInvoicesSum = invoices
    .filter((inv) => inv.status === 'Paid')
    .reduce((acc, inv) => acc + inv.amountKsh, 0);
  const pendingInvoicesSum = invoices
    .filter((inv) => inv.status === 'Pending')
    .reduce((acc, inv) => acc + inv.amountKsh, 0);
  const pendingInvoicesCount = invoices.filter((inv) => inv.status === 'Pending').length;
  const maxTreasuryBar = Math.max(contractedPipelineKsh, paidInvoicesSum, pendingInvoicesSum, 1);

  const handleCreateProject = (e: FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim() || !taskClient.trim()) {
      setTaskFormError('Please enter both a project title and client name.');
      return;
    }
    if (!taskStartDate || !taskEndDate) {
      setTaskFormError('Please select both a start date and an end date.');
      return;
    }
    if (taskEndDate < taskStartDate) {
      setTaskFormError('End date cannot be earlier than the start date.');
      return;
    }

    setTaskFormError('');
    const nextNum =
      Math.max(100, ...projects.map((p) => Number(p.id.replace(/\D/g, '')) || 100)) + 1;

    const newProject: ControlProject = {
      id: `PRJ-${nextNum}`,
      title: taskTitle.trim(),
      client: taskClient.trim(),
      clientEmail: taskClientEmail.trim() || undefined,
      assignee: taskAssignee || ownerWorker.name,
      discipline: taskDiscipline,
      startDate: taskStartDate,
      endDate: taskEndDate,
      valueKsh: Number(taskValue) || 10000,
      status: 'In Progress',
      progress: 25,
      milestones: [
        { label: 'Discovery & Brief', done: true },
        { label: 'Concept & Design', done: false },
        { label: 'Build & Review', done: false },
        { label: 'Final Delivery', done: false },
      ],
      updates: [
        {
          id: `u-init-${Date.now()}`,
          author: taskAssignee || ownerWorker.name,
          role: 'NOVIRA Team',
          message: 'Project created and assigned.',
          time: 'Just now',
        },
      ],
    };

    onAddProject(newProject);
    setTaskTitle('');
    setTaskClient('');
    setTaskClientEmail('');
    setTaskStartDate(getDefaultStartDate());
    setTaskEndDate(getDefaultEndDate());
    setShowNewTaskForm(false);
    setActiveTab('workers');
  };

  const handleCreateWorker = (e: FormEvent) => {
    e.preventDefault();
    if (!workerName.trim() || !workerRole.trim()) {
      setWorkerFormError('Please enter both a full name and role.');
      return;
    }
    setWorkerFormError('');
    onAddWorker({
      id: `w-${Date.now()}`,
      name: workerName.trim(),
      role: workerRole.trim(),
      specialty: workerSpecialty.trim() || 'Digital Execution',
      availability: 'Active',
    });
    setWorkerName('');
    setWorkerRole('');
    setWorkerSpecialty('');
    setShowAddWorkerForm(false);
  };

  const getStatusTextClasses = (status: ProjectStatus) => {
    if (status === 'Completed') return 'text-emerald-400 border-emerald-500/35 bg-emerald-500/10';
    if (status === 'In Review') return 'text-[#F6DC88] border-[#D4AF37]/45 bg-[#D4AF37]/10';
    return 'text-sky-300 border-sky-500/35 bg-sky-500/10';
  };

  const selectedAiWorker =
    AI_WORKERS.find((w) => w.id === selectedAiWorkerId) ?? AI_WORKERS[0];

  const latestLogByWorker = new Map<string, AutonomousTaskLog>();
  for (const log of autopilotStatus?.logs ?? []) {
    if (!latestLogByWorker.has(log.workerId)) {
      latestLogByWorker.set(log.workerId, log);
    }
  }
  const failedOrPendingCount = AI_WORKERS.filter((w) => {
    const latest = latestLogByWorker.get(w.id);
    return !latest || latest.status !== 'Completed';
  }).length;
  const failedLogsCount = (autopilotStatus?.logs ?? []).filter(
    (l) => l.status !== 'Completed'
  ).length;

  const buildAiContextString = (): string => {
    if (aiContextRef === 'NONE') return '';
    if (aiContextRef.startsWith('PRJ:')) {
      const id = aiContextRef.slice(4);
      const proj = projects.find((p) => p.id === id);
      if (proj) {
        return `Project ${proj.id}: ${proj.title} | Client: ${proj.client} | Discipline: ${proj.discipline} | Status: ${proj.status} (${proj.progress}%) | Start: ${proj.startDate} | End: ${proj.endDate} | Fee: KSh ${proj.valueKsh.toLocaleString()}`;
      }
    }
    if (aiContextRef.startsWith('CL:')) {
      const id = aiContextRef.slice(3);
      const client = clients.find((c) => c.id === id);
      if (client) {
        return `Client Inquiry ${client.id}: ${client.name} (${client.email}) | Package: ${client.packageName} | Status: ${client.status} | Message: ${client.message}`;
      }
    }
    return '';
  };

  const handleRunAiWorker = async (e: FormEvent) => {
    e.preventDefault();
    const promptText = aiTaskPrompt.trim();
    if (!promptText) {
      setAiError('Enter a directive or select one of the quick tasks below.');
      return;
    }
    if (!adminToken) {
      setAiError('Unlock the executive suite first to run AI workers.');
      return;
    }

    setAiError('');
    setAiCopied(false);
    setAiRunning(true);
    try {
      const res = await fetch('/api/admin/ai-worker', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          workerId: selectedAiWorker.id,
          prompt: promptText,
          context: buildAiContextString(),
        }),
      });
      const data = (await res.json()) as { output?: string; error?: string };
      if (!res.ok || !data.output) {
        setAiError(data.error ?? 'Unable to run AI worker right now.');
        return;
      }
      setAiOutput(data.output);
      if (adminToken) {
        try {
          const stRes = await fetch('/api/admin/autopilot/status', {
            headers: { Authorization: `Bearer ${adminToken}` },
          });
          if (stRes.ok) {
            setAutopilotStatus((await stRes.json()) as AutopilotStatus);
          }
        } catch {
          // Ignore refresh failure
        }
      }
    } catch {
      setAiError('Network error communicating with AI worker service.');
    } finally {
      setAiRunning(false);
    }
  };

  const handleCopyAiOutput = async () => {
    if (!aiOutput) return;
    try {
      await navigator.clipboard.writeText(aiOutput);
      setAiCopied(true);
      setTimeout(() => setAiCopied(false), 2000);
    } catch {
      setAiCopied(false);
    }
  };

  const handleToggleAutopilot = async () => {
    if (!adminToken || !autopilotStatus) return;
    setAutopilotBusy(true);
    setAutopilotMsg('');
    try {
      const res = await fetch('/api/admin/autopilot/toggle', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ enabled: !autopilotStatus.enabled }),
      });
      if (res.ok) {
        const data = (await res.json()) as AutopilotStatus;
        setAutopilotStatus(data);
        setAutopilotMsg(
          data.enabled
            ? 'Autonomous Mode enabled. AI workers now handle inquiries, M-Pesa updates, and scheduled shifts automatically.'
            : 'Autonomous Mode paused.'
        );
      }
    } catch {
      setAutopilotMsg('Unable to update Autonomous Mode right now.');
    } finally {
      setAutopilotBusy(false);
    }
  };

  const handleRunAutonomousShift = async (workerId?: string, retryFailedOnly = false) => {
    if (!adminToken) return;
    setAutopilotBusy(true);
    setAutopilotMsg('');
    try {
      const res = await fetch('/api/admin/autopilot/run-shift', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(
          workerId ? { workerId } : retryFailedOnly ? { retryFailedOnly: true } : {}
        ),
      });
      const data = (await res.json()) as AutopilotStatus & {
        error?: string;
        completedSync?: boolean;
        targetedCount?: number;
      };
      if (!res.ok) {
        setAutopilotMsg(data.error ?? 'Could not start autonomous shift.');
        return;
      }
      setAutopilotStatus(data);
      setAutopilotMsg(
        workerId
          ? 'Worker autonomous duty executed.'
          : retryFailedOnly
          ? `Retrying ${data.targetedCount ?? 'failed'} AI workers safely with cooldown pacing — updates appear below shortly.`
          : `All ${AI_WORKERS.length} AI workers started their autonomous shift in the background — deliverables will appear below shortly.`
      );
    } catch {
      setAutopilotMsg('Network error starting autonomous shift.');
    } finally {
      setAutopilotBusy(false);
    }
  };

  const handleClearAutopilotLogs = async () => {
    if (!adminToken) return;
    try {
      const res = await fetch('/api/admin/autopilot/logs', {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.ok) {
        setAutopilotStatus((prev) => (prev ? { ...prev, logs: [] } : prev));
      }
    } catch {
      // Ignore error
    }
  };

  const handleCopyLogOutput = async (logId: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedLogId(logId);
      setTimeout(() => setCopiedLogId(null), 2000);
    } catch {
      setCopiedLogId(null);
    }
  };

  const formatTimestampShort = (iso: string | null) => {
    if (!iso) return 'Not yet run';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return 'Recent';
    return d.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const handlePublishCaseStudy = async (e: FormEvent) => {
    e.preventDefault();
    if (!onAddPortfolioItem) return;
    if (!caseClient.trim() || !caseMetric.trim() || !caseSummary.trim()) {
      setCaseFormError('Please fill in Client Name, Metric Headline, and Summary.');
      return;
    }
    setCaseFormError('');
    setCaseSaving(true);
    const serviceMap: Record<Exclude<WorkCategory, 'all'>, ServiceId> = {
      'Website Design': 'website-design',
      'Branding & Print': 'branding',
      'Creative Media': 'creative-media',
      'Digital Marketing': 'digital-marketing',
    };
    try {
      await onAddPortfolioItem({
        client: caseClient.trim(),
        sector: caseSector.trim() || 'Digital Client',
        category: caseCategory,
        serviceId: serviceMap[caseCategory],
        year: caseYear.trim() || '2026',
        metricHeadline: caseMetric.trim(),
        title: caseTitle.trim() || `${caseClient.trim()} — ${caseCategory}`,
        summary: caseSummary.trim(),
        image: caseImageUrl.trim() || '/images/work-aether.jpg',
        imageAlt: `${caseClient.trim()} project showcase`,
        challenge: caseChallenge.trim() || 'Needed a scalable, high-converting digital system.',
        execution: caseExecution.trim() || 'Designed, engineered, and launched by NOVIRA Digital Solutions.',
        results: [{ label: 'Outcome', value: caseMetric.trim() }],
      });
      setCaseClient('');
      setCaseSector('');
      setCaseMetric('');
      setCaseTitle('');
      setCaseSummary('');
      setCaseChallenge('');
      setCaseExecution('');
      setCaseImageUrl('');
    } catch {
      setCaseFormError('Unable to publish case study right now. Please try again.');
    } finally {
      setCaseSaving(false);
    }
  };

  const navItems = [
    { id: 'overview' as const, label: 'Executive Overview', icon: ShieldCheck, count: null },
    { id: 'ai-workers' as const, label: 'AI Workforce', icon: Bot, count: AI_WORKERS.length },
    { id: 'workers' as const, label: 'Operations & Projects', icon: FolderKanban, count: projects.length },
    { id: 'clients' as const, label: 'Client Registry', icon: Users, count: clients.length },
    { id: 'invoices' as const, label: 'Treasury & M-Pesa', icon: Receipt, count: invoices.length },
    { id: 'portfolio' as const, label: 'Portfolio Cases', icon: Layers, count: portfolioItems.length },
  ];

  const activeNavTitle =
    navItems.find((item) => item.id === activeTab)?.label ?? 'Executive Overview';

  // Gauge arc math for completion velocity instrument
  const gaugeRadius = 38;
  const gaugeCircumference = 2 * Math.PI * gaugeRadius;
  const gaugeDashOffset = gaugeCircumference * (1 - avgCompletionPct / 100);

  return (
    <PortalShell
      isOpen={isOpen}
      onClose={onClose}
      labelId="control-portal-title"
      maxWidthClass="max-w-[1400px]"
      transitionKey={adminToken ? 'unlocked' : 'vault'}
    >
      {/* ==================== SECURITY VAULT GATE ==================== */}
      {!adminToken ? (
        <div
          key="vault-gate"
          className="novira-stage-rise relative bg-[linear-gradient(rgba(212,175,55,0.028)_1px,transparent_1px),linear-gradient(90deg,rgba(212,175,55,0.028)_1px,transparent_1px)] bg-[size:36px_36px]"
        >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(212,175,55,0.12),transparent_60%)]"
            />

            <div className="relative flex items-center justify-between px-6 sm:px-10 py-5 border-b border-[#221C11] bg-[#07070A]/90">
              <div className="flex items-center gap-3.5">
                <NoviraLogo className="w-9 h-9" />
                <div>
                  <h3
                    id="control-portal-title"
                    className="font-display text-base font-bold text-[#F5F2EB] tracking-tight"
                  >
                    NOVIRA Executive Suite
                  </h3>
                  <p className="text-xs text-[#9C9488]">
                    Corporate Operations &amp; AI Workforce · {ownerWorker.name}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close control portal"
                className="inline-flex items-center justify-center w-10 h-10 text-[#A8A29E] hover:text-white hover:bg-white/5 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative px-6 py-12 sm:py-16 max-w-md mx-auto">
              <div className="relative p-7 sm:p-8 rounded-xl bg-[#090A0E]/95 border border-[#2D2516] shadow-2xl">
                {/* Architectural Corner Brackets */}
                <span aria-hidden="true" className="absolute top-0 left-0 w-3 h-3 border-t border-l border-[#D4AF37]/70 rounded-tl-xl" />
                <span aria-hidden="true" className="absolute top-0 right-0 w-3 h-3 border-t border-r border-[#D4AF37]/70 rounded-tr-xl" />
                <span aria-hidden="true" className="absolute bottom-0 left-0 w-3 h-3 border-b border-l border-[#D4AF37]/70 rounded-bl-xl" />
                <span aria-hidden="true" className="absolute bottom-0 right-0 w-3 h-3 border-b border-r border-[#D4AF37]/70 rounded-br-xl" />

                {authLoading ? (
                  <div className="py-12 text-center text-sm text-[#A8A29E]">
                    Verifying security status...
                  </div>
                ) : !authConfigured ? (
                  <form onSubmit={handleSetupSubmit} noValidate className="space-y-4">
                    <div className="text-center space-y-2 mb-5">
                      <div className="w-12 h-12 rounded-xl bg-[#110F0A] border border-[#D4AF37]/50 text-[#E5C158] flex items-center justify-center mx-auto">
                        <KeyRound className="w-5 h-5" />
                      </div>
                      <h4 className="font-display text-xl font-bold text-white">
                        Initialize Executive Access
                      </h4>
                      <p className="text-xs text-[#9C9488] leading-relaxed">
                        Configure an executive passcode for {ownerWorker.name} to protect company
                        operations, AI workers, and M-Pesa treasury records.
                      </p>
                    </div>

                    <div>
                      <label
                        htmlFor="admin-setup-pw"
                        className="block text-xs font-medium text-[#D6D1C7] mb-1.5"
                      >
                        Create Passcode (min. 6 characters)
                      </label>
                      <div className="relative">
                        <input
                          id="admin-setup-pw"
                          type={showPassword ? 'text' : 'password'}
                          value={passwordInput}
                          onChange={(e) => setPasswordInput(e.target.value)}
                          placeholder="Enter a strong passcode"
                          autoComplete="new-password"
                          className="w-full px-3.5 py-2.5 pr-10 text-sm bg-[#050507] border border-[#2B2418] rounded-lg text-white placeholder:text-[#635D53] focus:outline-none focus:border-[#D4AF37]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A8A29E] hover:text-white cursor-pointer"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="admin-setup-confirm"
                        className="block text-xs font-medium text-[#D6D1C7] mb-1.5"
                      >
                        Confirm Passcode
                      </label>
                      <input
                        id="admin-setup-confirm"
                        type={showPassword ? 'text' : 'password'}
                        value={confirmPasswordInput}
                        onChange={(e) => setConfirmPasswordInput(e.target.value)}
                        placeholder="Re-enter your passcode"
                        autoComplete="new-password"
                        className="w-full px-3.5 py-2.5 text-sm bg-[#050507] border border-[#2B2418] rounded-lg text-white placeholder:text-[#635D53] focus:outline-none focus:border-[#D4AF37]"
                      />
                    </div>

                    {authError && (
                      <p className="flex items-center gap-1.5 text-xs font-medium text-red-400">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>{authError}</span>
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={authSubmitting}
                      className="w-full py-2.5 text-sm font-bold text-[#070709] bg-gradient-to-r from-[#F6DC88] via-[#E0B94B] to-[#B98924] hover:brightness-110 disabled:opacity-60 rounded-lg cursor-pointer"
                    >
                      {authSubmitting ? 'Securing Console...' : 'Save Passcode & Enter'}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleLoginSubmit} noValidate className="space-y-4">
                    <div className="text-center space-y-2 mb-5">
                      <div className="w-12 h-12 rounded-xl bg-[#110F0A] border border-[#D4AF37]/50 text-[#E5C158] flex items-center justify-center mx-auto">
                        <Lock className="w-5 h-5" />
                      </div>
                      <h4 className="font-display text-xl font-bold text-white">
                        Executive Suite Authentication
                      </h4>
                      <p className="text-xs text-[#9C9488] leading-relaxed">
                        Sign in as <span className="text-[#F5F2EB] font-medium">{ownerWorker.name}</span> to manage agency operations, your {AI_WORKERS.length} AI workers, and treasury verification.
                      </p>
                    </div>

                    <div>
                      <label
                        htmlFor="admin-login-pw"
                        className="block text-xs font-medium text-[#D6D1C7] mb-1.5"
                      >
                        Executive Passcode
                      </label>
                      <div className="relative">
                        <input
                          id="admin-login-pw"
                          type={showPassword ? 'text' : 'password'}
                          value={passwordInput}
                          onChange={(e) => setPasswordInput(e.target.value)}
                          placeholder="Enter passcode"
                          autoComplete="current-password"
                          className="w-full px-3.5 py-2.5 pr-10 text-sm bg-[#050507] border border-[#2B2418] rounded-lg text-white placeholder:text-[#635D53] focus:outline-none focus:border-[#D4AF37]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A8A29E] hover:text-white cursor-pointer"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    {authError && (
                      <p className="flex items-center gap-1.5 text-xs font-medium text-red-400">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>{authError}</span>
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={authSubmitting}
                      className="w-full py-2.5 text-sm font-bold text-[#070709] bg-gradient-to-r from-[#F6DC88] via-[#E0B94B] to-[#B98924] hover:brightness-110 disabled:opacity-60 rounded-lg cursor-pointer"
                    >
                      {authSubmitting ? 'Authenticating...' : 'Enter Executive Console'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        ) : (
          /* ==================== UNLOCKED INSTITUTIONAL WORKSPACE ==================== */
          <div
            key="unlocked-suite"
            className="novira-stage-rise flex flex-col lg:flex-row min-h-[600px] lg:h-[88vh]"
          >
            {/* LEFT EXECUTIVE COMMAND RAIL (272px) */}
            <aside className="lg:w-[272px] shrink-0 bg-[#08090C] border-b lg:border-b-0 lg:border-r border-[#211B11] flex flex-col justify-between">
              <div>
                {/* Corporate Brand & Director Identity */}
                <div className="px-5 py-5 border-b border-[#1D1810] space-y-4">
                  <div className="flex items-center gap-2.5">
                    <NoviraLogo className="w-7 h-7 shrink-0" />
                    <div className="min-w-0">
                      <div className="font-display text-sm font-extrabold tracking-[0.06em] text-[#E5C158] truncate">
                        NOVIRA
                      </div>
                      <div className="text-[11px] text-[#8E897E] truncate">
                        Executive Suite · Nairobi
                      </div>
                    </div>
                  </div>

                  <div className="p-3 rounded-lg bg-[#0D0E13] border border-[#241E14] flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full overflow-hidden border border-[#D4AF37]/75 shrink-0">
                      <ResilientImage
                        src={CLIENT_AVATAR_IMAGE}
                        alt={ownerWorker.name}
                        fallbackTitle="WC"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <Crown className="w-3.5 h-3.5 text-[#E5C158] shrink-0" />
                        <span className="text-xs font-bold text-[#F5F2EB] truncate">
                          {ownerWorker.name}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#8E897E] truncate">
                        {ownerWorker.role}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Primary Vertical Rail Navigation */}
                <nav
                  aria-label="Executive console navigation"
                  className="p-3 flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible"
                >
                  {navItems.map((item) => {
                    const active = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setActiveTab(item.id)}
                        className={`flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 lg:w-full ${
                          active
                            ? 'bg-gradient-to-r from-[#1A160D] to-[#11100C] text-[#F6DC88] border border-[#D4AF37]/45 shadow-[inset_0_1px_0_rgba(246,220,136,0.12)]'
                            : 'text-[#9C9488] hover:text-[#F5F2EB] hover:bg-white/[0.03] border border-transparent'
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <item.icon className="w-4 h-4 shrink-0" />
                          <span>{item.label}</span>
                        </span>
                        {item.count !== null && (
                          <span
                            className={`font-mono text-[11px] tabular-nums ${
                              active ? 'text-[#E5C158]' : 'text-[#6D675E]'
                            }`}
                          >
                            {item.count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </nav>
              </div>

              {/* Lower Governance Actions */}
              <div className="hidden lg:flex flex-col gap-2 p-4 border-t border-[#1D1810]">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onSwitchToClientPortal();
                  }}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 text-xs font-medium text-[#D6D1C7] hover:text-[#F6DC88] bg-[#0D0E13] border border-[#231E14] hover:border-[#D4AF37]/45 rounded-lg transition-colors cursor-pointer"
                >
                  <span>Client Portal View</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowChangePassword((prev) => !prev);
                      setChangePwError('');
                      setChangePwSuccess('');
                    }}
                    className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-[#D6D1C7] hover:text-white bg-[#0D0E13] border border-[#231E14] rounded-lg cursor-pointer whitespace-nowrap"
                  >
                    <KeyRound className="w-3.5 h-3.5 text-[#E5C158]" />
                    <span>Passcode</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleLockPortal}
                    className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-amber-300 bg-[#141009] border border-amber-500/35 hover:border-amber-400 rounded-lg cursor-pointer whitespace-nowrap"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>Lock</span>
                  </button>
                </div>
              </div>
            </aside>

            {/* MAIN EXECUTIVE WORKSPACE */}
            <div className="flex-1 flex flex-col min-w-0 bg-[#050507] bg-[linear-gradient(rgba(212,175,55,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(212,175,55,0.02)_1px,transparent_1px)] bg-[size:32px_32px]">
              {/* Top Contextual Breadcrumb Header */}
              <header className="px-5 sm:px-8 py-4 border-b border-[#211B11] bg-[#08090C]/95 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs sm:text-sm min-w-0">
                  <span className="text-[#8E897E] font-medium whitespace-nowrap">
                    NOVIRA Corporate
                  </span>
                  <span className="text-[#4B453A]">/</span>
                  <h3
                    id="control-portal-title"
                    className="font-display font-bold text-[#F5F2EB] truncate"
                  >
                    {activeNavTitle}
                  </h3>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('workers');
                      setShowNewTaskForm((prev) => !prev);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-[#070709] bg-gradient-to-r from-[#F6DC88] via-[#E0B94B] to-[#B98924] hover:brightness-110 rounded-lg transition-all cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Assign Project</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleLockPortal}
                    aria-label="Lock console"
                    className="lg:hidden inline-flex items-center justify-center w-9 h-9 text-amber-300 bg-[#141009] border border-amber-500/35 rounded-lg cursor-pointer"
                  >
                    <Lock className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close executive suite"
                    className="inline-flex items-center justify-center w-9 h-9 text-[#A8A29E] hover:text-white hover:bg-white/5 rounded-lg cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </header>

              {/* Change Passcode Drawer */}
              {showChangePassword && (
                <div className="px-5 sm:px-8 py-4 bg-[#0B0C10] border-b border-[#262015]">
                  {envConfigured ? (
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#D6D1C7]">
                      <span>
                        Passcode is managed via{' '}
                        <span className="font-mono text-[#E5C158]">ADMIN_CONTROL_PASSCODE</span> in
                        Settings → Secrets.
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowChangePassword(false)}
                        className="text-[#E5C158] hover:underline cursor-pointer"
                      >
                        Close
                      </button>
                    </div>
                  ) : (
                    <form
                      onSubmit={handleChangePasswordSubmit}
                      className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-end"
                    >
                      <div>
                        <label className="block text-[11px] text-[#D6D1C7] mb-1">
                          Current Passcode
                        </label>
                        <input
                          type="password"
                          value={currentPw}
                          onChange={(e) => setCurrentPw(e.target.value)}
                          className="w-full px-3 py-1.5 text-xs bg-[#050507] border border-[#2B2418] rounded text-white focus:outline-none focus:border-[#D4AF37]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-[#D6D1C7] mb-1">New Passcode</label>
                        <input
                          type="password"
                          value={newPw}
                          onChange={(e) => setNewPw(e.target.value)}
                          className="w-full px-3 py-1.5 text-xs bg-[#050507] border border-[#2B2418] rounded text-white focus:outline-none focus:border-[#D4AF37]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-[#D6D1C7] mb-1">
                          Confirm Passcode
                        </label>
                        <input
                          type="password"
                          value={confirmNewPw}
                          onChange={(e) => setConfirmNewPw(e.target.value)}
                          className="w-full px-3 py-1.5 text-xs bg-[#050507] border border-[#2B2418] rounded text-white focus:outline-none focus:border-[#D4AF37]"
                        />
                      </div>
                      <button
                        type="submit"
                        className="py-1.5 px-4 text-xs font-bold text-[#070709] bg-[#E5C158] hover:brightness-110 rounded cursor-pointer"
                      >
                        Update
                      </button>
                      {changePwError && (
                        <div className="sm:col-span-4 text-xs text-red-400">{changePwError}</div>
                      )}
                      {changePwSuccess && (
                        <div className="sm:col-span-4 text-xs text-emerald-400">
                          {changePwSuccess}
                        </div>
                      )}
                    </form>
                  )}
                </div>
              )}

              {/* Main Scrollable Viewport */}
              <div className="flex-1 overflow-y-auto p-5 sm:p-8 space-y-6">
                {/* 4-Column Executive KPI Ledger (Flat hairline grid, tabular-nums) */}
                <div className="grid grid-cols-2 lg:grid-cols-4 border border-[#282114] rounded-xl overflow-hidden bg-[#090A0E]">
                  <div className="p-5 border-b lg:border-b-0 border-r border-[#1F1A11]">
                    <div className="text-xs font-medium text-[#8E897E]">Client Accounts</div>
                    <div className="mt-2 text-2xl sm:text-3xl font-bold text-white font-mono tabular-nums">
                      {totalClients}
                    </div>
                    <div className="mt-1 text-[11px] text-[#78716C] tabular-nums">
                      {activatedClientsCount} activated
                    </div>
                  </div>
                  <div className="p-5 border-b lg:border-b-0 lg:border-r border-[#1F1A11]">
                    <div className="text-xs font-medium text-[#8E897E]">Active Operations</div>
                    <div className="mt-2 text-2xl sm:text-3xl font-bold text-[#F6DC88] font-mono tabular-nums">
                      {activeProjectsCount}
                    </div>
                    <div className="mt-1 text-[11px] text-[#78716C] tabular-nums">
                      {completedCount} completed
                    </div>
                  </div>
                  <div className="p-5 border-r border-[#1F1A11]">
                    <div className="text-xs font-medium text-[#8E897E]">Verified Treasury</div>
                    <div className="mt-2 text-2xl sm:text-3xl font-bold text-emerald-400 font-mono tabular-nums">
                      KSh {paidInvoicesSum.toLocaleString()}
                    </div>
                    <div className="mt-1 text-[11px] text-[#78716C] tabular-nums">
                      {pendingInvoicesCount} awaiting SMS check
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('ai-workers')}
                    className="p-5 text-left hover:bg-white/[0.02] transition-colors cursor-pointer"
                  >
                    <div className="text-xs font-medium text-[#8E897E]">Executive Capacity</div>
                    <div className="mt-2 text-2xl sm:text-3xl font-bold text-white font-mono tabular-nums">
                      {AI_WORKERS.length} AI + {workers.length}
                    </div>
                    <div className="mt-1 text-[11px] text-[#E5C158]">
                      Open AI Workforce →
                    </div>
                  </button>
                </div>

                {/* ==================== TAB 1: EXECUTIVE OVERVIEW ==================== */}
                {activeTab === 'overview' && (
                  <div className="space-y-6">
                    {/* Technological Telemetry Row: Real Pipeline Velocity + Treasury Valuation */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      {/* Delivery Velocity & Stage Distribution Instrument */}
                      <section className="border border-[#282114] rounded-xl bg-[#090A0E] p-5 flex items-center justify-between gap-6">
                        <div className="space-y-4 flex-1 min-w-0">
                          <div>
                            <h4 className="font-display text-sm font-bold text-[#F5F2EB]">
                              Delivery Pipeline Telemetry
                            </h4>
                            <p className="text-[11px] text-[#8E897E]">
                              Live stage distribution across {projects.length} tracked project
                              {projects.length === 1 ? '' : 's'}
                            </p>
                          </div>

                          <div className="space-y-2.5 text-xs">
                            <div className="flex items-center justify-between">
                              <span className="text-[#A8A29E]">In Progress</span>
                              <span className="font-mono font-semibold text-sky-300 tabular-nums">
                                {inProgressCount}
                              </span>
                            </div>
                            <div className="flex items-center justify-between">
                              <span className="text-[#A8A29E]">In Review</span>
                              <span className="font-mono font-semibold text-[#F6DC88] tabular-nums">
                                {inReviewCount}
                              </span>
                            </div>
                            <div className="flex items-center justify-between">
                              <span className="text-[#A8A29E]">Completed</span>
                              <span className="font-mono font-semibold text-emerald-400 tabular-nums">
                                {completedCount}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Precision Circular Completion Gauge */}
                        <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
                          <svg className="w-28 h-28 -rotate-90" viewBox="0 0 96 96" aria-hidden="true">
                            <defs>
                              <linearGradient id="novira-gauge-gold" x1="0%" y1="0%" x2="100%" y2="100%">
                                <stop offset="0%" stopColor="#F6DC88" />
                                <stop offset="100%" stopColor="#B98924" />
                              </linearGradient>
                            </defs>
                            <circle
                              cx="48"
                              cy="48"
                              r={gaugeRadius}
                              fill="none"
                              stroke="#1B1811"
                              strokeWidth="6"
                            />
                            <circle
                              cx="48"
                              cy="48"
                              r={gaugeRadius}
                              fill="none"
                              stroke="url(#novira-gauge-gold)"
                              strokeWidth="6"
                              strokeLinecap="round"
                              strokeDasharray={gaugeCircumference}
                              strokeDashoffset={gaugeDashOffset}
                            />
                          </svg>
                          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                            <span className="text-lg font-bold font-mono text-white tabular-nums">
                              {avgCompletionPct}%
                            </span>
                            <span className="text-[10px] text-[#8E897E]">Avg Pace</span>
                          </div>
                        </div>
                      </section>

                      {/* Treasury & Valuation Breakdown Instrument */}
                      <section className="border border-[#282114] rounded-xl bg-[#090A0E] p-5 space-y-4">
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <h4 className="font-display text-sm font-bold text-[#F5F2EB]">
                              Treasury &amp; Contract Valuation
                            </h4>
                            <p className="text-[11px] text-[#8E897E]">
                              M-Pesa receipts vs. contracted project portfolio
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setActiveTab('invoices')}
                            className="text-xs font-semibold text-[#E5C158] hover:underline cursor-pointer whitespace-nowrap"
                          >
                            Open Ledger →
                          </button>
                        </div>

                        <div className="space-y-3">
                          <div className="space-y-1">
                            <div className="flex justify-between text-xs">
                              <span className="text-[#A8A29E]">Contracted Project Value</span>
                              <span className="font-mono font-semibold text-[#F6DC88] tabular-nums">
                                KSh {contractedPipelineKsh.toLocaleString()}
                              </span>
                            </div>
                            <div className="h-1.5 rounded-full bg-[#15171E] overflow-hidden">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-[#F6DC88] to-[#B98924]"
                                style={{
                                  width: `${
                                    contractedPipelineKsh > 0
                                      ? Math.max(8, (contractedPipelineKsh / maxTreasuryBar) * 100)
                                      : 0
                                  }%`,
                                }}
                              />
                            </div>
                          </div>

                          <div className="space-y-1">
                            <div className="flex justify-between text-xs">
                              <span className="text-[#A8A29E]">Pending M-Pesa Verification</span>
                              <span className="font-mono font-semibold text-amber-300 tabular-nums">
                                KSh {pendingInvoicesSum.toLocaleString()}
                              </span>
                            </div>
                            <div className="h-1.5 rounded-full bg-[#15171E] overflow-hidden">
                              <div
                                className="h-full rounded-full bg-amber-400"
                                style={{
                                  width: `${
                                    pendingInvoicesSum > 0
                                      ? Math.max(8, (pendingInvoicesSum / maxTreasuryBar) * 100)
                                      : 0
                                  }%`,
                                }}
                              />
                            </div>
                          </div>

                          <div className="space-y-1">
                            <div className="flex justify-between text-xs">
                              <span className="text-[#A8A29E]">Verified Paid Revenue</span>
                              <span className="font-mono font-semibold text-emerald-400 tabular-nums">
                                KSh {paidInvoicesSum.toLocaleString()}
                              </span>
                            </div>
                            <div className="h-1.5 rounded-full bg-[#15171E] overflow-hidden">
                              <div
                                className="h-full rounded-full bg-emerald-400"
                                style={{
                                  width: `${
                                    paidInvoicesSum > 0
                                      ? Math.max(8, (paidInvoicesSum / maxTreasuryBar) * 100)
                                      : 0
                                  }%`,
                                }}
                              />
                            </div>
                          </div>
                        </div>
                      </section>
                    </div>

                    {/* Executive AI Workforce Banner */}
                    <section className="border border-[#D4AF37]/35 rounded-xl bg-gradient-to-r from-[#110F0A] via-[#0B0C10] to-[#090A0E] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-sm font-bold text-[#F5F2EB]">
                          <Bot className="w-4 h-4 text-[#E5C158]" />
                          <span>{AI_WORKERS.length} NOVIRA AI Department Directors</span>
                          <span
                            className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                              autopilotStatus?.enabled !== false
                                ? 'text-emerald-300 border-emerald-500/40 bg-emerald-500/10'
                                : 'text-[#9C9488] border-[#2B2418] bg-[#101116]'
                            }`}
                          >
                            {autopilotStatus?.enabled !== false ? 'Autopilot Active 24/7' : 'Autopilot Paused'}
                          </span>
                        </div>
                        <p className="text-xs text-[#9C9488] max-w-2xl leading-relaxed">
                          Each AI worker knows its own standing duty and runs automatically on new
                          client inquiries, M-Pesa submissions, project reviews, and scheduled 4-hour
                          shifts — even while you are away.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('ai-workers')}
                        className="px-4 py-2.5 text-xs font-bold text-[#070709] bg-gradient-to-r from-[#F6DC88] via-[#E0B94B] to-[#B98924] hover:brightness-110 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
                      >
                        Open AI Workforce →
                      </button>
                    </section>

                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                      {/* Real Studio Leadership & Staff Roster */}
                      <section className="border border-[#282114] rounded-xl bg-[#090A0E] overflow-hidden">
                        <div className="px-5 py-4 border-b border-[#1E1911] flex items-center justify-between gap-3">
                          <div>
                            <h4 className="font-display text-sm font-bold text-[#F5F2EB]">
                              Executive &amp; Human Team Roster
                            </h4>
                            <p className="text-[11px] text-[#8E897E]">
                              Authorized leadership and specialists
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setShowAddWorkerForm((prev) => !prev)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#F6DC88] bg-[#14110B] border border-[#D4AF37]/35 hover:border-[#D4AF37] rounded-lg cursor-pointer whitespace-nowrap"
                          >
                            <UserPlus className="w-3.5 h-3.5" />
                            <span>Add Member</span>
                          </button>
                        </div>

                        {showAddWorkerForm && (
                          <form
                            onSubmit={handleCreateWorker}
                            className="p-4 border-b border-[#1E1911] bg-[#0D0E13] grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end"
                          >
                            <div>
                              <label className="block text-[11px] text-[#D6D1C7] mb-1">
                                Full Name
                              </label>
                              <input
                                type="text"
                                value={workerName}
                                onChange={(e) => setWorkerName(e.target.value)}
                                placeholder="Team member name"
                                className="w-full px-3 py-1.5 text-xs bg-[#050507] border border-[#2B2418] rounded text-white focus:outline-none focus:border-[#D4AF37]"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] text-[#D6D1C7] mb-1">Role</label>
                              <input
                                type="text"
                                value={workerRole}
                                onChange={(e) => setWorkerRole(e.target.value)}
                                placeholder="e.g. Web Developer"
                                className="w-full px-3 py-1.5 text-xs bg-[#050507] border border-[#2B2418] rounded text-white focus:outline-none focus:border-[#D4AF37]"
                              />
                            </div>
                            <div className="flex gap-2">
                              <input
                                type="text"
                                value={workerSpecialty}
                                onChange={(e) => setWorkerSpecialty(e.target.value)}
                                placeholder="Specialty (optional)"
                                className="flex-1 min-w-0 px-3 py-1.5 text-xs bg-[#050507] border border-[#2B2418] rounded text-white focus:outline-none focus:border-[#D4AF37]"
                              />
                              <button
                                type="submit"
                                className="px-3 py-1.5 text-xs font-bold text-[#070709] bg-[#E5C158] rounded cursor-pointer shrink-0"
                              >
                                Save
                              </button>
                            </div>
                            {workerFormError && (
                              <p className="sm:col-span-3 text-xs text-red-400">
                                {workerFormError}
                              </p>
                            )}
                          </form>
                        )}

                        <div className="divide-y divide-[#18150E]">
                          {workers.map((worker) => {
                            const assignedCount = projects.filter(
                              (p) => p.assignee === worker.name && p.status !== 'Completed'
                            ).length;
                            return (
                              <div
                                key={worker.id}
                                className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-white/[0.015]"
                              >
                                <div className="min-w-0">
                                  <div className="text-sm font-semibold text-white truncate">
                                    {worker.name}
                                  </div>
                                  <div className="text-xs text-[#8E897E] truncate">
                                    {worker.role} · {worker.specialty}
                                  </div>
                                </div>
                                <div className="flex items-center gap-3 shrink-0">
                                  <div className="text-right">
                                    <div className="text-xs font-mono font-semibold text-[#F6DC88] tabular-nums">
                                      {assignedCount} active
                                    </div>
                                    <div className="text-[11px] text-emerald-400">
                                      {worker.availability}
                                    </div>
                                  </div>
                                  {worker.id !== 'w-1' && (
                                    <button
                                      type="button"
                                      onClick={() => onRemoveWorker(worker.id)}
                                      aria-label={`Remove ${worker.name}`}
                                      className="p-1.5 text-[#8E897E] hover:text-red-400 rounded cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </section>

                      {/* Live Client & Inquiry Queue */}
                      <section className="border border-[#282114] rounded-xl bg-[#090A0E] overflow-hidden">
                        <div className="px-5 py-4 border-b border-[#1E1911] flex items-center justify-between gap-3">
                          <div>
                            <h4 className="font-display text-sm font-bold text-[#F5F2EB]">
                              Incoming Client Registry
                            </h4>
                            <p className="text-[11px] text-[#8E897E]">
                              Verified submissions from website inquiries
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setActiveTab('clients')}
                            className="text-xs font-semibold text-[#E5C158] hover:underline cursor-pointer"
                          >
                            View All →
                          </button>
                        </div>

                        {clients.length === 0 ? (
                          <div className="p-8 text-center space-y-2">
                            <Layers className="w-6 h-6 text-[#D4AF37]/75 mx-auto" />
                            <p className="text-sm font-medium text-white">No clients logged yet</p>
                            <p className="text-xs text-[#8E897E] max-w-xs mx-auto leading-relaxed">
                              Real inquiries submitted through your website appear here
                              automatically.
                            </p>
                          </div>
                        ) : (
                          <div className="divide-y divide-[#18150E]">
                            {clients.slice(0, 4).map((client) => (
                              <div
                                key={client.id}
                                className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-white/[0.015]"
                              >
                                <div className="min-w-0">
                                  <div className="text-sm font-semibold text-white truncate">
                                    {client.name}
                                  </div>
                                  <div className="text-xs text-[#8E897E] truncate">
                                    {client.packageName} · {client.source}
                                  </div>
                                </div>
                                <span className="text-xs font-medium text-[#F6DC88] whitespace-nowrap">
                                  {client.status}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </section>
                    </div>
                  </div>
                )}

                {/* ==================== TAB 2: 10 AI WORKERS ==================== */}
                {activeTab === 'ai-workers' && (
                  <div className="space-y-6">
                    {/* Autonomous Operations Control Bar */}
                    <section className="border border-[#D4AF37]/40 rounded-xl bg-gradient-to-r from-[#12100A] via-[#090A0E] to-[#090A0E] p-5 space-y-3">
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <Zap className="w-4 h-4 text-[#E5C158]" />
                            <h4 className="font-display text-sm sm:text-base font-bold text-white">
                              Autonomous AI Operations
                            </h4>
                            <span
                              className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
                                autopilotStatus?.enabled !== false
                                  ? 'text-emerald-300 border-emerald-500/40 bg-emerald-500/10'
                                  : 'text-[#9C9488] border-[#2B2418] bg-[#101116]'
                              }`}
                            >
                              {autopilotStatus?.runningShift
                                ? 'Shift Running Now...'
                                : autopilotStatus?.enabled !== false
                                ? 'Autonomous 24/7 Active'
                                : 'Autopilot Paused'}
                            </span>
                          </div>
                          <p className="text-xs text-[#A8A29E] max-w-3xl leading-relaxed">
                            Even when you are not logged in, your {AI_WORKERS.length} AI workers automatically draft
                            replies, KSh proposals, kickoff blueprints, M-Pesa verification checklists,
                            QA audits, and batched 12-hour shift deliverables whenever clients interact.
                          </p>
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#8E897E]">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3 h-3 text-[#D4AF37]" />
                              Last shift: {formatTimestampShort(autopilotStatus?.lastShiftAt ?? null)}
                            </span>
                            {autopilotStatus?.enabled !== false && autopilotStatus?.nextShiftAt && (
                              <span>
                                Next scheduled shift: {formatTimestampShort(autopilotStatus.nextShiftAt)}
                              </span>
                            )}
                            <span>
                              Deliverables logged: {(autopilotStatus?.logs ?? []).length}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                          <button
                            type="button"
                            disabled={autopilotBusy || !autopilotStatus}
                            onClick={handleToggleAutopilot}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#D6D1C7] bg-[#0D0E13] border border-[#2B2418] hover:border-[#D4AF37]/50 rounded-lg cursor-pointer disabled:opacity-50"
                          >
                            {autopilotStatus?.enabled !== false ? (
                              <>
                                <Pause className="w-3.5 h-3.5 text-amber-300" />
                                <span>Pause Autopilot</span>
                              </>
                            ) : (
                              <>
                                <Play className="w-3.5 h-3.5 text-emerald-400" />
                                <span>Enable Autopilot</span>
                              </>
                            )}
                          </button>

                          {(failedLogsCount > 0 || failedOrPendingCount > 0) && (autopilotStatus?.logs ?? []).length > 0 && (
                            <button
                              type="button"
                              disabled={autopilotBusy || Boolean(autopilotStatus?.runningShift)}
                              onClick={() => void handleRunAutonomousShift(undefined, true)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-amber-200 bg-amber-500/10 border border-amber-500/40 hover:border-amber-400 disabled:opacity-50 rounded-lg cursor-pointer whitespace-nowrap"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                              <span>Retry Failed ({failedOrPendingCount})</span>
                            </button>
                          )}

                          <button
                            type="button"
                            disabled={autopilotBusy || Boolean(autopilotStatus?.runningShift)}
                            onClick={() => void handleRunAutonomousShift()}
                            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-[#070709] bg-gradient-to-r from-[#F6DC88] via-[#E0B94B] to-[#B98924] hover:brightness-110 disabled:opacity-60 rounded-lg cursor-pointer whitespace-nowrap"
                          >
                            <RefreshCw
                              className={`w-3.5 h-3.5 ${
                                autopilotStatus?.runningShift ? 'animate-spin' : ''
                              }`}
                            />
                            <span>
                              {autopilotStatus?.runningShift
                                ? `Running AI Workforce...`
                                : `Run All ${AI_WORKERS.length} AI Workers Now`}
                            </span>
                          </button>
                        </div>
                      </div>

                      {autopilotStatus && !autopilotStatus.geminiConfigured && (
                        <div className="px-3.5 py-2.5 rounded-lg bg-amber-500/10 border border-amber-500/35 text-xs text-amber-200">
                          <strong>Action Needed:</strong>{' '}
                          <span className="font-mono">GEMINI_API_KEY</span> is not active on the
                          server yet. Open <strong>Settings → Secrets</strong>, confirm your Gemini
                          API key, and click <strong>Apply changes</strong> so all {AI_WORKERS.length} AI workers run
                          automatically.
                        </div>
                      )}

                      {autopilotStatus?.quotaCooldownUntil && (
                        <div className="px-3.5 py-2.5 rounded-lg bg-amber-500/10 border border-amber-500/35 text-xs text-amber-200">
                          <strong>Daily Free-Tier Limit Reached:</strong> Scheduled AI shifts are
                          resting until {formatTimestampShort(autopilotStatus.quotaCooldownUntil)} so
                          no requests are wasted. Multi-worker shifts now batch all {AI_WORKERS.length}{' '}
                          directors into 2 calls to conserve daily quota.
                        </div>
                      )}

                      {autopilotMsg && (
                        <div className="text-xs text-[#F6DC88]">{autopilotMsg}</div>
                      )}
                    </section>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                      {/* Roster of AI Department Directors */}
                      <div className="lg:col-span-5 border border-[#282114] rounded-xl bg-[#090A0E] overflow-hidden">
                        <div className="px-5 py-4 border-b border-[#1E1911] flex items-center justify-between">
                          <div>
                            <h4 className="font-display text-sm font-bold text-[#F5F2EB]">
                              AI Department Directors
                            </h4>
                            <p className="text-[11px] text-[#8E897E]">
                              Standing autonomous roles &amp; manual directives
                            </p>
                          </div>
                          <span className="text-xs font-mono text-[#E5C158] tabular-nums">
                            {AI_WORKERS.length} Active
                          </span>
                        </div>

                        <div className="divide-y divide-[#16130D] max-h-[540px] overflow-y-auto">
                          {AI_WORKERS.map((worker, idx) => {
                            const selected = worker.id === selectedAiWorker.id;
                            const workerLog = latestLogByWorker.get(worker.id);
                            return (
                              <button
                                key={worker.id}
                                type="button"
                                onClick={() => {
                                  setSelectedAiWorkerId(worker.id);
                                  setAiError('');
                                }}
                                className={`w-full text-left px-5 py-3.5 transition-colors cursor-pointer flex items-start gap-3.5 ${
                                  selected
                                    ? 'bg-[#17130B] shadow-[inset_0_0_0_1px_rgba(229,193,88,0.4)]'
                                    : 'hover:bg-white/[0.02]'
                                }`}
                              >
                                <span
                                  className={`font-mono text-xs tabular-nums mt-0.5 shrink-0 ${
                                    selected ? 'text-[#F6DC88] font-bold' : 'text-[#8E897E]'
                                  }`}
                                >
                                  {String(idx + 1).padStart(2, '0')}
                                </span>
                                <div className="min-w-0 flex-1 space-y-0.5">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-bold text-white truncate">
                                      {worker.name}
                                    </span>
                                    {workerLog && (
                                      <span
                                        className={`text-[10px] font-medium px-1.5 py-0.5 rounded shrink-0 ${
                                          workerLog.status === 'Completed'
                                            ? 'text-emerald-300 bg-emerald-500/10'
                                            : 'text-red-300 bg-red-500/10'
                                        }`}
                                      >
                                        {workerLog.status === 'Completed' ? 'Ready' : workerLog.status}
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[11px] text-[#9C9488] truncate">
                                    {worker.role}
                                  </div>
                                  <div className="text-[10px] text-[#E5C158]/90 truncate">
                                    Auto: {worker.autonomousTrigger}
                                  </div>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Execution Terminal for Selected AI Worker */}
                      <div className="lg:col-span-7 border border-[#282114] rounded-xl bg-[#090A0E] p-6 flex flex-col justify-between gap-4">
                        <div className="space-y-5">
                          <div className="pb-4 border-b border-[#1E1911] space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <Bot className="w-4 h-4 text-[#E5C158]" />
                                <h4 className="font-display text-base font-bold text-white">
                                  {selectedAiWorker.name}
                                </h4>
                              </div>
                              <button
                                type="button"
                                disabled={autopilotBusy || Boolean(autopilotStatus?.runningShift)}
                                onClick={() => void handleRunAutonomousShift(selectedAiWorker.id)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold text-[#F6DC88] bg-[#14110B] border border-[#D4AF37]/40 hover:border-[#D4AF37] rounded-md cursor-pointer disabled:opacity-50"
                              >
                                <Zap className="w-3 h-3" />
                                <span>Run Standing Duty</span>
                              </button>
                            </div>
                            <p className="text-xs text-[#9C9488]">
                              {selectedAiWorker.role} · {selectedAiWorker.specialty}
                            </p>
                            <div className="px-3 py-2 rounded-lg bg-[#050507] border border-[#211B11] text-[11px] text-[#D6D1C7]">
                              <span className="text-[#E5C158] font-semibold">
                                Standing Autonomous Duty ({selectedAiWorker.autonomousTrigger}):{' '}
                              </span>
                              {selectedAiWorker.autonomousDuty}
                            </div>
                          </div>

                          {/* One-Click Directives */}
                          <div className="space-y-2">
                            <div className="text-[11px] font-medium text-[#A8A29E]">
                              Standard Directives
                            </div>
                            <div className="flex flex-wrap gap-2">
                              {selectedAiWorker.quickPrompts.map((qp) => (
                                <button
                                  key={qp}
                                  type="button"
                                  onClick={() => setAiTaskPrompt(qp)}
                                  className="text-left px-3 py-1.5 text-[11px] text-[#D6D1C7] bg-[#050507] border border-[#241E14] hover:border-[#D4AF37]/60 hover:text-white rounded-md transition-colors cursor-pointer"
                                >
                                  {qp}
                                </button>
                              ))}
                            </div>
                          </div>

                          <form onSubmit={handleRunAiWorker} className="space-y-3.5">
                            {(projects.length > 0 || clients.length > 0) && (
                              <div>
                                <label
                                  htmlFor="ai-context-select"
                                  className="block text-[11px] text-[#A8A29E] mb-1.5"
                                >
                                  Attach Live Project or Client Context (Optional)
                                </label>
                                <select
                                  id="ai-context-select"
                                  value={aiContextRef}
                                  onChange={(e) => setAiContextRef(e.target.value)}
                                  className="w-full px-3 py-2 text-xs bg-[#050507] border border-[#2B2418] rounded-md text-white focus:outline-none focus:border-[#D4AF37]"
                                >
                                  <option value="NONE">General NOVIRA Corporate Task</option>
                                  {projects.map((p) => (
                                    <option key={p.id} value={`PRJ:${p.id}`}>
                                      Project {p.id} — {p.client} ({p.title})
                                    </option>
                                  ))}
                                  {clients.map((c) => (
                                    <option key={c.id} value={`CL:${c.id}`}>
                                      Client {c.id} — {c.name} ({c.packageName})
                                    </option>
                                  ))}
                                </select>
                              </div>
                            )}

                            <div>
                              <label
                                htmlFor="ai-worker-prompt"
                                className="block text-[11px] text-[#A8A29E] mb-1.5"
                              >
                                Executive Directive for {selectedAiWorker.name}
                              </label>
                              <textarea
                                id="ai-worker-prompt"
                                rows={3}
                                value={aiTaskPrompt}
                                onChange={(e) => setAiTaskPrompt(e.target.value)}
                                placeholder={`Instruct ${selectedAiWorker.name} to prepare a deliverable, proposal, audit, or client reply...`}
                                className="w-full px-3.5 py-2.5 text-xs bg-[#050507] border border-[#2B2418] rounded-lg text-white placeholder:text-[#635D53] focus:outline-none focus:border-[#D4AF37]"
                              />
                            </div>

                            {aiError && (
                              <p className="flex items-start gap-1.5 text-xs text-red-400">
                                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                                <span>{aiError}</span>
                              </p>
                            )}

                            <div className="flex justify-end">
                              <button
                                type="submit"
                                disabled={aiRunning}
                                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold text-[#070709] bg-gradient-to-r from-[#F6DC88] via-[#E0B94B] to-[#B98924] hover:brightness-110 disabled:opacity-60 rounded-lg cursor-pointer"
                              >
                                <Send className="w-3.5 h-3.5" />
                                <span>
                                  {aiRunning ? 'Executing Task...' : `Run ${selectedAiWorker.name}`}
                                </span>
                              </button>
                            </div>
                          </form>

                          {aiOutput && (
                            <div className="border border-[#2B2418] rounded-lg bg-[#050507] p-4 space-y-3">
                              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#1A160E]">
                                <span className="text-xs font-semibold text-[#F6DC88]">
                                  Deliverable · {selectedAiWorker.name}
                                </span>
                                <div className="flex items-center gap-2">
                                  {aiContextRef.startsWith('PRJ:') && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const pid = aiContextRef.slice(4);
                                        onAddTeamReply(pid, selectedAiWorker.name, aiOutput);
                                      }}
                                      className="px-2.5 py-1 text-[11px] font-semibold text-[#E5C158] bg-[#15120B] border border-[#D4AF37]/35 rounded cursor-pointer"
                                    >
                                      Post to Project Thread
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={handleCopyAiOutput}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#D6D1C7] bg-[#101218] border border-[#2B2418] hover:border-[#D4AF37]/50 rounded cursor-pointer"
                                  >
                                    {aiCopied ? (
                                      <>
                                        <Check className="w-3 h-3 text-emerald-400" />
                                        <span>Copied</span>
                                      </>
                                    ) : (
                                      <>
                                        <Copy className="w-3 h-3" />
                                        <span>Copy</span>
                                      </>
                                    )}
                                  </button>
                                </div>
                              </div>
                              <div className="text-xs text-[#E6E2D8] whitespace-pre-wrap leading-relaxed max-h-64 overflow-y-auto">
                                {aiOutput}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Autonomous AI Deliverables & Activity Feed */}
                    <section className="border border-[#282114] rounded-xl bg-[#090A0E] overflow-hidden">
                      <div className="px-5 py-4 border-b border-[#1E1911] flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <h4 className="font-display text-sm font-bold text-[#F5F2EB]">
                            Autonomous Work Feed &amp; Completed Deliverables
                          </h4>
                          <p className="text-[11px] text-[#8E897E]">
                            Outputs prepared automatically by your {AI_WORKERS.length} AI workers when you are away or
                            during shifts
                          </p>
                        </div>
                        {(autopilotStatus?.logs ?? []).length > 0 && (
                          <button
                            type="button"
                            onClick={() => void handleClearAutopilotLogs()}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-medium text-[#9C9488] hover:text-red-300 bg-[#0D0E13] border border-[#231E14] rounded-lg cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Clear History</span>
                          </button>
                        )}
                      </div>

                      {(autopilotStatus?.logs ?? []).length === 0 ? (
                        <div className="p-8 text-center space-y-2.5">
                          <Bot className="w-7 h-7 text-[#D4AF37]/70 mx-auto" />
                          <div className="text-sm font-semibold text-white">
                            Autonomous AI Workforce Standing By
                          </div>
                          <p className="text-xs text-[#8E897E] max-w-md mx-auto leading-relaxed">
                            Your AI workers will automatically log deliverables here whenever a new
                            client submits an inquiry, sends an M-Pesa payment, enters project
                            review, or you click <strong>Run All {AI_WORKERS.length} AI Workers Now</strong>.
                          </p>
                        </div>
                      ) : (
                        <div className="divide-y divide-[#18150E] max-h-[520px] overflow-y-auto">
                          {(autopilotStatus?.logs ?? []).map((entry) => {
                            const selectedTargetId =
                              postProjectMap[entry.id] ?? projects[0]?.id ?? '';
                            return (
                              <div key={entry.id} className="p-5 space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                                    <span className="text-xs font-bold text-[#F6DC88]">
                                      {entry.workerName}
                                    </span>
                                    <span className="text-[11px] px-2 py-0.5 rounded border border-[#D4AF37]/35 bg-[#15120B] text-[#E5C158]">
                                      {entry.triggerType}
                                    </span>
                                    <span
                                      className={`text-[11px] px-2 py-0.5 rounded border ${
                                        entry.status === 'Completed'
                                          ? 'text-emerald-300 border-emerald-500/35 bg-emerald-500/10'
                                          : entry.status === 'Needs API Key'
                                          ? 'text-amber-300 border-amber-500/35 bg-amber-500/10'
                                          : 'text-red-300 border-red-500/35 bg-red-500/10'
                                      }`}
                                    >
                                      {entry.status}
                                    </span>
                                    <span className="text-[11px] text-[#8E897E] truncate">
                                      · {entry.subject}
                                    </span>
                                  </div>
                                  <span className="text-[11px] font-mono text-[#78716C] shrink-0">
                                    {formatTimestampShort(entry.createdAt)}
                                  </span>
                                </div>

                                <div className="p-3.5 rounded-lg bg-[#050507] border border-[#1E1911] text-xs text-[#E6E2D8] whitespace-pre-wrap leading-relaxed max-h-56 overflow-y-auto">
                                  {entry.output}
                                </div>

                                {entry.status !== 'Completed' && (
                                  <div className="flex justify-end">
                                    <button
                                      type="button"
                                      disabled={autopilotBusy || Boolean(autopilotStatus?.runningShift)}
                                      onClick={() => void handleRunAutonomousShift(entry.workerId)}
                                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold text-amber-200 bg-amber-500/10 border border-amber-500/40 hover:border-amber-400 disabled:opacity-50 rounded cursor-pointer"
                                    >
                                      <RefreshCw className="w-3 h-3" />
                                      <span>Retry {entry.workerName}</span>
                                    </button>
                                  </div>
                                )}

                                {entry.status === 'Completed' && (
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    {projects.length > 0 ? (
                                      <div className="flex flex-wrap items-center gap-2">
                                        <select
                                          aria-label={`Select project for ${entry.workerName} deliverable`}
                                          value={selectedTargetId}
                                          onChange={(e) =>
                                            setPostProjectMap((prev) => ({
                                              ...prev,
                                              [entry.id]: e.target.value,
                                            }))
                                          }
                                          className="px-2.5 py-1 text-[11px] bg-[#050507] border border-[#2B2418] rounded text-[#D6D1C7]"
                                        >
                                          {projects.map((p) => (
                                            <option key={p.id} value={p.id}>
                                              {p.id} — {p.client}
                                            </option>
                                          ))}
                                        </select>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            if (!selectedTargetId) return;
                                            onAddTeamReply(
                                              selectedTargetId,
                                              entry.workerName,
                                              entry.output
                                            );
                                            setPostedLogId(entry.id);
                                            setTimeout(() => setPostedLogId(null), 2000);
                                          }}
                                          className="px-2.5 py-1 text-[11px] font-semibold text-[#E5C158] bg-[#15120B] border border-[#D4AF37]/35 hover:border-[#D4AF37] rounded cursor-pointer"
                                        >
                                          {postedLogId === entry.id
                                            ? 'Posted to Project'
                                            : 'Post to Project Thread'}
                                        </button>
                                      </div>
                                    ) : (
                                      <span />
                                    )}

                                    <button
                                      type="button"
                                      onClick={() => void handleCopyLogOutput(entry.id, entry.output)}
                                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#D6D1C7] bg-[#101218] border border-[#2B2418] hover:border-[#D4AF37]/50 rounded cursor-pointer"
                                    >
                                      {copiedLogId === entry.id ? (
                                        <>
                                          <Check className="w-3 h-3 text-emerald-400" />
                                          <span>Copied</span>
                                        </>
                                      ) : (
                                        <>
                                          <Copy className="w-3 h-3" />
                                          <span>Copy Deliverable</span>
                                        </>
                                      )}
                                    </button>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </section>
                  </div>
                )}

                {/* ==================== TAB 3: OPERATIONS & PROJECTS ==================== */}
                {activeTab === 'workers' && (
                  <div className="space-y-4">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                      <div className="relative flex-1 max-w-sm">
                        <Search className="w-4 h-4 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={projectSearch}
                          onChange={(e) => setProjectSearch(e.target.value)}
                          placeholder="Search project ID, client, or email..."
                          className="w-full pl-9 pr-3 py-2 text-xs bg-[#090A0E] border border-[#282114] rounded-lg text-white placeholder:text-[#635D53] focus:outline-none focus:border-[#D4AF37]"
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-1 p-1 bg-[#090A0E] border border-[#282114] rounded-lg">
                        {(['ALL', 'In Progress', 'In Review', 'Completed'] as const).map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => setProjectFilter(st)}
                            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                              projectFilter === st
                                ? 'bg-[#17130B] text-[#F6DC88] border border-[#D4AF37]/35'
                                : 'text-[#8E897E] hover:text-white border border-transparent'
                            }`}
                          >
                            {st === 'ALL' ? 'All Projects' : st}
                          </button>
                        ))}
                      </div>
                    </div>

                    {showNewTaskForm && (
                      <form
                        onSubmit={handleCreateProject}
                        className="p-5 rounded-xl bg-[#090A0E] border border-[#D4AF37]/40 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-end"
                      >
                        <div>
                          <label className="block text-[11px] text-[#D6D1C7] mb-1">
                            Project Title
                          </label>
                          <input
                            type="text"
                            required
                            value={taskTitle}
                            onChange={(e) => setTaskTitle(e.target.value)}
                            placeholder="Corporate Website Build"
                            className="w-full px-3 py-2 text-xs bg-[#050507] border border-[#2B2418] rounded-md text-white focus:outline-none focus:border-[#D4AF37]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-[#D6D1C7] mb-1">Client Name</label>
                          <input
                            type="text"
                            required
                            value={taskClient}
                            onChange={(e) => setTaskClient(e.target.value)}
                            placeholder="Client or Business Name"
                            className="w-full px-3 py-2 text-xs bg-[#050507] border border-[#2B2418] rounded-md text-white focus:outline-none focus:border-[#D4AF37]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-[#D6D1C7] mb-1">
                            Client Email (Portal Access)
                          </label>
                          <input
                            type="email"
                            value={taskClientEmail}
                            onChange={(e) => setTaskClientEmail(e.target.value)}
                            placeholder="client@company.co.ke"
                            className="w-full px-3 py-2 text-xs bg-[#050507] border border-[#2B2418] rounded-md text-white focus:outline-none focus:border-[#D4AF37]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-[#D6D1C7] mb-1">
                            Lead Operator
                          </label>
                          <select
                            value={taskAssignee}
                            onChange={(e) => setTaskAssignee(e.target.value)}
                            className="w-full px-3 py-2 text-xs bg-[#050507] border border-[#2B2418] rounded-md text-white focus:outline-none focus:border-[#D4AF37]"
                          >
                            {workers.map((w) => (
                              <option key={w.id} value={w.name}>
                                {w.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] text-[#D6D1C7] mb-1">
                            Discipline &amp; Fee (KSh)
                          </label>
                          <div className="flex gap-2">
                            <select
                              value={taskDiscipline}
                              onChange={(e) => setTaskDiscipline(e.target.value)}
                              className="w-full px-2.5 py-2 text-xs bg-[#050507] border border-[#2B2418] rounded-md text-white"
                            >
                              <option>Website Design</option>
                              <option>Branding</option>
                              <option>Graphic Design</option>
                              <option>Creative Media</option>
                              <option>Digital Marketing</option>
                            </select>
                            <input
                              type="number"
                              value={taskValue}
                              onChange={(e) => setTaskValue(e.target.value)}
                              className="w-24 px-2.5 py-2 text-xs font-mono bg-[#050507] border border-[#2B2418] rounded-md text-white tabular-nums"
                            />
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label
                              htmlFor="task-start-date"
                              className="block text-[11px] text-[#D6D1C7] mb-1"
                            >
                              Start Date
                            </label>
                            <input
                              id="task-start-date"
                              type="date"
                              required
                              value={taskStartDate}
                              onChange={(e) => setTaskStartDate(e.target.value)}
                              className="w-full px-2.5 py-2 text-xs bg-[#050507] border border-[#2B2418] rounded-md text-white focus:outline-none focus:border-[#D4AF37] [color-scheme:dark]"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor="task-end-date"
                              className="block text-[11px] text-[#D6D1C7] mb-1"
                            >
                              End Date
                            </label>
                            <input
                              id="task-end-date"
                              type="date"
                              required
                              min={taskStartDate}
                              value={taskEndDate}
                              onChange={(e) => setTaskEndDate(e.target.value)}
                              className="w-full px-2.5 py-2 text-xs bg-[#050507] border border-[#2B2418] rounded-md text-white focus:outline-none focus:border-[#D4AF37] [color-scheme:dark]"
                            />
                          </div>
                        </div>
                        <div className="sm:col-span-2 lg:col-span-3 flex flex-wrap items-center justify-between gap-3 pt-1">
                          {taskFormError ? (
                            <p className="text-xs text-red-400">{taskFormError}</p>
                          ) : (
                            <span className="text-[11px] text-[#8E897E]">
                              Client sees only their own project in the Client Portal via email or
                              Project ID.
                            </span>
                          )}
                          <button
                            type="submit"
                            className="py-2 px-5 text-xs font-bold text-[#070709] bg-gradient-to-r from-[#F6DC88] via-[#E0B94B] to-[#B98924] hover:brightness-110 rounded-lg cursor-pointer"
                          >
                            Create Project
                          </button>
                        </div>
                      </form>
                    )}

                    {filteredProjects.length === 0 ? (
                      <div className="p-12 rounded-xl bg-[#090A0E] border border-[#282114] text-center space-y-3">
                        <FolderKanban className="w-7 h-7 text-[#E5C158]/75 mx-auto" />
                        <div className="text-sm font-semibold text-white">
                          {projects.length === 0
                            ? 'No active operations logged'
                            : 'No projects match your filter'}
                        </div>
                        <p className="text-xs text-[#8E897E] max-w-md mx-auto leading-relaxed">
                          {projects.length === 0
                            ? 'Create a real client project now, or wait for incoming applications from your website.'
                            : 'Clear your search query or select All Projects.'}
                        </p>
                        {projects.length === 0 && (
                          <button
                            type="button"
                            onClick={() => setShowNewTaskForm(true)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-[#070709] bg-[#E5C158] rounded-lg cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Assign First Project</span>
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="border border-[#282114] rounded-xl bg-[#090A0E] divide-y divide-[#18150E]">
                        {filteredProjects.map((project) => {
                          const latestUpdate = project.updates[project.updates.length - 1];
                          return (
                            <div key={project.id} className="p-5 space-y-3">
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                <div className="space-y-1.5 min-w-0">
                                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#8E897E]">
                                    <span className="font-mono text-[#E5C158] tabular-nums">
                                      {project.id}
                                    </span>
                                    <span aria-hidden="true">·</span>
                                    <span className="font-semibold text-white">
                                      {project.client}
                                    </span>
                                    {project.clientEmail && (
                                      <>
                                        <span aria-hidden="true">·</span>
                                        <span>{project.clientEmail}</span>
                                      </>
                                    )}
                                    <span aria-hidden="true">·</span>
                                    <span>{project.discipline}</span>
                                  </div>
                                  <div className="text-sm font-bold text-[#F5F2EB]">
                                    {project.title}
                                  </div>
                                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#A8A29E]">
                                    <span>
                                      Lead:{' '}
                                      <span className="text-[#E6E2D8]">{project.assignee}</span>
                                    </span>
                                    <span aria-hidden="true">·</span>
                                    <span className="inline-flex items-center gap-1.5 text-[#D6D1C7]">
                                      <Calendar className="w-3.5 h-3.5 text-[#E5C158]" />
                                      <span>Start: {formatProjectDate(project.startDate)}</span>
                                      <span className="text-[#6D675E]">→</span>
                                      <span>End: {formatProjectDate(project.endDate)}</span>
                                    </span>
                                    <span aria-hidden="true">·</span>
                                    <span className="font-mono text-[#F6DC88] font-semibold tabular-nums">
                                      {project.progress}%
                                    </span>
                                  </div>
                                </div>

                                <div className="flex items-center gap-3 shrink-0">
                                  <span className="text-xs font-mono font-bold text-[#F6DC88] tabular-nums">
                                    KSh {project.valueKsh.toLocaleString()}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => onCycleProjectStatus(project.id)}
                                    className={`px-3 py-1.5 text-xs font-semibold rounded-md border cursor-pointer transition-colors ${getStatusTextClasses(
                                      project.status
                                    )}`}
                                  >
                                    {project.status}
                                  </button>
                                </div>
                              </div>

                              <div className="h-1.5 w-full rounded-full bg-[#15171E] overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-gradient-to-r from-[#F6DC88] to-[#B98924]"
                                  style={{ width: `${project.progress}%` }}
                                />
                              </div>

                              {latestUpdate && (
                                <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                                  <div className="text-xs text-[#B8B3A8]">
                                    <span className="font-semibold text-[#E5C158]">
                                      {latestUpdate.author} ({latestUpdate.role}):
                                    </span>{' '}
                                    {latestUpdate.message}{' '}
                                    <span className="text-[11px] text-[#78716C]">
                                      · {latestUpdate.time}
                                    </span>
                                  </div>
                                  <form
                                    onSubmit={(e) => {
                                      e.preventDefault();
                                      const msg = (replyDrafts[project.id] ?? '').trim();
                                      if (!msg) return;
                                      onAddTeamReply(project.id, project.assignee, msg);
                                      setReplyDrafts((prev) => ({ ...prev, [project.id]: '' }));
                                    }}
                                    className="flex gap-1.5 shrink-0"
                                  >
                                    <input
                                      type="text"
                                      value={replyDrafts[project.id] ?? ''}
                                      onChange={(e) =>
                                        setReplyDrafts((prev) => ({
                                          ...prev,
                                          [project.id]: e.target.value,
                                        }))
                                      }
                                      placeholder="Post update to client..."
                                      className="w-44 px-2.5 py-1.5 text-xs bg-[#050507] border border-[#2B2418] rounded-md text-white placeholder:text-[#635D53] focus:outline-none focus:border-[#D4AF37]"
                                    />
                                    <button
                                      type="submit"
                                      className="px-3 py-1.5 text-xs font-bold text-[#070709] bg-[#E5C158] rounded-md cursor-pointer"
                                    >
                                      Reply
                                    </button>
                                  </form>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* ==================== TAB 4: CLIENT REGISTRY ==================== */}
                {activeTab === 'clients' && (
                  <div className="space-y-4">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                      <div className="relative flex-1 max-w-sm">
                        <Search className="w-4 h-4 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={clientSearch}
                          onChange={(e) => setClientSearch(e.target.value)}
                          placeholder="Search client name, email, or package..."
                          className="w-full pl-9 pr-3 py-2 text-xs bg-[#090A0E] border border-[#282114] rounded-lg text-white placeholder:text-[#635D53] focus:outline-none focus:border-[#D4AF37]"
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-1 p-1 bg-[#090A0E] border border-[#282114] rounded-lg">
                        {(['ALL', 'New Inquiry', 'Onboarding', 'Active Client'] as const).map(
                          (st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() => setClientFilter(st)}
                              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                                clientFilter === st
                                  ? 'bg-[#17130B] text-[#F6DC88] border border-[#D4AF37]/35'
                                  : 'text-[#8E897E] hover:text-white border border-transparent'
                              }`}
                            >
                              {st === 'ALL' ? 'All Records' : st}
                            </button>
                          )
                        )}
                      </div>
                    </div>

                    {filteredClients.length === 0 ? (
                      <div className="p-12 rounded-xl bg-[#090A0E] border border-[#282114] text-center space-y-2.5">
                        <Users className="w-7 h-7 text-[#E5C158]/75 mx-auto" />
                        <div className="text-sm font-semibold text-white">
                          {clients.length === 0
                            ? 'No client inquiries recorded yet'
                            : 'No clients match your search'}
                        </div>
                        <p className="text-xs text-[#8E897E] max-w-md mx-auto leading-relaxed">
                          Real client inquiries from your website appear here automatically.
                        </p>
                      </div>
                    ) : (
                      <div className="border border-[#282114] rounded-xl bg-[#090A0E] divide-y divide-[#18150E]">
                        {filteredClients.map((client) => (
                          <div
                            key={client.id}
                            className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                          >
                            <div className="space-y-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-2 text-xs text-[#8E897E]">
                                <span className="font-mono text-[#E5C158]">{client.id}</span>
                                <span aria-hidden="true">·</span>
                                <span>{client.email}</span>
                                {client.phone && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="font-mono text-[#D6D1C7]">{client.phone}</span>
                                  </>
                                )}
                                {client.trackingCode && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="font-mono text-[#F6DC88]">
                                      {client.trackingCode}
                                    </span>
                                  </>
                                )}
                                <span aria-hidden="true">·</span>
                                <span>{client.source}</span>
                              </div>
                              <div className="text-sm font-bold text-white">
                                {client.name}{' '}
                                <span className="font-normal text-[#F6DC88]">
                                  ({client.packageName})
                                </span>
                              </div>
                              <p className="text-xs text-[#B8B3A8]">{client.message}</p>
                            </div>

                            <div className="flex items-center gap-3 shrink-0">
                              <span className="text-xs font-semibold text-[#E6E2D8]">
                                {client.status}
                              </span>
                              {client.status !== 'Active Client' && (
                                <button
                                  type="button"
                                  onClick={() => onApproveLead(client.id)}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-[#070709] bg-[#E5C158] hover:brightness-110 rounded-md cursor-pointer"
                                >
                                  <Briefcase className="w-3.5 h-3.5" />
                                  <span>Activate Client</span>
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* ==================== TAB 5: TREASURY & M-PESA ==================== */}
                {activeTab === 'invoices' && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h4 className="font-display text-sm font-bold text-[#F5F2EB]">
                          M-Pesa Verification Ledger
                        </h4>
                        <p className="text-xs text-[#8E897E]">
                          Verify Safaricom M-Pesa SMS received on{' '}
                          <span className="font-mono text-[#E5C158]">0118 389 239</span> before
                          marking any Pending submission as Paid.
                        </p>
                      </div>
                      {(projects.length > 0 || clients.length > 0 || invoices.length > 0) && (
                        <button
                          type="button"
                          onClick={onClearDemoData}
                          className="px-3 py-1.5 text-xs font-medium text-[#D6D1C7] bg-[#090A0E] border border-[#2B2418] hover:border-red-400/50 hover:text-red-300 rounded-lg cursor-pointer"
                        >
                          Clear Records
                        </button>
                      )}
                    </div>

                    {invoices.length === 0 ? (
                      <div className="p-12 rounded-xl bg-[#090A0E] border border-[#282114] text-center space-y-2">
                        <Receipt className="w-7 h-7 text-[#E5C158]/75 mx-auto" />
                        <div className="text-sm font-semibold text-white">
                          No M-Pesa submissions recorded yet
                        </div>
                        <p className="text-xs text-[#8E897E] max-w-md mx-auto">
                          New client M-Pesa confirmation codes will log here as Pending for your
                          verification.
                        </p>
                      </div>
                    ) : (
                      <div className="border border-[#282114] rounded-xl bg-[#090A0E] overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="border-b border-[#1E1911] text-[11px] font-semibold text-[#8E897E]">
                              <th className="py-3 px-4">Reference</th>
                              <th className="py-3 px-4">Client &amp; Description</th>
                              <th className="py-3 px-4">Status Note</th>
                              <th className="py-3 px-4 text-right">Amount</th>
                              <th className="py-3 px-4 text-right">Verification</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#18150E] text-xs">
                            {invoices.map((inv) => (
                              <tr key={inv.id} className="hover:bg-white/[0.015]">
                                <td className="py-3.5 px-4 font-mono text-[#E5C158] whitespace-nowrap">
                                  #{inv.id}
                                </td>
                                <td className="py-3.5 px-4">
                                  <div className="font-semibold text-white">{inv.client}</div>
                                  <div className="text-[#8E897E]">{inv.description}</div>
                                </td>
                                <td className="py-3.5 px-4 text-[#A8A29E] whitespace-nowrap">
                                  {inv.method} · {inv.date}
                                </td>
                                <td className="py-3.5 px-4 text-right font-mono font-bold text-white tabular-nums whitespace-nowrap">
                                  KSh {inv.amountKsh.toLocaleString()}
                                </td>
                                <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                  <button
                                    type="button"
                                    onClick={() => onToggleInvoiceStatus(inv.id)}
                                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border cursor-pointer ${
                                      inv.status === 'Paid'
                                        ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/35'
                                        : 'text-amber-300 bg-amber-500/10 border-amber-500/35'
                                    }`}
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    <span>{inv.status}</span>
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {/* ==================== TAB 6: LIVE PORTFOLIO CASES ==================== */}
                {activeTab === 'portfolio' && (
                  <div className="space-y-6">
                    <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-[#090A0E] border border-[#282114]">
                      <div>
                        <h4 className="font-display text-sm font-bold text-[#F5F2EB]">
                          Sample Showcase Visibility
                        </h4>
                        <p className="text-xs text-[#8E897E]">
                          Hide the 4 starter sample case studies once you publish your own live client launches.
                        </p>
                      </div>
                      {onToggleHideSamplePortfolio && (
                        <button
                          type="button"
                          onClick={onToggleHideSamplePortfolio}
                          className={`px-3.5 py-2 text-xs font-bold rounded-lg border cursor-pointer transition-colors ${
                            hideSamplePortfolio
                              ? 'text-emerald-300 bg-emerald-500/10 border-emerald-500/35'
                              : 'text-[#F6DC88] bg-[#14110A] border-[#D4AF37]/45'
                          }`}
                        >
                          {hideSamplePortfolio
                            ? 'Sample Cases Hidden (Real Only)'
                            : 'Showing Sample + Real Cases'}
                        </button>
                      )}
                    </div>

                    {onAddPortfolioItem && (
                      <form
                        onSubmit={handlePublishCaseStudy}
                        className="p-5 rounded-xl bg-[#090A0E] border border-[#282114] space-y-4"
                      >
                        <div>
                          <h4 className="font-display text-sm font-bold text-[#F5F2EB]">
                            Publish Real Client Case Study
                          </h4>
                          <p className="text-xs text-[#8E897E]">
                            Added case studies sync immediately to Our Portfolio across all devices.
                          </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                          <div>
                            <label className="block text-[11px] text-[#D6D1C7] mb-1">
                              Client / Brand Name
                            </label>
                            <input
                              type="text"
                              value={caseClient}
                              onChange={(e) => setCaseClient(e.target.value)}
                              placeholder="Client Business Name"
                              className="w-full px-3 py-2 text-xs bg-[#050507] border border-[#2B2418] rounded-md text-white focus:outline-none focus:border-[#D4AF37]"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-[#D6D1C7] mb-1">
                              Sector
                            </label>
                            <input
                              type="text"
                              value={caseSector}
                              onChange={(e) => setCaseSector(e.target.value)}
                              placeholder="e.g. Retail & E-Commerce"
                              className="w-full px-3 py-2 text-xs bg-[#050507] border border-[#2B2418] rounded-md text-white focus:outline-none focus:border-[#D4AF37]"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-[#D6D1C7] mb-1">
                              Category
                            </label>
                            <select
                              value={caseCategory}
                              onChange={(e) =>
                                setCaseCategory(e.target.value as Exclude<WorkCategory, 'all'>)
                              }
                              className="w-full px-3 py-2 text-xs bg-[#050507] border border-[#2B2418] rounded-md text-white focus:outline-none focus:border-[#D4AF37]"
                            >
                              <option value="Website Design">Website Design</option>
                              <option value="Branding & Print">Branding &amp; Print</option>
                              <option value="Creative Media">Creative Media</option>
                              <option value="Digital Marketing">Digital Marketing</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-[11px] text-[#D6D1C7] mb-1">
                              Launch Year
                            </label>
                            <input
                              type="text"
                              value={caseYear}
                              onChange={(e) => setCaseYear(e.target.value)}
                              placeholder="2026"
                              className="w-full px-3 py-2 text-xs bg-[#050507] border border-[#2B2418] rounded-md text-white focus:outline-none focus:border-[#D4AF37]"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[11px] text-[#D6D1C7] mb-1">
                              Metric / Headline Outcome
                            </label>
                            <input
                              type="text"
                              value={caseMetric}
                              onChange={(e) => setCaseMetric(e.target.value)}
                              placeholder="+180% online bookings in 60 days"
                              className="w-full px-3 py-2 text-xs bg-[#050507] border border-[#2B2418] rounded-md text-white focus:outline-none focus:border-[#D4AF37]"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-[#D6D1C7] mb-1">
                              Project Title (Optional)
                            </label>
                            <input
                              type="text"
                              value={caseTitle}
                              onChange={(e) => setCaseTitle(e.target.value)}
                              placeholder="Custom Booking Website & Brand Identity"
                              className="w-full px-3 py-2 text-xs bg-[#050507] border border-[#2B2418] rounded-md text-white focus:outline-none focus:border-[#D4AF37]"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-[11px] text-[#D6D1C7] mb-1">
                            Summary
                          </label>
                          <textarea
                            rows={2}
                            value={caseSummary}
                            onChange={(e) => setCaseSummary(e.target.value)}
                            placeholder="Brief overview of what NOVIRA built and the impact for the client..."
                            className="w-full px-3 py-2 text-xs bg-[#050507] border border-[#2B2418] rounded-md text-white focus:outline-none focus:border-[#D4AF37]"
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className="block text-[11px] text-[#D6D1C7] mb-1">
                              Challenge (Optional)
                            </label>
                            <input
                              type="text"
                              value={caseChallenge}
                              onChange={(e) => setCaseChallenge(e.target.value)}
                              placeholder="Client starting challenge"
                              className="w-full px-3 py-2 text-xs bg-[#050507] border border-[#2B2418] rounded-md text-white focus:outline-none focus:border-[#D4AF37]"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-[#D6D1C7] mb-1">
                              Execution (Optional)
                            </label>
                            <input
                              type="text"
                              value={caseExecution}
                              onChange={(e) => setCaseExecution(e.target.value)}
                              placeholder="How NOVIRA delivered"
                              className="w-full px-3 py-2 text-xs bg-[#050507] border border-[#2B2418] rounded-md text-white focus:outline-none focus:border-[#D4AF37]"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] text-[#D6D1C7] mb-1">
                              Cover Image URL (Optional)
                            </label>
                            <input
                              type="url"
                              value={caseImageUrl}
                              onChange={(e) => setCaseImageUrl(e.target.value)}
                              placeholder="/images/work-aether.jpg"
                              className="w-full px-3 py-2 text-xs bg-[#050507] border border-[#2B2418] rounded-md text-white focus:outline-none focus:border-[#D4AF37]"
                            />
                          </div>
                        </div>

                        {caseFormError && (
                          <p className="text-xs text-red-400">{caseFormError}</p>
                        )}

                        <div className="flex justify-end">
                          <button
                            type="submit"
                            disabled={caseSaving}
                            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-[#070709] bg-gradient-to-r from-[#F6DC88] via-[#E0B94B] to-[#B98924] hover:brightness-110 disabled:opacity-60 rounded-lg cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>{caseSaving ? 'Publishing...' : 'Publish Case Study'}</span>
                          </button>
                        </div>
                      </form>
                    )}

                    <div className="border border-[#282114] rounded-xl bg-[#090A0E] divide-y divide-[#18150E]">
                      {portfolioItems.length === 0 ? (
                        <div className="p-8 text-center text-xs text-[#8E897E]">
                          No custom cloud case studies published yet.
                        </div>
                      ) : (
                        portfolioItems.map((item) => (
                          <div
                            key={item.id}
                            className="p-4 flex items-center justify-between gap-4"
                          >
                            <div className="min-w-0 space-y-1">
                              <div className="flex items-center gap-2 text-xs text-[#8E897E]">
                                <span className="font-semibold text-[#F6DC88]">{item.client}</span>
                                <span>·</span>
                                <span>{item.category}</span>
                                <span>·</span>
                                <span className="font-mono">{item.year}</span>
                              </div>
                              <div className="text-sm font-bold text-white truncate">
                                {item.metricHeadline}
                              </div>
                              <div className="text-xs text-[#A8A29E] truncate">{item.summary}</div>
                            </div>
                            {onDeletePortfolioItem && (
                              <button
                                type="button"
                                onClick={() => void onDeletePortfolioItem(item.id)}
                                aria-label={`Delete ${item.client} case study`}
                                className="p-2 text-[#8E897E] hover:text-red-400 rounded-lg cursor-pointer shrink-0"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
    </PortalShell>
  );
}
