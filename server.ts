import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import firebaseConfig from './firebase-applet-config.json' with { type: 'json' };

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const isProd = process.env.NODE_ENV === 'production';
const PORT = 3000;
const ADMIN_EMAIL = 'princejee21102008@gmail.com';

const uploadsDir = path.resolve(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

interface VerifiedFirebaseUser {
  uid: string;
  email?: string;
  email_verified?: boolean;
}

let cachedCerts: { keys: Record<string, string>; expiresAt: number } | null = null;

async function getFirebasePublicKeys(): Promise<Record<string, string>> {
  if (cachedCerts && Date.now() < cachedCerts.expiresAt) {
    return cachedCerts.keys;
  }
  const resp = await fetch(
    'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com'
  );
  if (!resp.ok) {
    throw new Error('Unable to load Firebase token verification certificates.');
  }
  const cacheControl = resp.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/);
  const ttlMs = maxAgeMatch ? Number(maxAgeMatch[1]) * 1000 : 3600 * 1000;
  const keys = (await resp.json()) as Record<string, string>;
  cachedCerts = { keys, expiresAt: Date.now() + ttlMs };
  return keys;
}

async function verifyFirebaseIdToken(authHeader?: string): Promise<VerifiedFirebaseUser | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice('Bearer '.length).trim();
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  try {
    const header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8')) as {
      alg?: string;
      kid?: string;
    };
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')) as {
      aud?: string;
      iss?: string;
      sub?: string;
      exp?: number;
      email?: string;
      email_verified?: boolean;
    };

    if (header.alg !== 'RS256' || !header.kid) return null;
    if (!payload.sub || payload.aud !== firebaseConfig.projectId) return null;
    if (payload.iss !== `https://securetoken.google.com/${firebaseConfig.projectId}`) return null;
    if (!payload.exp || payload.exp * 1000 <= Date.now()) return null;

    const keys = await getFirebasePublicKeys();
    const cert = keys[header.kid];
    if (!cert) return null;

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${parts[0]}.${parts[1]}`);
    const valid = verifier.verify(cert, Buffer.from(parts[2], 'base64url'));
    if (!valid) return null;

    return {
      uid: payload.sub,
      email: payload.email,
      email_verified: payload.email_verified,
    };
  } catch {
    return null;
  }
}

const app = express();
app.use(express.json({ limit: '4mb' }));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    razorpayConfigured: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
  });
});

// Serve uploaded product images safely
app.get('/api/uploads/:filename', (req, res) => {
  const filename = path.basename(req.params.filename || '');
  if (!/^[a-zA-Z0-9_-]+\.(png|jpg|jpeg|webp)$/.test(filename)) {
    return res.status(400).json({ error: 'Invalid filename' });
  }
  const resolved = path.resolve(uploadsDir, filename);
  if (!resolved.startsWith(uploadsDir + path.sep) || !fs.existsSync(resolved)) {
    return res.status(404).json({ error: 'Image not found' });
  }
  return res.sendFile(resolved);
});

// Admin-only product image upload endpoint
app.post('/api/uploads', async (req, res) => {
  try {
    const decoded = await verifyFirebaseIdToken(req.headers.authorization);
    if (!decoded || !decoded.email_verified || decoded.email !== ADMIN_EMAIL) {
      return res.status(403).json({ error: 'Admin authorization required to upload images.' });
    }

    const { imageBase64, mimeType } = req.body as { imageBase64?: string; mimeType?: string };
    if (!imageBase64 || typeof imageBase64 !== 'string') {
      return res.status(400).json({ error: 'Missing imageBase64 payload.' });
    }

    const extMap: Record<string, string> = {
      'image/jpeg': 'jpg',
      'image/jpg': 'jpg',
      'image/png': 'png',
      'image/webp': 'webp',
    };
    const ext = extMap[mimeType || ''];
    if (!ext) {
      return res.status(400).json({ error: 'Only PNG, JPEG, and WebP images are supported.' });
    }

    const cleanBase64 = imageBase64.replace(/^data:image\/[a-zA-Z0-9+]+;base64,/, '');
    const buffer = Buffer.from(cleanBase64, 'base64');

    if (buffer.byteLength === 0 || buffer.byteLength > 2.5 * 1024 * 1024) {
      return res.status(400).json({ error: 'Image must be between 1 byte and 2.5 MB.' });
    }

    const fileId = `prod_${Date.now()}_${crypto.randomBytes(4).toString('hex')}.${ext}`;
    const targetPath = path.resolve(uploadsDir, fileId);
    if (!targetPath.startsWith(uploadsDir + path.sep)) {
      return res.status(400).json({ error: 'Invalid upload destination.' });
    }

    fs.writeFileSync(targetPath, buffer);
    return res.json({ imageUrl: `/api/uploads/${fileId}` });
  } catch (err) {
    console.error('Upload error:', err);
    return res.status(500).json({ error: 'Failed to process image upload.' });
  }
});

// Create Razorpay Order (verified authenticated user)
app.post('/api/payments/razorpay/order', async (req, res) => {
  try {
    const decoded = await verifyFirebaseIdToken(req.headers.authorization);
    if (!decoded) {
      return res.status(401).json({ error: 'Please sign in before initiating payment.' });
    }

    const { amount, receipt } = req.body as { amount?: number; receipt?: string };
    if (typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({ error: 'Valid positive order amount is required.' });
    }

    const amountPaise = Math.round(amount * 100);
    const keyId = process.env.RAZORPAY_KEY_ID?.trim();
    const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();

    if (keyId && keySecret) {
      const credentials = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
      const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${credentials}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: amountPaise,
          currency: 'INR',
          receipt: (receipt || `rcpt_${Date.now()}`).slice(0, 40),
        }),
      });

      const rzpData = (await rzpRes.json()) as {
        id?: string;
        amount?: number;
        currency?: string;
        error?: { description?: string };
      };

      if (!rzpRes.ok || !rzpData.id) {
        return res.status(502).json({
          error: rzpData.error?.description || 'Unable to create Razorpay order.',
        });
      }

      return res.json({
        mode: 'live',
        keyId,
        orderId: rzpData.id,
        amount: rzpData.amount ?? amountPaise,
        currency: rzpData.currency ?? 'INR',
      });
    }

    const sandboxOrderId = `order_rzp_${crypto.randomBytes(6).toString('hex')}`;
    return res.json({
      mode: 'sandbox',
      keyId: null,
      orderId: sandboxOrderId,
      amount: amountPaise,
      currency: 'INR',
    });
  } catch (err) {
    console.error('Razorpay order creation error:', err);
    return res.status(500).json({ error: 'Payment initialization failed.' });
  }
});

// Verify Razorpay Signature
app.post('/api/payments/razorpay/verify', async (req, res) => {
  try {
    const decoded = await verifyFirebaseIdToken(req.headers.authorization);
    if (!decoded) {
      return res.status(401).json({ error: 'Authentication required.' });
    }

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, mode } = req.body as {
      razorpay_order_id?: string;
      razorpay_payment_id?: string;
      razorpay_signature?: string;
      mode?: string;
    };

    const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
    if (keySecret && mode !== 'sandbox') {
      if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
        return res.status(400).json({ error: 'Incomplete payment verification payload.' });
      }
      const expectedSignature = crypto
        .createHmac('sha256', keySecret)
        .update(`${razorpay_order_id}|${razorpay_payment_id}`)
        .digest('hex');

      const sigBuf = Buffer.from(razorpay_signature);
      const expBuf = Buffer.from(expectedSignature);
      if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
        return res.status(400).json({ error: 'Invalid Razorpay payment signature.' });
      }
      return res.json({ verified: true, paymentId: razorpay_payment_id });
    }

    const paymentId = razorpay_payment_id || `pay_sandbox_${crypto.randomBytes(6).toString('hex')}`;
    return res.json({ verified: true, paymentId });
  } catch (err) {
    console.error('Razorpay verification error:', err);
    return res.status(500).json({ error: 'Payment verification failed.' });
  }
});

async function startServer() {
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PaperCraft server listening on port ${PORT}`);
  });
}

startServer();
