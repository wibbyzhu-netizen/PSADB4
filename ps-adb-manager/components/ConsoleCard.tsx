
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { ConsoleUnit, RentalStatus, BillingType } from '../types.ts';
import { ADBService } from '../services/adbService.ts';
import { Monitor, Play, Square, Timer, Settings2, X, Save } from 'lucide-react';

interface Props {
  unit: ConsoleUnit;
  onUpdate: (unit: ConsoleUnit) => void;
  onDelete: (id: string) => void;
  hourlyRate: number;
}

const ConsoleCard: React.FC<Props> = ({ unit, onUpdate, onDelete, hourlyRate }) => {
  const [elapsed, setElapsed] = useState(0);
  const [isConnecting, setIsConnecting] = useState(false);
  const [showWarning, setShowWarning] = useState(false);
  const [hasTriggeredAlarm, setHasTriggeredAlarm] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isDeleteConfirming, setIsDeleteConfirming] = useState(false);
  
  const [tempName, setTempName] = useState(unit.name);
  const [tempTvIp, setTempTvIp] = useState(unit.tvIp);
  const [tempTvPort, setTempTvPort] = useState(unit.tvPort || 5555);
  const [tempHourlyRate, setTempHourlyRate] = useState(unit.hourlyRate);
  const [tempWarningUrl, setTempWarningUrl] = useState<string | undefined>(unit.alarmWarningSoundUrl);
  const [tempFinishUrl, setTempFinishUrl] = useState<string | undefined>(unit.alarmFinishSoundUrl);
  
  const audioContextRef = useRef<AudioContext | null>(null);
  const warningFileInputRef = useRef<HTMLInputElement>(null);
  const finishFileInputRef = useRef<HTMLInputElement>(null);

  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const playSound = (url?: string, fallbackFreq?: number) => {
    if (url) {
      const audio = new Audio(url);
      audio.play().catch(() => {});
      return;
    }
    if (fallbackFreq) {
      try {
        if (!audioContextRef.current) audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
        const ctx = audioContextRef.current;
        if (ctx.state === 'suspended') ctx.resume();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(fallbackFreq, ctx.currentTime);
        gain.gain.setValueAtTime(0.1, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 1);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 1);
      } catch (e) {}
    }
  };

  useEffect(() => {
    let interval: any;
    if (unit.status === RentalStatus.RUNNING && unit.startTime) {
      interval = setInterval(() => {
        const now = Date.now();
        const seconds = Math.floor((now - unit.startTime!) / 1000);
        setElapsed(seconds);

        if (unit.billingType === BillingType.PREPAID && unit.durationMinutes) {
          const totalDurationSeconds = unit.durationMinutes * 60;
          const remainingSeconds = totalDurationSeconds - seconds;
          if (remainingSeconds === 120 && !showWarning) {
            setShowWarning(true);
            playSound(unit.alarmWarningSoundUrl, 440);
          }
          if (remainingSeconds <= 0 && !hasTriggeredAlarm) {
            setHasTriggeredAlarm(true);
            playSound(unit.alarmFinishSoundUrl, 220);
            handleStop();
          }
        }
      }, 1000);
    } else {
      setElapsed(0);
      setShowWarning(false);
      setHasTriggeredAlarm(false);
    }
    return () => clearInterval(interval);
  }, [unit.status, unit.startTime, unit.durationMinutes, unit.billingType, showWarning, hasTriggeredAlarm]);

  const handleStart = async (type: BillingType, mins?: number) => {
    setIsConnecting(true);
    await ADBService.turnOnTV(unit.tvIp, unit.tvPort);
    onUpdate({
      ...unit,
      status: RentalStatus.RUNNING,
      billingType: type,
      startTime: Date.now(),
      durationMinutes: mins,
      adbStatus: 'CONNECTED'
    });
    setIsConnecting(false);
  };

  const handleAddTime = (mins: number) => {
    if (unit.status === RentalStatus.RUNNING && unit.billingType === BillingType.PREPAID) {
      const currentMins = unit.durationMinutes || 0;
      onUpdate({ ...unit, durationMinutes: currentMins + mins });
      if ((currentMins + mins) * 60 - elapsed > 120) setShowWarning(false);
    }
  };

  const handleStop = async () => {
    setIsConnecting(true);
    await ADBService.turnOffTV(unit.tvIp, unit.tvPort);
    onUpdate({
      ...unit,
      status: RentalStatus.IDLE,
      startTime: undefined,
      durationMinutes: undefined,
      adbStatus: 'DISCONNECTED'
    });
    setIsConnecting(false);
    setShowWarning(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, type: 'warning' | 'finish') => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        if (type === 'warning') setTempWarningUrl(result);
        else setTempFinishUrl(result);
        new Audio(result).play();
      };
      reader.readAsDataURL(file);
    }
  };

  const saveLocalSettings = () => {
    onUpdate({
      ...unit,
      name: tempName,
      tvIp: tempTvIp,
      tvPort: tempTvPort,
      hourlyRate: tempHourlyRate,
      alarmWarningSoundUrl: tempWarningUrl,
      alarmFinishSoundUrl: tempFinishUrl
    });
    setIsSettingsOpen(false);
  };

  const costLabel = useMemo(() => {
    const rate = unit.hourlyRate || hourlyRate;
    if (unit.billingType === BillingType.PREPAID && unit.durationMinutes) {
      return ((unit.durationMinutes / 60) * rate).toFixed(0);
    }
    return ((elapsed / 3600) * rate).toFixed(0);
  }, [unit.billingType, unit.durationMinutes, unit.hourlyRate, hourlyRate, elapsed]);

  const remainingSecs = useMemo(() => {
    if (unit.billingType === BillingType.PREPAID && unit.durationMinutes) {
      const total = unit.durationMinutes * 60;
      return Math.max(0, total - elapsed);
    }
    return 0;
  }, [unit.billingType, unit.durationMinutes, elapsed]);

  const timeLabel = useMemo(() => {
    return unit.billingType === BillingType.PREPAID ? formatTime(remainingSecs) : formatTime(elapsed);
  }, [unit.billingType, remainingSecs, elapsed]);

  const isNearingEnd = useMemo(() => {
    return unit.billingType === BillingType.PREPAID && remainingSecs <= 120;
  }, [unit.billingType, remainingSecs]);

  const isCritical = useMemo(() => {
    return unit.billingType === BillingType.PREPAID && remainingSecs <= 30;
  }, [unit.billingType, remainingSecs]);

  const deleteButtonLabel = isDeleteConfirming ? 'Yakin Hapus?' : 'Hapus Unit';
  const connectionString = useMemo(() => `${unit.tvIp}:${unit.tvPort}`, [unit.tvIp, unit.tvPort]);

  return (
    <div className={`rgb-container rounded-2xl transition-all ${unit.status === RentalStatus.RUNNING ? (isNearingEnd ? 'glow-warning' : 'glow-active') : ''}`}>
      {unit.status === RentalStatus.RUNNING && <div className={`rgb-border ${isNearingEnd ? 'rgb-border-warning' : ''}`}></div>}
      <div className={`rgb-inner rounded-2xl border transition-all ${unit.status === RentalStatus.RUNNING ? (isCritical ? 'border-red-500 bg-slate-900' : 'border-blue-500/50 bg-slate-900/90') : 'border-slate-700 bg-slate-800/40'}`}>
        
        {isSettingsOpen && (
          <div className="absolute inset-0 z-30 bg-slate-900/95 p-6 rounded-2xl overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h4 className="font-bold flex items-center gap-2 text-white"><Settings2 size={18} /> Edit Device</h4>
              <button onClick={() => setIsSettingsOpen(false)} className="text-slate-400 p-1"><X size={20} /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="text-[10px] text-slate-500 uppercase font-bold block mb-1">Nama</label>
                <input type="text" value={tempName} onChange={(e) => setTempName(e.target.value)} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-slate-500 uppercase font-bold block mb-1">IP TV</label>
                  <input type="text" value={tempTvIp} onChange={(e) => setTempTvIp(e.target.value)} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white" />
                </div>
                <div>
                  <label className="text-[10px] text-slate-500 uppercase font-bold block mb-1">Port</label>
                  <input type="number" value={tempTvPort} onChange={(e) => setTempTvPort(Number(e.target.value))} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => warningFileInputRef.current?.click()} className="py-2 bg-slate-800 rounded-lg text-[9px] font-bold text-slate-400 uppercase">Suara Warning</button>
                <button onClick={() => finishFileInputRef.current?.click()} className="py-2 bg-slate-800 rounded-lg text-[9px] font-bold text-slate-400 uppercase">Suara Selesai</button>
                <input type="file" ref={warningFileInputRef} onChange={(e) => handleFileChange(e, 'warning')} className="hidden" />
                <input type="file" ref={finishFileInputRef} onChange={(e) => handleFileChange(e, 'finish')} className="hidden" />
              </div>
              <button onClick={saveLocalSettings} className="w-full py-3 bg-blue-600 text-white rounded-xl font-bold flex items-center justify-center gap-2 uppercase text-sm"><Save size={16} /> Simpan</button>
              <button onClick={() => isDeleteConfirming ? onDelete(unit.id) : setIsDeleteConfirming(true)} className="w-full py-2 bg-red-500/10 text-red-500 rounded-xl text-xs font-bold border border-red-500/20 uppercase">
                {deleteButtonLabel}
              </button>
            </div>
          </div>
        )}

        <div className="p-6">
          <div className="flex items-start gap-4 mb-6">
            <div className={`p-3 rounded-xl ${unit.status === RentalStatus.RUNNING ? 'bg-blue-600 shadow-lg' : 'bg-slate-700 text-slate-400'}`}>
              <Monitor size={24} />
            </div>
            <div className="flex-1">
              <h3 className="text-xl font-black text-white leading-tight">{unit.name}</h3>
              <p className="text-[10px] text-slate-500 font-mono">{connectionString}</p>
            </div>
          </div>

          <div className="space-y-4">
            {unit.status === RentalStatus.RUNNING ? (
              <div className="space-y-4">
                <div className="flex justify-between items-end">
                  <div>
                    <p className="text-xs text-slate-500 uppercase font-bold">Waktu</p>
                    <p className={`text-3xl font-mono font-bold ${isCritical ? 'text-red-500 animate-pulse' : 'text-blue-400'}`}>
                      {timeLabel}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-500 uppercase font-bold">Tagihan</p>
                    <p className="text-xl font-bold text-white">Rp {Number(costLabel).toLocaleString()}</p>
                  </div>
                </div>
                {unit.billingType === BillingType.PREPAID && (
                  <div className="flex gap-2">
                    <button onClick={() => handleAddTime(30)} className="flex-1 py-1 bg-slate-800 rounded text-[9px] font-bold text-slate-400 uppercase">{'+'}30m</button>
                    <button onClick={() => handleAddTime(60)} className="flex-1 py-1 bg-slate-800 rounded text-[9px] font-bold text-slate-400 uppercase">{'+'}1j</button>
                  </div>
                )}
                <button onClick={handleStop} className="w-full py-3 bg-red-500 text-white rounded-xl font-bold flex items-center justify-center gap-2 uppercase text-sm"><Square size={16} /> Matikan</button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <button onClick={() => handleStart(BillingType.POSTPAID)} className="p-4 bg-slate-800/30 hover:bg-blue-600/20 rounded-xl border border-slate-700/50 flex flex-col items-center gap-2 transition-all">
                    <Play size={20} className="text-blue-400" />
                    <span className="text-[10px] font-bold uppercase">Open</span>
                  </button>
                  <button onClick={() => handleStart(BillingType.PREPAID, 60)} className="p-4 bg-slate-800/30 hover:bg-indigo-600/20 rounded-xl border border-slate-700/50 flex flex-col items-center gap-2 transition-all">
                    <Timer size={20} className="text-indigo-400" />
                    <span className="text-[10px] font-bold uppercase">1 Jam</span>
                  </button>
                </div>
                <div className="flex gap-2">
                   <button onClick={() => handleStart(BillingType.PREPAID, 120)} className="flex-1 py-2 text-[9px] bg-slate-800/20 rounded font-bold border border-slate-700 text-slate-500 uppercase transition-colors hover:bg-slate-700">Set 2 Jam</button>
                   <button onClick={() => setIsSettingsOpen(true)} className="px-3 py-2 bg-slate-800/20 rounded border border-slate-700 hover:bg-slate-700 transition-colors"><Settings2 size={14} className="text-slate-500" /></button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConsoleCard;
