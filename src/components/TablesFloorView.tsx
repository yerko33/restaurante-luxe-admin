import { useState, useMemo } from 'react';
import { MapPin, Users } from 'lucide-react';
import FloorTableNode from './FloorTableNode';
import type { DiningTable, EnvironmentArea } from '../../lib/types';

interface TablesFloorViewProps {
  environments: EnvironmentArea[];
  tables: DiningTable[];
}

const STATUS_LABELS: Record<DiningTable['status'], string> = {
  available: 'Disponible',
  booked: 'Reservada',
  maintenance: 'Mantenimiento',
};

const STATUS_BADGE_STYLES: Record<DiningTable['status'], string> = {
  available: 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200',
  booked: 'border-amber-400/50 bg-amber-500/15 text-amber-200',
  maintenance: 'border-red-400/50 bg-red-500/15 text-red-200',
};

export default function TablesFloorView({ environments, tables }: TablesFloorViewProps) {
  const [selectedAreaId, setSelectedAreaId] = useState<string>(environments[0]?.id || 'salon');
  const [statusFilter, setStatusFilter] = useState<'all' | DiningTable['status']>('all');
  const [highlightedTableId, setHighlightedTableId] = useState<string | null>(null);

  const activeAreaId = environments.some((e) => e.id === selectedAreaId)
    ? selectedAreaId
    : environments[0]?.id || '';

  const activeEnv = useMemo(
    () => environments.find((e) => e.id === activeAreaId) || null,
    [environments, activeAreaId]
  );

  const areaTables = useMemo(
    () => tables.filter((t) => t.areaId === activeAreaId),
    [tables, activeAreaId]
  );

  const filteredTables = useMemo(() => {
    if (statusFilter === 'all') return areaTables;
    return areaTables.filter((t) => t.status === statusFilter);
  }, [areaTables, statusFilter]);

  const stats = useMemo(() => {
    const available = areaTables.filter((t) => t.status === 'available').length;
    const booked = areaTables.filter((t) => t.status === 'booked').length;
    const totalCapacity = areaTables.reduce((sum, t) => sum + t.capacity, 0);
    return {
      total: areaTables.length,
      available,
      booked,
      totalCapacity,
    };
  }, [areaTables]);

  return (
    <div className="space-y-6">
      <div>
        <span className="text-[11px] uppercase tracking-[0.22em] text-[#d4af37] block mb-1">
          Distribución del Restaurante
        </span>
        <h2 className="font-display text-3xl text-white">Mapa de Mesas por Ambiente</h2>
        <p className="text-sm text-[#9b9b9b] mt-1">
          Visualiza cómo están distribuidas las mesas en cada ambiente, su capacidad, ubicación y disponibilidad actual.
        </p>
      </div>

      {/* Environment Filter Bar + Status Filter */}
      <div className="border border-[#6a6a6a]/70 bg-[#17191d] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {environments.map((env) => {
            const count = tables.filter((t) => t.areaId === env.id).length;
            const active = env.id === activeAreaId;
            return (
              <button
                key={env.id}
                type="button"
                onClick={() => {
                  setSelectedAreaId(env.id);
                  setHighlightedTableId(null);
                }}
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

        <div className="flex items-center gap-3 shrink-0">
          <label className="text-[11px] uppercase tracking-widest text-[#9b9b9b]">
            Estado
          </label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | DiningTable['status'])}
            className="bg-[#131417] border border-[#6a6a6a] focus:border-white focus:outline-none px-3 py-2 text-xs uppercase tracking-wider text-white cursor-pointer"
          >
            <option value="all">Todos los estados</option>
            <option value="available">Disponibles</option>
            <option value="booked">Reservadas</option>
            <option value="maintenance">Mantenimiento</option>
          </select>
        </div>
      </div>

      {/* KPIs for Selected Environment */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="border border-[#6a6a6a]/70 bg-[#17191d] p-4">
          <p className="text-[11px] uppercase tracking-widest text-[#9b9b9b]">Mesas en {activeEnv?.name || 'Ambiente'}</p>
          <p className="font-display text-3xl text-white mt-1 tabular-nums">{stats.total}</p>
        </div>
        <div className="border border-[#6a6a6a]/70 bg-[#17191d] p-4">
          <p className="text-[11px] uppercase tracking-widest text-[#9b9b9b]">Disponibles</p>
          <p className="font-display text-3xl text-emerald-300 mt-1 tabular-nums">{stats.available}</p>
        </div>
        <div className="border border-[#6a6a6a]/70 bg-[#17191d] p-4">
          <p className="text-[11px] uppercase tracking-widest text-[#9b9b9b]">Reservadas</p>
          <p className="font-display text-3xl text-amber-300 mt-1 tabular-nums">{stats.booked}</p>
        </div>
        <div className="border border-[#6a6a6a]/70 bg-[#17191d] p-4">
          <p className="text-[11px] uppercase tracking-widest text-[#9b9b9b]">Capacidad Total</p>
          <p className="font-display text-3xl text-white mt-1 tabular-nums">{stats.totalCapacity} pers.</p>
        </div>
      </div>

      {/* Floor Plan + Table Details */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 border border-[#6a6a6a]/70 bg-[#17191d] p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <p className="text-xs uppercase tracking-widest text-[#d4af37]">
                Plano de Distribución · {activeEnv?.name}
              </p>
              {activeEnv?.description && (
                <p className="text-xs text-[#9b9b9b] mt-1">{activeEnv.description}</p>
              )}
            </div>
          </div>

          <div
            className="relative w-full aspect-[4/3] border border-[#6a6a6a]/60 bg-[#111216] overflow-hidden rounded-sm"
            style={{
              backgroundImage:
                'radial-gradient(circle at 50% 45%, rgba(212,175,55,0.07) 0%, transparent 65%), linear-gradient(to right, rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.035) 1px, transparent 1px)',
              backgroundSize: '100% 100%, 10% 10%, 10% 10%',
            }}
          >
            {/* Subtle architectural perimeter frame & cardinal compass */}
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

            {filteredTables.map((t) => (
              <FloorTableNode
                key={t.id}
                table={t}
                isHighlighted={highlightedTableId === t.id}
                onClick={() =>
                  setHighlightedTableId(highlightedTableId === t.id ? null : t.id)
                }
              />
            ))}
          </div>

          {/* Legend */}
          <div className="flex flex-wrap items-center gap-4 text-[11px] text-[#dcdcdc] pt-1">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 bg-emerald-400/70 border border-emerald-300 inline-block" />
              Disponible
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 bg-amber-400/70 border border-amber-300 inline-block" />
              Reservada
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 bg-red-400/70 border border-red-300 inline-block" />
              Mantenimiento
            </span>
          </div>
        </div>

        {/* Table List */}
        <div className="lg:col-span-5 space-y-3">
          {filteredTables.length === 0 ? (
            <div className="border border-[#6a6a6a]/70 bg-[#17191d] p-8 text-center text-sm text-[#9b9b9b]">
              No hay mesas que coincidan con los filtros seleccionados en este ambiente.
            </div>
          ) : (
            filteredTables.map((table) => {
              const isHighlighted = highlightedTableId === table.id;
              return (
                <button
                  key={table.id}
                  type="button"
                  onClick={() =>
                    setHighlightedTableId(isHighlighted ? null : table.id)
                  }
                  className={`w-full text-left border bg-[#17191d] p-4 transition-colors cursor-pointer ${
                    isHighlighted
                      ? 'border-white bg-[#1e2127]'
                      : 'border-[#6a6a6a]/70 hover:border-white/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-xs font-mono px-2 py-0.5 border border-[#6a6a6a] text-[#d4af37] shrink-0">
                        {table.code}
                      </span>
                      <h3 className="font-display text-xl text-white truncate">
                        {table.label}
                      </h3>
                    </div>
                    <span
                      className={`text-[10px] uppercase tracking-widest px-2 py-0.5 border shrink-0 ${STATUS_BADGE_STYLES[table.status]}`}
                    >
                      {STATUS_LABELS[table.status]}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#dcdcdc] mt-2">
                    <span className="inline-flex items-center gap-1">
                      <Users className="size-3.5 text-[#9b9b9b]" />
                      Capacidad: {table.capacity} {table.capacity === 1 ? 'persona' : 'personas'}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="size-3.5 text-[#9b9b9b]" />
                      {table.location}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
