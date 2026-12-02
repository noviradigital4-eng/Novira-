import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Circle,
  Crown,
  FolderKanban,
  Headphones,
  MessageSquarePlus,
  Receipt,
  Search,
  Send,
  Settings,
  UserCheck,
  X,
} from 'lucide-react';
import {
  CLIENT_AVATAR_IMAGE,
  type ControlInvoice,
  type ControlProject,
  type ProjectStatus,
} from '../data/agencyData';
import { ResilientImage } from './ResilientImage';

export type PortalTab = 'projects' | 'invoices' | 'support' | 'settings';

interface PortalModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: PortalTab;
  onOpenSupportTicket: () => void;
  onOpenControlPortal: () => void;
  projects: ControlProject[];
  onAddProjectFollowUp: (projectId: string, author: string, message: string) => void;
  invoices: ControlInvoice[];
  onPayInvoice: (invoice: ControlInvoice) => void;
  clientsCount: number;
  projectsCount: number;
  revenueLabel: string;
}

export function PortalModal({
  isOpen,
  onClose,
  initialTab = 'projects',
  onOpenSupportTicket,
  onOpenControlPortal,
  projects,
  onAddProjectFollowUp,
  invoices,
  onPayInvoice,
  clientsCount,
  projectsCount,
  revenueLabel,
}: PortalModalProps) {
  const [activeTab, setActiveTab] = useState<PortalTab>(initialTab);
  const [selectedClientFilter, setSelectedClientFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [followUpDrafts, setFollowUpDrafts] = useState<Record<string, string>>({});
  const [expandedProjectId, setExpandedProjectId] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const clientNames = useMemo(() => {
    const unique = Array.from(new Set(projects.map((p) => p.client)));
    return unique;
  }, [projects]);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects.filter((proj) => {
      const matchesAccount =
        selectedClientFilter === 'ALL' || proj.client === selectedClientFilter;
      const matchesSearch =
        !q ||
        proj.id.toLowerCase().includes(q) ||
        proj.title.toLowerCase().includes(q) ||
        proj.client.toLowerCase().includes(q) ||
        (proj.clientEmail?.toLowerCase().includes(q) ?? false);
      return matchesAccount && matchesSearch;
    });
  }, [projects, selectedClientFilter, searchQuery]);

  const filteredInvoices = useMemo(() => {
    if (selectedClientFilter === 'ALL') return invoices;
    return invoices.filter(
      (inv) => inv.client.toLowerCase() === selectedClientFilter.toLowerCase()
    );
  }, [invoices, selectedClientFilter]);

  if (!isOpen) return null;

  const getStatusClasses = (status: ProjectStatus) => {
    if (status === 'Completed') return 'text-emerald-400 bg-emerald-500/15 border-emerald-500/30';
    if (status === 'In Review') return 'text-[#F5D77A] bg-[#D4AF37]/15 border-[#D4AF37]/40';
    return 'text-sky-300 bg-sky-500/15 border-sky-500/30';
  };

  const handleFollowUpSubmit = (e: FormEvent, project: ControlProject) => {
    e.preventDefault();
    const note = (followUpDrafts[project.id] ?? '').trim();
    if (!note) return;
    const author =
      selectedClientFilter !== 'ALL' ? selectedClientFilter : project.client;
    onAddProjectFollowUp(project.id, author, note);
    setFollowUpDrafts((prev) => ({ ...prev, [project.id]: '' }));
  };

  const displayOwner =
    selectedClientFilter === 'ALL' ? 'Washington' : selectedClientFilter;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-[4px] p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="portal-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl bg-[#111114] border border-[#383020] rounded-xl shadow-2xl overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 sm:px-8 pt-5 pb-4 border-b border-[#262219]">
          <div className="flex items-center gap-2.5">
            <Crown className="w-5 h-5 text-[#D4AF37]" />
            <h3 id="portal-modal-title" className="font-display text-lg font-bold text-[#F5F2EB]">
              NOVIRA Client Portal
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenControlPortal();
              }}
              className="px-3 py-1.5 text-xs font-semibold text-[#D4AF37] bg-[#1B170E] border border-[#3D331E] hover:border-[#D4AF37] rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              Workers / Control Portal
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close client portal"
              className="inline-flex items-center justify-center w-10 h-10 -mr-2 text-[#A8A29E] hover:text-white hover:bg-white/10 rounded-lg cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-5 max-h-[78vh] overflow-y-auto">
          {/* Welcome Banner */}
          <div className="p-5 rounded-xl bg-gradient-to-r from-[#F0CA5E] to-[#C8962E] text-[#080809] flex items-center justify-between gap-4">
            <div>
              <div className="font-display text-2xl font-extrabold">
                Welcome Back, {displayOwner}!
              </div>
              <div className="text-xs sm:text-sm font-medium opacity-90 mt-0.5">
                Follow up on your project milestones, message your designer, and settle invoices.
              </div>
            </div>
            <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-[#080809] shrink-0">
              <ResilientImage
                src={CLIENT_AVATAR_IMAGE}
                alt="Client profile avatar"
                fallbackTitle="W"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          {/* Client Account Filter & Project ID Search */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-[#0B0B0D] border border-[#242018]">
            <div>
              <label
                htmlFor="portal-client-select"
                className="flex items-center gap-1.5 text-[11px] font-semibold text-[#D4AF37] mb-1.5"
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>Client Account (Filter Your Projects)</span>
              </label>
              <select
                id="portal-client-select"
                value={selectedClientFilter}
                onChange={(e) => setSelectedClientFilter(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-[#141418] border border-[#2C281F] rounded-md text-white focus:outline-none focus:border-[#D4AF37]"
              >
                <option value="ALL">All Client Projects ({projects.length})</option>
                {clientNames.map((client) => (
                  <option key={client} value={client}>
                    {client}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="portal-project-search"
                className="flex items-center gap-1.5 text-[11px] font-semibold text-[#D6D1C7] mb-1.5"
              >
                <Search className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>Find by Project ID, Name, or Email</span>
              </label>
              <input
                id="portal-project-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="e.g. PRJ-102 or Krono..."
                className="w-full px-3 py-2 text-xs bg-[#141418] border border-[#2C281F] rounded-md text-white placeholder:text-[#78716C] focus:outline-none focus:border-[#D4AF37]"
              />
            </div>
          </div>

          {/* Portal Navigation Tabs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {[
              { id: 'projects' as const, label: `My Projects (${filteredProjects.length})`, icon: FolderKanban },
              { id: 'invoices' as const, label: `Invoices (${filteredInvoices.length})`, icon: Receipt },
              { id: 'support' as const, label: 'Support', icon: Headphones },
              { id: 'settings' as const, label: 'Account', icon: Settings },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`p-3 rounded-lg border flex items-center gap-2 text-xs font-semibold transition-colors cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-[#1D1910] border-[#D4AF37] text-[#D4AF37]'
                    : 'bg-[#17171B] border-[#26231D] text-[#D6D1C7] hover:border-[#D4AF37]/50'
                }`}
              >
                <tab.icon className="w-4 h-4 shrink-0 text-[#D4AF37]" />
                <span className="truncate">{tab.label}</span>
              </button>
            ))}
          </div>

          {/* TAB 1: MY PROJECTS & FOLLOW-UP */}
          {activeTab === 'projects' && (
            <div className="space-y-4">
              {filteredProjects.length === 0 ? (
                <div className="p-6 rounded-xl bg-[#0B0B0D] border border-[#222018] text-center space-y-2">
                  <p className="text-sm font-semibold text-white">No matching projects found</p>
                  <p className="text-xs text-[#A8A29E]">
                    Clear your search or choose &ldquo;All Client Projects&rdquo; above to see active work.
                  </p>
                </div>
              ) : (
                filteredProjects.map((project) => {
                  const isExpanded =
                    expandedProjectId === project.id || filteredProjects.length === 1;
                  return (
                    <div
                      key={project.id}
                      className="p-4 sm:p-5 rounded-xl bg-[#0B0B0D] border border-[#262219] space-y-4"
                    >
                      {/* Project Header */}
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#A8A29E]">
                            <span className="font-mono font-bold text-[#D4AF37]">
                              {project.id}
                            </span>
                            <span>·</span>
                            <span className="font-semibold text-white">{project.client}</span>
                            <span>·</span>
                            <span>{project.discipline}</span>
                          </div>
                          <h4 className="font-display text-base font-bold text-[#F5F2EB]">
                            {project.title}
                          </h4>
                          <p className="text-xs text-[#A8A29E]">
                            Specialist: <span className="text-[#E6E2D8]">{project.assignee}</span> ·
                            Target Due: <span className="text-[#E6E2D8]">{project.dueDate}</span>
                          </p>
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
                            className="px-3 py-1 text-xs font-semibold text-[#D4AF37] bg-[#17150F] border border-[#383020] hover:border-[#D4AF37] rounded-full cursor-pointer"
                          >
                            {isExpanded ? 'Hide Details' : 'Follow Up'}
                          </button>
                        </div>
                      </div>

                      {/* Progress Bar */}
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

                      {/* Expanded Milestones + Follow-Up Thread */}
                      {isExpanded && (
                        <div className="pt-3 border-t border-[#1E1C16] space-y-4">
                          {/* Milestones */}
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
                                      : 'bg-[#141418] border-[#26231D] text-[#A8A29E]'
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

                          {/* Follow-up Updates Thread */}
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
                                    displayOwner,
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
                                      : 'bg-[#141418] border-[#26231D]'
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

                            {/* Post New Client Follow-Up */}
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
                                className="flex-1 px-3 py-2 text-xs bg-[#141418] border border-[#2C281F] rounded-md text-white placeholder:text-[#78716C] focus:outline-none focus:border-[#D4AF37]"
                              />
                              <button
                                type="submit"
                                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-[#080809] bg-gradient-to-r from-[#F3D16B] to-[#C8962E] rounded-md hover:brightness-110 cursor-pointer shrink-0"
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

          {/* TAB 2: INVOICES */}
          {activeTab === 'invoices' && (
            <div className="space-y-2.5">
              {filteredInvoices.map((inv) => (
                <div
                  key={inv.id}
                  className="p-4 rounded-lg bg-[#0B0B0D] border border-[#222018] flex flex-wrap items-center justify-between gap-4"
                >
                  <div>
                    <div className="text-sm font-bold text-[#F5F2EB]">
                      Invoice #{inv.id} · {inv.client} — {inv.description}
                    </div>
                    <div className="text-xs text-[#A8A29E]">
                      {inv.status} · {inv.method} · {inv.date}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`text-sm font-bold tabular-nums ${
                        inv.status === 'Paid' ? 'text-emerald-400' : 'text-[#D4AF37]'
                      }`}
                    >
                      KSh {inv.amountKsh.toLocaleString()}
                    </span>
                    {inv.status === 'Pending' && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onPayInvoice(inv);
                        }}
                        className="px-3.5 py-1.5 text-xs font-bold text-[#080809] bg-gradient-to-r from-[#F3D16B] to-[#C8962E] rounded-full cursor-pointer"
                      >
                        Pay Now
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* TAB 3: SUPPORT */}
          {activeTab === 'support' && (
            <div className="p-4 rounded-lg bg-[#0B0B0D] border border-[#222018] flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-sm font-bold text-[#F5F2EB]">24/7 Priority Client Support</div>
                <div className="text-xs text-[#A8A29E]">
                  Nairobi Studio Desk · noviradigital4@gmail.com · +254 118 389 239
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenSupportTicket();
                }}
                className="px-4 py-2 text-xs font-bold text-[#080809] bg-[#D4AF37] rounded-full cursor-pointer"
              >
                Message Support
              </button>
            </div>
          )}

          {/* TAB 4: ACCOUNT SETTINGS */}
          {activeTab === 'settings' && (
            <div className="p-4 rounded-lg bg-[#0B0B0D] border border-[#222018] space-y-2 text-xs text-[#B8B3A8]">
              <div>
                Active Portal View: <span className="text-white font-semibold">{displayOwner}</span>
              </div>
              <div>
                Project notifications and milestone follow-up alerts are enabled for your workspace.
              </div>
            </div>
          )}

          <div className="pt-4 border-t border-[#242018] grid grid-cols-3 gap-3 text-center">
            <div className="p-3 rounded-lg bg-[#0B0B0D] border border-[#222018]">
              <div className="text-lg font-extrabold text-white tabular-nums">{clientsCount}</div>
              <div className="text-[11px] text-[#8E897E]">Clients</div>
            </div>
            <div className="p-3 rounded-lg bg-[#0B0B0D] border border-[#222018]">
              <div className="text-lg font-extrabold text-white tabular-nums">{projectsCount}</div>
              <div className="text-[11px] text-[#8E897E]">Projects</div>
            </div>
            <div className="p-3 rounded-lg bg-[#0B0B0D] border border-[#222018]">
              <div className="text-lg font-extrabold text-emerald-400 tabular-nums">
                {revenueLabel}
              </div>
              <div className="text-[11px] text-[#8E897E]">Revenue</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
