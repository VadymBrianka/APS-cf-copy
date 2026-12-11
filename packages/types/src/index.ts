export type UserRole = 'OWNER' | 'MANAGER' | 'VET' | 'OPERATOR';

export type ProductionStage = 'NURSERY' | 'FINISHING';

export type BatchStatus = 'ACTIVE' | 'CLOSED' | 'ARCHIVED';

export type BarnType = 'NURSERY' | 'FINISHING' | 'MIXED';

export type MortalityReason =
  | 'DISEASE'
  | 'INJURY'
  | 'WEAKNESS'
  | 'CULLING'
  | 'UNKNOWN';

export type MedicalEventType =
  | 'VACCINATION'
  | 'TREATMENT'
  | 'DEWORMING'
  | 'VITAMINS';

export interface GeoLocation {
  latitude: number;
  longitude: number;
  accuracy?: number;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  plan: 'STARTER' | 'PRO' | 'ENTERPRISE';
  createdAt: string;
}

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  organizationId: string;
  organizationName?: string;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export interface Barn {
  id: string;
  name: string;
  code: string;
  type: BarnType;
  capacity: number;
  occupiedCount: number;
  pens: Pen[];
}

export interface Pen {
  id: string;
  barnId: string;
  code: string;
  qrCode: string;
  capacity: number;
  currentCount: number;
}

export interface Batch {
  id: string;
  code: string;
  name: string;
  stage: ProductionStage;
  status: BatchStatus;
  genetics: string;
  barnId: string;
  barnName?: string;
  penId?: string | null;
  penCode?: string | null;
  initialCount: number;
  currentCount: number;
  mortalityCount: number;
  avgStartWeightKg: number;
  currentAvgWeightKg: number;
  targetWeightKg: number;
  totalFeedConsumedKg: number;
  startDate: string;
  expectedEndDate?: string | null;
  /** Average Daily Gain in grams/day */
  adgGrams: number;
  /** Feed Conversion Ratio */
  fcr: number;
  /** Mortality percentage */
  mortalityRate: number;
  createdAt: string;
  updatedAt: string;
}

export interface WeightRecord {
  id: string;
  batchId: string;
  sampleCount: number;
  avgWeightKg: number;
  minWeightKg?: number | null;
  maxWeightKg?: number | null;
  recordedAt: string;
  recordedById: string;
  location?: GeoLocation | null;
  notes?: string | null;
}

export interface FeedRecord {
  id: string;
  batchId: string;
  feedType: string;
  quantityKg: number;
  costPerKg?: number | null;
  recordedAt: string;
  recordedById: string;
  location?: GeoLocation | null;
  notes?: string | null;
}

export interface MortalityRecord {
  id: string;
  batchId: string;
  count: number;
  reason: MortalityReason;
  avgWeightKg?: number | null;
  recordedAt: string;
  recordedById: string;
  location?: GeoLocation | null;
  notes?: string | null;
}

export interface MedicalEvent {
  id: string;
  batchId: string;
  eventType: MedicalEventType;
  medicationName: string;
  dosage: string;
  withdrawalDays: number;
  withdrawalUntil?: string | null;
  treatedCount: number;
  recordedAt: string;
  recordedById: string;
  notes?: string | null;
}

export interface BatchDetail extends Batch {
  weights: WeightRecord[];
  feeds: FeedRecord[];
  mortalities: MortalityRecord[];
  medicalEvents: MedicalEvent[];
}

export interface DashboardKpi {
  activeBatchesCount: number;
  nurseryBatchesCount: number;
  finishingBatchesCount: number;
  totalHeadcount: number;
  nurseryHeadcount: number;
  finishingHeadcount: number;
  avgAdgNurseryGrams: number;
  avgAdgFinishingGrams: number;
  avgFcrNursery: number;
  avgFcrFinishing: number;
  overallMortalityRate: number;
  activeWithdrawalAlerts: number;
}

export type OfflineMutationType =
  | 'RECORD_WEIGHT'
  | 'RECORD_FEED'
  | 'RECORD_MORTALITY'
  | 'RECORD_MEDICAL';

export interface OfflineMutation {
  clientMutationId: string;
  type: OfflineMutationType;
  batchId: string;
  payload: Record<string, unknown>;
  createdAt: string;
  status: 'PENDING' | 'SYNCING' | 'FAILED';
  errorMessage?: string;
}
