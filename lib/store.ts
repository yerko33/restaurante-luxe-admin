import fs from 'fs/promises';
import path from 'path';
import { list, put } from '@vercel/blob';
import type { AdminStore, ScheduleBlock } from './types.js';

const BLOB_PATH = 'restaurante-luxe-admin/store.json';
const TMP_FILE_PATH = path.join('/tmp', 'restaurante-luxe-admin-store.json');

let memoryStore: AdminStore | null = null;

function buildInitialStore(): AdminStore {
  const today = new Date().toISOString().slice(0, 10);
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);

  return {
    environments: [
      {
        id: 'salon',
        name: 'Salón Principal',
        description: 'Santuario minimalista de alta cocina con iluminación cálida, mesas espaciadas y vista a la cocina de autor.',
        order: 0,
      },
      {
        id: 'terraza',
        name: 'Terraza Panorámica',
        description: 'Espacio al aire libre rodeado de vegetación y brisa nocturna, ideal para veladas íntimas.',
        order: 1,
      },
      {
        id: 'cava',
        name: 'Cava Privada',
        description: 'Salón reservado entre etiquetas exclusivas y cava de vinos de colección para cenas privadas.',
        order: 2,
      },
      {
        id: 'barra',
        name: 'Barra de Autor',
        description: 'Experiencia directa frente al equipo de coctelería signature y emplatado en vivo.',
        order: 3,
      },
    ],
    schedules: [
      {
        id: 'sch-almuerzo',
        name: 'Servicio Almuerzo',
        openTime: '13:00',
        closeTime: '15:30',
        intervalMinutes: 30,
        active: true,
      },
      {
        id: 'sch-cena',
        name: 'Servicio Cena',
        openTime: '19:30',
        closeTime: '22:30',
        intervalMinutes: 30,
        active: true,
      },
    ],
    tables: [
      { id: 'S1', code: 'S1', areaId: 'salon', label: 'Mesa 1', capacity: 2, location: 'Ventanal Oeste', x: 20, y: 30, status: 'available' },
      { id: 'S2', code: 'S2', areaId: 'salon', label: 'Mesa 2', capacity: 4, location: 'Pasillo Central Sur', x: 20, y: 70, status: 'available' },
      { id: 'S3', code: 'S3', areaId: 'salon', label: 'VIP Imperial', capacity: 6, location: 'Cabecera Norte', x: 50, y: 20, status: 'booked' },
      { id: 'S4', code: 'S4', areaId: 'salon', label: 'Mesa 4', capacity: 4, location: 'Centro del Salón', x: 50, y: 70, status: 'available' },
      { id: 'S5', code: 'S5', areaId: 'salon', label: 'Cupido', capacity: 2, location: 'Rincón Este', x: 80, y: 30, status: 'available' },
      { id: 'S6', code: 'S6', areaId: 'salon', label: 'Mesa Real', capacity: 8, location: 'Sector Privado Este', x: 80, y: 70, status: 'available' },

      { id: 'T1', code: 'T1', areaId: 'terraza', label: 'Balcón 1', capacity: 2, location: 'Borde Panorámico Norte', x: 25, y: 25, status: 'available' },
      { id: 'T2', code: 'T2', areaId: 'terraza', label: 'Balcón 2', capacity: 2, location: 'Borde Panorámico Sur', x: 25, y: 75, status: 'booked' },
      { id: 'T3', code: 'T3', areaId: 'terraza', label: 'Mirador Central', capacity: 4, location: 'Centro de Terraza', x: 50, y: 50, status: 'available' },
      { id: 'T4', code: 'T4', areaId: 'terraza', label: 'Sofá Terraza', capacity: 4, location: 'Lounge Jardín', x: 75, y: 25, status: 'available' },
      { id: 'T5', code: 'T5', areaId: 'terraza', label: 'Jardín Cúpula', capacity: 6, location: 'Pérgola Iluminada', x: 75, y: 75, status: 'booked' },

      { id: 'C1', code: 'C1', areaId: 'cava', label: 'Gran Mesa del Sommelier', capacity: 10, location: 'Centro de la Cava', x: 50, y: 50, status: 'available' },
      { id: 'C2', code: 'C2', areaId: 'cava', label: 'Cava Nicho A', capacity: 4, location: 'Ala Izquierda', x: 20, y: 80, status: 'booked' },
      { id: 'C3', code: 'C3', areaId: 'cava', label: 'Cava Nicho B', capacity: 4, location: 'Ala Derecha', x: 80, y: 80, status: 'available' },

      { id: 'B1', code: 'B1', areaId: 'barra', label: 'Taburete 1', capacity: 1, location: 'Extremo Coctelería', x: 15, y: 40, status: 'available' },
      { id: 'B2', code: 'B2', areaId: 'barra', label: 'Taburete 2', capacity: 1, location: 'Zona Mixología', x: 30, y: 40, status: 'available' },
      { id: 'B3', code: 'B3', areaId: 'barra', label: 'Taburete 3', capacity: 1, location: 'Centro de Barra', x: 45, y: 40, status: 'booked' },
      { id: 'B4', code: 'B4', areaId: 'barra', label: 'Taburete 4', capacity: 1, location: 'Centro de Barra', x: 60, y: 40, status: 'available' },
      { id: 'B5', code: 'B5', areaId: 'barra', label: 'Taburete 5', capacity: 1, location: 'Frente a Emplatado', x: 75, y: 40, status: 'available' },
      { id: 'B6', code: 'B6', areaId: 'barra', label: 'Taburete 6', capacity: 1, location: 'Extremo Chef', x: 88, y: 40, status: 'booked' },
    ],
    reservations: [
      {
        id: 'res-101',
        confirmationCode: `LX-${today.replace(/-/g, '')}-4821`,
        name: 'Camila Errázuriz',
        email: 'camila.errazuriz@correo.cl',
        phone: '+56 9 8412 3390',
        date: today,
        time: '20:30',
        guests: 4,
        areaId: 'salon',
        areaName: 'Salón Principal',
        tableId: 'S3',
        tableLabel: 'VIP Imperial',
        specialRequests: 'Celebración de aniversario. Maridaje sugerido para Wagyu A5.',
        status: 'confirmada',
        createdAt: new Date(Date.now() - 3600000 * 5).toISOString(),
      },
      {
        id: 'res-102',
        confirmationCode: `LX-${today.replace(/-/g, '')}-7310`,
        name: 'Matías Echeverría',
        email: 'matias.e@estudio.cl',
        phone: '+56 9 7721 1904',
        date: today,
        time: '21:00',
        guests: 2,
        areaId: 'terraza',
        areaName: 'Terraza Panorámica',
        tableId: 'T2',
        tableLabel: 'Balcón 2',
        specialRequests: 'Mesa tranquila alejada del acceso. Una persona sin gluten.',
        status: 'confirmada',
        createdAt: new Date(Date.now() - 3600000 * 3).toISOString(),
      },
      {
        id: 'res-103',
        confirmationCode: `LX-${today.replace(/-/g, '')}-1945`,
        name: 'Valentina & Tomás Ríos',
        email: 'v.rios@atelier.com',
        phone: '+56 9 9234 5512',
        date: today,
        time: '13:30',
        guests: 4,
        areaId: 'cava',
        areaName: 'Cava Privada',
        tableId: 'C2',
        tableLabel: 'Cava Nicho A',
        specialRequests: 'Interés en degustación de Pinot Noir y Risotto de Trufa Negra.',
        status: 'en_curso',
        createdAt: new Date(Date.now() - 3600000 * 10).toISOString(),
      },
      {
        id: 'res-104',
        confirmationCode: `LX-${tomorrow.replace(/-/g, '')}-6602`,
        name: 'Sebastián Larraín',
        email: 'slarrain@inversiones.cl',
        phone: '+56 9 6120 8843',
        date: tomorrow,
        time: '20:00',
        guests: 6,
        areaId: 'terraza',
        areaName: 'Terraza Panorámica',
        tableId: 'T5',
        tableLabel: 'Jardín Cúpula',
        specialRequests: 'Cena corporativa, factura requerida.',
        status: 'confirmada',
        createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
      },
    ],
  };
}

export function generateTimeSlots(schedules: ScheduleBlock[]): string[] {
  const slots = new Set<string>();
  for (const sch of schedules) {
    if (!sch.active) continue;
    const [oh, om] = sch.openTime.split(':').map(Number);
    const [ch, cm] = sch.closeTime.split(':').map(Number);
    if (Number.isNaN(oh) || Number.isNaN(om) || Number.isNaN(ch) || Number.isNaN(cm)) continue;
    const startMins = oh * 60 + om;
    const endMins = ch * 60 + cm;
    const step = Math.max(5, Number(sch.intervalMinutes) || 30);
    if (endMins < startMins) continue;
    for (let m = startMins; m <= endMins; m += step) {
      const hh = String(Math.floor(m / 60)).padStart(2, '0');
      const mm = String(m % 60).padStart(2, '0');
      slots.add(`${hh}:${mm}`);
    }
  }
  return Array.from(slots).sort();
}

export async function readStore(): Promise<AdminStore> {
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    try {
      const { blobs } = await list({ prefix: BLOB_PATH, limit: 1 });
      const blob = blobs.find((b) => b.pathname === BLOB_PATH) || blobs[0];
      if (blob?.url) {
        const res = await fetch(`${blob.url}?t=${Date.now()}`, { cache: 'no-store' });
        if (res.ok) {
          const parsed = (await res.json()) as AdminStore;
          memoryStore = parsed;
          return parsed;
        }
      }
    } catch {
      // Fallback to tmp/memory
    }
  }

  if (memoryStore) return memoryStore;

  try {
    const raw = await fs.readFile(TMP_FILE_PATH, 'utf8');
    memoryStore = JSON.parse(raw) as AdminStore;
    return memoryStore;
  } catch {
    const seeded = buildInitialStore();
    memoryStore = seeded;
    await writeStore(seeded);
    return seeded;
  }
}

export async function writeStore(store: AdminStore): Promise<void> {
  memoryStore = store;
  const serialized = JSON.stringify(store, null, 2);

  if (process.env.BLOB_READ_WRITE_TOKEN) {
    try {
      await put(BLOB_PATH, serialized, {
        access: 'public',
        addRandomSuffix: false,
        allowOverwrite: true,
        contentType: 'application/json',
        cacheControlMaxAge: 0,
      });
    } catch (err) {
      console.error('Error writing store to Vercel Blob:', err);
    }
  }

  try {
    await fs.writeFile(TMP_FILE_PATH, serialized, 'utf8');
  } catch {
    // Ignore /tmp write error in restricted environments
  }
}
