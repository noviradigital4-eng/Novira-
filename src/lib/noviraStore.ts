import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  type AgencyWorker,
  type CaseStudy,
  type ControlClientLead,
  type ControlInvoice,
  type ControlProject,
  type ProjectFollowUp,
  type ProjectMilestone,
  type ProjectStatus,
} from '../data/agencyData';
import { auth, db, handleFirestoreError, OperationType } from './firebase';

function clip(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

export function generateTrackingCode(prefix = 'NV'): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(10);
  crypto.getRandomValues(bytes);
  let suffix = '';
  for (let i = 0; i < bytes.length; i += 1) {
    suffix += alphabet[bytes[i] % alphabet.length];
  }
  return `${prefix}-${suffix}`;
}

function generateId(prefix: string): string {
  const alphabet = 'abcdefghijklmnopqrstuvwxyz0123456789';
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  let suffix = '';
  for (let i = 0; i < bytes.length; i += 1) {
    suffix += alphabet[bytes[i] % alphabet.length];
  }
  return `${prefix}-${Date.now().toString(36)}-${suffix}`;
}

export interface InquirySubmissionInput {
  name: string;
  email: string;
  phone?: string;
  packageName: string;
  discipline?: string;
  message: string;
  source?: string;
  assignee?: string;
}

export async function createInquiryInFirestore(input: InquirySubmissionInput): Promise<{
  inquiryId: string;
  trackingCode: string;
  projectId?: string;
}> {
  const inquiryId = generateId('inq');
  const trackingCode = generateTrackingCode('NV');
  const emailTrimmed = clip(input.email, 160);
  const emailLower = emailTrimmed.toLowerCase();
  const cleanName = clip(input.name, 120) || 'Client';
  const cleanPhone = input.phone ? clip(input.phone, 40) : '';
  const cleanPackage = clip(input.packageName, 120) || 'Digital Consultation';
  const cleanDiscipline = clip(input.discipline || 'Digital Solutions', 120);
  const cleanMessage = clip(input.message, 2000) || 'New project inquiry';
  const cleanSource = clip(input.source || 'Website Inquiry', 60);

  const currentUser = auth.currentUser;
  const userMatchesEmail =
    Boolean(currentUser?.emailVerified) &&
    currentUser?.email?.trim().toLowerCase() === emailLower;

  if (userMatchesEmail) {
    const projectId = generateTrackingCode('PRJ');
    const today = new Date();
    const targetEnd = new Date(today);
    targetEnd.setDate(targetEnd.getDate() + 14);
    const startDate = today.toISOString().split('T')[0];
    const endDate = targetEnd.toISOString().split('T')[0];
    const priceMatch = cleanPackage.match(/(\d[\d,]*)/);
    const parsedAmount = priceMatch ? Number(priceMatch[1].replace(/,/g, '')) : 10000;
    const milestones: ProjectMilestone[] = [
      { label: 'Application Received', done: true },
      { label: 'Discovery & Brief Review', done: false },
      { label: 'Design & Build', done: false },
      { label: 'Final Delivery', done: false },
    ];
    const firstName = clip(cleanName.split(/\s+/)[0] || cleanName, 80);
    const assignee = clip(input.assignee || 'Washington Cris', 120);

    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'inquiries', inquiryId), {
        name: cleanName,
        email: emailTrimmed,
        ...(cleanPhone ? { phone: cleanPhone } : {}),
        packageName: cleanPackage,
        discipline: cleanDiscipline,
        message: cleanMessage,
        source: cleanSource,
        status: 'New Inquiry',
        trackingCode,
        createdAt: serverTimestamp(),
      });
      batch.set(doc(db, 'projects', projectId), {
        title: clip(`${cleanPackage} Project`, 160),
        client: cleanName,
        clientEmail: emailTrimmed,
        clientEmailLower: emailLower,
        trackingCode,
        assignee,
        discipline: cleanDiscipline,
        startDate,
        endDate,
        valueKsh: parsedAmount,
        status: 'In Progress',
        progress: 15,
        milestones,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'client_trackers', trackingCode), {
        projectId,
        title: clip(`${cleanPackage} Project`, 160),
        clientFirstName: firstName,
        discipline: cleanDiscipline,
        assignee,
        startDate,
        endDate,
        status: 'In Progress',
        progress: 15,
        milestones,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();

      const updateId = generateId('upd');
      await setDoc(doc(db, 'projects', projectId, 'updates', updateId), {
        author: cleanName,
        role: 'Client',
        message: cleanMessage,
        timeLabel: 'Just now',
        createdAt: serverTimestamp(),
      });

      return { inquiryId, trackingCode, projectId };
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'inquiries/projects');
    }
  }

  const path = `inquiries/${inquiryId}`;
  try {
    await setDoc(doc(db, 'inquiries', inquiryId), {
      name: cleanName,
      email: emailTrimmed,
      ...(cleanPhone ? { phone: cleanPhone } : {}),
      packageName: cleanPackage,
      discipline: cleanDiscipline,
      message: cleanMessage,
      source: cleanSource,
      status: 'New Inquiry',
      trackingCode,
      createdAt: serverTimestamp(),
    });
    return { inquiryId, trackingCode };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function createMpesaSubmissionInFirestore(input: {
  client: string;
  description: string;
  reference: string;
  phone?: string;
  amountKsh: number;
  dateLabel?: string;
}): Promise<string> {
  const submissionId = generateId('mpesa');
  const path = `mpesa_submissions/${submissionId}`;
  try {
    await setDoc(doc(db, 'mpesa_submissions', submissionId), {
      client: clip(input.client, 120) || 'Client',
      description: clip(input.description, 240),
      reference: clip(input.reference, 80),
      ...(input.phone ? { phone: clip(input.phone, 40) } : {}),
      amountKsh: Math.max(1, Math.min(10_000_000, Math.round(input.amountKsh))),
      method: 'M-Pesa',
      dateLabel: clip(input.dateLabel || 'Awaiting M-Pesa SMS check', 120),
      status: 'Pending',
      createdAt: serverTimestamp(),
    });
    return submissionId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function lookupClientTrackerByCode(rawCode: string): Promise<ControlProject | null> {
  const code = rawCode.trim().toUpperCase();
  if (!code || !/^[a-zA-Z0-9_-]{4,64}$/.test(code)) {
    return null;
  }
  const path = `client_trackers/${code}`;
  try {
    const snap = await getDoc(doc(db, 'client_trackers', code));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      id: String(data.projectId || code),
      trackingCode: code,
      title: String(data.title || 'Project'),
      client: String(data.clientFirstName || 'Client'),
      assignee: String(data.assignee || 'Washington Cris'),
      discipline: String(data.discipline || 'Digital Solutions'),
      startDate: String(data.startDate || ''),
      endDate: String(data.endDate || ''),
      valueKsh: 0,
      status: (data.status as ProjectStatus) || 'In Progress',
      progress: Number(data.progress ?? 0),
      milestones: Array.isArray(data.milestones) ? (data.milestones as ProjectMilestone[]) : [],
      updates: [],
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

function mapProjectDoc(
  id: string,
  data: Record<string, unknown>,
  updates: ProjectFollowUp[] = []
): ControlProject {
  return {
    id,
    title: String(data.title || ''),
    client: String(data.client || ''),
    clientEmail: typeof data.clientEmail === 'string' ? data.clientEmail : undefined,
    trackingCode: typeof data.trackingCode === 'string' ? data.trackingCode : undefined,
    assignee: String(data.assignee || 'Washington Cris'),
    discipline: String(data.discipline || 'Digital Solutions'),
    startDate: String(data.startDate || ''),
    endDate: String(data.endDate || ''),
    valueKsh: Number(data.valueKsh ?? 0),
    status: (data.status as ProjectStatus) || 'In Progress',
    progress: Number(data.progress ?? 0),
    milestones: Array.isArray(data.milestones) ? (data.milestones as ProjectMilestone[]) : [],
    updates,
  };
}

export async function fetchProjectUpdatesOnce(projectId: string): Promise<ProjectFollowUp[]> {
  const path = `projects/${projectId}/updates`;
  try {
    const q = query(collection(db, 'projects', projectId, 'updates'), orderBy('createdAt', 'asc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        author: String(data.author || 'Client'),
        role: data.role === 'NOVIRA Team' ? 'NOVIRA Team' : 'Client',
        message: String(data.message || ''),
        time: String(data.timeLabel || 'Recently'),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export function subscribeClientOwnProjects(
  emailLower: string,
  onProjects: (projects: ControlProject[]) => void
): Unsubscribe {
  const path = 'projects';
  const q = query(collection(db, 'projects'), where('clientEmailLower', '==', emailLower));
  return onSnapshot(
    q,
    async (snapshot) => {
      const loaded = await Promise.all(
        snapshot.docs.map(async (d) => {
          let updates: ProjectFollowUp[] = [];
          try {
            updates = await fetchProjectUpdatesOnce(d.id);
          } catch {
            updates = [];
          }
          return mapProjectDoc(d.id, d.data(), updates);
        })
      );
      onProjects(loaded);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function addProjectFollowUpInFirestore(
  projectId: string,
  author: string,
  role: 'Client' | 'NOVIRA Team',
  message: string
): Promise<void> {
  const updateId = generateId('upd');
  const path = `projects/${projectId}/updates/${updateId}`;
  try {
    await setDoc(doc(db, 'projects', projectId, 'updates', updateId), {
      author: clip(author, 120) || role,
      role,
      message: clip(message, 2000),
      timeLabel: 'Just now',
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export function subscribeAdminDashboard(callbacks: {
  onWorkers: (workers: AgencyWorker[]) => void;
  onInquiries: (inquiries: ControlClientLead[]) => void;
  onProjects: (projects: ControlProject[]) => void;
  onInvoices: (invoices: ControlInvoice[]) => void;
}): Unsubscribe {
  const unsubWorkers = onSnapshot(
    query(collection(db, 'workers'), orderBy('createdAt', 'asc')),
    (snap) => {
      const list: AgencyWorker[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          name: String(data.name || ''),
          role: String(data.role || ''),
          specialty: String(data.specialty || ''),
          availability: (data.availability as AgencyWorker['availability']) || 'Active',
        };
      });
      callbacks.onWorkers(list);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, 'workers')
  );

  const unsubInquiries = onSnapshot(
    query(collection(db, 'inquiries'), orderBy('createdAt', 'desc')),
    (snap) => {
      const list: ControlClientLead[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          name: String(data.name || ''),
          email: String(data.email || ''),
          phone: typeof data.phone === 'string' ? data.phone : undefined,
          packageName: String(data.packageName || ''),
          discipline: typeof data.discipline === 'string' ? data.discipline : undefined,
          message: String(data.message || ''),
          source: String(data.source || 'Website Inquiry'),
          trackingCode: typeof data.trackingCode === 'string' ? data.trackingCode : undefined,
          status: (data.status as ControlClientLead['status']) || 'New Inquiry',
        };
      });
      callbacks.onInquiries(list);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, 'inquiries')
  );

  const unsubProjects = onSnapshot(
    query(collection(db, 'projects'), orderBy('createdAt', 'desc')),
    async (snap) => {
      const list = await Promise.all(
        snap.docs.map(async (d) => {
          let updates: ProjectFollowUp[] = [];
          try {
            updates = await fetchProjectUpdatesOnce(d.id);
          } catch {
            updates = [];
          }
          return mapProjectDoc(d.id, d.data(), updates);
        })
      );
      callbacks.onProjects(list);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, 'projects')
  );

  const unsubInvoices = onSnapshot(
    query(collection(db, 'mpesa_submissions'), orderBy('createdAt', 'desc')),
    (snap) => {
      const list: ControlInvoice[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          client: String(data.client || ''),
          description: String(data.description || ''),
          amountKsh: Number(data.amountKsh ?? 0),
          method: 'M-Pesa',
          date: String(data.dateLabel || ''),
          status: data.status === 'Paid' ? 'Paid' : 'Pending',
        };
      });
      callbacks.onInvoices(list);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, 'mpesa_submissions')
  );

  return () => {
    unsubWorkers();
    unsubInquiries();
    unsubProjects();
    unsubInvoices();
  };
}

export async function addWorkerInFirestore(worker: Omit<AgencyWorker, 'id'>): Promise<string> {
  const id = generateId('wrk');
  const path = `workers/${id}`;
  try {
    await setDoc(doc(db, 'workers', id), {
      name: clip(worker.name, 120),
      role: clip(worker.role, 120),
      specialty: clip(worker.specialty, 240),
      availability: worker.availability,
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function removeWorkerInFirestore(workerId: string): Promise<void> {
  const path = `workers/${workerId}`;
  try {
    await deleteDoc(doc(db, 'workers', workerId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function approveLeadInFirestore(
  lead: ControlClientLead,
  assignee: string
): Promise<{ projectId: string; trackingCode: string }> {
  const projectId = generateTrackingCode('PRJ');
  const trackingCode = lead.trackingCode || generateTrackingCode('NV');
  const today = new Date();
  const end = new Date(today);
  end.setDate(end.getDate() + 14);
  const startDate = today.toISOString().split('T')[0];
  const endDate = end.toISOString().split('T')[0];
  const priceMatch = lead.packageName.match(/(\d[\d,]*)/);
  const valueKsh = priceMatch ? Number(priceMatch[1].replace(/,/g, '')) : 10000;
  const milestones: ProjectMilestone[] = [
    { label: 'Application Approved', done: true },
    { label: 'Discovery & Brief Review', done: false },
    { label: 'Design & Build', done: false },
    { label: 'Final Delivery', done: false },
  ];
  const cleanClient = clip(lead.name, 120) || 'Client';
  const cleanEmail = clip(lead.email, 160);
  const cleanAssignee = clip(assignee, 120) || 'Washington Cris';
  const cleanDiscipline = clip(lead.discipline || 'Digital Solutions', 120);
  const cleanTitle = clip(`${lead.packageName} Project`, 160);

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'inquiries', lead.id), {
      status: 'Active Client',
      trackingCode,
    });
    batch.set(doc(db, 'projects', projectId), {
      title: cleanTitle,
      client: cleanClient,
      clientEmail: cleanEmail,
      clientEmailLower: cleanEmail.toLowerCase(),
      trackingCode,
      assignee: cleanAssignee,
      discipline: cleanDiscipline,
      startDate,
      endDate,
      valueKsh,
      status: 'In Progress',
      progress: 25,
      milestones,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'client_trackers', trackingCode), {
      projectId,
      title: cleanTitle,
      clientFirstName: clip(cleanClient.split(/\s+/)[0] || cleanClient, 80),
      discipline: cleanDiscipline,
      assignee: cleanAssignee,
      startDate,
      endDate,
      status: 'In Progress',
      progress: 25,
      milestones,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return { projectId, trackingCode };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `inquiries/${lead.id}`);
  }
}

export async function createAdminProjectInFirestore(project: ControlProject): Promise<void> {
  const projectId = clip(project.id, 64) || generateTrackingCode('PRJ');
  const trackingCode = project.trackingCode || generateTrackingCode('NV');
  const cleanEmail = clip(project.clientEmail || 'client@noviradigital.com', 160);
  const cleanClient = clip(project.client, 120);
  const cleanTitle = clip(project.title, 160);
  const cleanAssignee = clip(project.assignee, 120) || 'Washington Cris';
  const cleanDiscipline = clip(project.discipline, 120) || 'Digital Solutions';

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'projects', projectId), {
      title: cleanTitle,
      client: cleanClient,
      clientEmail: cleanEmail,
      clientEmailLower: cleanEmail.toLowerCase(),
      trackingCode,
      assignee: cleanAssignee,
      discipline: cleanDiscipline,
      startDate: project.startDate,
      endDate: project.endDate,
      valueKsh: project.valueKsh,
      status: project.status,
      progress: project.progress,
      milestones: project.milestones.slice(0, 10),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'client_trackers', trackingCode), {
      projectId,
      title: cleanTitle,
      clientFirstName: clip(cleanClient.split(/\s+/)[0] || cleanClient, 80),
      discipline: cleanDiscipline,
      assignee: cleanAssignee,
      startDate: project.startDate,
      endDate: project.endDate,
      status: project.status,
      progress: project.progress,
      milestones: project.milestones.slice(0, 10),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `projects/${projectId}`);
  }
}

export async function cycleProjectStatusInFirestore(proj: ControlProject): Promise<void> {
  const order: ProjectStatus[] = ['In Progress', 'In Review', 'Completed'];
  const nextIdx = (order.indexOf(proj.status) + 1) % order.length;
  const nextStatus = order[nextIdx];
  const nextProgress = nextStatus === 'Completed' ? 100 : nextStatus === 'In Review' ? 80 : 45;
  const nextMilestones = proj.milestones.map((m, idx) => ({
    label: m.label,
    done:
      nextStatus === 'Completed'
        ? true
        : nextStatus === 'In Review'
        ? idx < proj.milestones.length - 1
        : idx < 2,
  }));

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'projects', proj.id), {
      status: nextStatus,
      progress: nextProgress,
      milestones: nextMilestones,
      updatedAt: serverTimestamp(),
    });
    if (proj.trackingCode) {
      batch.update(doc(db, 'client_trackers', proj.trackingCode), {
        status: nextStatus,
        progress: nextProgress,
        milestones: nextMilestones,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `projects/${proj.id}`);
  }
}

export async function toggleMpesaStatusInFirestore(inv: ControlInvoice): Promise<void> {
  const nextStatus = inv.status === 'Paid' ? 'Pending' : 'Paid';
  const path = `mpesa_submissions/${inv.id}`;
  try {
    await updateDoc(doc(db, 'mpesa_submissions', inv.id), {
      status: nextStatus,
      dateLabel: nextStatus === 'Paid' ? 'Verified via M-Pesa SMS' : 'Awaiting M-Pesa SMS check',
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export function subscribePortfolioFromFirestore(
  onPortfolio: (items: CaseStudy[]) => void
): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'portfolio'), orderBy('createdAt', 'desc')),
    (snap) => {
      const items: CaseStudy[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          client: String(data.client || ''),
          sector: String(data.sector || ''),
          category: (data.category as CaseStudy['category']) || 'Website Design',
          serviceId: (data.serviceId as CaseStudy['serviceId']) || 'website-design',
          year: String(data.year || '2026'),
          metricHeadline: String(data.metricHeadline || ''),
          title: String(data.title || ''),
          summary: String(data.summary || ''),
          image: String(data.image || ''),
          imageAlt: String(data.imageAlt || data.title || ''),
          challenge: String(data.challenge || ''),
          execution: String(data.execution || ''),
          results: Array.isArray(data.results)
            ? (data.results as { label: string; value: string }[])
            : [],
        };
      });
      onPortfolio(items);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, 'portfolio')
  );
}

export async function addPortfolioCaseStudyInFirestore(
  study: Omit<CaseStudy, 'id'>
): Promise<string> {
  const id = generateId('case');
  const path = `portfolio/${id}`;
  try {
    await setDoc(doc(db, 'portfolio', id), {
      client: clip(study.client, 120),
      sector: clip(study.sector, 120),
      category: study.category,
      serviceId: study.serviceId,
      year: clip(study.year, 10),
      metricHeadline: clip(study.metricHeadline, 160),
      title: clip(study.title, 200),
      summary: clip(study.summary, 600),
      ...(study.image ? { image: clip(study.image, 600) } : {}),
      ...(study.imageAlt ? { imageAlt: clip(study.imageAlt, 200) } : {}),
      challenge: clip(study.challenge, 800),
      execution: clip(study.execution, 800),
      results: study.results.slice(0, 5),
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function deletePortfolioCaseStudyInFirestore(id: string): Promise<void> {
  const path = `portfolio/${id}`;
  try {
    await deleteDoc(doc(db, 'portfolio', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function clearAllOperationalRecordsInFirestore(): Promise<void> {
  const targets = ['inquiries', 'projects', 'mpesa_submissions'];
  try {
    for (const colName of targets) {
      const snap = await getDocs(collection(db, colName));
      for (const d of snap.docs) {
        if (colName === 'projects') {
          const projData = d.data();
          if (typeof projData.trackingCode === 'string' && projData.trackingCode) {
            await deleteDoc(doc(db, 'client_trackers', projData.trackingCode));
          }
          const subSnap = await getDocs(collection(db, 'projects', d.id, 'updates'));
          for (const sub of subSnap.docs) {
            await deleteDoc(doc(db, 'projects', d.id, 'updates', sub.id));
          }
        }
        await deleteDoc(doc(db, colName, d.id));
      }
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, 'operational-records');
  }
}

export function subscribePortfolioConfig(
  onHideSampleChange: (hide: boolean) => void
): Unsubscribe {
  const path = 'site_config/portfolio';
  return onSnapshot(
    doc(db, 'site_config', 'portfolio'),
    (snap) => {
      if (!snap.exists()) {
        onHideSampleChange(false);
        return;
      }
      const data = snap.data();
      onHideSampleChange(Boolean(data.hideSamplePortfolio));
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export async function setHideSamplePortfolioInFirestore(hide: boolean): Promise<void> {
  const path = 'site_config/portfolio';
  try {
    await setDoc(doc(db, 'site_config', 'portfolio'), {
      hideSamplePortfolio: hide,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}
