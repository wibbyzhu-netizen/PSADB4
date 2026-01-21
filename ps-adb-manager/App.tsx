
import React, { useState, useEffect, useMemo } from 'react';
import { ConsoleUnit, RentalStatus, RentalLog, AppSettings, BillingType } from './types.ts';
import ConsoleCard from './components/ConsoleCard.tsx';
import RevenueChart from './components/RevenueChart.tsx';
import AIArchitect from './components/AIArchitect.tsx';
import { getBusinessInsights } from './services/geminiService.ts';
import { 
  LayoutDashboard, 
  History, 
  Settings, 
  TrendingUp, 
  DollarSign, 
  Tv, 
  Sparkles,
  Plus,
  BrainCircuit,
  X,
  Monitor,
  Globe,
  Banknote,
  Hash
} from 'lucide-react';

const INITIAL_CONSOLES: ConsoleUnit[] = [
  { id: '1', name: 'Console 01 - PS5', tvIp: '192.168.1.101', tvPort: 5555, adbStatus: 'DISCONNECTED', status: RentalStatus.IDLE, currentPrice: 0, billingType: BillingType.POSTPAID, alarmFrequency: 440, hourlyRate: 10000 },
  { id: '2', name: 'Console 02 - PS5', tvIp: '192.168.1.102', tvPort: 5555, adbStatus: 'DISCONNECTED', status: RentalStatus.IDLE, currentPrice: 0, billingType: BillingType.POSTPAID, alarmFrequency: 440, hourlyRate: 10000 },
  { id: '3', name: 'Console 03 - PS4 Pro', tvIp: '192.168.1.103', tvPort: 5555, adbStatus: 'DISCONNECTED', status: RentalStatus.IDLE, currentPrice: 0, billingType: BillingType.POSTPAID, alarmFrequency: 660, hourlyRate: 8000 },
  { id: '4', name: 'Console 04 - PS4 Pro', tvIp: '192.168.1.104', tvPort: 5555, adbStatus: 'DISCONNECTED', status: RentalStatus.IDLE, currentPrice: 0, billingType: BillingType.POSTPAID, alarmFrequency: 660, hourlyRate: 8000 },
  { id: '5', name: 'Console 05 - PS5 Slim', tvIp: '192.168.1.105', tvPort: 5555, adbStatus: 'DISCONNECTED', status: RentalStatus.IDLE, currentPrice: 0, billingType: BillingType.POSTPAID, alarmFrequency: 880, hourlyRate: 12000 },
  { id: '6', name: 'Console 06 - PS5 Slim', tvIp: '192.168.1.106', tvPort: 5555, adbStatus: 'DISCONNECTED', status: RentalStatus.IDLE, currentPrice: 0, billingType: BillingType.POSTPAID, alarmFrequency: 880, hourlyRate: 12000 },
];

const App: React.FC = () => {
  const [consoles, setConsoles] = useState<ConsoleUnit[]>(INITIAL_CONSOLES);
  const [logs, setLogs] = useState<RentalLog[]>([]);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'history' | 'settings'>('dashboard');
  const [settings, setSettings] = useState<AppSettings>({ hourlyRate: 10000, currency: 'Rp', shopName: 'PS Arena Gaming' });
  const [aiInsight, setAiInsight] = useState<string>('Menganalisis performa bisnis...');
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [isArchitectOpen, setIsArchitectOpen] = useState(false);
  
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newUnit, setNewUnit] = useState({
    name: '',
    tvIp: '192.168.1.',
    tvPort: 5555,
    hourlyRate: settings.hourlyRate
  });

  const totalRevenue = useMemo(() => logs.reduce((acc, log) => acc + log.totalCost, 0), [logs]);
  const activeUnitsCount = useMemo(() => consoles.filter(c => c.status === RentalStatus.RUNNING).length, [consoles]);

  const activeRatioLabel = useMemo(() => `${activeUnitsCount} / ${consoles.length}`, [activeUnitsCount, consoles.length]);
  const hourlyRateLabel = useMemo(() => `${settings.hourlyRate.toLocaleString()} / jam`, [settings.hourlyRate]);

  const aiInsightLabel = useMemo(() => {
    if (isAiLoading) return 'Menganalisis...';
    if (aiInsight.length > 70) return aiInsight.substring(0, 70) + '...';
    return aiInsight;
  }, [isAiLoading, aiInsight]);

  const handleUpdateUnit = (updatedUnit: ConsoleUnit) => {
    const prevUnit = consoles.find(c => c.id === updatedUnit.id);
    if (prevUnit?.status === RentalStatus.RUNNING && updatedUnit.status === RentalStatus.IDLE) {
      const now = Date.now();
      const startTime = prevUnit.startTime || now;
      const durationInMins = (now - startTime) / (1000 * 60);
      const cost = (durationInMins / 60) * (prevUnit.hourlyRate || settings.hourlyRate);

      const newLog: RentalLog = {
        id: Math.random().toString(36).substr(2, 9),
        consoleName: prevUnit.name,
        startTime,
        endTime: now,
        duration: Math.round(durationInMins),
        totalCost: Math.round(cost)
      };
      setLogs(prev => [...prev, newLog]);
    }
    setConsoles(prev => prev.map(u => u.id === updatedUnit.id ? updatedUnit : u));
  };

  const handleDeleteUnit = (id: string) => {
    setConsoles(prev => prev.filter(u => u.id !== id));
  };

  const handleAddUnit = () => {
    if (!newUnit.name || !newUnit.tvIp) return;
    const unit: ConsoleUnit = {
      id: Math.random().toString(36).substr(2, 9),
      name: newUnit.name,
      tvIp: newUnit.tvIp,
      tvPort: newUnit.tvPort,
      hourlyRate: newUnit.hourlyRate,
      adbStatus: 'DISCONNECTED',
      status: RentalStatus.IDLE,
      billingType: BillingType.POSTPAID,
      currentPrice: 0,
      alarmFrequency: 440
    };
    setConsoles(prev => [...prev, unit]);
    setIsAddModalOpen(false);
    setNewUnit({ name: '', tvIp: '192.168.1.', tvPort: 5555, hourlyRate: settings.hourlyRate });
  };

  useEffect(() => {
    const fetchAiInsights = async () => {
      if (logs.length === 0) {
        setAiInsight("Mulai sesi rental untuk melihat analisis AI.");
        return;
      }
      setIsAiLoading(true);
      try {
        const insight = await getBusinessInsights(logs);
        setAiInsight(insight || "Gagal memproses data.");
      } catch (e) {
        setAiInsight("Layanan AI offline.");
      } finally {
        setIsAiLoading(false);
      }
    };
    fetchAiInsights();
  }, [logs]);

  return (
    <div className="flex h-screen bg-[#0f172a] text-slate-100 overflow-hidden relative font-sans">
      <AIArchitect isOpen={isArchitectOpen} onClose={() => setIsArchitectOpen(false)} />

      {isAddModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-md rounded-3xl shadow-2xl overflow-hidden">
            <div className="p-6 border-b border-slate-800 flex justify-between items-center bg-gradient-to-r from-blue-900/20 to-transparent">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-600 rounded-xl shadow-lg">
                  <Plus className="text-white" size={20} />
                </div>
                <h3 className="font-bold text-white text-lg">Tambah Device</h3>
              </div>
              <button onClick={() => setIsAddModalOpen(false)} className="p-2 hover:bg-slate-800 rounded-full text-slate-400 hover:text-white transition-colors">
                <X size={20} />
              </button>
            </div>
            
            <div className="p-8 space-y-6">
              <div className="space-y-4">
                <div>
                  <label className="text-[10px] text-slate-500 uppercase font-bold tracking-widest mb-2 flex items-center gap-2">
                    <Monitor size={12} /> Nama Unit
                  </label>
                  <input 
                    type="text"
                    value={newUnit.name}
                    onChange={(e) => setNewUnit({...newUnit, name: e.target.value})}
                    placeholder="Contoh: PS5 Station 01"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div className="col-span-2">
                    <label className="text-[10px] text-slate-500 uppercase font-bold tracking-widest mb-2 flex items-center gap-2">
                      <Globe size={12} /> IP Address TV
                    </label>
                    <input 
                      type="text"
                      value={newUnit.tvIp}
                      onChange={(e) => setNewUnit({...newUnit, tvIp: e.target.value})}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white font-mono outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-500 uppercase font-bold tracking-widest mb-2 flex items-center gap-2">
                      <Hash size={12} /> Port
                    </label>
                    <input 
                      type="number"
                      value={newUnit.tvPort}
                      onChange={(e) => setNewUnit({...newUnit, tvPort: Number(e.target.value)})}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white font-mono outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[10px] text-slate-500 uppercase font-bold tracking-widest mb-2 flex items-center gap-2">
                    <Banknote size={12} /> Tarif per Jam
                  </label>
                  <input 
                    type="number"
                    value={newUnit.hourlyRate}
                    onChange={(e) => setNewUnit({...newUnit, hourlyRate: Number(e.target.value)})}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white outline-none"
                  />
                </div>
              </div>
              <div className="pt-4 flex gap-3">
                <button onClick={() => setIsAddModalOpen(false)} className="flex-1 py-3 border border-slate-800 hover:bg-slate-800 text-slate-400 rounded-2xl">Batal</button>
                <button onClick={handleAddUnit} className="flex-[2] py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-2xl">Simpan</button>
              </div>
            </div>
          </div>
        </div>
      )}

      <aside className="w-64 border-r border-slate-800 flex flex-col p-6 bg-slate-900/50">
        <div className="flex items-center gap-3 mb-10 px-2">
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center">
            <Tv className="text-white" size={24} />
          </div>
          <div>
            <h1 className="font-bold text-lg leading-tight truncate w-32">{settings.shopName}</h1>
            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">v2.5 Stable</p>
          </div>
        </div>

        <nav className="space-y-2 flex-1">
          <button onClick={() => setActiveTab('dashboard')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === 'dashboard' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'}`}>
            <LayoutDashboard size={20} />
            <span className="font-medium text-sm">Dashboard</span>
          </button>
          <button onClick={() => setActiveTab('history')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === 'history' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'}`}>
            <History size={20} />
            <span className="font-medium text-sm">Transaksi</span>
          </button>
          <button onClick={() => setActiveTab('settings')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === 'settings' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'}`}>
            <Settings size={20} />
            <span className="font-medium text-sm">Pengaturan</span>
          </button>
        </nav>

        <div className="mt-auto space-y-4">
          <button onClick={() => setIsArchitectOpen(true)} className="w-full flex items-center justify-center gap-2 p-3 bg-indigo-600/10 hover:bg-indigo-600 text-indigo-400 hover:text-white border border-indigo-500/20 rounded-xl font-bold text-xs">
            <BrainCircuit size={16} /> AI Architect
          </button>
          <div className="p-4 rounded-2xl bg-slate-800/40 border border-slate-700/50">
            <p className="text-[11px] leading-relaxed text-slate-300 italic">
              {aiInsightLabel}
            </p>
          </div>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto p-8">
        <header className="flex justify-between items-center mb-10">
          <div>
            <h2 className="text-3xl font-bold text-white mb-1">
              {activeTab === 'dashboard' ? 'Overview' : activeTab === 'history' ? 'Riwayat' : 'Konfigurasi'}
            </h2>
            <p className="text-slate-400 font-medium">Monitoring Real-time</p>
          </div>
          <div className="flex gap-4 text-right">
            <div>
              <span className="text-xs text-slate-500 font-bold uppercase block">Unit Aktif</span>
              <span className="text-xl font-bold text-blue-400">{activeRatioLabel}</span>
            </div>
            <div className="border-l border-slate-800 pl-4">
              <span className="text-xs text-slate-500 font-bold uppercase block">Pendapatan</span>
              <span className="text-xl font-bold text-white">{settings.currency} {totalRevenue.toLocaleString()}</span>
            </div>
          </div>
        </header>

        {activeTab === 'dashboard' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-slate-800/40 border border-slate-700 p-6 rounded-2xl">
                <TrendingUp className="text-blue-500 mb-4" />
                <h4 className="text-slate-400 text-sm">Estimasi Bulanan</h4>
                <p className="text-2xl font-bold">{settings.currency} {(totalRevenue * 30).toLocaleString()}</p>
              </div>
              <div className="bg-slate-800/40 border border-slate-700 p-6 rounded-2xl">
                <DollarSign className="text-indigo-500 mb-4" />
                <h4 className="text-slate-400 text-sm">Tarif Dasar</h4>
                <p className="text-2xl font-bold">{settings.currency} {hourlyRateLabel}</p>
              </div>
              <button onClick={() => setIsAddModalOpen(true)} className="bg-blue-600 hover:bg-blue-500 p-6 rounded-2xl flex flex-col justify-center items-center gap-2 group transition-all">
                <Plus className="group-hover:scale-110 transition-transform" size={32} />
                <span className="font-bold">Unit Baru</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {consoles.map(unit => (
                <ConsoleCard key={unit.id} unit={unit} onUpdate={handleUpdateUnit} onDelete={handleDeleteUnit} hourlyRate={unit.hourlyRate || settings.hourlyRate} />
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 bg-slate-800/40 border border-slate-700 rounded-2xl p-8">
                <h3 className="text-xl font-bold mb-6">Grafik Penjualan</h3>
                <RevenueChart logs={logs} />
              </div>
              <div className="bg-slate-800/40 border border-slate-700 rounded-2xl p-8 flex flex-col">
                <h3 className="text-xl font-bold mb-4 flex items-center gap-2"><Sparkles className="text-amber-400" /> AI Insights</h3>
                <p className="text-slate-300 text-sm leading-relaxed whitespace-pre-line flex-1">{aiInsight}</p>
                <button onClick={() => setLogs([...logs])} className="mt-6 py-2 border border-slate-700 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition-all">Refresh</button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'history' && (
          <div className="bg-slate-800/40 border border-slate-700 rounded-2xl overflow-hidden">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-900/50 text-slate-400 text-xs uppercase font-bold">
                  <th className="px-6 py-4">Console</th>
                  <th className="px-6 py-4">Durasi</th>
                  <th className="px-6 py-4">Total</th>
                  <th className="px-6 py-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {logs.length === 0 ? (
                  <tr><td colSpan={4} className="px-6 py-20 text-center text-slate-500 italic">Belum ada transaksi.</td></tr>
                ) : (
                  [...logs].reverse().map(log => (
                    <tr key={log.id} className="hover:bg-slate-700/30">
                      <td className="px-6 py-4 font-bold text-blue-400">{log.consoleName}</td>
                      <td className="px-6 py-4 text-sm">{log.duration} menit</td>
                      <td className="px-6 py-4 font-bold">{settings.currency} {log.totalCost.toLocaleString()}</td>
                      <td className="px-6 py-4 text-right"><span className="px-2 py-1 bg-green-500/10 text-green-500 text-[10px] font-bold rounded-full">LUNAS</span></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="max-w-2xl bg-slate-800/40 border border-slate-700 rounded-2xl p-8">
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-bold text-slate-400 uppercase mb-2">Nama Toko</label>
                <input type="text" value={settings.shopName} onChange={(e) => setSettings({...settings, shopName: e.target.value})} className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-bold text-slate-400 uppercase mb-2">Tarif per Jam</label>
                  <input type="number" value={settings.hourlyRate} onChange={(e) => setSettings({...settings, hourlyRate: Number(e.target.value)})} className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-400 uppercase mb-2">Mata Uang</label>
                  <input type="text" value={settings.currency} onChange={(e) => setSettings({...settings, currency: e.target.value})} className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-white outline-none" />
                </div>
              </div>
              <button className="w-full py-4 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl transition-all shadow-lg">Simpan Perubahan</button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default App;
