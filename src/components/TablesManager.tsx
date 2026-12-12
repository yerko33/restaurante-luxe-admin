import { useState, useMemo, useRef, FormEvent, PointerEvent as ReactPointerEvent } from 'react';
import { Plus, Pencil, Trash2, Check, X, MapPin, Users, Move } from 'lucide-react';
import FloorTableNode from './FloorTableNode';
import { getZoneLabelFromCoords } from '../utils/floorZones';
import type { DiningTable, EnvironmentArea } from '../../lib/types';

interface TablesManagerProps {
  environments: EnvironmentArea[];
  tables: DiningTable[];
  onRefresh: () => Promise<void>;
  onTableUpdate: (tableId: string, patch: Partial<DiningTable>) => void;
}

export default function TablesManager({
  environments,
  tables,
  onRefresh,
  onTableUpdate,
}: TablesManagerProps) {
  const [selectedAreaId, setSelectedAreaId] = useState<string>(environments[0]?.id || 'salon');
  const [label, setLabel] = useState('');
  const [code, setCode] = useState('');
  const [capacity, setCapacity] = useState(4);
  const [location, setLocation] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editAreaId, setEditAreaId] = useState('');
  const [editLabel, setEditLabel] = useState('');
  const [editCode, setEditCode] = useState('');
  const [editCapacity, setEditCapacity] = useState(4);
  const [editLocation, setEditLocation] = useState('');
  const [editStatus, setEditStatus] = useState<'available' | 'booked' | 'maintenance'>('available');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Smooth drag-and-drop state with grab offset preservation
  const floorRef = useRef<HTMLDivElement>(null);
  const dragOffsetRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragPos, setDragPos] = useState<{ x: number; y: number } | null>(null);

  const activeAreaId = environments.some((e) => e.id === selectedAreaId)
    ? selectedAreaId
    : environments[0]?.id || '';

  const areaTables = useMemo(
    () => tables.filter((t) => t.areaId === activeAreaId),
    [tables, activeAreaId]
  );

  const clampCoord = (val: number) => Math.max(8, Math.min(92, Math.round(val)));

  const pointerToPercent = (clientX: number, clientY: number) => {
    const rect = floorRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return null;
    return {
      px: ((clientX - rect.left) / rect.width) * 100,
      py: ((clientY - rect.top) / rect.height) * 100,
    };
  };

  const handleTablePointerDown = (table: DiningTable, e: ReactPointerEvent<HTMLElement>) => {
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    const pct = pointerToPercent(e.clientX, e.clientY);
    if (!pct) return;
    dragOffsetRef.current = {
      dx: table.x - pct.px,
      dy: table.y - pct.py,
    };
    setDraggingId(table.id);
    setDragPos({ x: table.x, y: table.y });
  };

  const handleFloorPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!draggingId) return;
    const pct = pointerToPercent(e.clientX, e.clientY);
    if (!pct) return;
    setDragPos({
      x: clampCoord(pct.px + dragOffsetRef.current.dx),
      y: clampCoord(pct.py + dragOffsetRef.current.dy),
    });
  };

  const handleFloorPointerUp = async () => {
    if (!draggingId) return;
    const targetId = draggingId;
    const finalPos = dragPos;
    const prevTable = tables.find((t) => t.id === targetId);

    setDraggingId(null);
    setDragPos(null);

    if (!finalPos || (prevTable && prevTable.x === finalPos.x && prevTable.y === finalPos.y)) {
      return;
    }

    const nextLocation = getZoneLabelFromCoords(finalPos.x, finalPos.y);

    // Update parent state immediately so there is zero snap-back
    onTableUpdate(targetId, {
      x: finalPos.x,
      y: finalPos.y,
      location: nextLocation,
    });
    setError(null);

    try {
      const res = await fetch(`/api/tables/${encodeURIComponent(targetId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          x: finalPos.x,
          y: finalPos.y,
          location: nextLocation,
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data?.error || 'No se pudo guardar la nueva posición de la mesa');
        if (prevTable) {
          onTableUpdate(targetId, {
            x: prevTable.x,
            y: prevTable.y,
            location: prevTable.location,
          });
        }
      }
    } catch {
      setError('Error de conexión al guardar la posición de la mesa');
      if (prevTable) {
        onTableUpdate(targetId, {
          x: prevTable.x,
          y: prevTable.y,
          location: prevTable.location,
        });
      }
    }
  };

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeAreaId || !label.trim()) return;
    const resolvedLocation = location.trim() || getZoneLabelFromCoords(50, 50);
    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/tables', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          areaId: activeAreaId,
          label: label.trim(),
          code: code.trim() || undefined,
          capacity: Number(capacity),
          location: resolvedLocation,
          x: 50,
          y: 50,
          status: 'available',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Error al crear mesa');
        return;
      }
      setLabel('');
      setCode('');
      setCapacity(4);
      setLocation('');
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (table: DiningTable) => {
    setEditingId(table.id);
    setEditAreaId(table.areaId);
    setEditLabel(table.label);
    setEditCode(table.code);
    setEditCapacity(table.capacity);
    setEditLocation(table.location);
    setEditStatus(table.status);
    setError(null);
  };

  const handleUpdate = async (id: string) => {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/tables/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          areaId: editAreaId,
          label: editLabel.trim(),
          code: editCode.trim(),
          capacity: Number(editCapacity),
          location: editLocation.trim(),
          status: editStatus,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Error al actualizar mesa');
        return;
      }
      setEditingId(null);
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (table: DiningTable) => {
    if (!window.confirm(`¿Eliminar "${table.label}" (${table.code})?`)) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/tables/${encodeURIComponent(table.id)}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data?.error || 'Error al eliminar mesa');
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
          Distribución de Salón
        </span>
        <h2 className="font-display text-3xl text-white">Mesas por Ambiente</h2>
        <p className="text-sm text-[#9b9b9b] mt-1">
          Agrega, edita o elimina mesas asignadas a cada ambiente y arrástralas directamente sobre el plano para ubicarlas.
        </p>
      </div>

      {error && (
        <div className="p-3 border border-red-400/60 bg-red-500/10 text-red-200 text-xs">
          {error}
        </div>
      )}

      {/* Environment Selector Tabs */}
      <div className="flex flex-wrap gap-2">
        {environments.map((env) => {
          const count = tables.filter((t) => t.areaId === env.id).length;
          const active = env.id === activeAreaId;
          return (
            <button
              key={env.id}
              type="button"
              onClick={() => setSelectedAreaId(env.id)}
              className={`px-4 py-2 border text-xs uppercase tracking-wider transition-colors cursor-pointer ${
                active
                  ? 'bg-white text-[#131417] border-white font-semibold'
                  : 'border-[#6a6a6a] text-[#dcdcdc] hover:border-white'
              }`}
            >
              {env.name} ({count})
            </button>
          );
        })}
      </div>

      {/* Add Table Form */}
      <form
        onSubmit={handleCreate}
        className="border border-[#6a6a6a]/70 bg-[#17191d] p-5 space-y-4"
      >
        <h3 className="text-xs uppercase tracking-widest text-white font-semibold">
          Agregar Mesa en {environments.find((e) => e.id === activeAreaId)?.name || 'Ambiente'}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <div>
            <label className="block text-[10px] uppercase tracking-widest text-[#9b9b9b] mb-1">
              Nombre de mesa
            </label>
            <input
              type="text"
              required
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Ej. Mesa Imperial"
              className="w-full bg-[#131417] border border-[#6a6a6a] px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-[10px] uppercase tracking-widest text-[#9b9b9b] mb-1">
              Código
            </label>
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Ej. S7"
              className="w-full bg-[#131417] border border-[#6a6a6a] px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-[10px] uppercase tracking-widest text-[#9b9b9b] mb-1">
              Capacidad (pers.)
            </label>
            <input
              type="number"
              min={1}
              max={30}
              required
              value={capacity}
              onChange={(e) => setCapacity(Number(e.target.value))}
              className="w-full bg-[#131417] border border-[#6a6a6a] px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-[10px] uppercase tracking-widest text-[#9b9b9b] mb-1">
              Ubicación (opcional)
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Auto según plano"
              className="w-full bg-[#131417] border border-[#6a6a6a] px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <button
              type="submit"
              disabled={saving}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-white text-[#131417] hover:bg-[#dcdcdc] text-xs font-semibold uppercase tracking-widest transition-colors cursor-pointer disabled:opacity-50"
            >
              <Plus className="size-4" />
              Agregar Mesa
            </button>
          </div>
        </div>
      </form>

      {/* Interactive Drag-and-Drop Floor Plan + Table List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 border border-[#6a6a6a]/70 bg-[#17191d] p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs uppercase tracking-widest text-[#d4af37]">
              Plano del Ambiente ({areaTables.length} mesas)
            </p>
            <span className="inline-flex items-center gap-1.5 text-[11px] text-[#9b9b9b]">
              <Move className="size-3.5 text-[#d4af37]" />
              Arrastra una mesa para moverla
            </span>
          </div>

          <div
            ref={floorRef}
            onPointerMove={handleFloorPointerMove}
            onPointerUp={handleFloorPointerUp}
            onPointerCancel={handleFloorPointerUp}
            className="relative w-full aspect-[4/3] border border-[#6a6a6a]/50 bg-[#111216] overflow-hidden rounded-sm touch-none"
            style={{
              backgroundImage:
                'radial-gradient(circle at 50% 45%, rgba(212,175,55,0.07) 0%, transparent 65%), linear-gradient(to right, rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.035) 1px, transparent 1px)',
              backgroundSize: '100% 100%, 10% 10%, 10% 10%',
            }}
          >
            <div className="pointer-events-none absolute inset-3 border border-white/[0.05]" />
            <span className="pointer-events-none absolute top-1.5 left-1/2 -translate-x-1/2 text-[9px] uppercase tracking-[0.25em] text-[#9b9b9b]/80 bg-[#111216]/80 px-2">
              Norte
            </span>
            <span className="pointer-events-none absolute bottom-1.5 left-1/2 -translate-x-1/2 text-[9px] uppercase tracking-[0.25em] text-[#9b9b9b]/80 bg-[#111216]/80 px-2">
              Sur
            </span>
            <span className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 -rotate-90 text-[9px] uppercase tracking-[0.25em] text-[#9b9b9b]/80 bg-[#111216]/80 px-2">
              Oeste
            </span>
            <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rotate-90 text-[9px] uppercase tracking-[0.25em] text-[#9b9b9b]/80 bg-[#111216]/80 px-2">
              Este
            </span>

            {areaTables.map((t) => {
              const isDragging = draggingId === t.id;
              const displayTable =
                isDragging && dragPos ? { ...t, x: dragPos.x, y: dragPos.y } : t;
              return (
                <FloorTableNode
                  key={t.id}
                  table={displayTable}
                  interactive={false}
                  draggable
                  isHighlighted={isDragging}
                  onPointerDown={(e) => handleTablePointerDown(t, e)}
                />
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-6 space-y-3">
          {areaTables.length === 0 ? (
            <div className="border border-[#6a6a6a]/70 bg-[#17191d] p-8 text-center text-sm text-[#9b9b9b]">
              No hay mesas asignadas a este ambiente todavía.
            </div>
          ) : (
            areaTables.map((table) => {
              const isEditing = editingId === table.id;
              return (
                <div
                  key={table.id}
                  className="border border-[#6a6a6a]/70 bg-[#17191d] p-4"
                >
                  {isEditing ? (
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-[10px] uppercase tracking-widest text-[#9b9b9b] mb-1">
                            Ambiente
                          </label>
                          <select
                            value={editAreaId}
                            onChange={(e) => setEditAreaId(e.target.value)}
                            className="w-full bg-[#131417] border border-[#6a6a6a] px-2.5 py-1.5 text-xs text-white"
                          >
                            {environments.map((e) => (
                              <option key={e.id} value={e.id}>
                                {e.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] uppercase tracking-widest text-[#9b9b9b] mb-1">
                            Nombre
                          </label>
                          <input
                            type="text"
                            value={editLabel}
                            onChange={(e) => setEditLabel(e.target.value)}
                            className="w-full bg-[#131417] border border-[#6a6a6a] px-2.5 py-1.5 text-xs text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] uppercase tracking-widest text-[#9b9b9b] mb-1">
                            Código
                          </label>
                          <input
                            type="text"
                            value={editCode}
                            onChange={(e) => setEditCode(e.target.value)}
                            className="w-full bg-[#131417] border border-[#6a6a6a] px-2.5 py-1.5 text-xs text-white"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                        <div>
                          <label className="block text-[10px] uppercase tracking-widest text-[#9b9b9b] mb-1">
                            Capacidad
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={30}
                            value={editCapacity}
                            onChange={(e) => setEditCapacity(Number(e.target.value))}
                            className="w-full bg-[#131417] border border-[#6a6a6a] px-2.5 py-1.5 text-xs text-white"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-[10px] uppercase tracking-widest text-[#9b9b9b] mb-1">
                            Ubicación
                          </label>
                          <input
                            type="text"
                            value={editLocation}
                            onChange={(e) => setEditLocation(e.target.value)}
                            className="w-full bg-[#131417] border border-[#6a6a6a] px-2.5 py-1.5 text-xs text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] uppercase tracking-widest text-[#9b9b9b] mb-1">
                            Estado
                          </label>
                          <select
                            value={editStatus}
                            onChange={(e) =>
                              setEditStatus(
                                e.target.value as 'available' | 'booked' | 'maintenance'
                              )
                            }
                            className="w-full bg-[#131417] border border-[#6a6a6a] px-2.5 py-1.5 text-xs text-white"
                          >
                            <option value="available">Disponible</option>
                            <option value="booked">Reservada</option>
                            <option value="maintenance">Mantenimiento</option>
                          </select>
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleUpdate(table.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white text-[#131417] text-xs font-semibold uppercase tracking-wider cursor-pointer"
                        >
                          <Check className="size-3.5" />
                          Guardar
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#6a6a6a] text-xs uppercase tracking-wider text-white cursor-pointer"
                        >
                          <X className="size-3.5" />
                          Cancelar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2.5">
                          <span className="text-xs font-mono px-2 py-0.5 border border-[#6a6a6a] text-[#d4af37]">
                            {table.code}
                          </span>
                          <h4 className="font-display text-xl text-white">{table.label}</h4>
                        </div>
                        <div className="flex flex-wrap items-center gap-4 text-xs text-[#dcdcdc]">
                          <span className="inline-flex items-center gap-1">
                            <Users className="size-3.5 text-[#9b9b9b]" />
                            Capacidad: {table.capacity} {table.capacity === 1 ? 'persona' : 'personas'}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="size-3.5 text-[#9b9b9b]" />
                            {table.location}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => startEdit(table)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#6a6a6a] hover:border-white text-xs uppercase tracking-wider text-white cursor-pointer"
                        >
                          <Pencil className="size-3.5" />
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(table)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#6a6a6a] hover:border-red-400 text-xs uppercase tracking-wider text-[#dcdcdc] hover:text-red-300 cursor-pointer"
                        >
                          <Trash2 className="size-3.5" />
                          Eliminar
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
