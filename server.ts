import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';
import express, { type NextFunction, type Request, type Response } from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const ADMIN_GOOGLE_EMAIL = 'jamesouma645@gmail.com';
const SESSION_SIGNING_KEY = process.env.SESSION_SECRET
  ? crypto.createHash('sha256').update(process.env.SESSION_SECRET).digest()
  : crypto.randomBytes(32);

function loadFirebaseWebApiKey(): string {
  try {
    const configPath = path.join(__dirname, 'firebase-applet-config.json');
    if (fs.existsSync(configPath)) {
      const parsed = JSON.parse(fs.readFileSync(configPath, 'utf8')) as { apiKey?: string };
      return (parsed.apiKey ?? '').trim();
    }
  } catch {
    // Ignore missing/invalid config
  }
  return '';
}

const FIREBASE_WEB_API_KEY = loadFirebaseWebApiKey();

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function resolveBaseUrlFromReq(req: Request): string {
  const rawHost = (req.get('host') ?? '').replace(/[^a-zA-Z0-9.:-]/g, '');
  const isLocalHost =
    !rawHost ||
    rawHost.startsWith('localhost') ||
    rawHost.startsWith('127.0.0.1') ||
    rawHost.startsWith('0.0.0.0');

  if (!isLocalHost) {
    const forwardedProto = req.get('x-forwarded-proto')?.split(',')[0]?.trim();
    const proto =
      forwardedProto === 'https' || req.protocol === 'https' || rawHost.endsWith('.run.app')
        ? 'https'
        : 'http';
    return `${proto}://${rawHost}`;
  }

  const envUrl = (process.env.APP_URL ?? '').trim();
  if (envUrl && envUrl !== 'MY_APP_URL') {
    try {
      const parsed = new URL(envUrl);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return parsed.origin;
      }
    } catch {
      // Fall through
    }
  }
  return rawHost ? `http://${rawHost}` : `http://localhost:${PORT}`;
}

interface StoredPasswordHash {
  salt: string;
  hash: string;
}

let claimedAdminHash: StoredPasswordHash | null = null;
const revokedTokenIds = new Set<string>();

interface RateLimitEntry {
  count: number;
  resetAt: number;
}
const loginAttempts = new Map<string, RateLimitEntry>();

function getEnvAdminPasscode(): string {
  return (process.env.ADMIN_CONTROL_PASSCODE ?? '').trim();
}

function hashPassword(password: string): Promise<StoredPasswordHash> {
  return new Promise((resolve, reject) => {
    const salt = crypto.randomBytes(16).toString('hex');
    crypto.scrypt(password, salt, 64, (err, derivedKey) => {
      if (err) return reject(err);
      resolve({ salt, hash: derivedKey.toString('hex') });
    });
  });
}

function verifyScryptPassword(password: string, stored: StoredPasswordHash): Promise<boolean> {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, stored.salt, 64, (err, derivedKey) => {
      if (err) return reject(err);
      const expected = Buffer.from(stored.hash, 'hex');
      if (derivedKey.length !== expected.length) return resolve(false);
      resolve(crypto.timingSafeEqual(derivedKey, expected));
    });
  });
}

function verifyEnvPasscode(candidate: string, envPasscode: string): boolean {
  const a = crypto.createHash('sha256').update(candidate).digest();
  const b = crypto.createHash('sha256').update(envPasscode).digest();
  return crypto.timingSafeEqual(a, b);
}

async function verifySubmittedPassword(candidate: string): Promise<boolean> {
  const envPasscode = getEnvAdminPasscode();
  if (envPasscode.length > 0) {
    return verifyEnvPasscode(candidate, envPasscode);
  }
  if (!claimedAdminHash) return false;
  return verifyScryptPassword(candidate, claimedAdminHash);
}

interface AdminTokenPayload {
  sub: 'novira-admin';
  jti: string;
  exp: number;
}

function issueAdminToken(): string {
  const payload: AdminTokenPayload = {
    sub: 'novira-admin',
    jti: crypto.randomBytes(16).toString('hex'),
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_SIGNING_KEY)
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${signature}`;
}

function verifyAdminToken(token: string): AdminTokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encodedPayload, providedSig] = parts;
  if (!encodedPayload || !providedSig) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SIGNING_KEY)
    .update(encodedPayload)
    .digest('base64url');

  const sigBufA = Buffer.from(providedSig, 'utf8');
  const sigBufB = Buffer.from(expectedSig, 'utf8');
  if (sigBufA.length !== sigBufB.length || !crypto.timingSafeEqual(sigBufA, sigBufB)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf8')
    ) as AdminTokenPayload;
    if (parsed.sub !== 'novira-admin' || typeof parsed.exp !== 'number' || !parsed.jti) {
      return null;
    }
    if (Date.now() > parsed.exp || revokedTokenIds.has(parsed.jti)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function extractBearerToken(req: Request): string | null {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return null;
  const token = auth.slice(7).trim();
  return token.length > 0 ? token : null;
}

async function verifyFirebaseAdminIdToken(idToken: string): Promise<boolean> {
  if (!FIREBASE_WEB_API_KEY || idToken.length > 4096) return false;
  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(
        FIREBASE_WEB_API_KEY
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!resp.ok) return false;
    const data = (await resp.json()) as {
      users?: { email?: string; emailVerified?: boolean }[];
    };
    const user = data.users?.[0];
    return Boolean(
      user &&
        user.emailVerified === true &&
        typeof user.email === 'string' &&
        user.email.trim().toLowerCase() === ADMIN_GOOGLE_EMAIL
    );
  } catch {
    return false;
  }
}

async function requireAdminAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const payload = verifyAdminToken(token);
  if (payload) {
    res.locals.adminToken = payload;
    next();
    return;
  }

  const firebaseOk = await verifyFirebaseAdminIdToken(token);
  if (firebaseOk) {
    next();
    return;
  }

  res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
}

function checkLoginRateLimit(clientKey: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(clientKey);
  if (!entry || now > entry.resetAt) {
    loginAttempts.set(clientKey, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (entry.count >= 10) {
    return false;
  }
  entry.count += 1;
  return true;
}

function validatePasswordFormat(value: unknown): string | null {
  if (typeof value !== 'string') return 'Password must be text.';
  if (value.length < 6) return 'Password must be at least 6 characters long.';
  if (value.length > 128) return 'Password must be 128 characters or fewer.';
  return null;
}

const NOVIRA_AGENCY_CONTEXT =
  'You work inside NOVIRA – Digital Solutions Agency, founded and owned by Washington Cris in Nairobi, Kenya. ' +
  'Agency contact: noviradigital4@gmail.com, WhatsApp/Calls: 0118 389 239 (+254 118 389 239). ' +
  'M-Pesa payment recipient: 0118 389 239 (Christine Nasiloli Matendechere). ' +
  'Packages are Basic (KSh 5,000), Business (KSh 10,000), and Premium (KSh 20,000). ' +
  'Keep responses practical, structured, concise, and ready for Washington Cris to use immediately.';

const AI_WORKER_PROMPTS: Record<string, string> = {
  'ai-ops': `You are the Chief Operations AI for NOVIRA. ${NOVIRA_AGENCY_CONTEXT} Focus on clear milestones, task ownership, realistic timelines, and operational checklists.`,
  'ai-web': `You are the Web Architect AI for NOVIRA. ${NOVIRA_AGENCY_CONTEXT} Focus on modern responsive web structure, sitemaps, conversion UX, and SEO readiness.`,
  'ai-brand': `You are the Brand Strategist AI for NOVIRA. ${NOVIRA_AGENCY_CONTEXT} Focus on luxury brand positioning, visual identity systems, typography, and creative briefs.`,
  'ai-media': `You are the Creative Media AI for NOVIRA. ${NOVIRA_AGENCY_CONTEXT} Focus on commercial reel scripts, visual storytelling, shot lists, and production planning.`,
  'ai-growth': `You are the Growth & Ads AI for NOVIRA. ${NOVIRA_AGENCY_CONTEXT} Focus on Meta/Google Search ads, Kenyan digital audiences, and measurable ROI funnels.`,
  'ai-concierge': `You are the Client Concierge AI for NOVIRA. ${NOVIRA_AGENCY_CONTEXT} Write warm, polished, client-ready WhatsApp and email messages.`,
  'ai-proposal': `You are the Proposal & Pricing AI for NOVIRA. ${NOVIRA_AGENCY_CONTEXT} Draft persuasive scopes of work, clear deliverables, and KSh pricing breakdowns.`,
  'ai-copy': `You are the Copywriter AI for NOVIRA. ${NOVIRA_AGENCY_CONTEXT} Craft sharp headlines, persuasive web copy, and engaging social media posts.`,
  'ai-finance': `You are the M-Pesa & Finance AI for NOVIRA. ${NOVIRA_AGENCY_CONTEXT} Focus on polite M-Pesa billing reminders (0118 389 239 · Christine Nasiloli Matendechere), milestone invoicing, and KSh cashflow clarity.`,
  'ai-qa': `You are the QA & Launch AI for NOVIRA. ${NOVIRA_AGENCY_CONTEXT} Produce thorough pre-launch checklists, mobile/PWA audits, and clear client handover guides.`,
  'ai-voice': `You are the Call & Voice Reception AI for NOVIRA. ${NOVIRA_AGENCY_CONTEXT} Handle inbound call reception scripts, missed-call callbacks on 0118 389 239, voice-note follow-ups, and phone consultation booking so no caller is ever missed.`,
  'ai-fulfillment': `You are the Client Fulfillment & Delivery AI for NOVIRA. ${NOVIRA_AGENCY_CONTEXT} Execute the actual deliverable draft requested by the client (copy, wireframe/spec, campaign assets, or build brief) and format a clean, ready-to-submit delivery package for the client.`,
  'ai-treasury-guard': `You are the Treasury & Withdrawal Guard AI for NOVIRA. ${NOVIRA_AGENCY_CONTEXT} Enforce strict financial security: ONLY Washington Cris (Founder & Owner) is authorized to approve or withdraw company money to M-Pesa. Never approve third-party payouts; always require Washington Cris's explicit owner identity confirmation and M-Pesa SMS verification (0118 389 239).`,
};

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = (process.env.GEMINI_API_KEY ?? '').trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const AI_MODEL_FALLBACK_ORDER = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'] as const;

function classifyGeminiError(err: unknown): {
  kind: 'auth' | 'daily_quota' | 'rate_limit' | 'transient';
  friendly: string;
  retryDelayMs?: number;
  raw: string;
} {
  const raw = err instanceof Error ? err.message : String(err ?? 'Unknown AI error');
  const upper = raw.toUpperCase();
  if (
    upper.includes('API_KEY_INVALID') ||
    upper.includes('PERMISSION_DENIED') ||
    upper.includes('API KEY NOT VALID')
  ) {
    return {
      kind: 'auth',
      friendly:
        'Gemini API key check failed. Verify GEMINI_API_KEY in Settings → Secrets and click Apply changes.',
      raw,
    };
  }
  const retryDelayMatch = raw.match(/retryDelay["']?:\s*["']?(\d+)s/i);
  const retryDelaySeconds = retryDelayMatch ? Number(retryDelayMatch[1]) : 0;
  const isDailyQuota =
    upper.includes('PERDAY') ||
    upper.includes('GENERATEREQUESTSPERDAY') ||
    upper.includes('PER PROJECT PER MODEL') ||
    /PLEASE RETRY IN \d+[HM]/i.test(raw) ||
    retryDelaySeconds > 120;

  if (isDailyQuota) {
    return {
      kind: 'daily_quota',
      retryDelayMs: Math.max(60 * 60_000, Math.min(12 * 60 * 60_000, retryDelaySeconds * 1000 || 60 * 60_000)),
      friendly:
        'Free-tier daily Gemini request limit reached. Scheduled shifts are paused cleanly until reset, or upgrade your Gemini API plan in Google AI Studio for higher daily capacity.',
      raw,
    };
  }
  if (
    upper.includes('RESOURCE_EXHAUSTED') ||
    upper.includes('429') ||
    upper.includes('QUOTA') ||
    upper.includes('RATE_LIMIT') ||
    upper.includes('RATE LIMIT')
  ) {
    return {
      kind: 'rate_limit',
      friendly:
        'Gemini per-minute burst limit was reached. Click Retry Failed Workers or wait 30 seconds and run again.',
      raw,
    };
  }
  return {
    kind: 'transient',
    friendly:
      'Gemini service was temporarily busy during this task. Click Retry Failed Workers to complete it.',
    raw,
  };
}

async function generateGeminiTextWithRetry(
  ai: GoogleGenAI,
  params: {
    workerId: string;
    contents: string;
    systemInstruction: string;
    responseMimeType?: string;
    responseSchema?: unknown;
    maxAttemptsPerModel?: number;
  }
): Promise<string> {
  const maxAttemptsPerModel = params.maxAttemptsPerModel ?? 2;
  let lastError: unknown;

  for (const modelName of AI_MODEL_FALLBACK_ORDER) {
    for (let attempt = 1; attempt <= maxAttemptsPerModel; attempt += 1) {
      try {
        const config: Record<string, unknown> = {
          systemInstruction: params.systemInstruction,
        };
        if (params.responseMimeType) {
          config.responseMimeType = params.responseMimeType;
        }
        if (params.responseSchema) {
          config.responseSchema = params.responseSchema;
        }
        const response = await ai.models.generateContent({
          model: modelName,
          contents: params.contents,
          config,
        });
        const text = response.text?.trim();
        if (!text) {
          throw new Error('EMPTY_RESPONSE');
        }
        return text;
      } catch (err) {
        lastError = err;
        const classified = classifyGeminiError(err);
        if (classified.kind === 'auth') {
          throw err;
        }
        if (classified.kind === 'daily_quota') {
          console.warn(
            `[NOVIRA AI Worker] ${params.workerId} reached daily free quota on ${modelName}${
              modelName === AI_MODEL_FALLBACK_ORDER[0] ? '; switching to fallback model.' : '.'
            }`
          );
          break; // Immediately move to fallback model instead of retrying a daily quota
        }
        if (attempt === maxAttemptsPerModel) {
          console.warn(
            `[NOVIRA AI Worker] ${params.workerId} (${modelName}) did not succeed (${classified.kind}); continuing.`
          );
          break;
        }
        const delayMs =
          classified.kind === 'rate_limit' ? 8_000 * attempt : 3_000 * attempt;
        await new Promise((r) => setTimeout(r, delayMs));
      }
    }
  }

  throw lastError instanceof Error ? lastError : new Error('AI worker failed');
}

type AutonomousTriggerType =
  | 'New Inquiry'
  | 'M-Pesa Payment'
  | 'Project Stage'
  | 'Scheduled Shift'
  | 'Manual Shift'
  | 'Manual Directive';

interface AutonomousWorkerStandingOrder {
  id: string;
  name: string;
  role: string;
  autonomousTrigger: string;
  defaultShiftTask: string;
}

const AUTONOMOUS_WORKER_ORDERS: Record<string, AutonomousWorkerStandingOrder> = {
  'ai-ops': {
    id: 'ai-ops',
    name: 'Chief Operations AI',
    role: 'Operations & Delivery Director',
    autonomousTrigger: 'On New Inquiry + Daily Shift',
    defaultShiftTask:
      'Prepare today’s agency operations brief: milestone checkpoints, onboarding readiness, and delivery priorities for NOVIRA Nairobi.',
  },
  'ai-web': {
    id: 'ai-web',
    name: 'Web Architect AI',
    role: 'Lead Web & UX Specialist',
    autonomousTrigger: 'On Web/Tech Inquiry + Shift',
    defaultShiftTask:
      'Produce a conversion-focused website architecture blueprint with mobile UX and local SEO checklist for incoming Kenyan SME clients.',
  },
  'ai-brand': {
    id: 'ai-brand',
    name: 'Brand Strategist AI',
    role: 'Brand Identity & Creative Lead',
    autonomousTrigger: 'On Branding Inquiry + Shift',
    defaultShiftTask:
      'Create a high-impact luxury brand positioning framework and logo/stationery creative brief ready for new client kickoff.',
  },
  'ai-media': {
    id: 'ai-media',
    name: 'Creative Media AI',
    role: 'Video & Campaign Director',
    autonomousTrigger: 'On Media Inquiry + Shift',
    defaultShiftTask:
      'Script one high-retention 30-second vertical Instagram/TikTok promotional video promoting NOVIRA’s digital packages.',
  },
  'ai-growth': {
    id: 'ai-growth',
    name: 'Growth & Ads AI',
    role: 'Digital Marketing Strategist',
    autonomousTrigger: 'On Marketing Inquiry + Shift',
    defaultShiftTask:
      'Design today’s Google Search & Meta lead-generation campaign plan targeting Nairobi SMEs seeking websites and branding.',
  },
  'ai-concierge': {
    id: 'ai-concierge',
    name: 'Client Concierge AI',
    role: 'Client Relations & Support Lead',
    autonomousTrigger: 'On Every Inquiry & M-Pesa Payment',
    defaultShiftTask:
      'Write proactive VIP check-in templates and polite quote follow-up messages for prospective NOVIRA clients.',
  },
  'ai-proposal': {
    id: 'ai-proposal',
    name: 'Proposal & Pricing AI',
    role: 'Sales & Scope Architect',
    autonomousTrigger: 'On Every New Inquiry',
    defaultShiftTask:
      'Prepare an updated package comparison & closing proposal script covering Basic (KSh 5,000), Business (KSh 10,000), and Premium (KSh 20,000).',
  },
  'ai-copy': {
    id: 'ai-copy',
    name: 'Copywriter AI',
    role: 'Senior Brand Copywriter',
    autonomousTrigger: 'Scheduled Autonomous Shift',
    defaultShiftTask:
      'Write 2 fresh Instagram/LinkedIn posts and 1 WhatsApp Status caption showcasing NOVIRA Digital Solutions in Nairobi.',
  },
  'ai-finance': {
    id: 'ai-finance',
    name: 'M-Pesa & Finance AI',
    role: 'Billing & Revenue Analyst',
    autonomousTrigger: 'On Every M-Pesa Submission',
    defaultShiftTask:
      'Prepare a clean M-Pesa reconciliation checklist for 0118 389 239 (Christine Nasiloli Matendechere) and a deposit reminder template.',
  },
  'ai-qa': {
    id: 'ai-qa',
    name: 'QA & Launch AI',
    role: 'Quality & Handover Engineer',
    autonomousTrigger: 'On Project Review / Launch + Shift',
    defaultShiftTask:
      'Produce today’s pre-launch quality audit checklist covering mobile UX, SSL, forms, WhatsApp links, and Search Console indexing.',
  },
  'ai-voice': {
    id: 'ai-voice',
    name: 'Call & Voice Reception AI',
    role: 'Client Calls & Follow-Up Receptionist',
    autonomousTrigger: 'On Phone Inquiries + Daily Shift',
    defaultShiftTask:
      'Prepare today’s inbound phone call reception greeting for 0118 389 239, a missed-call revival callback script, and a 5-minute client phone discovery sheet.',
  },
  'ai-fulfillment': {
    id: 'ai-fulfillment',
    name: 'Client Fulfillment & Delivery AI',
    role: 'End-to-End Task Execution & Submission Lead',
    autonomousTrigger: 'On Every Inquiry & Project Stage',
    defaultShiftTask:
      'Produce a ready-to-submit client deliverable package template covering completed work summary, preview links, revision steps, and final sign-off.',
  },
  'ai-treasury-guard': {
    id: 'ai-treasury-guard',
    name: 'Treasury & Withdrawal Guard AI',
    role: 'Owner-Only M-Pesa Withdrawal Controller',
    autonomousTrigger: 'On Every M-Pesa Payment + Shift',
    defaultShiftTask:
      'Generate today’s Owner-Only M-Pesa Withdrawal Authorization Protocol confirming strictly Washington Cris is authorized to withdraw company funds to M-Pesa, with two-step SMS & passcode audit checks.',
  },
};

const ALL_WORKER_IDS = Object.keys(AUTONOMOUS_WORKER_ORDERS);

interface AutonomousTaskLog {
  id: string;
  workerId: string;
  workerName: string;
  workerRole: string;
  triggerType: AutonomousTriggerType;
  subject: string;
  output: string;
  status: 'Completed' | 'Needs API Key' | 'Failed';
  createdAt: string;
}

interface AutopilotState {
  enabled: boolean;
  intervalMinutes: number;
  lastShiftAt: string | null;
  nextShiftAt: string | null;
  quotaCooldownUntil: string | null;
  logs: AutonomousTaskLog[];
}

const AUTOPILOT_STATE_FILE = path.join(__dirname, '.novira-autopilot.json');
const DEFAULT_SHIFT_INTERVAL_MINUTES = 720; // Twice daily (12h) to fit comfortably in free-tier RPD limits
const MAX_AUTOPILOT_LOGS = 80;

function loadAutopilotState(): AutopilotState {
  try {
    if (fs.existsSync(AUTOPILOT_STATE_FILE)) {
      const raw = JSON.parse(fs.readFileSync(AUTOPILOT_STATE_FILE, 'utf8')) as Partial<AutopilotState>;
      const enabled = typeof raw.enabled === 'boolean' ? raw.enabled : true;
      const intervalMinutes =
        typeof raw.intervalMinutes === 'number' && raw.intervalMinutes >= 360
          ? raw.intervalMinutes
          : DEFAULT_SHIFT_INTERVAL_MINUTES;
      const logs = Array.isArray(raw.logs) ? raw.logs.slice(0, MAX_AUTOPILOT_LOGS) : [];
      return {
        enabled,
        intervalMinutes,
        lastShiftAt: typeof raw.lastShiftAt === 'string' ? raw.lastShiftAt : null,
        nextShiftAt:
          typeof raw.nextShiftAt === 'string'
            ? raw.nextShiftAt
            : enabled
            ? new Date(Date.now() + intervalMinutes * 60_000).toISOString()
            : null,
        quotaCooldownUntil:
          typeof raw.quotaCooldownUntil === 'string' ? raw.quotaCooldownUntil : null,
        logs,
      };
    }
  } catch {
    // Fallback to clean defaults if state file is unreadable
  }
  return {
    enabled: true,
    intervalMinutes: DEFAULT_SHIFT_INTERVAL_MINUTES,
    lastShiftAt: null,
    nextShiftAt: new Date(Date.now() + DEFAULT_SHIFT_INTERVAL_MINUTES * 60_000).toISOString(),
    quotaCooldownUntil: null,
    logs: [],
  };
}

const autopilotState: AutopilotState = loadAutopilotState();
let runningShift = false;

function isInQuotaCooldown(): boolean {
  if (!autopilotState.quotaCooldownUntil) return false;
  const untilMs = Date.parse(autopilotState.quotaCooldownUntil);
  return Number.isFinite(untilMs) && Date.now() < untilMs;
}

function recordDailyQuotaCooldown(delayMs = 60 * 60_000): void {
  const until = new Date(Date.now() + delayMs).toISOString();
  autopilotState.quotaCooldownUntil = until;
  if (autopilotState.enabled) {
    const existingNext = autopilotState.nextShiftAt ? Date.parse(autopilotState.nextShiftAt) : 0;
    if (!existingNext || existingNext < Date.now() + delayMs) {
      autopilotState.nextShiftAt = until;
    }
  }
  saveAutopilotState();
}

function saveAutopilotState(): void {
  try {
    const payload: AutopilotState = {
      enabled: autopilotState.enabled,
      intervalMinutes: autopilotState.intervalMinutes,
      lastShiftAt: autopilotState.lastShiftAt,
      nextShiftAt: autopilotState.nextShiftAt,
      quotaCooldownUntil: autopilotState.quotaCooldownUntil,
      logs: autopilotState.logs.slice(0, MAX_AUTOPILOT_LOGS),
    };
    fs.writeFileSync(AUTOPILOT_STATE_FILE, JSON.stringify(payload, null, 2), 'utf8');
  } catch {
    // Ignore filesystem persistence failure in ephemeral environments
  }
}

function appendAutopilotLog(entry: AutonomousTaskLog): AutonomousTaskLog {
  const cleaned =
    entry.status === 'Completed'
      ? autopilotState.logs.filter(
          (existing) => !(existing.workerId === entry.workerId && existing.status !== 'Completed')
        )
      : autopilotState.logs;
  if (entry.status === 'Completed') {
    autopilotState.quotaCooldownUntil = null;
  }
  autopilotState.logs = [entry, ...cleaned].slice(0, MAX_AUTOPILOT_LOGS);
  saveAutopilotState();
  return entry;
}

async function sendAgencyEmailAlert(subject: string, htmlBody: string): Promise<boolean> {
  const apiKey = (process.env.RESEND_API_KEY ?? '').trim();
  if (!apiKey) return false;
  const toEmail = (process.env.NOTIFICATION_TO_EMAIL ?? 'noviradigital4@gmail.com').trim();
  const fromEmail = (process.env.RESEND_FROM_EMAIL ?? 'NOVIRA Agency <onboarding@resend.dev>').trim();

  try {
    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [toEmail],
        subject,
        html: htmlBody,
      }),
    });
    return resp.ok;
  } catch {
    return false;
  }
}

async function executeAutonomousWorkerTask(params: {
  workerId: string;
  prompt: string;
  context?: string;
  triggerType: AutonomousTriggerType;
  subject: string;
}): Promise<AutonomousTaskLog> {
  const spec = AUTONOMOUS_WORKER_ORDERS[params.workerId];
  const systemInstruction = AI_WORKER_PROMPTS[params.workerId];
  const createdAt = new Date().toISOString();
  const logId = `auto-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;

  if (!spec || !systemInstruction) {
    return appendAutopilotLog({
      id: logId,
      workerId: params.workerId,
      workerName: 'NOVIRA AI Worker',
      workerRole: 'Specialist',
      triggerType: params.triggerType,
      subject: params.subject,
      output: 'Invalid AI worker identifier.',
      status: 'Failed',
      createdAt,
    });
  }

  const ai = getGeminiClient();
  if (!ai) {
    return appendAutopilotLog({
      id: logId,
      workerId: spec.id,
      workerName: spec.name,
      workerRole: spec.role,
      triggerType: params.triggerType,
      subject: params.subject,
      output:
        'GEMINI_API_KEY is not configured yet. Open Settings → Secrets, select your Gemini API key, and click Apply changes so AI workers complete tasks automatically.',
      status: 'Needs API Key',
      createdAt,
    });
  }

  const combinedPrompt = params.context
    ? `Context:\n${params.context}\n\nAutonomous Duty / Task:\n${params.prompt}`
    : params.prompt;

  try {
    const text = await generateGeminiTextWithRetry(ai, {
      workerId: spec.id,
      contents: combinedPrompt,
      systemInstruction,
      maxAttemptsPerModel: 2,
    });
    return appendAutopilotLog({
      id: logId,
      workerId: spec.id,
      workerName: spec.name,
      workerRole: spec.role,
      triggerType: params.triggerType,
      subject: params.subject,
      output: text,
      status: 'Completed',
      createdAt,
    });
  } catch (err) {
    const classified = classifyGeminiError(err);
    if (classified.kind === 'daily_quota') {
      recordDailyQuotaCooldown(classified.retryDelayMs);
    }
    return appendAutopilotLog({
      id: logId,
      workerId: spec.id,
      workerName: spec.name,
      workerRole: spec.role,
      triggerType: params.triggerType,
      subject: params.subject,
      output: classified.friendly,
      status: classified.kind === 'auth' ? 'Needs API Key' : 'Failed',
      createdAt,
    });
  }
}

async function executeBatchedWorkerTasks(
  tasks: Array<{ workerId: string; prompt: string; subject: string }>,
  options: {
    context?: string;
    triggerType: AutonomousTriggerType;
  }
): Promise<{ logs: AutonomousTaskLog[]; hitDailyQuota: boolean }> {
  const ai = getGeminiClient();
  if (!ai) {
    const first = tasks[0];
    if (!first) return { logs: [], hitDailyQuota: false };
    const log = await executeAutonomousWorkerTask({
      workerId: first.workerId,
      prompt: first.prompt,
      context: options.context,
      triggerType: options.triggerType,
      subject: first.subject,
    });
    return { logs: [log], hitDailyQuota: false };
  }

  if (tasks.length <= 1) {
    const only = tasks[0];
    if (!only) return { logs: [], hitDailyQuota: false };
    const log = await executeAutonomousWorkerTask({
      workerId: only.workerId,
      prompt: only.prompt,
      context: options.context,
      triggerType: options.triggerType,
      subject: only.subject,
    });
    return {
      logs: [log],
      hitDailyQuota: log.status !== 'Completed' && log.output.includes('daily Gemini request limit'),
    };
  }

  const allLogs: AutonomousTaskLog[] = [];
  const chunkSize = 7; // Run up to 7 AI directors per single Gemini call to conserve RPD quota
  let hitDailyQuota = false;

  for (let start = 0; start < tasks.length; start += chunkSize) {
    const chunk = tasks.slice(start, start + chunkSize);
    const workerInstructions = chunk
      .map((t) => {
        const order = AUTONOMOUS_WORKER_ORDERS[t.workerId];
        return `### workerId: "${t.workerId}" (${order?.name ?? t.workerId} — ${order?.role ?? 'Specialist'})\nTask: ${t.prompt}`;
      })
      .join('\n\n');

    const batchPrompt = [
      options.context ? `Shared Context:\n${options.context}` : '',
      `Produce crisp, practical, Nairobi-ready deliverables (120–240 words each, ready for Washington Cris to copy/use immediately) for EVERY listed NOVIRA AI director below:`,
      workerInstructions,
      `Return valid JSON matching the schema with one deliverable object per workerId.`,
    ]
      .filter(Boolean)
      .join('\n\n');

    try {
      const rawJson = await generateGeminiTextWithRetry(ai, {
        workerId: `batch(${chunk.map((c) => c.workerId).join(',')})`,
        contents: batchPrompt,
        systemInstruction: `You orchestrate multiple NOVIRA – Digital Solutions Agency AI Department Directors. ${NOVIRA_AGENCY_CONTEXT}`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            deliverables: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  workerId: { type: Type.STRING },
                  output: { type: Type.STRING },
                },
                required: ['workerId', 'output'],
              },
            },
          },
          required: ['deliverables'],
        },
        maxAttemptsPerModel: 2,
      });

      const parsed = JSON.parse(rawJson) as {
        deliverables?: Array<{ workerId?: string; output?: string }>;
      };
      const outputById = new Map<string, string>();
      for (const item of parsed.deliverables ?? []) {
        if (item.workerId && typeof item.output === 'string' && item.output.trim()) {
          outputById.set(item.workerId.trim(), item.output.trim());
        }
      }

      for (const t of chunk) {
        const spec = AUTONOMOUS_WORKER_ORDERS[t.workerId];
        const out = outputById.get(t.workerId);
        if (spec && out) {
          allLogs.push(
            appendAutopilotLog({
              id: `auto-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
              workerId: spec.id,
              workerName: spec.name,
              workerRole: spec.role,
              triggerType: options.triggerType,
              subject: t.subject,
              output: out,
              status: 'Completed',
              createdAt: new Date().toISOString(),
            })
          );
        }
      }

      const missing = chunk.filter((t) => !outputById.has(t.workerId));
      for (const m of missing) {
        const entry = await executeAutonomousWorkerTask({
          workerId: m.workerId,
          prompt: m.prompt,
          context: options.context,
          triggerType: options.triggerType,
          subject: m.subject,
        });
        allLogs.push(entry);
        if (entry.output.includes('daily Gemini request limit')) {
          hitDailyQuota = true;
          break;
        }
      }
      if (hitDailyQuota) break;
    } catch (err) {
      const classified = classifyGeminiError(err);
      if (classified.kind === 'daily_quota') {
        hitDailyQuota = true;
        recordDailyQuotaCooldown(classified.retryDelayMs);
      }
      const firstMissing = chunk[0];
      if (firstMissing) {
        const spec = AUTONOMOUS_WORKER_ORDERS[firstMissing.workerId];
        allLogs.push(
          appendAutopilotLog({
            id: `auto-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
            workerId: spec?.id ?? firstMissing.workerId,
            workerName: spec?.name ?? 'NOVIRA AI Workforce',
            workerRole: spec?.role ?? 'Autonomous Director',
            triggerType: options.triggerType,
            subject: firstMissing.subject,
            output: classified.friendly,
            status: classified.kind === 'auth' ? 'Needs API Key' : 'Failed',
            createdAt: new Date().toISOString(),
          })
        );
      }
      break;
    }

    if (start + chunkSize < tasks.length) {
      await new Promise((r) => setTimeout(r, 2_500));
    }
  }

  return { logs: allLogs, hitDailyQuota };
}

function detectSpecialistWorkerId(discipline: string, packageName: string, message: string): string {
  const combined = `${discipline} ${packageName} ${message}`.toLowerCase();
  if (/brand|logo|identity|stationery|graphic|print|packaging/.test(combined)) {
    return 'ai-brand';
  }
  if (/video|reel|media|photo|shoot|commercial|tiktok/.test(combined)) {
    return 'ai-media';
  }
  if (/marketing|ads|seo|growth|campaign|social|instagram|facebook|google/.test(combined)) {
    return 'ai-growth';
  }
  if (/web|site|landing|ecommerce|portal|app|redesign|domain/.test(combined)) {
    return 'ai-web';
  }
  return 'ai-web';
}

async function runInquiryAutopilotPipeline(details: {
  name: string;
  email: string;
  phone?: string;
  packageName: string;
  discipline: string;
  message: string;
  trackingCode?: string;
}): Promise<void> {
  if (!autopilotState.enabled) return;

  const contextStr = [
    `Client Name: ${details.name}`,
    `Email: ${details.email}`,
    details.phone ? `Phone/WhatsApp: ${details.phone}` : '',
    `Selected Package: ${details.packageName}`,
    `Discipline: ${details.discipline}`,
    details.trackingCode ? `Tracking Code: ${details.trackingCode}` : '',
    `Client Message: ${details.message}`,
  ]
    .filter(Boolean)
    .join('\n');

  if (!getGeminiClient()) {
    await executeAutonomousWorkerTask({
      workerId: 'ai-concierge',
      prompt: `Prepare instant onboarding response for ${details.name}.`,
      context: contextStr,
      triggerType: 'New Inquiry',
      subject: `${details.name} · ${details.packageName}`,
    });
    return;
  }

  const specialistId = detectSpecialistWorkerId(
    details.discipline,
    details.packageName,
    details.message
  );

  const subject = `${details.name} · ${details.packageName}`;
  const tasks: Array<{ workerId: string; prompt: string; subject: string }> = [
    {
      workerId: 'ai-concierge',
      subject,
      prompt: `Write a warm, ready-to-send WhatsApp message and short email welcoming ${details.name} to NOVIRA, acknowledging their "${details.packageName}" inquiry${details.trackingCode ? ` (Tracking Code: ${details.trackingCode})` : ''}, and explaining next steps.`,
    },
    ...(details.phone
      ? [
          {
            workerId: 'ai-voice',
            subject,
            prompt: `Prepare a warm inbound/callback phone reception script and missed-call WhatsApp/SMS backup message for ${details.name} (${details.phone}) regarding "${details.packageName}".`,
          },
        ]
      : []),
    {
      workerId: 'ai-proposal',
      subject,
      prompt: `Draft a crisp KSh proposal & scope-of-work summary for ${details.name} covering "${details.packageName}", deliverable milestones, timeline, and 50% M-Pesa deposit terms (0118 389 239 · Christine Nasiloli Matendechere).`,
    },
    {
      workerId: specialistId,
      subject,
      prompt: `Prepare a practical technical/creative kickoff blueprint tailored to ${details.name}'s brief (${details.discipline} / ${details.packageName}).`,
    },
    {
      workerId: 'ai-fulfillment',
      subject,
      prompt: `Execute the initial required work draft for ${details.name}'s request ("${details.message}") and format it as a structured, ready-to-review client submission package.`,
    },
    {
      workerId: 'ai-ops',
      subject,
      prompt: `Create a 4-milestone execution plan and internal studio checklist to deliver ${details.name}'s project on time.`,
    },
  ];

  const { logs } = await executeBatchedWorkerTasks(tasks, {
    context: contextStr,
    triggerType: 'New Inquiry',
  });

  const successful = logs.filter((l) => l.status === 'Completed');
  if (successful.length > 0) {
    const sections = successful
      .map(
        (l) =>
          `<div style="margin-top:16px;padding:12px;border:1px solid #2D2516;border-radius:8px;background:#0F1014;">` +
          `<div style="color:#E5B842;font-weight:bold;margin-bottom:6px;">${escapeHtml(l.workerName)} (${escapeHtml(l.workerRole)})</div>` +
          `<div style="white-space:pre-wrap;font-size:13px;line-height:1.5;">${escapeHtml(l.output)}</div>` +
          `</div>`
      )
      .join('');
    await sendAgencyEmailAlert(
      `[NOVIRA AI Workforce] Auto-Prepared Replies & Brief for ${details.name}`,
      `<div style="font-family:sans-serif;background:#08080A;color:#F5F2EB;padding:24px;border-radius:12px;">` +
        `<h2 style="color:#E5B842;margin:0 0 8px;">Autonomous AI Workforce Dossier</h2>` +
        `<p style="color:#A8A29E;margin:0 0 12px;">Your AI team automatically prepared replies, KSh proposal scope, and kickoff specs for <strong>${escapeHtml(details.name)}</strong> (${escapeHtml(details.packageName)}).</p>` +
        sections +
        `</div>`
    );
  }
}

async function runMpesaAutopilotPipeline(details: {
  clientName: string;
  title: string;
  reference: string;
  phone?: string;
  amountKsh: number;
}): Promise<void> {
  if (!autopilotState.enabled) return;

  const contextStr = [
    `Client: ${details.clientName}`,
    `Item/Package: ${details.title}`,
    `Amount Submitted: KSh ${Math.round(details.amountKsh).toLocaleString()}`,
    `M-Pesa Reference / Code: ${details.reference}`,
    details.phone ? `Client Phone: ${details.phone}` : '',
    `M-Pesa Receiver: 0118 389 239 (Christine Nasiloli Matendechere)`,
  ]
    .filter(Boolean)
    .join('\n');

  const amountLabel = `KSh ${Math.round(details.amountKsh).toLocaleString()} · ${details.clientName}`;
  const tasks: Array<{ workerId: string; prompt: string; subject: string }> = [
    {
      workerId: 'ai-finance',
      subject: amountLabel,
      prompt: `Prepare a quick SMS verification check note for reference "${details.reference}" (KSh ${Math.round(details.amountKsh).toLocaleString()}) and a formal NOVIRA payment receipt summary.`,
    },
    {
      workerId: 'ai-treasury-guard',
      subject: `Owner Guard · ${amountLabel}`,
      prompt: `Run Owner-Only M-Pesa Treasury Authorization check for incoming KSh ${Math.round(details.amountKsh).toLocaleString()} (${details.reference}): confirm settlement lock so ONLY Washington Cris is authorized to withdraw company funds to M-Pesa.`,
    },
    {
      workerId: 'ai-concierge',
      subject: amountLabel,
      prompt: `Write a warm WhatsApp confirmation message thanking ${details.clientName} for submitting M-Pesa reference ${details.reference} for "${details.title}", confirming onboarding is starting.`,
    },
  ];

  const { logs } = await executeBatchedWorkerTasks(tasks, {
    context: contextStr,
    triggerType: 'M-Pesa Payment',
  });

  const completed = logs.filter((l) => l.status === 'Completed');
  if (completed.length > 0) {
    const sections = completed
      .map(
        (l) =>
          `<div style="margin-top:16px;padding:12px;border:1px solid #2D2516;border-radius:8px;background:#0F1014;">` +
          `<div style="color:#E5B842;font-weight:bold;margin-bottom:6px;">${escapeHtml(l.workerName)}</div>` +
          `<div style="white-space:pre-wrap;font-size:13px;line-height:1.5;">${escapeHtml(l.output)}</div>` +
          `</div>`
      )
      .join('');
    await sendAgencyEmailAlert(
      `[NOVIRA AI Finance] M-Pesa Receipt & Owner Guard Check for ${details.clientName}`,
      `<div style="font-family:sans-serif;background:#08080A;color:#F5F2EB;padding:24px;border-radius:12px;">` +
        `<h2 style="color:#E5B842;margin:0 0 8px;">M-Pesa AI Verification, Owner Guard &amp; Client Reply</h2>` +
        sections +
        `</div>`
    );
  }
}

async function runProjectStageAutopilotPipeline(details: {
  projectId: string;
  title: string;
  client: string;
  discipline: string;
  status: string;
  progress: number;
}): Promise<void> {
  if (!autopilotState.enabled) return;
  if (details.status !== 'In Review' && details.status !== 'Completed') return;

  const contextStr = `Project ${details.projectId}: ${details.title} | Client: ${details.client} | Discipline: ${details.discipline} | Stage: ${details.status} (${details.progress}%)`;
  const qaPrompt =
    details.status === 'Completed'
      ? `Write a polished client handover guide and post-launch care message for ${details.client} now that "${details.title}" is Completed.`
      : `Run a pre-launch QA checklist (mobile responsiveness, links, speed, forms, SEO & WhatsApp CTA check) for "${details.title}" (${details.discipline}) before final client approval.`;

  const fulfillmentPrompt =
    details.status === 'Completed'
      ? `Compile the final work submission package and sign-off note to submit completed "${details.title}" deliverables to ${details.client}.`
      : `Package the review-ready deliverables and client feedback instructions for "${details.title}" to submit to ${details.client}.`;

  await executeBatchedWorkerTasks(
    [
      {
        workerId: 'ai-qa',
        prompt: qaPrompt,
        subject: `${details.projectId} · ${details.status}`,
      },
      {
        workerId: 'ai-fulfillment',
        prompt: fulfillmentPrompt,
        subject: `Submission · ${details.projectId} · ${details.client}`,
      },
    ],
    {
      context: contextStr,
      triggerType: 'Project Stage',
    }
  );
}

async function runAutonomousShift(
  targetWorkerIds?: string[],
  triggerType: 'Scheduled Shift' | 'Manual Shift' = 'Scheduled Shift'
): Promise<{ started: boolean; logsCreated: AutonomousTaskLog[] }> {
  if (runningShift) {
    return { started: false, logsCreated: [] };
  }
  runningShift = true;

  try {
    const ids =
      targetWorkerIds && targetWorkerIds.length > 0 ? targetWorkerIds : ALL_WORKER_IDS;

    const tasks = ids
      .map((workerId) => {
        const order = AUTONOMOUS_WORKER_ORDERS[workerId];
        if (!order) return null;
        return {
          workerId,
          prompt: order.defaultShiftTask,
          subject: `${order.name} · Autonomous Shift`,
        };
      })
      .filter((t): t is { workerId: string; prompt: string; subject: string } => Boolean(t));

    const { logs: logsCreated, hitDailyQuota } = await executeBatchedWorkerTasks(tasks, {
      triggerType,
    });

    autopilotState.lastShiftAt = new Date().toISOString();
    if (autopilotState.enabled && !hitDailyQuota) {
      autopilotState.nextShiftAt = new Date(
        Date.now() + autopilotState.intervalMinutes * 60_000
      ).toISOString();
    }
    saveAutopilotState();

    const completed = logsCreated.filter((l) => l.status === 'Completed');
    if (completed.length > 1) {
      const sections = completed
        .map(
          (l) =>
            `<div style="margin-top:14px;padding:10px;border:1px solid #2D2516;border-radius:8px;background:#0F1014;">` +
            `<div style="color:#E5B842;font-weight:bold;margin-bottom:4px;">${escapeHtml(l.workerName)}</div>` +
            `<div style="white-space:pre-wrap;font-size:12px;line-height:1.45;">${escapeHtml(l.output)}</div>` +
            `</div>`
        )
        .join('');
      await sendAgencyEmailAlert(
        `[NOVIRA AI Workforce] ${completed.length} Autonomous Deliverables Ready`,
        `<div style="font-family:sans-serif;background:#08080A;color:#F5F2EB;padding:24px;border-radius:12px;">` +
          `<h2 style="color:#E5B842;margin:0 0 8px;">NOVIRA AI Workforce Shift Complete</h2>` +
          `<p style="color:#A8A29E;margin:0 0 12px;">${completed.length} AI directors completed their autonomous tasks for NOVIRA Nairobi.</p>` +
          sections +
          `</div>`
      );
    }

    return { started: true, logsCreated };
  } finally {
    runningShift = false;
  }
}

function startAutopilotScheduler(): void {
  // Check every 30 minutes whether a scheduled autonomous shift is due
  const timer = setInterval(() => {
    if (!autopilotState.enabled || runningShift || isInQuotaCooldown()) return;
    const dueMs = autopilotState.nextShiftAt ? Date.parse(autopilotState.nextShiftAt) : 0;
    if (!autopilotState.lastShiftAt || Date.now() >= dueMs) {
      void runAutonomousShift(undefined, 'Scheduled Shift');
    }
  }, 30 * 60_000);
  timer.unref();

  // Only run initial boot shift on a completely fresh workspace with zero logs yet
  const bootTimer = setTimeout(() => {
    if (
      autopilotState.enabled &&
      !autopilotState.lastShiftAt &&
      autopilotState.logs.length === 0 &&
      !runningShift &&
      !isInQuotaCooldown() &&
      getGeminiClient()
    ) {
      void runAutonomousShift(undefined, 'Scheduled Shift');
    }
  }, 15_000);
  bootTimer.unref();
}

interface WorkspaceWorker {
  id: string;
  name: string;
  role: string;
  specialty: string;
  availability: 'Active' | 'Available' | 'In Sprint';
}

interface WorkspaceClientLead {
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

interface WorkspaceMilestone {
  label: string;
  done: boolean;
}

interface WorkspaceProjectUpdate {
  id: string;
  author: string;
  role: 'Client' | 'NOVIRA Team';
  message: string;
  time: string;
}

interface WorkspaceProject {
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
  status: 'In Progress' | 'In Review' | 'Completed';
  progress: number;
  milestones: WorkspaceMilestone[];
  updates: WorkspaceProjectUpdate[];
}

interface WorkspaceInvoice {
  id: string;
  client: string;
  description: string;
  amountKsh: number;
  method: 'M-Pesa';
  date: string;
  status: 'Paid' | 'Pending';
}

interface WorkspaceCaseStudy {
  id: string;
  client: string;
  sector: string;
  category: 'Website Design' | 'Branding & Print' | 'Creative Media' | 'Digital Marketing';
  serviceId:
    | 'website-design'
    | 'branding'
    | 'graphic-design'
    | 'creative-media'
    | 'technology-solutions'
    | 'digital-marketing';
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

interface WorkspaceState {
  workers: WorkspaceWorker[];
  clients: WorkspaceClientLead[];
  projects: WorkspaceProject[];
  invoices: WorkspaceInvoice[];
  portfolioItems: WorkspaceCaseStudy[];
  hideSamplePortfolio: boolean;
}

const DEFAULT_WORKSPACE_WORKERS: WorkspaceWorker[] = [
  {
    id: 'w-1',
    name: 'Washington Cris',
    role: 'Founder & Lead Director',
    specialty: 'Brand Strategy, Web Systems & Client Delivery',
    availability: 'Active',
  },
];

const WORKSPACE_STATE_FILE = path.join(__dirname, '.novira-workspace.json');

function loadWorkspaceState(): WorkspaceState {
  try {
    if (fs.existsSync(WORKSPACE_STATE_FILE)) {
      const raw = JSON.parse(fs.readFileSync(WORKSPACE_STATE_FILE, 'utf8')) as Partial<WorkspaceState>;
      return {
        workers:
          Array.isArray(raw.workers) && raw.workers.length > 0
            ? raw.workers
            : [...DEFAULT_WORKSPACE_WORKERS],
        clients: Array.isArray(raw.clients) ? raw.clients : [],
        projects: Array.isArray(raw.projects) ? raw.projects : [],
        invoices: Array.isArray(raw.invoices) ? raw.invoices : [],
        portfolioItems: Array.isArray(raw.portfolioItems) ? raw.portfolioItems : [],
        hideSamplePortfolio: Boolean(raw.hideSamplePortfolio),
      };
    }
  } catch {
    // Fallback cleanly to empty live workspace
  }
  return {
    workers: [...DEFAULT_WORKSPACE_WORKERS],
    clients: [],
    projects: [],
    invoices: [],
    portfolioItems: [],
    hideSamplePortfolio: false,
  };
}

const workspaceState: WorkspaceState = loadWorkspaceState();

function saveWorkspaceState(): void {
  try {
    fs.writeFileSync(WORKSPACE_STATE_FILE, JSON.stringify(workspaceState, null, 2), 'utf8');
  } catch {
    // Ignore filesystem errors in read-only environments
  }
}

function generateShortTrackingCode(prefix = 'NV'): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(8);
  let suffix = '';
  for (let i = 0; i < bytes.length; i += 1) {
    suffix += alphabet[bytes[i] % alphabet.length];
  }
  return `${prefix}-${suffix}`;
}

function recordInquiryInWorkspace(details: {
  name: string;
  email: string;
  phone?: string;
  packageName: string;
  discipline: string;
  message: string;
  trackingCode?: string;
}): string {
  const code = details.trackingCode?.trim() || generateShortTrackingCode('NV');
  const existingLead = workspaceState.clients.find(
    (c) => c.trackingCode && c.trackingCode.toLowerCase() === code.toLowerCase()
  );
  if (!existingLead) {
    const newLead: WorkspaceClientLead = {
      id: `CL-${243 + workspaceState.clients.length}`,
      name: details.name,
      email: details.email,
      phone: details.phone,
      packageName: details.packageName,
      discipline: details.discipline,
      message: details.message,
      source: 'Website Inquiry',
      trackingCode: code,
      status: 'New Inquiry',
    };
    workspaceState.clients = [newLead, ...workspaceState.clients].slice(0, 300);
  }

  const existingProj = workspaceState.projects.find(
    (p) =>
      p.id.toLowerCase() === code.toLowerCase() ||
      (p.trackingCode && p.trackingCode.toLowerCase() === code.toLowerCase())
  );
  if (!existingProj) {
    const today = new Date();
    const targetEnd = new Date(today);
    targetEnd.setDate(targetEnd.getDate() + 14);
    const priceMatch = details.packageName.match(/(\d[\d,]*)/);
    const parsedAmount = priceMatch ? Number(priceMatch[1].replace(/,/g, '')) : 10000;
    const assignee = workspaceState.workers[0]?.name ?? 'Washington Cris';

    const newProject: WorkspaceProject = {
      id: code,
      trackingCode: code,
      title: `${details.packageName} Project`,
      client: details.name,
      clientEmail: details.email,
      assignee,
      discipline: details.discipline || 'Digital Solutions',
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
          author: details.name,
          role: 'Client',
          message: details.message,
          time: 'Just now',
        },
      ],
    };

    workspaceState.projects = [newProject, ...workspaceState.projects].slice(0, 300);
  }
  saveWorkspaceState();
  return code;
}

function recordMpesaInWorkspace(details: {
  clientName: string;
  title: string;
  reference: string;
  amountKsh: number;
}): void {
  const cleanRef = details.reference.trim();
  const duplicate = workspaceState.invoices.find((inv) =>
    inv.description.toLowerCase().includes(`(${cleanRef.toLowerCase()})`)
  );
  if (duplicate) return;

  const newInvoice: WorkspaceInvoice = {
    id: `NV-${2041 + workspaceState.invoices.length}`,
    client: details.clientName,
    description: `${details.title} (${cleanRef})`,
    amountKsh: Math.round(details.amountKsh),
    method: 'M-Pesa',
    date: 'Awaiting M-Pesa SMS check',
    status: 'Pending',
  };

  workspaceState.invoices = [newInvoice, ...workspaceState.invoices].slice(0, 300);
  saveWorkspaceState();
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '32kb' }));

  app.get('/api/admin/status', (_req: Request, res: Response) => {
    const envConfigured = getEnvAdminPasscode().length > 0;
    const claimed = Boolean(claimedAdminHash);
    res.json({
      configured: envConfigured || claimed,
      claimed,
      envConfigured,
    });
  });

  app.post('/api/admin/setup', async (req: Request, res: Response) => {
    const envConfigured = getEnvAdminPasscode().length > 0;
    if (envConfigured || claimedAdminHash) {
      res.status(409).json({
        error: 'Admin password is already configured. Please unlock with your password.',
      });
      return;
    }

    const password = (req.body as { password?: unknown })?.password;
    const formatError = validatePasswordFormat(password);
    if (formatError || typeof password !== 'string') {
      res.status(400).json({ error: formatError ?? 'Invalid password.' });
      return;
    }

    claimedAdminHash = await hashPassword(password);
    const token = issueAdminToken();
    res.status(201).json({ token, configured: true, claimed: true });
  });

  app.post('/api/admin/login', async (req: Request, res: Response) => {
    const clientKey = req.ip || 'default';
    if (!checkLoginRateLimit(clientKey)) {
      res.status(429).json({ error: 'Too many attempts. Please wait a minute and try again.' });
      return;
    }

    const envConfigured = getEnvAdminPasscode().length > 0;
    if (!envConfigured && !claimedAdminHash) {
      res.status(400).json({ error: 'No admin password has been set yet.' });
      return;
    }

    const password = (req.body as { password?: unknown })?.password;
    if (typeof password !== 'string' || password.length === 0 || password.length > 128) {
      res.status(400).json({ error: 'Please enter your password.' });
      return;
    }

    const valid = await verifySubmittedPassword(password);
    if (!valid) {
      res.status(401).json({ error: 'Incorrect admin password.' });
      return;
    }

    loginAttempts.delete(clientKey);
    const token = issueAdminToken();
    res.json({ token });
  });

  app.get('/api/admin/verify', requireAdminAuth, (_req: Request, res: Response) => {
    res.json({ authenticated: true });
  });

  app.post('/api/admin/change-password', requireAdminAuth, async (req: Request, res: Response) => {
    if (getEnvAdminPasscode().length > 0) {
      res.status(403).json({
        error:
          'This portal is locked using the ADMIN_CONTROL_PASSCODE secret. Update it in Settings → Secrets.',
      });
      return;
    }

    const body = req.body as { currentPassword?: unknown; newPassword?: unknown };
    if (typeof body?.currentPassword !== 'string' || body.currentPassword.length === 0) {
      res.status(400).json({ error: 'Enter your current password.' });
      return;
    }

    const formatError = validatePasswordFormat(body.newPassword);
    if (formatError || typeof body.newPassword !== 'string') {
      res.status(400).json({ error: formatError ?? 'Invalid new password.' });
      return;
    }

    const validCurrent = await verifySubmittedPassword(body.currentPassword);
    if (!validCurrent) {
      res.status(401).json({ error: 'Current password is incorrect.' });
      return;
    }

    claimedAdminHash = await hashPassword(body.newPassword);
    const currentPayload = res.locals.adminToken as AdminTokenPayload | undefined;
    if (currentPayload?.jti) {
      revokedTokenIds.add(currentPayload.jti);
    }
    const token = issueAdminToken();
    res.json({ token, message: 'Admin password updated.' });
  });

  app.post('/api/admin/logout', requireAdminAuth, (_req: Request, res: Response) => {
    const payload = res.locals.adminToken as AdminTokenPayload | undefined;
    if (payload?.jti) {
      revokedTokenIds.add(payload.jti);
    }
    res.json({ locked: true });
  });

  app.post('/api/admin/ai-worker', requireAdminAuth, async (req: Request, res: Response) => {
    const body = req.body as { workerId?: unknown; prompt?: unknown; context?: unknown };
    const workerId = typeof body?.workerId === 'string' ? body.workerId.trim() : '';
    const prompt = typeof body?.prompt === 'string' ? body.prompt.trim() : '';
    const context = typeof body?.context === 'string' ? body.context.trim() : '';

    const systemInstruction = AI_WORKER_PROMPTS[workerId];
    if (!systemInstruction) {
      res.status(400).json({ error: 'Selected AI worker is invalid.' });
      return;
    }
    if (!prompt || prompt.length > 4000) {
      res.status(400).json({ error: 'Please enter a task prompt (1–4,000 characters).' });
      return;
    }
    if (context.length > 4000) {
      res.status(400).json({ error: 'Attached project context is too long.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured yet. Add your Gemini API key in Settings → Secrets to run AI workers.',
      });
      return;
    }

    const combinedPrompt = context
      ? `Context:\n${context}\n\nTask for you:\n${prompt}`
      : prompt;

    try {
      const text = await generateGeminiTextWithRetry(ai, {
        workerId,
        contents: combinedPrompt,
        systemInstruction,
        maxAttemptsPerModel: 2,
      });
      const spec = AUTONOMOUS_WORKER_ORDERS[workerId];
      if (spec) {
        appendAutopilotLog({
          id: `dir-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
          workerId: spec.id,
          workerName: spec.name,
          workerRole: spec.role,
          triggerType: 'Manual Directive',
          subject: prompt.slice(0, 72),
          output: text,
          status: 'Completed',
          createdAt: new Date().toISOString(),
        });
      }
      res.json({ output: text, workerId });
    } catch (err) {
      const classified = classifyGeminiError(err);
      if (classified.kind === 'daily_quota') {
        recordDailyQuotaCooldown(classified.retryDelayMs);
      }
      const status =
        classified.kind === 'auth'
          ? 403
          : classified.kind === 'daily_quota' || classified.kind === 'rate_limit'
          ? 429
          : 502;
      res.status(status).json({ error: classified.friendly });
    }
  });

  app.get('/api/admin/autopilot/status', requireAdminAuth, (_req: Request, res: Response) => {
    res.json({
      enabled: autopilotState.enabled,
      intervalMinutes: autopilotState.intervalMinutes,
      lastShiftAt: autopilotState.lastShiftAt,
      nextShiftAt: autopilotState.nextShiftAt,
      quotaCooldownUntil: isInQuotaCooldown() ? autopilotState.quotaCooldownUntil : null,
      runningShift,
      geminiConfigured: Boolean(getGeminiClient()),
      logs: autopilotState.logs,
    });
  });

  app.post('/api/admin/autopilot/toggle', requireAdminAuth, (req: Request, res: Response) => {
    const enabled = (req.body as { enabled?: unknown })?.enabled;
    if (typeof enabled !== 'boolean') {
      res.status(400).json({ error: 'enabled must be true or false.' });
      return;
    }
    autopilotState.enabled = enabled;
    autopilotState.nextShiftAt = enabled
      ? new Date(Date.now() + autopilotState.intervalMinutes * 60_000).toISOString()
      : null;
    saveAutopilotState();
    res.json({
      enabled: autopilotState.enabled,
      intervalMinutes: autopilotState.intervalMinutes,
      lastShiftAt: autopilotState.lastShiftAt,
      nextShiftAt: autopilotState.nextShiftAt,
      runningShift,
      geminiConfigured: Boolean(getGeminiClient()),
      logs: autopilotState.logs,
    });
  });

  app.post('/api/admin/autopilot/run-shift', requireAdminAuth, async (req: Request, res: Response) => {
    const body = req.body as { workerId?: unknown; retryFailedOnly?: unknown };
    const rawWorkerId = body?.workerId;
    const workerId = typeof rawWorkerId === 'string' && rawWorkerId.trim() ? rawWorkerId.trim() : undefined;
    const retryFailedOnly = Boolean(body?.retryFailedOnly);

    if (workerId && !AUTONOMOUS_WORKER_ORDERS[workerId]) {
      res.status(400).json({ error: 'Invalid AI worker selected.' });
      return;
    }

    if (runningShift) {
      res.status(409).json({
        error: 'An autonomous AI workforce shift is already running. Please wait a few seconds.',
      });
      return;
    }

    if (workerId) {
      const result = await runAutonomousShift([workerId], 'Manual Shift');
      res.json({
        started: result.started,
        completedSync: true,
        enabled: autopilotState.enabled,
        intervalMinutes: autopilotState.intervalMinutes,
        lastShiftAt: autopilotState.lastShiftAt,
        nextShiftAt: autopilotState.nextShiftAt,
        runningShift,
        geminiConfigured: Boolean(getGeminiClient()),
        logs: autopilotState.logs,
      });
      return;
    }

    let targetIds: string[] | undefined;
    if (retryFailedOnly) {
      const latestByWorker = new Map<string, AutonomousTaskLog>();
      for (const log of autopilotState.logs) {
        if (!latestByWorker.has(log.workerId)) {
          latestByWorker.set(log.workerId, log);
        }
      }
      targetIds = ALL_WORKER_IDS.filter((id) => {
        const latest = latestByWorker.get(id);
        return !latest || latest.status !== 'Completed';
      });
      if (targetIds.length === 0) {
        res.json({
          started: false,
          completedSync: true,
          enabled: autopilotState.enabled,
          intervalMinutes: autopilotState.intervalMinutes,
          lastShiftAt: autopilotState.lastShiftAt,
          nextShiftAt: autopilotState.nextShiftAt,
          runningShift,
          geminiConfigured: Boolean(getGeminiClient()),
          logs: autopilotState.logs,
        });
        return;
      }
    }

    // Run multi-worker shift in background so the UI never blocks or times out
    void runAutonomousShift(targetIds, 'Manual Shift');
    res.status(202).json({
      started: true,
      completedSync: false,
      runningShift: true,
      targetedCount: targetIds ? targetIds.length : ALL_WORKER_IDS.length,
      enabled: autopilotState.enabled,
      intervalMinutes: autopilotState.intervalMinutes,
      lastShiftAt: autopilotState.lastShiftAt,
      nextShiftAt: autopilotState.nextShiftAt,
      geminiConfigured: Boolean(getGeminiClient()),
      logs: autopilotState.logs,
    });
  });

  app.post('/api/admin/autopilot/project-event', requireAdminAuth, (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const projectId = typeof body?.projectId === 'string' ? body.projectId.trim().slice(0, 64) : '';
    const title = typeof body?.title === 'string' ? body.title.trim().slice(0, 160) : '';
    const client = typeof body?.client === 'string' ? body.client.trim().slice(0, 120) : '';
    const discipline =
      typeof body?.discipline === 'string' ? body.discipline.trim().slice(0, 120) : 'Digital Solutions';
    const status = typeof body?.status === 'string' ? body.status.trim().slice(0, 64) : '';
    const progress = Number(body?.progress ?? 0);

    if (!projectId || !title || !client || !status) {
      res.status(400).json({ error: 'Project details are required.' });
      return;
    }

    void runProjectStageAutopilotPipeline({
      projectId,
      title,
      client,
      discipline,
      status,
      progress: Number.isFinite(progress) ? progress : 0,
    });

    res.json({ ok: true, queued: autopilotState.enabled });
  });

  app.delete('/api/admin/autopilot/logs', requireAdminAuth, (_req: Request, res: Response) => {
    autopilotState.logs = [];
    saveAutopilotState();
    res.json({ cleared: true, logs: [] });
  });

  app.get('/api/portfolio', (_req: Request, res: Response) => {
    res.json({
      items: workspaceState.portfolioItems,
      hideSamplePortfolio: workspaceState.hideSamplePortfolio,
    });
  });

  app.get('/api/client/track/:code', (req: Request, res: Response) => {
    const code = String(req.params.code ?? '').trim();
    if (!code || !/^[a-zA-Z0-9_-]{4,64}$/.test(code)) {
      res.status(404).json({ error: 'Tracking code not found.' });
      return;
    }
    const lower = code.toLowerCase();
    const proj = workspaceState.projects.find(
      (p) => p.id.toLowerCase() === lower || p.trackingCode?.toLowerCase() === lower
    );
    if (!proj) {
      res.status(404).json({ error: 'Tracking code not found.' });
      return;
    }
    const firstName = proj.client.split(/\s+/)[0] || 'Client';
    res.json({
      id: proj.id,
      trackingCode: proj.trackingCode ?? proj.id,
      title: proj.title,
      client: firstName,
      discipline: proj.discipline,
      assignee: proj.assignee,
      startDate: proj.startDate,
      endDate: proj.endDate,
      valueKsh: 0,
      status: proj.status,
      progress: proj.progress,
      milestones: proj.milestones,
      updates: proj.updates,
    });
  });

  app.post('/api/client/track/:code/updates', (req: Request, res: Response) => {
    const code = String(req.params.code ?? '').trim();
    const body = req.body as { author?: unknown; message?: unknown };
    const author =
      typeof body?.author === 'string' && body.author.trim()
        ? body.author.trim().slice(0, 120)
        : 'Client';
    const message = typeof body?.message === 'string' ? body.message.trim().slice(0, 2000) : '';
    if (!message) {
      res.status(400).json({ error: 'Message is required.' });
      return;
    }
    const lower = code.toLowerCase();
    const proj = workspaceState.projects.find(
      (p) => p.id.toLowerCase() === lower || p.trackingCode?.toLowerCase() === lower
    );
    if (!proj) {
      res.status(404).json({ error: 'Project not found.' });
      return;
    }
    const update: WorkspaceProjectUpdate = {
      id: `u-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      author,
      role: 'Client',
      message,
      time: 'Just now',
    };
    proj.updates = [...proj.updates, update];
    saveWorkspaceState();
    res.status(201).json({ update });
  });

  app.get('/api/admin/workspace', requireAdminAuth, (_req: Request, res: Response) => {
    res.json(workspaceState);
  });

  app.post('/api/admin/workspace/workers', requireAdminAuth, (req: Request, res: Response) => {
    const body = req.body as Partial<WorkspaceWorker>;
    const name = typeof body?.name === 'string' ? body.name.trim().slice(0, 120) : '';
    const role = typeof body?.role === 'string' ? body.role.trim().slice(0, 120) : '';
    const specialty =
      typeof body?.specialty === 'string' ? body.specialty.trim().slice(0, 240) : 'Digital Execution';
    if (!name || !role) {
      res.status(400).json({ error: 'Name and role are required.' });
      return;
    }
    const worker: WorkspaceWorker = {
      id: typeof body?.id === 'string' && body.id.trim() ? body.id.trim().slice(0, 64) : `w-${Date.now()}`,
      name,
      role,
      specialty,
      availability: 'Active',
    };
    workspaceState.workers = [...workspaceState.workers, worker];
    saveWorkspaceState();
    res.status(201).json(workspaceState);
  });

  app.delete('/api/admin/workspace/workers/:id', requireAdminAuth, (req: Request, res: Response) => {
    const id = String(req.params.id ?? '').trim();
    if (id !== 'w-1') {
      workspaceState.workers = workspaceState.workers.filter((w) => w.id !== id);
      saveWorkspaceState();
    }
    res.json(workspaceState);
  });

  app.post('/api/admin/workspace/clients/:id/approve', requireAdminAuth, (req: Request, res: Response) => {
    const id = String(req.params.id ?? '').trim();
    const lead = workspaceState.clients.find((c) => c.id === id);
    if (!lead) {
      res.status(404).json({ error: 'Lead not found.' });
      return;
    }
    lead.status = 'Active Client';
    const code = lead.trackingCode || generateShortTrackingCode('NV');
    lead.trackingCode = code;

    const existingProj = workspaceState.projects.find(
      (p) => p.id === code || p.trackingCode === code
    );
    if (existingProj) {
      existingProj.progress = Math.max(existingProj.progress, 25);
      if (existingProj.milestones.length > 0) {
        existingProj.milestones[0] = { label: 'Application Approved', done: true };
      }
    } else {
      const today = new Date();
      const end = new Date(today);
      end.setDate(end.getDate() + 14);
      const priceMatch = lead.packageName.match(/(\d[\d,]*)/);
      const valueKsh = priceMatch ? Number(priceMatch[1].replace(/,/g, '')) : 10000;
      workspaceState.projects = [
        {
          id: code,
          trackingCode: code,
          title: `${lead.packageName} Project`,
          client: lead.name,
          clientEmail: lead.email,
          assignee: workspaceState.workers[0]?.name ?? 'Washington Cris',
          discipline: lead.discipline ?? 'Digital Solutions',
          startDate: today.toISOString().split('T')[0],
          endDate: end.toISOString().split('T')[0],
          valueKsh,
          status: 'In Progress',
          progress: 25,
          milestones: [
            { label: 'Application Approved', done: true },
            { label: 'Discovery & Brief Review', done: false },
            { label: 'Design & Build', done: false },
            { label: 'Final Delivery', done: false },
          ],
          updates: [
            {
              id: `u-appr-${Date.now()}`,
              author: workspaceState.workers[0]?.name ?? 'Washington Cris',
              role: 'NOVIRA Team',
              message: 'Project approved and onboarding started.',
              time: 'Just now',
            },
          ],
        },
        ...workspaceState.projects,
      ];
    }
    saveWorkspaceState();
    res.json(workspaceState);
  });

  app.post('/api/admin/workspace/projects', requireAdminAuth, (req: Request, res: Response) => {
    const body = req.body as Partial<WorkspaceProject>;
    if (!body?.title || !body?.client || !body?.startDate || !body?.endDate) {
      res.status(400).json({ error: 'Project title, client, startDate, and endDate are required.' });
      return;
    }
    const id =
      typeof body.id === 'string' && body.id.trim()
        ? body.id.trim().slice(0, 64)
        : `PRJ-${101 + workspaceState.projects.length}`;
    const proj: WorkspaceProject = {
      id,
      trackingCode: body.trackingCode || id,
      title: String(body.title).slice(0, 160),
      client: String(body.client).slice(0, 120),
      clientEmail: typeof body.clientEmail === 'string' ? body.clientEmail.slice(0, 160) : undefined,
      assignee: String(body.assignee || workspaceState.workers[0]?.name || 'Washington Cris').slice(
        0,
        120
      ),
      discipline: String(body.discipline || 'Website Design').slice(0, 120),
      startDate: String(body.startDate).slice(0, 20),
      endDate: String(body.endDate).slice(0, 20),
      valueKsh: Number(body.valueKsh) || 10000,
      status: 'In Progress',
      progress: Number(body.progress) || 25,
      milestones:
        Array.isArray(body.milestones) && body.milestones.length > 0
          ? body.milestones
          : [
              { label: 'Discovery & Brief', done: true },
              { label: 'Concept & Design', done: false },
              { label: 'Build & Review', done: false },
              { label: 'Final Delivery', done: false },
            ],
      updates: Array.isArray(body.updates) ? body.updates : [],
    };
    workspaceState.projects = [proj, ...workspaceState.projects];
    saveWorkspaceState();
    res.status(201).json(workspaceState);
  });

  app.post('/api/admin/workspace/projects/:id/cycle', requireAdminAuth, (req: Request, res: Response) => {
    const id = String(req.params.id ?? '').trim();
    const proj = workspaceState.projects.find((p) => p.id === id);
    if (!proj) {
      res.status(404).json({ error: 'Project not found.' });
      return;
    }
    const order: WorkspaceProject['status'][] = ['In Progress', 'In Review', 'Completed'];
    const nextIdx = (order.indexOf(proj.status) + 1) % order.length;
    const nextStatus = order[nextIdx];
    const nextProgress = nextStatus === 'Completed' ? 100 : nextStatus === 'In Review' ? 80 : 45;
    proj.status = nextStatus;
    proj.progress = nextProgress;
    proj.milestones = proj.milestones.map((m, idx) => ({
      ...m,
      done:
        nextStatus === 'Completed'
          ? true
          : nextStatus === 'In Review'
          ? idx < proj.milestones.length - 1
          : idx < 2,
    }));
    saveWorkspaceState();
    res.json(workspaceState);
  });

  app.post('/api/admin/workspace/projects/:id/updates', requireAdminAuth, (req: Request, res: Response) => {
    const id = String(req.params.id ?? '').trim();
    const body = req.body as { author?: unknown; message?: unknown; role?: unknown };
    const message = typeof body?.message === 'string' ? body.message.trim().slice(0, 2000) : '';
    const author =
      typeof body?.author === 'string' && body.author.trim()
        ? body.author.trim().slice(0, 120)
        : 'Washington Cris';
    const role = body?.role === 'Client' ? 'Client' : 'NOVIRA Team';
    const proj = workspaceState.projects.find((p) => p.id === id);
    if (!proj || !message) {
      res.status(400).json({ error: 'Valid project and message are required.' });
      return;
    }
    proj.updates = [
      ...proj.updates,
      {
        id: `u-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
        author,
        role,
        message,
        time: 'Just now',
      },
    ];
    saveWorkspaceState();
    res.status(201).json(workspaceState);
  });

  app.post('/api/admin/workspace/invoices/:id/toggle', requireAdminAuth, (req: Request, res: Response) => {
    const id = String(req.params.id ?? '').trim();
    const inv = workspaceState.invoices.find((item) => item.id === id);
    if (!inv) {
      res.status(404).json({ error: 'Invoice not found.' });
      return;
    }
    inv.status = inv.status === 'Paid' ? 'Pending' : 'Paid';
    inv.date = inv.status === 'Paid' ? 'Verified via M-Pesa SMS' : 'Awaiting M-Pesa SMS check';
    saveWorkspaceState();
    res.json(workspaceState);
  });

  app.post('/api/admin/workspace/portfolio', requireAdminAuth, (req: Request, res: Response) => {
    const body = req.body as Partial<WorkspaceCaseStudy>;
    if (!body?.client || !body?.metricHeadline || !body?.summary) {
      res.status(400).json({ error: 'Client, metric headline, and summary are required.' });
      return;
    }
    const item: WorkspaceCaseStudy = {
      id: `case-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      client: String(body.client).slice(0, 120),
      sector: String(body.sector || 'Digital Client').slice(0, 120),
      category: body.category || 'Website Design',
      serviceId: body.serviceId || 'website-design',
      year: String(body.year || '2026').slice(0, 10),
      metricHeadline: String(body.metricHeadline).slice(0, 160),
      title: String(body.title || body.client).slice(0, 200),
      summary: String(body.summary).slice(0, 600),
      image: String(body.image || '/images/work-aether.jpg').slice(0, 600),
      imageAlt: String(body.imageAlt || body.client).slice(0, 200),
      challenge: String(body.challenge || '').slice(0, 800),
      execution: String(body.execution || '').slice(0, 800),
      results: Array.isArray(body.results) ? body.results.slice(0, 5) : [],
    };
    workspaceState.portfolioItems = [item, ...workspaceState.portfolioItems];
    saveWorkspaceState();
    res.status(201).json(workspaceState);
  });

  app.delete('/api/admin/workspace/portfolio/:id', requireAdminAuth, (req: Request, res: Response) => {
    const id = String(req.params.id ?? '').trim();
    workspaceState.portfolioItems = workspaceState.portfolioItems.filter((item) => item.id !== id);
    saveWorkspaceState();
    res.json(workspaceState);
  });

  app.post('/api/admin/workspace/portfolio-config', requireAdminAuth, (req: Request, res: Response) => {
    const hide = Boolean((req.body as { hideSamplePortfolio?: unknown })?.hideSamplePortfolio);
    workspaceState.hideSamplePortfolio = hide;
    saveWorkspaceState();
    res.json(workspaceState);
  });

  app.delete('/api/admin/workspace/records', requireAdminAuth, (_req: Request, res: Response) => {
    workspaceState.clients = [];
    workspaceState.projects = [];
    workspaceState.invoices = [];
    saveWorkspaceState();
    res.json(workspaceState);
  });

  app.post('/api/notify-inquiry', async (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const name = typeof body?.name === 'string' ? body.name.trim().slice(0, 120) : '';
    const email = typeof body?.email === 'string' ? body.email.trim().slice(0, 160) : '';
    const phone = typeof body?.phone === 'string' ? body.phone.trim().slice(0, 40) : '';
    const packageName =
      typeof body?.packageName === 'string' ? body.packageName.trim().slice(0, 120) : 'Direct Inquiry';
    const discipline =
      typeof body?.discipline === 'string' ? body.discipline.trim().slice(0, 120) : 'Digital Solutions';
    const message = typeof body?.message === 'string' ? body.message.trim().slice(0, 2000) : '';
    const trackingCode =
      typeof body?.trackingCode === 'string' ? body.trackingCode.trim().slice(0, 64) : '';

    if (!name || !email.includes('@') || !message) {
      res.status(400).json({ error: 'Name, valid email, and message are required.' });
      return;
    }

    const html = `
      <div style="font-family:sans-serif;background:#08080A;color:#F5F2EB;padding:24px;border-radius:12px;">
        <h2 style="color:#E5B842;margin:0 0 12px;">New NOVIRA Client Inquiry</h2>
        <p><strong>Client:</strong> ${escapeHtml(name)}</p>
        <p><strong>Email:</strong> ${escapeHtml(email)}</p>
        ${phone ? `<p><strong>Phone:</strong> ${escapeHtml(phone)}</p>` : ''}
        <p><strong>Package:</strong> ${escapeHtml(packageName)}</p>
        <p><strong>Discipline:</strong> ${escapeHtml(discipline)}</p>
        ${trackingCode ? `<p><strong>Tracking Code:</strong> ${escapeHtml(trackingCode)}</p>` : ''}
        <p><strong>Message:</strong><br/>${escapeHtml(message).replace(/\n/g, '<br/>')}</p>
      </div>
    `;
    const emailSent = await sendAgencyEmailAlert(
      `[NOVIRA] New Inquiry from ${name} (${packageName})`,
      html
    );

    const waText =
      `Hello NOVIRA, I just submitted an inquiry.\n` +
      `Name: ${name}\nPackage: ${packageName}\n` +
      (trackingCode ? `Tracking Code: ${trackingCode}\n` : '') +
      `Email: ${email}`;
    const whatsappUrl = `https://wa.me/254118389239?text=${encodeURIComponent(waText)}`;

    const recordedCode = recordInquiryInWorkspace({
      name,
      email,
      phone: phone || undefined,
      packageName,
      discipline,
      message,
      trackingCode: trackingCode || undefined,
    });

    void runInquiryAutopilotPipeline({
      name,
      email,
      phone: phone || undefined,
      packageName,
      discipline,
      message,
      trackingCode: recordedCode,
    });

    res.json({
      ok: true,
      emailSent,
      whatsappUrl,
      trackingCode: recordedCode,
      autopilotQueued: autopilotState.enabled,
    });
  });

  app.post('/api/notify-mpesa', async (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const clientName =
      typeof body?.clientName === 'string' ? body.clientName.trim().slice(0, 120) : '';
    const title = typeof body?.title === 'string' ? body.title.trim().slice(0, 160) : '';
    const reference =
      typeof body?.reference === 'string' ? body.reference.trim().slice(0, 80) : '';
    const phone = typeof body?.phone === 'string' ? body.phone.trim().slice(0, 40) : '';
    const amountKsh = Number(body?.amountKsh ?? 0);

    if (!clientName || !title || !reference || !Number.isFinite(amountKsh) || amountKsh <= 0) {
      res.status(400).json({ error: 'Valid M-Pesa submission details are required.' });
      return;
    }

    const html = `
      <div style="font-family:sans-serif;background:#08080A;color:#F5F2EB;padding:24px;border-radius:12px;">
        <h2 style="color:#E5B842;margin:0 0 12px;">M-Pesa Payment Submitted (Pending Verification)</h2>
        <p><strong>Client:</strong> ${escapeHtml(clientName)}</p>
        <p><strong>Package / Item:</strong> ${escapeHtml(title)}</p>
        <p><strong>Amount:</strong> KSh ${Math.round(amountKsh).toLocaleString()}</p>
        <p><strong>Reference:</strong> ${escapeHtml(reference)}</p>
        ${phone ? `<p><strong>Phone:</strong> ${escapeHtml(phone)}</p>` : ''}
        <p>Verify SMS on <strong>0118 389 239</strong> (Christine Nasiloli Matendechere) inside NOVIRA Control Portal.</p>
      </div>
    `;
    const emailSent = await sendAgencyEmailAlert(
      `[NOVIRA M-Pesa] KSh ${Math.round(amountKsh).toLocaleString()} from ${clientName}`,
      html
    );

    const waText =
      `Hello NOVIRA, I have submitted M-Pesa payment details.\n` +
      `Name: ${clientName}\nAmount: KSh ${Math.round(amountKsh).toLocaleString()}\n` +
      `Item: ${title}\nReference: ${reference}`;
    const whatsappUrl = `https://wa.me/254118389239?text=${encodeURIComponent(waText)}`;

    recordMpesaInWorkspace({
      clientName,
      title,
      reference,
      amountKsh,
    });

    void runMpesaAutopilotPipeline({
      clientName,
      title,
      reference,
      phone: phone || undefined,
      amountKsh,
    });

    res.json({ ok: true, emailSent, whatsappUrl, autopilotQueued: autopilotState.enabled });
  });

  app.post('/api/mpesa/stkpush', async (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const rawPhone = typeof body?.phone === 'string' ? body.phone.replace(/\s+/g, '').trim() : '';
    const clientName =
      typeof body?.clientName === 'string' ? body.clientName.trim().slice(0, 120) : 'NOVIRA Client';
    const title = typeof body?.title === 'string' ? body.title.trim().slice(0, 120) : 'NOVIRA Package';
    const amountKsh = Math.round(Number(body?.amountKsh ?? 0));

    let normalizedPhone = rawPhone.replace(/^\+/, '');
    if (normalizedPhone.startsWith('0')) {
      normalizedPhone = `254${normalizedPhone.slice(1)}`;
    }
    if (!/^254(7|1)\d{8}$/.test(normalizedPhone)) {
      res.status(400).json({ error: 'Enter a valid Kenyan M-Pesa number (e.g. 0712345678).' });
      return;
    }
    if (!Number.isFinite(amountKsh) || amountKsh < 1 || amountKsh > 10_000_000) {
      res.status(400).json({ error: 'Invalid payment amount.' });
      return;
    }

    const consumerKey = (process.env.DARAJA_CONSUMER_KEY ?? '').trim();
    const consumerSecret = (process.env.DARAJA_CONSUMER_SECRET ?? '').trim();
    const shortCode = (process.env.DARAJA_SHORTCODE ?? '').trim();
    const passkey = (process.env.DARAJA_PASSKEY ?? '').trim();

    if (!consumerKey || !consumerSecret || !shortCode || !passkey) {
      res.json({
        stkTriggered: false,
        configured: false,
        normalizedPhone,
        message:
          'STK push request logged. Send M-Pesa directly to 0118 389 239 (Christine Nasiloli Matendechere) or configure Safaricom Daraja keys for instant phone prompts.',
      });
      return;
    }

    const darajaBase =
      (process.env.DARAJA_ENV ?? '').trim().toLowerCase() === 'production'
        ? 'https://api.safaricom.co.ke'
        : 'https://sandbox.safaricom.co.ke';

    try {
      const authHeader = Buffer.from(`${consumerKey}:${consumerSecret}`).toString('base64');
      const tokenRes = await fetch(
        `${darajaBase}/oauth/v1/generate?grant_type=client_credentials`,
        {
          headers: { Authorization: `Basic ${authHeader}` },
        }
      );
      if (!tokenRes.ok) {
        res.status(502).json({ error: 'Could not authenticate with Safaricom Daraja API.' });
        return;
      }
      const tokenData = (await tokenRes.json()) as { access_token?: string };
      const accessToken = tokenData.access_token;
      if (!accessToken) {
        res.status(502).json({ error: 'Safaricom Daraja did not return an access token.' });
        return;
      }

      const now = new Date();
      const pad = (n: number) => String(n).padStart(2, '0');
      const timestamp =
        `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}` +
        `${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
      const password = Buffer.from(`${shortCode}${passkey}${timestamp}`).toString('base64');
      const callbackUrl = `${resolveBaseUrlFromReq(req)}/api/mpesa/callback`;

      const stkRes = await fetch(`${darajaBase}/mpesa/stkpush/v1/processrequest`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          BusinessShortCode: shortCode,
          Password: password,
          Timestamp: timestamp,
          TransactionType: 'CustomerPayBillOnline',
          Amount: amountKsh,
          PartyA: normalizedPhone,
          PartyB: shortCode,
          PhoneNumber: normalizedPhone,
          CallBackURL: callbackUrl,
          AccountReference: clientName.slice(0, 12) || 'NOVIRA',
          TransactionDesc: title.slice(0, 13) || 'NOVIRA Pay',
        }),
      });

      const stkJson = (await stkRes.json()) as {
        CheckoutRequestID?: string;
        CustomerMessage?: string;
        errorMessage?: string;
      };
      if (!stkRes.ok || !stkJson.CheckoutRequestID) {
        res.status(502).json({
          error: stkJson.errorMessage || 'Safaricom STK push request was rejected. Check Daraja credentials.',
        });
        return;
      }

      res.json({
        stkTriggered: true,
        configured: true,
        checkoutRequestId: stkJson.CheckoutRequestID,
        customerMessage:
          stkJson.CustomerMessage || 'M-Pesa prompt sent to your phone. Enter your PIN to complete.',
      });
    } catch {
      res.status(502).json({ error: 'Failed to reach Safaricom M-Pesa gateway. Please retry or send directly to 0118 389 239.' });
    }
  });

  app.post('/api/mpesa/callback', (_req: Request, res: Response) => {
    res.status(200).json({ ResultCode: 0, ResultDesc: 'Accepted' });
  });

  const resolvePublicBaseUrl = resolveBaseUrlFromReq;

  app.use('/api', (_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    next();
  });

  app.get('/robots.txt', (req: Request, res: Response) => {
    const baseUrl = resolvePublicBaseUrl(req);
    res
      .type('text/plain')
      .set('Cache-Control', 'public, max-age=300')
      .send(`User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: ${baseUrl}/sitemap.xml\n`);
  });

  app.get('/sitemap.xml', (req: Request, res: Response) => {
    const baseUrl = resolvePublicBaseUrl(req);
    const today = new Date().toISOString().split('T')[0];
    const pages = [
      { loc: `${baseUrl}/`, priority: '1.0' },
      { loc: `${baseUrl}/?page=services`, priority: '0.9' },
      { loc: `${baseUrl}/?page=portfolio`, priority: '0.9' },
      { loc: `${baseUrl}/?page=contact`, priority: '0.8' },
      { loc: `${baseUrl}/?page=client`, priority: '0.8' },
    ];
    const urlsXml = pages
      .map(
        (p) =>
          `  <url>\n` +
          `    <loc>${p.loc}</loc>\n` +
          `    <lastmod>${today}</lastmod>\n` +
          `    <changefreq>weekly</changefreq>\n` +
          `    <priority>${p.priority}</priority>\n` +
          `  </url>`
      )
      .join('\n');

    res
      .type('application/xml')
      .set('Cache-Control', 'public, max-age=300')
      .send(
        `<?xml version="1.0" encoding="UTF-8"?>\n` +
          `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
          `${urlsXml}\n` +
          `</urlset>\n`
      );
  });

  app.use((req: Request, res: Response, next: NextFunction) => {
    if (req.path === '/sw.js' || req.path === '/' || req.path === '/index.html') {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    }
    if (!req.path.startsWith('/api')) {
      res.setHeader('X-Robots-Tag', 'index, follow');
    }
    next();
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get('*', (req: Request, res: Response) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        const baseUrl = resolvePublicBaseUrl(req);
        const pageParam = typeof req.query.page === 'string' ? req.query.page.toLowerCase() : '';
        const allowedSlugs = new Set(['services', 'portfolio', 'contact', 'client']);
        const canonicalPath = allowedSlugs.has(pageParam) ? `/?page=${pageParam}` : '/';
        const canonicalUrl = `${baseUrl}${canonicalPath}`;

        const pageMeta: Record<string, { title: string; description: string }> = {
          services: {
            title: 'NOVIRA Services & Packages | Web Design, Branding & Growth',
            description:
              'Explore NOVIRA packages from KSh 5,000: Website Design, Branding, Creative Media & Digital Marketing.',
          },
          portfolio: {
            title: 'NOVIRA Portfolio & Case Studies | Proven Digital Results',
            description:
              'See how NOVIRA builds high-converting websites, brand systems, and campaigns across Kenya.',
          },
          contact: {
            title: 'Contact NOVIRA – Nairobi Studio Desk | Call 0118389239',
            description:
              'Start your project with NOVIRA Digital Solutions Agency. Call 0118389239 or message us directly.',
          },
          client: {
            title: 'NOVIRA Client Portal | Track Your Project Milestones',
            description:
              'Sign in privately with your email or Project ID to track your NOVIRA project progress and dates.',
          },
        };

        let html = fs.readFileSync(indexPath, 'utf8');
        const absoluteImg = `${baseUrl}/pwa-512x512.png`;
        html = html.replace(/content="\/pwa-512x512\.png"/g, `content="${absoluteImg}"`);

        if (allowedSlugs.has(pageParam)) {
          const meta = pageMeta[pageParam];
          html = html
            .replace(/<title>.*?<\/title>/, `<title>${meta.title}</title>`)
            .replace(
              /<meta\s+property="og:title"\s+content="[^"]*"\s*\/>/,
              `<meta property="og:title" content="${meta.title}" />`
            )
            .replace(
              /<meta\s+property="og:description"\s+content="[^"]*"\s*\/>/,
              `<meta property="og:description" content="${meta.description}" />`
            )
            .replace(
              /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/>/,
              `<meta name="twitter:title" content="${meta.title}" />`
            )
            .replace(
              /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/>/,
              `<meta name="twitter:description" content="${meta.description}" />`
            );
        }

        const customVerification = (process.env.GOOGLE_SITE_VERIFICATION ?? '').trim();
        if (customVerification && !html.includes(customVerification)) {
          html = html.replace(
            '</head>',
            `    <meta name="google-site-verification" content="${customVerification.replace(/"/g, '')}" />\n  </head>`
          );
        }

        if (!html.includes('rel="canonical"')) {
          const secureTag = baseUrl.startsWith('https://')
            ? `\n    <meta property="og:image:secure_url" content="${absoluteImg}" />`
            : '';
          html = html.replace(
            '</head>',
            `    <link rel="canonical" href="${canonicalUrl}" />\n    <meta property="og:url" content="${canonicalUrl}" />${secureTag}\n  </head>`
          );
        }

        html = html.replace(
          '"@type": "ProfessionalService",',
          `"@type": "ProfessionalService",\n        "url": "${baseUrl}/",`
        );

        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        res.setHeader('X-Robots-Tag', 'index, follow');
        res.type('html').send(html);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NOVIRA server listening on http://0.0.0.0:${PORT}`);
    startAutopilotScheduler();
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
