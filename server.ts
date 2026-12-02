import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type NextFunction, type Request, type Response } from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const SESSION_SIGNING_KEY = process.env.SESSION_SECRET
  ? crypto.createHash('sha256').update(process.env.SESSION_SECRET).digest()
  : crypto.randomBytes(32);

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

function requireAdminAuth(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const payload = verifyAdminToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Session expired or invalid. Please unlock again.' });
    return;
  }
  res.locals.adminToken = payload;
  next();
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

  const resolvePublicBaseUrl = (req: Request): string => {
    const envUrl = (process.env.APP_URL ?? '').trim();
    if (envUrl && envUrl !== 'MY_APP_URL') {
      try {
        const parsed = new URL(envUrl);
        if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
          return parsed.origin;
        }
      } catch {
        // Fall through to request host
      }
    }
    const rawHost = (req.get('host') ?? '').replace(/[^a-zA-Z0-9.:-]/g, '');
    const proto = req.protocol === 'https' ? 'https' : 'http';
    return rawHost ? `${proto}://${rawHost}` : `http://localhost:${PORT}`;
  };

  app.get('/robots.txt', (req: Request, res: Response) => {
    const baseUrl = resolvePublicBaseUrl(req);
    res
      .type('text/plain')
      .send(`User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: ${baseUrl}/sitemap.xml\n`);
  });

  app.get('/sitemap.xml', (req: Request, res: Response) => {
    const baseUrl = resolvePublicBaseUrl(req);
    const today = new Date().toISOString().split('T')[0];
    res.type('application/xml').send(
      `<?xml version="1.0" encoding="UTF-8"?>\n` +
        `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
        `  <url>\n` +
        `    <loc>${baseUrl}/</loc>\n` +
        `    <lastmod>${today}</lastmod>\n` +
        `    <changefreq>weekly</changefreq>\n` +
        `    <priority>1.0</priority>\n` +
        `  </url>\n` +
        `</urlset>\n`
    );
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
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NOVIRA server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
