import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Circle,
  FolderKanban,
  Headphones,
  Lock,
  LogOut,
  MessageSquarePlus,
  Search,
  Send,
  Settings,
  UserCheck,
  X,
} from 'lucide-react';
import {
  CLIENT_AVATAR_IMAGE,
  filterProjectsForClient,
  formatProjectDate,
  type ClientPortalSession,
  type ControlProject,
  type ProjectStatus,
} from '../data/agencyData';
import { NoviraLogo } from './NoviraLogo';
import { PortalShell } from './PortalShell';
import { ResilientImage } from './ResilientImage';

export type PortalTab = 'projects' | 'support' | 'settings';

interface PortalModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: PortalTab;
  onOpenSupportTicket: () => void;
  onOpenApplyModal: () => void;
  projects: ControlProject[];
  clientSession: ClientPortalSession | null;
  onClientSessionChange: (session: ClientPortalSession | null) => void;
  onAddProjectFollowUp: (projectId: string, author: string, message: string) => void;
}

export function PortalModal({
  isOpen,
  onClose,
  initialTab = 'projects',
  onOpenSupportTicket,
  onOpenApplyModal,
  projects,
  clientSession,
  onClientSessionChange,
  onAddProjectFollowUp,
}: PortalModalProps) {
  const [activeTab, setActiveTab] = useState<PortalTab>(initialTab);
  const [lookupInput, setLookupInput] = useState('');
  const [lookupError, setLookupError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [followUpDrafts, setFollowUpDrafts] = useState<Record<string, string>>({});
  const [expandedProjectId, setExpandedProjectId] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setLookupError('');
    }
  }, [isOpen, initialTab]);

  const ownProjects = useMemo(
    () => filterProjectsForClient(projects, clientSession),
    [projects, clientSession]
  );

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return ownProjects;
    return ownProjects.filter(
      (proj) =>
        proj.id.toLowerCase().includes(q) ||
        proj.title.toLowerCase().includes(q) ||
        proj.discipline.toLowerCase().includes(q)
    );
  }, [ownProjects, searchQuery]);

  const getStatusClasses = (status: ProjectStatus) => {
    if (status === 'Completed') return 'text-emerald-400 bg-emerald-500/15 border-emerald-500/30';
    if (status === 'In Review') return 'text-[#F5D77A] bg-[#D4AF37]/15 border-[#D4AF37]/40';
    return 'text-sky-300 bg-sky-500/15 border-sky-500/30';
  };

  const handleLookupSubmit = (e: FormEvent) => {
    e.preventDefault();
    const query = lookupInput.trim().toLowerCase();
    if (!query) {
      setLookupError('Please enter the email address or Project ID you applied with.');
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

    const idMatch = projects.find((proj) => proj.id.trim().toLowerCase() === query);
    if (idMatch) {
      setLookupError('');
      setLookupInput('');
      setSearchQuery('');
      onClientSessionChange({
        projectId: idMatch.id,
        name: idMatch.client,
      });
      return;
    }

    setLookupError(
      'No applied project matched that email address or Project ID. Check your details or apply for a project below.'
    );
  };

  const handleSignOut = () => {
    setSearchQuery('');
    setExpandedProjectId(null);
    setLookupError('');
    onClientSessionChange(null);
  };

  const displayOwner =
    ownProjects[0]?.client || clientSession?.name || 'Client';

  const handleFollowUpSubmit = (e: FormEvent, project: ControlProject) => {
    e.preventDefault();
    const note = (followUpDrafts[project.id] ?? '').trim();
    if (!note) return;
    onAddProjectFollowUp(project.id, project.client || displayOwner, note);
    setFollowUpDrafts((prev) => ({ ...prev, [project.id]: '' }));
  };

  return (
    <PortalShell
      isOpen={isOpen}
      onClose={onClose}
      labelId="portal-modal-title"
      maxWidthClass="max-w-3xl"
      transitionKey={clientSession ? 'client-unlocked' : 'client-gate'}
    >
      <div className="bg-[#050507] bg-[linear-gradient(rgba(212,175,55,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(212,175,55,0.02)_1px,transparent_1px)] bg-[size:32px_32px]">
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 sm:px-8 pt-5 pb-4 border-b border-[#221C11] bg-[#08090C]/95">
          <div className="flex items-center gap-3">
            <NoviraLogo className="w-7 h-7 shrink-0" />
            <div>
              <h3 id="portal-modal-title" className="font-display text-base sm:text-lg font-bold text-[#F5F2EB]">
                NOVIRA Client Portal
              </h3>
              <p className="text-[11px] text-[#8E897E]">
                Private Project Access &amp; Milestones
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {clientSession && (
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#E5C158] bg-[#12100A] border border-[#342B18] hover:border-[#D4AF37] rounded-lg cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Switch Account</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close client portal"
              className="inline-flex items-center justify-center w-10 h-10 -mr-2 text-[#A8A29E] hover:text-white hover:bg-white/5 rounded-lg cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {!clientSession ? (
          <div key="client-gate" className="novira-stage-rise p-6 sm:p-10 max-w-md mx-auto">
            <div className="relative p-6 sm:p-7 rounded-xl bg-[#090A0E]/95 border border-[#2D2516] space-y-5 shadow-2xl">
              <div className="text-center space-y-2">
                <div className="w-12 h-12 rounded-xl bg-[#110F0A] border border-[#D4AF37]/50 text-[#E5C158] flex items-center justify-center mx-auto">
                  <Lock className="w-5 h-5" />
                </div>
                <h4 className="font-display text-xl font-bold text-white">
                  Access Your Applied Project
                </h4>
                <p className="text-xs text-[#9C9488] leading-relaxed">
                  For your privacy, only projects applied under your email address or Project ID are
                  displayed here.
                </p>
              </div>

            <form onSubmit={handleLookupSubmit} noValidate className="space-y-3.5">
              <div>
                <label
                  htmlFor="client-portal-lookup"
                  className="flex items-center gap-1.5 text-xs font-semibold text-[#D6D1C7] mb-1.5"
                >
                  <UserCheck className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>Your Email Address or Project ID</span>
                </label>
                <input
                  id="client-portal-lookup"
                  type="text"
                  value={lookupInput}
                  onChange={(e) => setLookupInput(e.target.value)}
                  placeholder="you@company.com or PRJ-..."
                  autoComplete="email"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#0B0B0D] border border-[#2C281F] rounded-md text-white placeholder:text-[#78716C] focus:outline-none focus:border-[#D4AF37]"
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
                className="w-full py-2.5 text-sm font-bold text-[#080809] bg-gradient-to-r from-[#F3D16B] to-[#C8962E] hover:brightness-110 rounded-full cursor-pointer"
              >
                View My Applied Projects
              </button>
            </form>

            <div className="pt-4 border-t border-[#222018] text-center space-y-2.5">
              <p className="text-xs text-[#A8A29E]">
                Haven&apos;t applied for a project yet?
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenApplyModal();
                }}
                className="px-5 py-2 text-xs font-bold text-[#D4AF37] bg-[#1A160D] border border-[#383020] hover:border-[#D4AF37] rounded-full cursor-pointer"
              >
                Apply for a Project
              </button>
            </div>
            </div>
          </div>
        ) : (
          <div key="client-unlocked" className="novira-stage-rise p-6 sm:p-8 space-y-5 max-h-[78vh] overflow-y-auto">
            {/* Personalized Welcome Banner */}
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

            {/* Search within own applied projects only when user has multiple */}
            {ownProjects.length > 1 && (
              <div className="p-3.5 rounded-xl bg-[#0B0B0D] border border-[#242018]">
                <label
                  htmlFor="portal-project-search"
                  className="flex items-center gap-1.5 text-[11px] font-semibold text-[#D6D1C7] mb-1.5"
                >
                  <Search className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>Filter Your Applied Projects</span>
                </label>
                <input
                  id="portal-project-search"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by Project ID or title..."
                  className="w-full px-3 py-2 text-xs bg-[#141418] border border-[#2C281F] rounded-md text-white placeholder:text-[#78716C] focus:outline-none focus:border-[#D4AF37]"
                />
              </div>
            )}

            {/* Portal Navigation Tabs (Client Only — No Invoices or Admin Dashboard) */}
            <div className="grid grid-cols-3 gap-2.5">
              {[
                {
                  id: 'projects' as const,
                  label: `My Projects (${filteredProjects.length})`,
                  icon: FolderKanban,
                },
                { id: 'support' as const, label: 'Support', icon: Headphones },
                { id: 'settings' as const, label: 'Account', icon: Settings },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`p-3 rounded-lg border flex items-center justify-center gap-2 text-xs font-semibold transition-colors cursor-pointer ${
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

            {/* TAB 1: MY APPLIED PROJECTS & FOLLOW-UP */}
            {activeTab === 'projects' && (
              <div className="space-y-4">
                {filteredProjects.length === 0 ? (
                  <div className="p-6 rounded-xl bg-[#0B0B0D] border border-[#222018] text-center space-y-3">
                    <p className="text-sm font-semibold text-white">
                      No applied projects found for this account
                    </p>
                    <p className="text-xs text-[#A8A29E]">
                      Apply for a new project or switch accounts to check another email or Project ID.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenApplyModal();
                      }}
                      className="px-4 py-2 text-xs font-bold text-[#080809] bg-[#D4AF37] rounded-full cursor-pointer"
                    >
                      Apply for a Project
                    </button>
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
                              Specialist: <span className="text-[#E6E2D8]">{project.assignee}</span>
                            </p>
                            <div className="flex flex-wrap items-center gap-2 pt-0.5 text-xs">
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#141418] border border-[#26231D] text-[#D6D1C7]">
                                <Calendar className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                                <span className="text-[#A8A29E]">Start:</span>
                                <span className="font-medium text-white">
                                  {formatProjectDate(project.startDate)}
                                </span>
                              </span>
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#141418] border border-[#26231D] text-[#D6D1C7]">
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
                              className="px-3 py-1 text-xs font-semibold text-[#D4AF37] bg-[#17150F] border border-[#383020] hover:border-[#D4AF37] rounded-full cursor-pointer"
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

            {/* TAB 2: SUPPORT */}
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

            {/* TAB 3: ACCOUNT SETTINGS */}
            {activeTab === 'settings' && (
              <div className="p-4 rounded-lg bg-[#0B0B0D] border border-[#222018] space-y-2 text-xs text-[#B8B3A8]">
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
                <div>
                  Only projects applied under your account are visible in this portal.
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </PortalShell>
  );
}
