import React, { useState, useMemo } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts';
import { 
  ShieldCheck, UserCheck, CreditCard, Wrench, Download, Filter, 
  Search, CheckCircle2, Clock, AlertTriangle, XCircle, FileSpreadsheet, 
  Database, Server, Lock, ExternalLink, RefreshCw, Plus, Edit3, Save, X, Eye
} from 'lucide-react';

// --- DATOS DE MUESTRA EXTRAÍDOS DEL EXCEL DIBUJADO (Coatzacoalcos / Veracruz) ---
const INITIAL_STORES = [
  {
    id: 1,
    region: 'VERACRUZ',
    plaza: 'COATZACOALCOS',
    cr: 'CR001',
    tienda: 'Minatitlan Centro',
    energia: '220V',
    estatus: 'Verde',
    fechaInstalacion: '2026-03-10',
    upsInstalado: { desc: 'UPS 3KVA Online', serie: 'UPS2026-9901', placa: 'AF-10293', obs: 'Sin novedades' },
    regInstalado: { desc: 'Regulador 5KVA', serie: 'REG2026-3341', placa: 'AF-88412', obs: 'Instalado correctamente' },
    facturaStatus: 'Pagada',
    montoFactura: 18500,
    cuadrilla: 'Cuadrilla Alfa'
  },
  {
    id: 2,
    region: 'VERACRUZ',
    plaza: 'COATZACOALCOS',
    cr: 'CR002',
    tienda: 'Coatzacoalcos Malecón',
    energia: '110V',
    estatus: 'Naranja',
    fechaInstalacion: '2026-03-12',
    upsInstalado: { desc: 'UPS 2KVA Standard', serie: 'UPS2026-8812', placa: 'AF-10294', obs: 'Pendiente prueba de carga' },
    regInstalado: { desc: 'Regulador 3KVA', serie: 'REG2026-1122', placa: 'AF-88413', obs: 'Llegó rayado de acrílico' },
    facturaStatus: 'Emitida',
    montoFactura: 15200,
    cuadrilla: 'Cuadrilla Beta'
  },
  {
    id: 3,
    region: 'VERACRUZ',
    plaza: 'COATZACOALCOS',
    cr: 'CR003',
    tienda: 'Acayucan Principal',
    energia: '220V',
    estatus: 'Amarillo',
    fechaInstalacion: '2026-03-14',
    upsInstalado: { desc: 'UPS 3KVA Online', serie: 'UPS2026-4431', placa: '', obs: 'Falta Placa Activo Fijo' },
    regInstalado: { desc: 'Regulador 5KVA', serie: 'REG2026-9912', placa: 'AF-88414', obs: 'Operativo' },
    facturaStatus: 'Pendiente',
    montoFactura: 18500,
    cuadrilla: 'Cuadrilla Alfa'
  },
  {
    id: 4,
    region: 'VERACRUZ',
    plaza: 'POZA RICA',
    cr: 'CR004',
    tienda: 'Poza Rica Central',
    energia: '220V',
    estatus: 'Rojo',
    fechaInstalacion: '',
    upsInstalado: { desc: '', serie: '', placa: '', obs: '' },
    regInstalado: { desc: '', serie: '', placa: '', obs: '' },
    facturaStatus: 'Pendiente',
    montoFactura: 0,
    cuadrilla: 'Cuadrilla Gamma'
  },
  {
    id: 5,
    region: 'VERACRUZ',
    plaza: 'POZA RICA',
    cr: 'CR005',
    tienda: 'Tuxpan Puerto',
    energia: '110V',
    estatus: 'Verde',
    fechaInstalacion: '2026-03-08',
    upsInstalado: { desc: 'UPS 3KVA Online', serie: 'UPS2026-1100', placa: 'AF-55112', obs: 'Operativo total' },
    regInstalado: { desc: 'Regulador 3KVA', serie: 'REG2026-5544', placa: 'AF-55113', obs: 'Ok' },
    facturaStatus: 'Pagada',
    montoFactura: 16800,
    cuadrilla: 'Cuadrilla Gamma'
  },
  {
    id: 6,
    region: 'VERACRUZ',
    plaza: 'XALAPA',
    cr: 'CR006',
    tienda: 'Xalapa Enríquez',
    energia: '220V',
    estatus: 'Naranja',
    fechaInstalacion: '2026-03-15',
    upsInstalado: { desc: 'UPS 5KVA Industrial', serie: 'UPS2026-7788', placa: 'AF-33211', obs: 'Instalado hoy' },
    regInstalado: { desc: 'Regulador 5KVA', serie: '', placa: '', obs: 'Falta serie regulador' },
    facturaStatus: 'Emitida',
    montoFactura: 21000,
    cuadrilla: 'Cuadrilla Delta'
  }
];

// ROLES Y CONFIGURACIÓN DE PERMISOS
const ROLES = {
  SUPERVISOR: { name: 'Supervisor', color: 'bg-purple-600', icon: ShieldCheck, desc: 'Acceso total, KPIs globales y administración' },
  COORDINADOR: { name: 'Coordinador', color: 'bg-cyan-600', icon: UserCheck, desc: 'Notas de proyecto, asignación y seguimiento' },
  FINANZAS: { name: 'Finanzas', color: 'bg-emerald-600', icon: CreditCard, desc: 'Gestión de facturación y pagos' },
  OPERADOR: { name: 'Operador', color: 'bg-amber-600', icon: Wrench, desc: 'Captura rápida en campo de series y fechas' },
};

const STATUS_COLORS = {
  Verde: { bg: 'bg-emerald-500/20', text: 'text-emerald-400', border: 'border-emerald-500/40', badge: 'bg-emerald-500', hex: '#10B981' },
  Naranja: { bg: 'bg-amber-500/20', text: 'text-amber-400', border: 'border-amber-500/40', badge: 'bg-amber-500', hex: '#F59E0B' },
  Amarillo: { bg: 'bg-yellow-500/20', text: 'text-yellow-400', border: 'border-yellow-500/40', badge: 'bg-yellow-500', hex: '#EAB308' },
  Rojo: { bg: 'bg-rose-500/20', text: 'text-rose-400', border: 'border-rose-500/40', badge: 'bg-rose-500', hex: '#EF4444' }
};

export default function App() {
  const [currentRole, setCurrentRole] = useState('SUPERVISOR');
  const [stores, setStores] = useState(INITIAL_STORES);
  const [searchTerm, setSearchTerm] = useState('');
  const [plazaFilter, setPlazaFilter] = useState('TODAS');
  const [statusFilter, setStatusFilter] = useState('TODOS');
  const [editingStore, setEditingStore] = useState(null);
  const [showAIModal, setShowAIModal] = useState(false);

  // --- CÁLCULO DE KPIS ---
  const kpis = useMemo(() => {
    const total = stores.length;
    const verdes = stores.filter(s => s.estatus === 'Verde').length;
    const naranjas = stores.filter(s => s.estatus === 'Naranja').length;
    const amarillos = stores.filter(s => s.estatus === 'Amarillo').length;
    const rojos = stores.filter(s => s.estatus === 'Rojo').length;

    const facturadas = stores.filter(s => s.facturaStatus === 'Pagada' || s.facturaStatus === 'Emitida').length;
    const pagadas = stores.filter(s => s.facturaStatus === 'Pagada').length;
    const montoTotal = stores.reduce((acc, curr) => acc + (curr.facturaStatus === 'Pagada' ? curr.montoFactura : 0), 0);

    const avancePct = total > 0 ? Math.round((verdes / total) * 100) : 0;
    const facturacionPct = total > 0 ? Math.round((facturadas / total) * 100) : 0;

    return { total, verdes, naranjas, amarillos, rojos, avancePct, facturadas, pagadas, montoTotal, facturacionPct };
  }, [stores]);

  // --- DATOS PARA GRÁFICOS ---
  const plazaChartData = useMemo(() => {
    const plazas = [...new Set(stores.map(s => s.plaza))];
    return plazas.map(p => {
      const pStores = stores.filter(s => s.plaza === p);
      const terminadas = pStores.filter(s => s.estatus === 'Verde').length;
      const pendientes = pStores.length - terminadas;
      return { plaza: p, Terminadas: terminadas, Pendientes: pendientes };
    });
  }, [stores]);

  const pieData = [
    { name: 'Terminadas (Verde)', value: kpis.verdes, color: STATUS_COLORS.Verde.hex },
    { name: 'En Proceso (Naranja)', value: kpis.naranjas, color: STATUS_COLORS.Naranja.hex },
    { name: 'Incidencia (Amarillo)', value: kpis.amarillos, color: STATUS_COLORS.Amarillo.hex },
    { name: 'No Empezada (Rojo)', value: kpis.rojos, color: STATUS_COLORS.Rojo.hex }
  ];

  // --- FILTRADO DE TABLA ---
  const filteredStores = stores.filter(s => {
    const matchSearch = s.tienda.toLowerCase().includes(searchTerm.toLowerCase()) || 
                        s.cr.toLowerCase().includes(searchTerm.toLowerCase()) ||
                        s.upsInstalado.serie.toLowerCase().includes(searchTerm.toLowerCase());
    const matchPlaza = plazaFilter === 'TODAS' || s.plaza === plazaFilter;
    const matchStatus = statusFilter === 'TODOS' || s.estatus === statusFilter;
    return matchSearch && matchPlaza && matchStatus;
  });

  // --- MENEJO DE EDICIÓN ---
  const handleSaveStore = (updated) => {
    setStores(stores.map(s => s.id === updated.id ? updated : s));
    setEditingStore(null);
  };

  const exportCSV = (type) => {
    let headers = [];
    let rows = [];

    if (type === 'cliente') {
      headers = ['Región', 'Plaza', 'CR', 'Tienda', 'Estatus', 'Fecha Inst.', 'UPS Serie', 'Regulador Serie'];
      rows = stores.map(s => [s.region, s.plaza, s.cr, s.tienda, s.estatus, s.fechaInstalacion, s.upsInstalado.serie, s.regInstalado.serie]);
    } else {
      headers = ['Región', 'Plaza', 'CR', 'Tienda', 'Estatus', 'Cuadrilla', 'Facturación', 'Monto', 'Fecha Inst.', 'UPS Serie', 'UPS Placa', 'Reg Serie', 'Reg Placa'];
      rows = stores.map(s => [s.region, s.plaza, s.cr, s.tienda, s.estatus, s.cuadrilla, s.facturaStatus, s.montoFactura, s.fechaInstalacion, s.upsInstalado.serie, s.upsInstalado.placa, s.regInstalado.serie, s.regInstalado.placa]);
    }

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Reporte_${type.toUpperCase()}_Dielsa_2026.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const RoleIcon = ROLES[currentRole].icon;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans p-3 md:p-6 space-y-6">
      
      {/* HEADER & TOP BAR */}
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center bg-slate-900/80 backdrop-blur-md border border-slate-800 p-4 rounded-xl shadow-2xl gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-cyan-400 animate-pulse"></div>
            <h1 className="text-xl md:text-2xl font-bold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500">
              Dielsa - Rentec 2026
            </h1>
            <span className="text-xs bg-slate-800 text-slate-400 px-2 py-0.5 rounded border border-slate-700">Multi-Plaza</span>
          </div>
          <p className="text-xs text-slate-400 mt-1">Gestión & Control de Instalaciones Energéticas</p>
        </div>

        {/* SWITCHER DE ROLES SIMULADO */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 w-full md:w-auto">
          <div className="text-xs text-slate-400 hidden lg:block">Simular Permiso:</div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 w-full md:w-auto bg-slate-950 p-1.5 rounded-lg border border-slate-800">
            {Object.keys(ROLES).map((roleKey) => {
              const r = ROLES[roleKey];
              const Icon = r.icon;
              const active = currentRole === roleKey;
              return (
                <button
                  key={roleKey}
                  onClick={() => setCurrentRole(roleKey)}
                  className={`flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-md font-medium transition-all ${
                    active ? `${r.color} text-white shadow-lg` : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{r.name}</span>
                </button>
              );
            })}
          </div>

          <button 
            onClick={() => setShowAIModal(true)}
            className="flex items-center justify-center gap-1.5 bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 hover:bg-cyan-500/20 px-3 py-1.5 rounded-lg text-xs font-semibold transition"
          >
            <Server className="w-3.5 h-3.5" />
            <span>AI Studio / Supabase</span>
          </button>
        </div>
      </header>

      {/* ROL ACTIVO BANNER DESCRIPTIVO */}
      <div className="flex items-center gap-3 bg-slate-900/50 border border-slate-800/80 px-4 py-2.5 rounded-lg text-xs">
        <RoleIcon className={`w-4 h-4 text-cyan-400`} />
        <span><strong className="text-cyan-400">Rol Activo: {ROLES[currentRole].name}</strong> — {ROLES[currentRole].desc}</span>
      </div>

      {/* TARJETAS DE KPIS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* KPI 1: Avance Global */}
        <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-xl shadow-lg space-y-2">
          <div className="flex justify-between items-center text-slate-400 text-xs font-medium">
            <span>AVANCE GLOBAL</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="flex items-baseline justify-between">
            <div className="text-2xl font-extrabold text-white">{kpis.avancePct}%</div>
            <div className="text-xs text-slate-400">{kpis.verdes} de {kpis.total} Tiendas</div>
          </div>
          <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
            <div className="bg-emerald-500 h-full transition-all duration-500" style={{ width: `${kpis.avancePct}%` }}></div>
          </div>
        </div>

        {/* KPI 2: Facturación */}
        <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-xl shadow-lg space-y-2">
          <div className="flex justify-between items-center text-slate-400 text-xs font-medium">
            <span>FACTURACIÓN GLOBAL</span>
            <CreditCard className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="flex items-baseline justify-between">
            <div className="text-2xl font-extrabold text-white">${kpis.montoTotal.toLocaleString()}</div>
            <div className="text-xs text-slate-400">{kpis.pagadas} Pagadas</div>
          </div>
          <div className="text-[11px] text-cyan-400 flex justify-between">
            <span>{kpis.facturadas} Emitidas / Pagadas</span>
            <span>{kpis.facturacionPct}% Total</span>
          </div>
        </div>

        {/* KPI 3: Semáforo Resumen */}
        <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-xl shadow-lg space-y-2">
          <div className="flex justify-between items-center text-slate-400 text-xs font-medium">
            <span>ESTADOS DE TIENDA</span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <div className="grid grid-cols-4 gap-1 text-center pt-1">
            <div className="bg-emerald-500/10 border border-emerald-500/30 rounded p-1">
              <div className="text-emerald-400 font-bold text-sm">{kpis.verdes}</div>
              <div className="text-[9px] text-slate-400">Verde</div>
            </div>
            <div className="bg-amber-500/10 border border-amber-500/30 rounded p-1">
              <div className="text-amber-400 font-bold text-sm">{kpis.naranjas}</div>
              <div className="text-[9px] text-slate-400">Naranja</div>
            </div>
            <div className="bg-yellow-500/10 border border-yellow-500/30 rounded p-1">
              <div className="text-yellow-400 font-bold text-sm">{kpis.amarillos}</div>
              <div className="text-[9px] text-slate-400">Amarillo</div>
            </div>
            <div className="bg-rose-500/10 border border-rose-500/30 rounded p-1">
              <div className="text-rose-400 font-bold text-sm">{kpis.rojos}</div>
              <div className="text-[9px] text-slate-400">Rojo</div>
            </div>
          </div>
        </div>

        {/* KPI 4: Acciones / Exportación */}
        <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-xl shadow-lg flex flex-col justify-between">
          <div className="text-slate-400 text-xs font-medium">REPORTES EXPRESS</div>
          <div className="grid grid-cols-2 gap-2 mt-2">
            <button 
              onClick={() => exportCSV('cliente')}
              className="flex items-center justify-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs py-2 px-2 rounded-lg transition"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
              <span>Rep. Cliente</span>
            </button>
            <button 
              onClick={() => exportCSV('interno')}
              className="flex items-center justify-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs py-2 px-2 rounded-lg transition"
            >
              <Download className="w-3.5 h-3.5 text-cyan-400" />
              <span>Rep. Interno</span>
            </button>
          </div>
        </div>

      </div>

      {/* SECCIÓN GRÁFICOS */}
      {(currentRole === 'SUPERVISOR' || currentRole === 'COORDINADOR') && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Gráfico 1: Barras por Plaza */}
          <div className="lg:col-span-2 bg-slate-900/80 border border-slate-800 p-4 rounded-xl shadow-lg">
            <h3 className="text-sm font-semibold text-slate-300 mb-4 flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-cyan-400"></div>
              Avance por Plaza (% Terminadas vs Pendientes)
            </h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={plazaChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="plaza" stroke="#94a3b8" fontSize={11} />
                  <YAxis stroke="#94a3b8" fontSize={11} />
                  <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', color: '#fff' }} />
                  <Bar dataKey="Terminadas" fill="#10B981" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Pendientes" fill="#F59E0B" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Gráfico 2: Pie Donut Estatus */}
          <div className="bg-slate-900/80 border border-slate-800 p-4 rounded-xl shadow-lg flex flex-col justify-between">
            <h3 className="text-sm font-semibold text-slate-300 mb-2 flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-purple-400"></div>
              Distribución por Semáforo
            </h3>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', color: '#fff' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="grid grid-cols-2 gap-1 text-[10px] text-slate-400 mt-2">
              {pieData.map((d, i) => (
                <div key={i} className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: d.color }}></div>
                  <span className="truncate">{d.name}: {d.value}</span>
                </div>
              ))}
            </div>
          </div>

        </div>
      )}

      {/* CONTROLES Y FILTROS DE TABLA */}
      <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-xl shadow-lg space-y-4">
        
        <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3">
          
          {/* Búsqueda */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              placeholder="Buscar por Tienda, CR o Serie de Equipo..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-4 py-2 text-xs text-slate-200 focus:outline-none focus:border-cyan-500 transition"
            />
          </div>

          {/* Filtros */}
          <div className="flex flex-wrap items-center gap-2">
            
            <div className="flex items-center gap-1.5 bg-slate-950 border border-slate-800 rounded-lg px-2 py-1">
              <Filter className="w-3.5 h-3.5 text-slate-500" />
              <select 
                value={plazaFilter} 
                onChange={(e) => setPlazaFilter(e.target.value)}
                className="bg-transparent text-xs text-slate-300 focus:outline-none cursor-pointer"
              >
                <option value="TODAS">Todas las Plazas</option>
                <option value="COATZACOALCOS">Coatzacoalcos</option>
                <option value="POZA RICA">Poza Rica</option>
                <option value="XALAPA">Xalapa</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5 bg-slate-950 border border-slate-800 rounded-lg px-2 py-1">
              <select 
                value={statusFilter} 
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-transparent text-xs text-slate-300 focus:outline-none cursor-pointer"
              >
                <option value="TODOS">Todos los Estados</option>
                <option value="Verde">🟢 Verde (Terminado)</option>
                <option value="Naranja">🟠 Naranja (En proceso)</option>
                <option value="Amarillo">🟡 Amarillo (Incidencia)</option>
                <option value="Rojo">🔴 Rojo (No empezado)</option>
              </select>
            </div>

          </div>

        </div>

        {/* TABLA DE DATOS */}
        <div className="overflow-x-auto rounded-lg border border-slate-800">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-950/80 text-slate-400 text-[11px] uppercase tracking-wider border-b border-slate-800">
                <th className="p-3">Estatus</th>
                <th className="p-3">Ubicación / CR</th>
                <th className="p-3">Tienda</th>
                <th className="p-3">Fecha Inst.</th>
                <th className="p-3">UPS Instalado</th>
                <th className="p-3">Regulador</th>
                {(currentRole === 'SUPERVISOR' || currentRole === 'FINANZAS') && <th className="p-3">Facturación</th>}
                <th className="p-3 text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-xs">
              {filteredStores.length === 0 ? (
                <tr>
                  <td colSpan="8" className="p-6 text-center text-slate-500">
                    No se encontraron tiendas con los criterios seleccionados.
                  </td>
                </tr>
              ) : (
                filteredStores.map((s) => {
                  const statusStyle = STATUS_COLORS[s.estatus];
                  return (
                    <tr key={s.id} className="hover:bg-slate-800/40 transition">
                      
                      {/* Estatus Semáforo */}
                      <td className="p-3">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold border ${statusStyle.bg} ${statusStyle.text} ${statusStyle.border}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${statusStyle.badge}`}></span>
                          {s.estatus}
                        </span>
                      </td>

                      {/* Ubicación */}
                      <td className="p-3">
                        <div className="font-semibold text-slate-200">{s.plaza}</div>
                        <div className="text-[10px] text-slate-500">{s.region} | <span className="text-cyan-400 font-mono">{s.cr}</span></div>
                      </td>

                      {/* Tienda */}
                      <td className="p-3">
                        <div className="font-medium text-slate-200">{s.tienda}</div>
                        <div className="text-[10px] text-slate-400">Energía: {s.energia}</div>
                      </td>

                      {/* Fecha Instalación */}
                      <td className="p-3 text-slate-300">
                        {s.fechaInstalacion ? (
                          <span>{s.fechaInstalacion}</span>
                        ) : (
                          <span className="text-slate-600 italic">Sin fecha</span>
                        )}
                      </td>

                      {/* UPS Instalado */}
                      <td className="p-3">
                        {s.upsInstalado.serie ? (
                          <div>
                            <div className="font-mono text-cyan-300 text-[11px]">{s.upsInstalado.serie}</div>
                            <div className="text-[10px] text-slate-400">{s.upsInstalado.desc}</div>
                          </div>
                        ) : (
                          <span className="text-slate-600 italic">No registrado</span>
                        )}
                      </td>

                      {/* Regulador */}
                      <td className="p-3">
                        {s.regInstalado.serie ? (
                          <div>
                            <div className="font-mono text-cyan-300 text-[11px]">{s.regInstalado.serie}</div>
                            <div className="text-[10px] text-slate-400">{s.regInstalado.desc}</div>
                          </div>
                        ) : (
                          <span className="text-slate-600 italic">No registrado</span>
                        )}
                      </td>

                      {/* Facturación (Finanzas / Supervisor) */}
                      {(currentRole === 'SUPERVISOR' || currentRole === 'FINANZAS') && (
                        <td className="p-3">
                          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
                            s.facturaStatus === 'Pagada' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' :
                            s.facturaStatus === 'Emitida' ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30' :
                            'bg-slate-800 text-slate-400'
                          }`}>
                            {s.facturaStatus}
                          </span>
                          <div className="text-[10px] text-slate-400 mt-0.5">${s.montoFactura.toLocaleString()}</div>
                        </td>
                      )}

                      {/* Acciones */}
                      <td className="p-3 text-right">
                        <button
                          onClick={() => setEditingStore(s)}
                          className="bg-slate-800 hover:bg-slate-700 text-cyan-400 p-1.5 rounded-md transition"
                          title="Editar Registro"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                      </td>

                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

      </div>

      {/* MODAL DE EDICIÓN SEGÚN ROL */}
      {editingStore && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-xl rounded-xl p-5 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <div>
                <h3 className="font-bold text-slate-200 text-sm">Editar Tienda: {editingStore.tienda} ({editingStore.cr})</h3>
                <p className="text-xs text-slate-400">Modo de edición para el Rol: <span className="text-cyan-400">{ROLES[currentRole].name}</span></p>
              </div>
              <button onClick={() => setEditingStore(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              
              {/* OPERADOR / SUPERVISOR: CAPTURA DE CAMPOS Y FECHAS */}
              {(currentRole === 'OPERADOR' || currentRole === 'SUPERVISOR' || currentRole === 'COORDINADOR') && (
                <div className="space-y-3 bg-slate-950 p-3 rounded-lg border border-slate-800">
                  <h4 className="font-semibold text-cyan-400">Captura Técnia / Instalación</h4>
                  
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-slate-400 block mb-1">Estatus Semáforo</label>
                      <select
                        value={editingStore.estatus}
                        onChange={(e) => setEditingStore({ ...editingStore, estatus: e.target.value })}
                        className="w-full bg-slate-900 border border-slate-700 rounded p-1.5 text-slate-200"
                      >
                        <option value="Verde">Verde (Terminado)</option>
                        <option value="Naranja">Naranja (En proceso)</option>
                        <option value="Amarillo">Amarillo (Incidencia)</option>
                        <option value="Rojo">Rojo (No empezado)</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-slate-400 block mb-1">Fecha Instalación</label>
                      <input
                        type="date"
                        value={editingStore.fechaInstalacion}
                        onChange={(e) => setEditingStore({ ...editingStore, fechaInstalacion: e.target.value })}
                        className="w-full bg-slate-900 border border-slate-700 rounded p-1.5 text-slate-200"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-slate-400 block mb-1">Serie UPS</label>
                      <input
                        type="text"
                        value={editingStore.upsInstalado.serie}
                        onChange={(e) => setEditingStore({
                          ...editingStore,
                          upsInstalado: { ...editingStore.upsInstalado, serie: e.target.value }
                        })}
                        className="w-full bg-slate-900 border border-slate-700 rounded p-1.5 text-slate-200 font-mono"
                      />
                    </div>

                    <div>
                      <label className="text-slate-400 block mb-1">Placa Activo Fijo UPS</label>
                      <input
                        type="text"
                        value={editingStore.upsInstalado.placa}
                        onChange={(e) => setEditingStore({
                          ...editingStore,
                          upsInstalado: { ...editingStore.upsInstalado, placa: e.target.value }
                        })}
                        className="w-full bg-slate-900 border border-slate-700 rounded p-1.5 text-slate-200"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-slate-400 block mb-1">Serie Regulador</label>
                      <input
                        type="text"
                        value={editingStore.regInstalado.serie}
                        onChange={(e) => setEditingStore({
                          ...editingStore,
                          regInstalado: { ...editingStore.regInstalado, serie: e.target.value }
                        })}
                        className="w-full bg-slate-900 border border-slate-700 rounded p-1.5 text-slate-200 font-mono"
                      />
                    </div>

                    <div>
                      <label className="text-slate-400 block mb-1">Placa Regulador</label>
                      <input
                        type="text"
                        value={editingStore.regInstalado.placa}
                        onChange={(e) => setEditingStore({
                          ...editingStore,
                          regInstalado: { ...editingStore.regInstalado, placa: e.target.value }
                        })}
                        className="w-full bg-slate-900 border border-slate-700 rounded p-1.5 text-slate-200"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-slate-400 block mb-1">Observaciones Téchnicas</label>
                    <textarea
                      rows="2"
                      value={editingStore.upsInstalado.obs}
                      onChange={(e) => setEditingStore({
                        ...editingStore,
                        upsInstalado: { ...editingStore.upsInstalado, obs: e.target.value }
                      })}
                      className="w-full bg-slate-900 border border-slate-700 rounded p-1.5 text-slate-200"
                    />
                  </div>

                </div>
              )}

              {/* FINANZAS / SUPERVISOR: FACTURACIÓN */}
              {(currentRole === 'FINANZAS' || currentRole === 'SUPERVISOR') && (
                <div className="space-y-3 bg-slate-950 p-3 rounded-lg border border-slate-800">
                  <h4 className="font-semibold text-emerald-400">Módulo de Facturación (Finanzas)</h4>
                  
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-slate-400 block mb-1">Estado de Facturación</label>
                      <select
                        value={editingStore.facturaStatus}
                        onChange={(e) => setEditingStore({ ...editingStore, facturaStatus: e.target.value })}
                        className="w-full bg-slate-900 border border-slate-700 rounded p-1.5 text-slate-200"
                      >
                        <option value="Pendiente">Pendiente</option>
                        <option value="Emitida">Emitida</option>
                        <option value="Pagada">Pagada</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-slate-400 block mb-1">Monto ($ MXN)</label>
                      <input
                        type="number"
                        value={editingStore.montoFactura}
                        onChange={(e) => setEditingStore({ ...editingStore, montoFactura: Number(e.target.value) })}
                        className="w-full bg-slate-900 border border-slate-700 rounded p-1.5 text-slate-200"
                      />
                    </div>
                  </div>
                </div>
              )}

            </div>

            <div className="flex justify-end gap-2 border-t border-slate-800 pt-3">
              <button
                onClick={() => setEditingStore(null)}
                className="bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded-lg text-xs"
              >
                Cancelar
              </button>
              <button
                onClick={() => handleSaveStore(editingStore)}
                className="bg-cyan-600 hover:bg-cyan-500 text-white px-4 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Guardar Cambios</span>
              </button>
            </div>

          </div>
        </div>
      )}

      {/* MODAL / PANEL DE INSTRUCCIONES GOOGLE AI STUDIO + SUPABASE */}
      {showAIModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-2xl rounded-xl p-6 shadow-2xl space-y-4 max-h-[85vh] overflow-y-auto">
            
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Server className="w-5 h-5 text-cyan-400" />
                <h3 className="font-bold text-slate-100 text-sm">Integración en Google AI Studio & Supabase</h3>
              </div>
              <button onClick={() => setShowAIModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs text-slate-300">
              
              <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-2">
                <h4 className="font-semibold text-cyan-400 flex items-center gap-1.5">
                  <Database className="w-4 h-4" /> 1. Paso 1: Schema de Supabase (SQL)
                </h4>
                <p className="text-slate-400">Ejecuta el siguiente bloque SQL en el SQL Editor de tu proyecto en Supabase para habilitar las tablas con RLS y Auth:</p>
                <pre className="bg-slate-900 p-2.5 rounded text-[10px] font-mono text-slate-300 overflow-x-auto border border-slate-800">
{`CREATE TABLE tiendas (
  id BIGSERIAL PRIMARY KEY,
  region TEXT, plaza TEXT, cr TEXT UNIQUE, tienda TEXT,
  energia TEXT, estatus TEXT DEFAULT 'Rojo',
  fecha_instalacion DATE,
  ups_desc TEXT, ups_serie TEXT, ups_placa TEXT, ups_obs TEXT,
  reg_desc TEXT, reg_serie TEXT, reg_placa TEXT, reg_obs TEXT,
  factura_status TEXT DEFAULT 'Pendiente', monto_factura NUMERIC DEFAULT 0,
  cuadrilla TEXT, created_at TIMESTAMPTZ DEFAULT NOW()
);`}
                </pre>
              </div>

              <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-2">
                <h4 className="font-semibold text-cyan-400 flex items-center gap-1.5">
                  <ExternalLink className="w-4 h-4" /> 2. Paso 2: Prompt para Google AI Studio / Gemini API
                </h4>
                <p className="text-slate-400">Copia y pega este prompt exacto en Google AI Studio si deseas regenerar las funciones de backend o sincronización de hojas:</p>
                <div className="bg-slate-900 p-2.5 rounded text-[11px] text-cyan-200 border border-slate-800 select-all font-mono">
                  "Genera una API Serverless en Next.js App Router para conectar la tabla 'tiendas' de Supabase con un cliente React. Debe validar los JWT de Supabase Auth para verificar los roles (Supervisor, Coordinador, Finanzas, Operador) y aplicar los filtros del Excel Rene google form.xlsx."
                </div>
              </div>

            </div>

            <div className="flex justify-end border-t border-slate-800 pt-3">
              <button
                onClick={() => setShowAIModal(false)}
                className="bg-cyan-600 hover:bg-cyan-500 text-white px-4 py-1.5 rounded-lg text-xs font-semibold"
              >
                Entendido
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}