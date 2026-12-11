import { useState, useMemo } from 'react';
import { Calendar, Clock, Search, Users, MapPin, MessageSquare } from 'lucide-react';
import type { EnvironmentArea, ReservationItem, ReservationStatus } from '../../lib/types';

interface ReservationsPanelProps {
  reservations: ReservationItem[];
  environments: EnvironmentArea[];
  onStatusChange: (id: string, status: ReservationStatus) => Promise<void>;
}

const STATUS_LABELS: Record<ReservationStatus, string> = {
  confirmada: 'Confirmada',
  en_curso: 'En curso',
  completada: 'Completada',
  cancelada: 'Cancelada',
};

const STATUS_STYLES: Record<ReservationStatus, string> = {
  confirmada: 'border-emerald-400/50 bg-emerald-500/10 text-emerald-300',
  en_curso: 'border-amber-400/50 bg-amber-500/10 text-amber-300',
  completada: 'border-sky-400/50 bg-sky-500/10 text-sky-300',
  cancelada: 'border-red-400/50 bg-red-500/10 text-red-300',
};

export default function ReservationsPanel({
  reservations,
  environments,
  onStatusChange,
}: ReservationsPanelProps) {
  const [search, setSearch] = useState('');
  const [areaFilter, setAreaFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return reservations.filter((r) => {
      if (areaFilter !== 'all' && r.areaId !== areaFilter) return false;
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (dateFilter && r.date !== dateFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hit =
          r.name.toLowerCase().includes(q) ||
          r.email.toLowerCase().includes(q) ||
          r.phone.toLowerCase().includes(q) ||
          r.confirmationCode.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [reservations, areaFilter, statusFilter, dateFilter, search]);

  const stats = useMemo(() => {
    const active = reservations.filter((r) => r.status !== 'cancelada');
    const totalGuests = active.reduce((sum, r) => sum + r.guests, 0);
    const confirmed = reservations.filter((r) => r.status === 'confirmada').length;
    const inProgress = reservations.filter((r) => r.status === 'en_curso').length;
    return {
      total: reservations.length,
      confirmed,
      inProgress,
      totalGuests,
    };
  }, [reservations]);

  const handleStatusSelect = async (id: string, status: ReservationStatus) => {
    setUpdatingId(id);
    try {
      await onStatusChange(id, status);
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <span className="text-[11px] uppercase tracking-[0.22em] text-[#d4af37] block mb-1">
          Recepción &amp; Salón
        </span>
        <h2 className="font-display text-3xl text-white">Reservas Generadas</h2>
        <p className="text-sm text-[#9b9b9b] mt-1">
          Visualiza las reservas confirmadas desde el sitio web, mesas asignadas y solicitudes especiales.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="border border-[#6a6a6a]/70 bg-[#17191d] p-4">
          <p className="text-[11px] uppercase tracking-widest text-[#9b9b9b]">Total Reservas</p>
          <p className="font-display text-3xl text-white mt-1 tabular-nums">{stats.total}</p>
        </div>
        <div className="border border-[#6a6a6a]/70 bg-[#17191d] p-4">
          <p className="text-[11px] uppercase tracking-widest text-[#9b9b9b]">Confirmadas</p>
          <p className="font-display text-3xl text-emerald-300 mt-1 tabular-nums">{stats.confirmed}</p>
        </div>
        <div className="border border-[#6a6a6a]/70 bg-[#17191d] p-4">
          <p className="text-[11px] uppercase tracking-widest text-[#9b9b9b]">En Curso</p>
          <p className="font-display text-3xl text-amber-300 mt-1 tabular-nums">{stats.inProgress}</p>
        </div>
        <div className="border border-[#6a6a6a]/70 bg-[#17191d] p-4">
          <p className="text-[11px] uppercase tracking-widest text-[#9b9b9b]">Comensales Activos</p>
          <p className="font-display text-3xl text-white mt-1 tabular-nums">{stats.totalGuests}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="border border-[#6a6a6a]/70 bg-[#17191d] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="size-4 text-[#9b9b9b] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar cliente o código LX..."
            className="w-full bg-[#131417] border border-[#6a6a6a] focus:border-white focus:outline-none pl-9 pr-3 py-2 text-sm text-white"
          />
        </div>

        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="w-full bg-[#131417] border border-[#6a6a6a] focus:border-white focus:outline-none px-3 py-2 text-sm text-white"
        />

        <select
          value={areaFilter}
          onChange={(e) => setAreaFilter(e.target.value)}
          className="w-full bg-[#131417] border border-[#6a6a6a] focus:border-white focus:outline-none px-3 py-2 text-sm text-white"
        >
          <option value="all">Todos los ambientes</option>
          {environments.map((env) => (
            <option key={env.id} value={env.id}>
              {env.name}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="w-full bg-[#131417] border border-[#6a6a6a] focus:border-white focus:outline-none px-3 py-2 text-sm text-white"
        >
          <option value="all">Todos los estados</option>
          <option value="confirmada">Confirmada</option>
          <option value="en_curso">En curso</option>
          <option value="completada">Completada</option>
          <option value="cancelada">Cancelada</option>
        </select>
      </div>

      {/* Reservations List */}
      {filtered.length === 0 ? (
        <div className="border border-[#6a6a6a]/70 bg-[#17191d] p-10 text-center text-sm text-[#9b9b9b]">
          No hay reservas que coincidan con los filtros seleccionados.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((res) => (
            <article
              key={res.id}
              className="border border-[#6a6a6a]/70 bg-[#17191d] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-2 min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="text-xs font-mono tracking-wider px-2 py-0.5 border border-[#6a6a6a] text-[#d4af37]">
                    {res.confirmationCode}
                  </span>
                  <h3 className="font-display text-2xl text-white leading-none">{res.name}</h3>
                  <span
                    className={`text-[10px] uppercase tracking-widest px-2.5 py-0.5 border ${STATUS_STYLES[res.status]}`}
                  >
                    {STATUS_LABELS[res.status]}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-[#dcdcdc]">
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <Calendar className="size-3.5 text-[#9b9b9b]" />
                    {res.date}
                  </span>
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <Clock className="size-3.5 text-[#9b9b9b]" />
                    {res.time} hrs
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="size-3.5 text-[#9b9b9b]" />
                    {res.guests} {res.guests === 1 ? 'comensal' : 'comensales'}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="size-3.5 text-[#9b9b9b]" />
                    {res.areaName}
                    {res.tableLabel ? ` · ${res.tableLabel}` : res.tableId ? ` · Mesa ${res.tableId}` : ''}
                  </span>
                </div>

                <p className="text-xs text-[#9b9b9b]">
                  {res.email} · {res.phone}
                </p>

                {res.specialRequests && (
                  <p className="text-xs text-[#dcdcdc] bg-[#131417] border border-[#6a6a6a]/40 px-3 py-2 inline-flex items-start gap-2 mt-1">
                    <MessageSquare className="size-3.5 text-[#d4af37] shrink-0 mt-0.5" />
                    <span>{res.specialRequests}</span>
                  </p>
                )}
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <label className="text-[11px] uppercase tracking-widest text-[#9b9b9b]">
                  Estado
                </label>
                <select
                  value={res.status}
                  disabled={updatingId === res.id}
                  onChange={(e) => handleStatusSelect(res.id, e.target.value as ReservationStatus)}
                  className="bg-[#131417] border border-[#6a6a6a] focus:border-white focus:outline-none px-3 py-2 text-xs uppercase tracking-wider text-white cursor-pointer"
                >
                  <option value="confirmada">Confirmada</option>
                  <option value="en_curso">En curso</option>
                  <option value="completada">Completada</option>
                  <option value="cancelada">Cancelada</option>
                </select>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
