import { useState, useEffect, useCallback } from 'react';
import {
  CalendarCheck,
  Clock,
  LayoutGrid,
  LogOut,
  Map as MapIcon,
  MapPin,
  ShieldCheck,
  UserCheck,
  RefreshCw,
} from 'lucide-react';
import LoginScreen from './components/LoginScreen';
import ReservationsPanel from './components/ReservationsPanel';
import TablesFloorView from './components/TablesFloorView';
import EnvironmentsManager from './components/EnvironmentsManager';
import SchedulesManager from './components/SchedulesManager';
import TablesManager from './components/TablesManager';
import type {
  DiningTable,
  EnvironmentArea,
  ReservationItem,
  ReservationStatus,
  ScheduleBlock,
  SessionUser,
} from '../lib/types';

type AdminTab = 'reservas' | 'plano' | 'ambientes' | 'horarios' | 'mesas';

export default function App() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [activeTab, setActiveTab] = useState<AdminTab>('reservas');
  const [loadingData, setLoadingData] = useState(false);

  const [reservations, setReservations] = useState<ReservationItem[]>([]);
  const [environments, setEnvironments] = useState<EnvironmentArea[]>([]);
  const [schedules, setSchedules] = useState<ScheduleBlock[]>([]);
  const [tables, setTables] = useState<DiningTable[]>([]);

  const loadData = useCallback(async (currentUser: SessionUser) => {
    setLoadingData(true);
    try {
      if (currentUser.role === 'admin') {
        const [envData, schData, tblData] = await Promise.all([
          fetch('/api/environments').then((r) => (r.ok ? r.json() : null)),
          fetch('/api/schedules').then((r) => (r.ok ? r.json() : null)),
          fetch('/api/tables').then((r) => (r.ok ? r.json() : null)),
        ]);
        if (envData) setEnvironments(envData.environments || []);
        if (schData) setSchedules(schData.schedules || []);
        if (tblData) setTables(tblData.tables || []);
      } else {
        const [resData, tblData] = await Promise.all([
          fetch('/api/reservations').then((r) => (r.ok ? r.json() : null)),
          fetch('/api/tables').then((r) => (r.ok ? r.json() : null)),
        ]);
        if (resData) {
          setReservations(resData.reservations || []);
          setEnvironments(resData.environments || []);
        }
        if (tblData) setTables(tblData.tables || []);
      }
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.user) {
          setUser(data.user);
          setActiveTab(data.user.role === 'admin' ? 'ambientes' : 'reservas');
          loadData(data.user);
        }
      })
      .finally(() => setCheckingAuth(false));
  }, [loadData]);

  const handleLogin = (loggedUser: SessionUser) => {
    setUser(loggedUser);
    setActiveTab(loggedUser.role === 'admin' ? 'ambientes' : 'reservas');
    loadData(loggedUser);
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    setReservations([]);
    setEnvironments([]);
    setSchedules([]);
    setTables([]);
  };

  const handleStatusChange = async (id: string, status: ReservationStatus) => {
    const res = await fetch(`/api/reservations/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok && user) {
      await loadData(user);
    }
  };

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-[#131417] text-white flex items-center justify-center text-xs uppercase tracking-[0.2em] text-[#9b9b9b]">
        Cargando LUXE Admin...
      </div>
    );
  }

  if (!user) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  const isAdmin = user.role === 'admin';

  const tabs: Array<{
    id: AdminTab;
    label: string;
    icon: typeof CalendarCheck;
    role: 'admin' | 'receptionist';
  }> = [
    { id: 'reservas', label: 'Reservas', icon: CalendarCheck, role: 'receptionist' },
    { id: 'plano', label: 'Mapa de Mesas', icon: MapIcon, role: 'receptionist' },
    { id: 'ambientes', label: 'Ambientes', icon: MapPin, role: 'admin' },
    { id: 'horarios', label: 'Horarios', icon: Clock, role: 'admin' },
    { id: 'mesas', label: 'Mesas', icon: LayoutGrid, role: 'admin' },
  ];

  return (
    <div className="min-h-screen bg-[#131417] text-white flex flex-col">
      {/* Top Bar */}
      <header className="border-b border-[#6a6a6a]/70 bg-[#17191d] px-[5%] py-4">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div>
              <span className="font-display text-2xl tracking-[0.18em] text-white">LUXE</span>
              <span className="ml-2 text-[10px] uppercase tracking-[0.22em] text-[#d4af37] border border-[#d4af37]/40 px-2 py-0.5">
                Admin
              </span>
            </div>
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs px-3 py-1 border border-[#6a6a6a] text-[#dcdcdc]">
              {isAdmin ? (
                <ShieldCheck className="size-3.5 text-[#d4af37]" />
              ) : (
                <UserCheck className="size-3.5 text-[#d4af37]" />
              )}
              {isAdmin ? 'Perfil Administrador' : 'Perfil Recepcionista'}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs text-[#9b9b9b] hidden md:inline">{user.name}</span>
            <button
              type="button"
              onClick={() => loadData(user)}
              disabled={loadingData}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#6a6a6a] hover:border-white text-xs uppercase tracking-wider text-white transition-colors cursor-pointer"
            >
              <RefreshCw className={`size-3.5 ${loadingData ? 'animate-spin' : ''}`} />
              Actualizar
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#6a6a6a] hover:border-white text-xs uppercase tracking-wider text-[#dcdcdc] hover:text-white transition-colors cursor-pointer"
            >
              <LogOut className="size-3.5" />
              Salir
            </button>
          </div>
        </div>
      </header>

      {/* Navigation Tabs */}
      <nav className="border-b border-[#6a6a6a]/50 bg-[#131417] px-[5%]">
        <div className="max-w-7xl mx-auto flex flex-wrap gap-2 py-3">
          {tabs
            .filter((t) => (isAdmin ? t.role === 'admin' : t.role === 'receptionist'))
            .map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2 border text-xs uppercase tracking-widest transition-colors cursor-pointer ${
                    active
                      ? 'bg-white text-[#131417] border-white font-semibold'
                      : 'border-[#6a6a6a]/70 text-[#dcdcdc] hover:border-white'
                  }`}
                >
                  <Icon className="size-4" />
                  {tab.label}
                </button>
              );
            })}
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 px-[5%] py-8">
        <div className="max-w-7xl mx-auto">
          {activeTab === 'reservas' && !isAdmin && (
            <ReservationsPanel
              reservations={reservations}
              environments={environments}
              onStatusChange={handleStatusChange}
            />
          )}
          {activeTab === 'plano' && !isAdmin && (
            <TablesFloorView environments={environments} tables={tables} />
          )}
          {activeTab === 'ambientes' && isAdmin && (
            <EnvironmentsManager
              environments={environments}
              tables={tables}
              onRefresh={() => loadData(user)}
            />
          )}
          {activeTab === 'horarios' && isAdmin && (
            <SchedulesManager schedules={schedules} onRefresh={() => loadData(user)} />
          )}
          {activeTab === 'mesas' && isAdmin && (
            <TablesManager
              environments={environments}
              tables={tables}
              onRefresh={() => loadData(user)}
              onTablePositionChange={(tableId, x, y) =>
                setTables((prev) =>
                  prev.map((t) => (t.id === tableId ? { ...t, x, y } : t))
                )
              }
            />
          )}
        </div>
      </main>
    </div>
  );
}
