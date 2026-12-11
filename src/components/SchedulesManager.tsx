import { useState, useMemo, FormEvent } from 'react';
import { Plus, Pencil, Trash2, Check, X, Clock } from 'lucide-react';
import type { ScheduleBlock } from '../../lib/types';

interface SchedulesManagerProps {
  schedules: ScheduleBlock[];
  onRefresh: () => Promise<void>;
}

function previewSlots(openTime: string, closeTime: string, intervalMinutes: number): string[] {
  const [oh, om] = openTime.split(':').map(Number);
  const [ch, cm] = closeTime.split(':').map(Number);
  if (Number.isNaN(oh) || Number.isNaN(om) || Number.isNaN(ch) || Number.isNaN(cm)) return [];
  const start = oh * 60 + om;
  const end = ch * 60 + cm;
  const step = Math.max(5, intervalMinutes || 30);
  if (end <= start) return [];
  const res: string[] = [];
  for (let m = start; m <= end; m += step) {
    res.push(`${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`);
  }
  return res;
}

export default function SchedulesManager({ schedules, onRefresh }: SchedulesManagerProps) {
  const [name, setName] = useState('');
  const [openTime, setOpenTime] = useState('13:00');
  const [closeTime, setCloseTime] = useState('16:00');
  const [intervalMinutes, setIntervalMinutes] = useState(30);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editOpen, setEditOpen] = useState('');
  const [editClose, setEditClose] = useState('');
  const [editInterval, setEditInterval] = useState(30);
  const [editActive, setEditActive] = useState(true);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const newSlotsPreview = useMemo(
    () => previewSlots(openTime, closeTime, intervalMinutes),
    [openTime, closeTime, intervalMinutes]
  );

  const allActiveSlots = useMemo(() => {
    const set = new Set<string>();
    for (const s of schedules) {
      if (!s.active) continue;
      for (const slot of previewSlots(s.openTime, s.closeTime, s.intervalMinutes)) {
        set.add(slot);
      }
    }
    return Array.from(set).sort();
  }, [schedules]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/schedules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          openTime,
          closeTime,
          intervalMinutes: Number(intervalMinutes),
          active: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Error al crear horario');
        return;
      }
      setName('');
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (sch: ScheduleBlock) => {
    setEditingId(sch.id);
    setEditName(sch.name);
    setEditOpen(sch.openTime);
    setEditClose(sch.closeTime);
    setEditInterval(sch.intervalMinutes);
    setEditActive(sch.active);
    setError(null);
  };

  const handleUpdate = async (id: string) => {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/schedules/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editName.trim(),
          openTime: editOpen,
          closeTime: editClose,
          intervalMinutes: Number(editInterval),
          active: editActive,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Error al actualizar horario');
        return;
      }
      setEditingId(null);
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (sch: ScheduleBlock) => {
    if (!window.confirm(`¿Eliminar el bloque horario "${sch.name}"?`)) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/schedules/${encodeURIComponent(sch.id)}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data?.error || 'Error al eliminar horario');
        return;
      }
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <span className="text-[11px] uppercase tracking-[0.22em] text-[#d4af37] block mb-1">
          Turnos &amp; Disponibilidad
        </span>
        <h2 className="font-display text-3xl text-white">Horarios Disponibles</h2>
        <p className="text-sm text-[#9b9b9b] mt-1">
          Configura bloques de apertura, cierre e intervalo en minutos para generar automáticamente los horarios de reserva.
        </p>
      </div>

      {error && (
        <div className="p-3 border border-red-400/60 bg-red-500/10 text-red-200 text-xs">
          {error}
        </div>
      )}

      {/* Create Schedule Form */}
      <form
        onSubmit={handleCreate}
        className="border border-[#6a6a6a]/70 bg-[#17191d] p-5 space-y-4"
      >
        <h3 className="text-xs uppercase tracking-widest text-white font-semibold">
          Nuevo Bloque Horario
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-[11px] uppercase tracking-widest text-[#9b9b9b] mb-1.5">
              Nombre del turno
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. Brunch Dominical"
              className="w-full bg-[#131417] border border-[#6a6a6a] focus:border-white focus:outline-none px-3 py-2 text-sm text-white"
            />
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-widest text-[#9b9b9b] mb-1.5">
              Hora de apertura
            </label>
            <input
              type="time"
              required
              value={openTime}
              onChange={(e) => setOpenTime(e.target.value)}
              className="w-full bg-[#131417] border border-[#6a6a6a] focus:border-white focus:outline-none px-3 py-2 text-sm text-white"
            />
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-widest text-[#9b9b9b] mb-1.5">
              Hora de cierre
            </label>
            <input
              type="time"
              required
              value={closeTime}
              onChange={(e) => setCloseTime(e.target.value)}
              className="w-full bg-[#131417] border border-[#6a6a6a] focus:border-white focus:outline-none px-3 py-2 text-sm text-white"
            />
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-widest text-[#9b9b9b] mb-1.5">
              Intervalo (minutos)
            </label>
            <select
              value={intervalMinutes}
              onChange={(e) => setIntervalMinutes(Number(e.target.value))}
              className="w-full bg-[#131417] border border-[#6a6a6a] focus:border-white focus:outline-none px-3 py-2 text-sm text-white"
            >
              <option value={15}>Cada 15 min</option>
              <option value={20}>Cada 20 min</option>
              <option value={30}>Cada 30 min</option>
              <option value={45}>Cada 45 min</option>
              <option value={60}>Cada 60 min</option>
            </select>
          </div>
        </div>

        {/* Live slot preview */}
        <div className="pt-2">
          <p className="text-[11px] uppercase tracking-widest text-[#9b9b9b] mb-2">
            Vista previa de horarios generados ({newSlotsPreview.length})
          </p>
          <div className="flex flex-wrap gap-1.5">
            {newSlotsPreview.length === 0 ? (
              <span className="text-xs text-red-300">
                La hora de cierre debe ser posterior a la apertura.
              </span>
            ) : (
              newSlotsPreview.map((slot) => (
                <span
                  key={slot}
                  className="px-2.5 py-1 border border-[#6a6a6a]/70 bg-[#131417] text-xs text-white tabular-nums"
                >
                  {slot}
                </span>
              ))
            )}
          </div>
        </div>

        <button
          type="submit"
          disabled={saving || newSlotsPreview.length === 0}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-white text-[#131417] hover:bg-[#dcdcdc] text-xs font-semibold uppercase tracking-widest transition-colors cursor-pointer disabled:opacity-50"
        >
          <Plus className="size-4" />
          Agregar Horario
        </button>
      </form>

      {/* Existing Schedule Blocks */}
      <div className="space-y-4">
        {schedules.map((sch) => {
          const isEditing = editingId === sch.id;
          const slots = previewSlots(sch.openTime, sch.closeTime, sch.intervalMinutes);

          return (
            <div key={sch.id} className="border border-[#6a6a6a]/70 bg-[#17191d] p-5">
              {isEditing ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-[10px] uppercase tracking-widest text-[#9b9b9b] mb-1">
                        Nombre
                      </label>
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="w-full bg-[#131417] border border-[#6a6a6a] px-3 py-2 text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase tracking-widest text-[#9b9b9b] mb-1">
                        Apertura
                      </label>
                      <input
                        type="time"
                        value={editOpen}
                        onChange={(e) => setEditOpen(e.target.value)}
                        className="w-full bg-[#131417] border border-[#6a6a6a] px-3 py-2 text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase tracking-widest text-[#9b9b9b] mb-1">
                        Cierre
                      </label>
                      <input
                        type="time"
                        value={editClose}
                        onChange={(e) => setEditClose(e.target.value)}
                        className="w-full bg-[#131417] border border-[#6a6a6a] px-3 py-2 text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase tracking-widest text-[#9b9b9b] mb-1">
                        Intervalo (min)
                      </label>
                      <select
                        value={editInterval}
                        onChange={(e) => setEditInterval(Number(e.target.value))}
                        className="w-full bg-[#131417] border border-[#6a6a6a] px-3 py-2 text-sm text-white"
                      >
                        <option value={15}>15 min</option>
                        <option value={20}>20 min</option>
                        <option value={30}>30 min</option>
                        <option value={45}>45 min</option>
                        <option value={60}>60 min</option>
                      </select>
                    </div>
                  </div>

                  <label className="inline-flex items-center gap-2 text-xs text-[#dcdcdc] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editActive}
                      onChange={(e) => setEditActive(e.target.checked)}
                    />
                    Bloque horario activo para reservas
                  </label>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleUpdate(sch.id)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-white text-[#131417] text-xs font-semibold uppercase tracking-wider cursor-pointer"
                    >
                      <Check className="size-3.5" />
                      Guardar
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#6a6a6a] text-xs uppercase tracking-wider text-white cursor-pointer"
                    >
                      <X className="size-3.5" />
                      Cancelar
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-3">
                        <h3 className="font-display text-2xl text-white">{sch.name}</h3>
                        <span
                          className={`text-[10px] uppercase tracking-widest px-2 py-0.5 border ${
                            sch.active
                              ? 'border-emerald-400/50 text-emerald-300'
                              : 'border-[#6a6a6a] text-[#9b9b9b]'
                          }`}
                        >
                          {sch.active ? 'Activo' : 'Inactivo'}
                        </span>
                      </div>
                      <p className="text-xs text-[#dcdcdc] mt-1 inline-flex items-center gap-2 tabular-nums">
                        <Clock className="size-3.5 text-[#d4af37]" />
                        Apertura: <strong>{sch.openTime}</strong> · Cierre:{' '}
                        <strong>{sch.closeTime}</strong> · Intervalo:{' '}
                        <strong>{sch.intervalMinutes} min</strong>
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => startEdit(sch)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#6a6a6a] hover:border-white text-xs uppercase tracking-wider text-white cursor-pointer"
                      >
                        <Pencil className="size-3.5" />
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(sch)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#6a6a6a] hover:border-red-400 text-xs uppercase tracking-wider text-[#dcdcdc] hover:text-red-300 cursor-pointer"
                      >
                        <Trash2 className="size-3.5" />
                        Eliminar
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {slots.map((slot) => (
                      <span
                        key={slot}
                        className="px-2.5 py-1 border border-[#6a6a6a]/50 bg-[#131417] text-xs text-[#dcdcdc] tabular-nums"
                      >
                        {slot}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Combined Active Summary */}
      <div className="border border-[#6a6a6a]/70 bg-[#17191d] p-5">
        <p className="text-xs uppercase tracking-widest text-[#d4af37] mb-2">
          Total de horarios publicados en el sitio web ({allActiveSlots.length})
        </p>
        <div className="flex flex-wrap gap-2">
          {allActiveSlots.map((slot) => (
            <span
              key={slot}
              className="px-3 py-1 border border-white/25 bg-[#131417] text-xs text-white tabular-nums"
            >
              {slot} hrs
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
