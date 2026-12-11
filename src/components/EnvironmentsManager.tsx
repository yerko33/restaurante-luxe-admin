import { useState, FormEvent } from 'react';
import { Plus, Pencil, Trash2, Check, X } from 'lucide-react';
import type { DiningTable, EnvironmentArea } from '../../lib/types';

interface EnvironmentsManagerProps {
  environments: EnvironmentArea[];
  tables: DiningTable[];
  onRefresh: () => Promise<void>;
}

export default function EnvironmentsManager({
  environments,
  tables,
  onRefresh,
}: EnvironmentsManagerProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/environments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), description: description.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Error al crear ambiente');
        return;
      }
      setName('');
      setDescription('');
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (env: EnvironmentArea) => {
    setEditingId(env.id);
    setEditName(env.name);
    setEditDescription(env.description);
    setError(null);
  };

  const handleUpdate = async (id: string) => {
    if (!editName.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/environments/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editName.trim(),
          description: editDescription.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Error al actualizar ambiente');
        return;
      }
      setEditingId(null);
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (env: EnvironmentArea) => {
    const assignedCount = tables.filter((t) => t.areaId === env.id).length;
    const msg =
      assignedCount > 0
        ? `¿Eliminar "${env.name}"? También se eliminarán sus ${assignedCount} mesas asignadas.`
        : `¿Eliminar el ambiente "${env.name}"?`;
    if (!window.confirm(msg)) return;

    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/environments/${encodeURIComponent(env.id)}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data?.error || 'Error al eliminar ambiente');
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
          Configuración de Espacios
        </span>
        <h2 className="font-display text-3xl text-white">Ambientes del Restaurante</h2>
        <p className="text-sm text-[#9b9b9b] mt-1">
          Agrega, edita o elimina los ambientes disponibles para reservas, incluyendo nombre y descripción.
        </p>
      </div>

      {error && (
        <div className="p-3 border border-red-400/60 bg-red-500/10 text-red-200 text-xs">
          {error}
        </div>
      )}

      {/* Create Environment Form */}
      <form
        onSubmit={handleCreate}
        className="border border-[#6a6a6a]/70 bg-[#17191d] p-5 space-y-4"
      >
        <h3 className="text-xs uppercase tracking-widest text-white font-semibold">
          Nuevo Ambiente
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-[11px] uppercase tracking-widest text-[#9b9b9b] mb-1.5">
              Nombre del ambiente
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. Jardín Privado"
              className="w-full bg-[#131417] border border-[#6a6a6a] focus:border-white focus:outline-none px-3 py-2 text-sm text-white"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-[11px] uppercase tracking-widest text-[#9b9b9b] mb-1.5">
              Descripción
            </label>
            <input
              type="text"
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Descripción breve de la experiencia, vista o iluminación..."
              className="w-full bg-[#131417] border border-[#6a6a6a] focus:border-white focus:outline-none px-3 py-2 text-sm text-white"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-white text-[#131417] hover:bg-[#dcdcdc] text-xs font-semibold uppercase tracking-widest transition-colors cursor-pointer disabled:opacity-50"
        >
          <Plus className="size-4" />
          Agregar Ambiente
        </button>
      </form>

      {/* Environments List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {environments.map((env) => {
          const tableCount = tables.filter((t) => t.areaId === env.id).length;
          const isEditing = editingId === env.id;

          return (
            <div
              key={env.id}
              className="border border-[#6a6a6a]/70 bg-[#17191d] p-5 flex flex-col justify-between gap-4"
            >
              {isEditing ? (
                <div className="space-y-3">
                  <div>
                    <label className="block text-[10px] uppercase tracking-widest text-[#9b9b9b] mb-1">
                      Nombre
                    </label>
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="w-full bg-[#131417] border border-[#6a6a6a] focus:border-white focus:outline-none px-3 py-2 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase tracking-widest text-[#9b9b9b] mb-1">
                      Descripción
                    </label>
                    <textarea
                      rows={3}
                      value={editDescription}
                      onChange={(e) => setEditDescription(e.target.value)}
                      className="w-full bg-[#131417] border border-[#6a6a6a] focus:border-white focus:outline-none px-3 py-2 text-sm text-white"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleUpdate(env.id)}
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
                <>
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="text-[10px] font-mono uppercase tracking-widest text-[#d4af37]">
                          ID: {env.id}
                        </span>
                        <h3 className="font-display text-2xl text-white mt-0.5">{env.name}</h3>
                      </div>
                      <span className="text-[11px] uppercase tracking-wider px-2.5 py-1 border border-[#6a6a6a] text-[#dcdcdc] shrink-0">
                        {tableCount} {tableCount === 1 ? 'mesa' : 'mesas'}
                      </span>
                    </div>
                    <p className="text-sm text-[#dcdcdc]/85 leading-relaxed mt-3">
                      {env.description || 'Sin descripción registrada.'}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 pt-3 border-t border-[#6a6a6a]/40">
                    <button
                      type="button"
                      onClick={() => startEdit(env)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#6a6a6a] hover:border-white text-xs uppercase tracking-wider text-white transition-colors cursor-pointer"
                    >
                      <Pencil className="size-3.5" />
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(env)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#6a6a6a] hover:border-red-400 text-xs uppercase tracking-wider text-[#dcdcdc] hover:text-red-300 transition-colors cursor-pointer"
                    >
                      <Trash2 className="size-3.5" />
                      Eliminar
                    </button>
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
