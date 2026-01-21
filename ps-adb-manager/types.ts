
export enum RentalStatus {
  IDLE = 'IDLE',
  RUNNING = 'RUNNING',
  FINISHED = 'FINISHED'
}

export enum BillingType {
  PREPAID = 'PREPAID',
  POSTPAID = 'POSTPAID'
}

export interface ConsoleUnit {
  id: string;
  name: string;
  tvIp: string;
  tvPort: number; // Tambahkan port koneksi
  adbStatus: 'CONNECTED' | 'DISCONNECTED' | 'ERROR';
  status: RentalStatus;
  billingType: BillingType;
  startTime?: number;
  endTime?: number;
  durationMinutes?: number;
  currentPrice: number;
  alarmFrequency: number;
  hourlyRate: number;
  alarmWarningSoundUrl?: string; // Suara 2 menit sebelum habis
  alarmFinishSoundUrl?: string;  // Suara saat waktu habis
}

export interface RentalLog {
  id: string;
  consoleName: string;
  startTime: number;
  endTime: number;
  totalCost: number;
  duration: number;
}

export interface AppSettings {
  hourlyRate: number;
  currency: string;
  shopName: string;
}
