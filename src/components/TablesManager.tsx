import { useState, useMemo, FormEvent } from 'react';
import { Plus, Pencil, Trash2, Check, X, MapPin, Users } from 'lucide-react';
import type { DiningTable, EnvironmentArea } from '../../lib/types';

interface TablesManagerProps {
  environments: EnvironmentArea[];
  tables: DiningTable[];
  onRefresh: () => Promise<void>;
}

export default function TablesManager({
  environments,
  tables,
  onRefresh,
}: TablesManagerProps) {
  const [selectedAreaId, setSelectedAreaId] = useState<string>(environments[0]?.id || 'salon');
  const [label, setLabel] = useState('');
  const [code, setCode] = useState('');
  const [capacity, setCapacity] = useState(4);
  const [location, setLocation] = useState('');
  const [posX, setPosX] = useState(50);
  const [posY, setPosY] = useState(50);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editAreaId, setEditAreaId] = useState('');
  const [editLabel, setEditLabel] = useState('');
  const [editCode, setEditCode] = useState('');
  const [editCapacity, setEditCapacity] = useState(4);
  const [editLocation, setEditLocation] = useState('');
  const [editX, setEditX] = useState(50);
  const [editY, setEditY] = useState(50);
  const [editStatus, setEditStatus] = useState<'available' | 'booked' | 'maintenance'>('available');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeAreaId = environments.some((e) => e.id === selectedAreaId)
    ? selectedAreaId
    : environments[0]?.id || '';

  const areaTables = useMemo(
    () => tables.filter((t) => t.areaId === activeAreaId),
    [tables, activeAreaId]
  );

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeAreaId || !label.trim() || !location.trim()) return;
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
          location: location.trim(),
          x: Number(posX),
          y: Number(posY),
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
    setEditX(table.x);
    setEditY(table.y);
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
          x: Number(editX),
          y: Number(editY),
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
          Agrega, edita o elimina mesas asignadas a cada ambiente, incluyendo su capacidad y ubicación.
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
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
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
          <div className="lg:col-span-2">
            <label className="block text-[10px] uppercase tracking-widest text-[#9b9b9b] mb-1">
              Ubicación
            </label>
            <input
              type="text"
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Ej. Ventanal Norte / Esquina Privada"
              className="w-full bg-[#131417] border border-[#6a6a6a] px-3 py-2 text-sm text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 items-end">
          <div>
            <label className="block text-[10px] uppercase tracking-widest text-[#9b9b9b] mb-1">
              Posición X en plano (%)
            </label>
            <input
              type="number"
              min={5}
              max={95}
              value={posX}
              onChange={(e) => setPosX(Number(e.target.value))}
              className="w-full bg-[#131417] border border-[#6a6a6a] px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-[10px] uppercase tracking-widest text-[#9b9b9b] mb-1">
              Posición Y en plano (%)
            </label>
            <input
              type="number"
              min={5}
              max={95}
              value={posY}
              onChange={(e) => setPosY(Number(e.target.value))}
              className="w-full bg-[#131417] border border-[#6a6a6a] px-3 py-2 text-sm text-white"
            />
          </div>
          <div className="col-span-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-white text-[#131417] hover:bg-[#dcdcdc] text-xs font-semibold uppercase tracking-widest transition-colors cursor-pointer disabled:opacity-50"
            >
              <Plus className="size-4" />
              Agregar Mesa
            </button>
          </div>
        </div>
      </form>

      {/* Floor Map Preview + Table List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 border border-[#6a6a6a]/70 bg-[#17191d] p-5">
          <p className="text-xs uppercase tracking-widest text-[#d4af37] mb-3">
            Plano del Ambiente ({areaTables.length} mesas)
          </p>
          <div className="relative w-full aspect-[4/3] border border-[#6a6a6a]/50 bg-[#131417] overflow-hidden">
            {areaTables.map((t) => (
              <div
                key={t.id}
                style={{ left: `${t.x}%`, top: `${t.y}%` }}
                title={`${t.label} (${t.capacity}p) - ${t.location}`}
                className={`-translate-x-1/2 -translate-y-1/2 absolute px-2.5 py-1.5 border text-center min-w-[60px] ${
                  t.status === 'available'
                    ? 'border-emerald-400/60 bg-emerald-500/15 text-white'
                    : t.status === 'booked'
                      ? 'border-amber-400/60 bg-amber-500/15 text-amber-200'
                      : 'border-red-400/60 bg-red-500/15 text-red-200'
                }`}
              >
                <span className="block text-[10px] font-mono font-semibold">{t.code}</span>
                <span className="block text-[9px] text-[#dcdcdc]">{t.capacity}p</span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 space-y-3">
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

                      <div className="grid grid-cols-2 gap-3 max-w-xs">
                        <div>
                          <label className="block text-[10px] uppercase tracking-widest text-[#9b9b9b] mb-1">
                            X (%)
                          </label>
                          <input
                            type="number"
                            min={5}
                            max={95}
                            value={editX}
                            onChange={(e) => setEditX(Number(e.target.value))}
                            className="w-full bg-[#131417] border border-[#6a6a6a] px-2.5 py-1.5 text-xs text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] uppercase tracking-widest text-[#9b9b9b] mb-1">
                            Y (%)
                          </label>
                          <input
                            type="number"
                            min={5}
                            max={95}
                            value={editY}
                            onChange={(e) => setEditY(Number(e.target.value))}
                            className="w-full bg-[#131417] border border-[#6a6a6a] px-2.5 py-1.5 text-xs text-white"
                          />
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
                            {table.location} ({table.x}%, {table.y}%)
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
