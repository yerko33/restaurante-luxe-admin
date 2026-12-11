import express, { Request, Response, NextFunction } from 'express';
import {
  authenticateUser,
  parseCookie,
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifySessionToken,
} from '../lib/auth.js';
import { generateTimeSlots, readStore, writeStore } from '../lib/store.js';
import type { SessionUser } from '../lib/types.js';

declare global {
  namespace Express {
    interface Request {
      user?: SessionUser;
    }
  }
}

const app = express();
app.use(express.json());

// CORS for public reservation endpoints consumed by restaurante-luxe-web.vercel.app
app.use('/api/public', (req: Request, res: Response, next: NextFunction) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  next();
});

function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = parseCookie(req.headers.cookie, SESSION_COOKIE_NAME);
  const user = verifySessionToken(token);
  if (!user) {
    res.status(401).json({ error: 'Sesión no iniciada' });
    return;
  }
  req.user = user;
  next();
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.user) {
    res.status(401).json({ error: 'Sesión no iniciada' });
    return;
  }
  if (req.user.role !== 'admin') {
    res.status(403).json({ error: 'Acceso exclusivo para perfil Administrador' });
    return;
  }
  next();
}

// --- Auth ---
app.post('/api/auth/login', (req: Request, res: Response) => {
  const { email, password } = req.body || {};
  const user = authenticateUser(String(email || ''), String(password || ''));
  if (!user) {
    res.status(401).json({ error: 'Credenciales inválidas' });
    return;
  }

  const token = signSessionToken(user);
  const isProd = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
  res.cookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    maxAge: 1000 * 60 * 60 * 24 * 7,
    path: '/',
  });

  res.json({ user });
});

app.post('/api/auth/logout', (_req: Request, res: Response) => {
  res.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
  res.json({ ok: true });
});

app.get('/api/auth/me', (req: Request, res: Response) => {
  const token = parseCookie(req.headers.cookie, SESSION_COOKIE_NAME);
  const user = verifySessionToken(token);
  if (!user) {
    res.status(401).json({ error: 'No autenticado' });
    return;
  }
  res.json({ user });
});

// --- Public API for Main Website ---
app.get('/api/public/config', async (_req: Request, res: Response) => {
  const store = await readStore();
  const availableTimes = generateTimeSlots(store.schedules);
  res.json({
    environments: [...store.environments].sort((a, b) => a.order - b.order),
    schedules: store.schedules,
    availableTimes,
    tables: store.tables,
  });
});

app.post('/api/public/reservations', async (req: Request, res: Response) => {
  const body = req.body || {};
  const name = String(body.name || '').trim();
  const email = String(body.email || '').trim();
  const phone = String(body.phone || '').trim();
  const date = String(body.date || '').trim();
  const time = String(body.time || '').trim();
  const guests = Math.max(1, Number(body.guests) || 2);
  const areaId = String(body.areaId || body.section || 'salon').trim();
  const tableId = body.tableId ? String(body.tableId).trim() : undefined;
  const specialRequests = body.specialRequests ? String(body.specialRequests).trim() : undefined;

  if (!name || !email || !phone || !date || !time) {
    res.status(400).json({ error: 'Faltan campos obligatorios de la reserva' });
    return;
  }

  const store = await readStore();
  const env = store.environments.find((e) => e.id === areaId);
  const table = tableId ? store.tables.find((t) => t.id === tableId) : undefined;
  const confirmationCode =
    String(body.confirmationCode || '').trim() ||
    `LX-${date.replace(/-/g, '')}-${Math.floor(1000 + Math.random() * 9000)}`;

  const newReservation = {
    id: `res-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    confirmationCode,
    name,
    email,
    phone,
    date,
    time,
    guests,
    areaId,
    areaName: env?.name || areaId,
    tableId: table?.id || tableId,
    tableLabel: table?.label,
    specialRequests,
    status: 'confirmada' as const,
    createdAt: new Date().toISOString(),
  };

  store.reservations.unshift(newReservation);
  await writeStore(store);
  res.status(201).json({ reservation: newReservation });
});

// --- Reservations (Recepcionista & Administrador) ---
app.get('/api/reservations', requireAuth, async (_req: Request, res: Response) => {
  const store = await readStore();
  res.json({
    reservations: store.reservations,
    environments: [...store.environments].sort((a, b) => a.order - b.order),
  });
});

app.patch('/api/reservations/:id', requireAuth, async (req: Request, res: Response) => {
  const { id } = req.params;
  const { status } = req.body || {};
  const validStatuses = ['confirmada', 'en_curso', 'completada', 'cancelada'];
  if (!validStatuses.includes(status)) {
    res.status(400).json({ error: 'Estado inválido' });
    return;
  }

  const store = await readStore();
  const target = store.reservations.find((r) => r.id === id);
  if (!target) {
    res.status(404).json({ error: 'Reserva no encontrada' });
    return;
  }

  target.status = status;
  await writeStore(store);
  res.json({ reservation: target });
});

// --- Environments (Administrador only) ---
app.get('/api/environments', requireAuth, async (_req: Request, res: Response) => {
  const store = await readStore();
  res.json({ environments: [...store.environments].sort((a, b) => a.order - b.order) });
});

app.post('/api/environments', requireAuth, requireAdmin, async (req: Request, res: Response) => {
  const name = String(req.body?.name || '').trim();
  const description = String(req.body?.description || '').trim();
  if (!name) {
    res.status(400).json({ error: 'El nombre del ambiente es obligatorio' });
    return;
  }

  const store = await readStore();
  const baseSlug = name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  let id = baseSlug || `ambiente-${Date.now()}`;
  if (store.environments.some((e) => e.id === id)) {
    id = `${id}-${Math.floor(100 + Math.random() * 900)}`;
  }

  const newEnv = {
    id,
    name,
    description,
    order: store.environments.length,
  };
  store.environments.push(newEnv);
  await writeStore(store);
  res.status(201).json({ environment: newEnv });
});

app.patch('/api/environments/:id', requireAuth, requireAdmin, async (req: Request, res: Response) => {
  const { id } = req.params;
  const store = await readStore();
  const env = store.environments.find((e) => e.id === id);
  if (!env) {
    res.status(404).json({ error: 'Ambiente no encontrado' });
    return;
  }

  if (typeof req.body?.name === 'string' && req.body.name.trim()) {
    env.name = req.body.name.trim();
  }
  if (typeof req.body?.description === 'string') {
    env.description = req.body.description.trim();
  }
  await writeStore(store);
  res.json({ environment: env });
});

app.delete('/api/environments/:id', requireAuth, requireAdmin, async (req: Request, res: Response) => {
  const { id } = req.params;
  const store = await readStore();
  const exists = store.environments.some((e) => e.id === id);
  if (!exists) {
    res.status(404).json({ error: 'Ambiente no encontrado' });
    return;
  }

  store.environments = store.environments.filter((e) => e.id !== id);
  store.tables = store.tables.filter((t) => t.areaId !== id);
  await writeStore(store);
  res.json({ ok: true });
});

// --- Schedules (Administrador only) ---
app.get('/api/schedules', requireAuth, async (_req: Request, res: Response) => {
  const store = await readStore();
  res.json({
    schedules: store.schedules,
    availableTimes: generateTimeSlots(store.schedules),
  });
});

app.post('/api/schedules', requireAuth, requireAdmin, async (req: Request, res: Response) => {
  const name = String(req.body?.name || '').trim();
  const openTime = String(req.body?.openTime || '').trim();
  const closeTime = String(req.body?.closeTime || '').trim();
  const intervalMinutes = Math.max(5, Math.min(240, Number(req.body?.intervalMinutes) || 30));
  const active = req.body?.active !== false;

  if (!name || !/^\d{2}:\d{2}$/.test(openTime) || !/^\d{2}:\d{2}$/.test(closeTime)) {
    res.status(400).json({ error: 'Nombre, apertura (HH:mm) y cierre (HH:mm) son obligatorios' });
    return;
  }
  if (closeTime <= openTime) {
    res.status(400).json({ error: 'La hora de cierre debe ser posterior a la hora de apertura' });
    return;
  }

  const store = await readStore();
  const newSchedule = {
    id: `sch-${Date.now()}`,
    name,
    openTime,
    closeTime,
    intervalMinutes,
    active,
  };
  store.schedules.push(newSchedule);
  await writeStore(store);
  res.status(201).json({
    schedule: newSchedule,
    availableTimes: generateTimeSlots(store.schedules),
  });
});

app.patch('/api/schedules/:id', requireAuth, requireAdmin, async (req: Request, res: Response) => {
  const { id } = req.params;
  const store = await readStore();
  const sch = store.schedules.find((s) => s.id === id);
  if (!sch) {
    res.status(404).json({ error: 'Horario no encontrado' });
    return;
  }

  const nextOpen = typeof req.body?.openTime === 'string' ? req.body.openTime.trim() : sch.openTime;
  const nextClose = typeof req.body?.closeTime === 'string' ? req.body.closeTime.trim() : sch.closeTime;
  if (nextClose <= nextOpen) {
    res.status(400).json({ error: 'La hora de cierre debe ser posterior a la hora de apertura' });
    return;
  }

  if (typeof req.body?.name === 'string' && req.body.name.trim()) sch.name = req.body.name.trim();
  sch.openTime = nextOpen;
  sch.closeTime = nextClose;
  if (req.body?.intervalMinutes !== undefined) {
    sch.intervalMinutes = Math.max(5, Math.min(240, Number(req.body.intervalMinutes) || 30));
  }
  if (typeof req.body?.active === 'boolean') sch.active = req.body.active;

  await writeStore(store);
  res.json({
    schedule: sch,
    availableTimes: generateTimeSlots(store.schedules),
  });
});

app.delete('/api/schedules/:id', requireAuth, requireAdmin, async (req: Request, res: Response) => {
  const { id } = req.params;
  const store = await readStore();
  const exists = store.schedules.some((s) => s.id === id);
  if (!exists) {
    res.status(404).json({ error: 'Horario no encontrado' });
    return;
  }

  store.schedules = store.schedules.filter((s) => s.id !== id);
  await writeStore(store);
  res.json({
    ok: true,
    availableTimes: generateTimeSlots(store.schedules),
  });
});

// --- Tables (Administrador only) ---
app.get('/api/tables', requireAuth, async (_req: Request, res: Response) => {
  const store = await readStore();
  res.json({ tables: store.tables });
});

app.post('/api/tables', requireAuth, requireAdmin, async (req: Request, res: Response) => {
  const areaId = String(req.body?.areaId || '').trim();
  const label = String(req.body?.label || '').trim();
  const code = String(req.body?.code || '').trim() || `M${Math.floor(10 + Math.random() * 90)}`;
  const capacity = Math.max(1, Math.min(30, Number(req.body?.capacity) || 2));
  const location = String(req.body?.location || '').trim();
  const x = Math.max(5, Math.min(95, Number(req.body?.x) || 50));
  const y = Math.max(5, Math.min(95, Number(req.body?.y) || 50));
  const status = req.body?.status === 'booked' || req.body?.status === 'maintenance' ? req.body.status : 'available';

  if (!areaId || !label || !location) {
    res.status(400).json({ error: 'Ambiente, nombre de mesa y ubicación son obligatorios' });
    return;
  }

  const store = await readStore();
  if (!store.environments.some((e) => e.id === areaId)) {
    res.status(400).json({ error: 'El ambiente seleccionado no existe' });
    return;
  }

  let id = code.toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  if (!id || store.tables.some((t) => t.id === id)) {
    id = `${areaId.slice(0, 1).toUpperCase()}-${Date.now().toString().slice(-4)}`;
  }

  const newTable = {
    id,
    code,
    areaId,
    label,
    capacity,
    location,
    x,
    y,
    status,
  };
  store.tables.push(newTable);
  await writeStore(store);
  res.status(201).json({ table: newTable });
});

app.patch('/api/tables/:id', requireAuth, requireAdmin, async (req: Request, res: Response) => {
  const { id } = req.params;
  const store = await readStore();
  const table = store.tables.find((t) => t.id === id);
  if (!table) {
    res.status(404).json({ error: 'Mesa no encontrada' });
    return;
  }

  if (typeof req.body?.areaId === 'string' && store.environments.some((e) => e.id === req.body.areaId)) {
    table.areaId = req.body.areaId;
  }
  if (typeof req.body?.label === 'string' && req.body.label.trim()) table.label = req.body.label.trim();
  if (typeof req.body?.code === 'string' && req.body.code.trim()) table.code = req.body.code.trim();
  if (req.body?.capacity !== undefined) {
    table.capacity = Math.max(1, Math.min(30, Number(req.body.capacity) || 2));
  }
  if (typeof req.body?.location === 'string' && req.body.location.trim()) {
    table.location = req.body.location.trim();
  }
  if (req.body?.x !== undefined) table.x = Math.max(5, Math.min(95, Number(req.body.x) || 50));
  if (req.body?.y !== undefined) table.y = Math.max(5, Math.min(95, Number(req.body.y) || 50));
  if (req.body?.status === 'available' || req.body?.status === 'booked' || req.body?.status === 'maintenance') {
    table.status = req.body.status;
  }

  await writeStore(store);
  res.json({ table });
});

app.delete('/api/tables/:id', requireAuth, requireAdmin, async (req: Request, res: Response) => {
  const { id } = req.params;
  const store = await readStore();
  const exists = store.tables.some((t) => t.id === id);
  if (!exists) {
    res.status(404).json({ error: 'Mesa no encontrada' });
    return;
  }

  store.tables = store.tables.filter((t) => t.id !== id);
  await writeStore(store);
  res.json({ ok: true });
});

export default app;
