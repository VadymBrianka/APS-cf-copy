export type UserRole = 'OWNER' | 'MANAGER' | 'VET' | 'OPERATOR';

export type AccessLevel = 'SYSTEM_ADMIN' | 'HOLDING_ADMIN' | 'FARM_ADMIN' | 'USER';

export type Permission =
  | 'MANAGE_HOLDINGS'
  | 'MANAGE_FARMS'
  | 'MANAGE_ROLES'
  | 'MANAGE_USERS'
  | 'MANAGE_STRUCTURE'
  | 'MANAGE_DICTIONARIES'
  | 'MANAGE_BATCHES'
  | 'TRANSFER_BETWEEN_FARMS'
  | 'RECORD_MORTALITY'
  | 'RECORD_MEDICAL'
  | 'VIEW_REPORTS';

export type ProductionStage = 'NURSERY' | 'FINISHING';
export type BatchStatus = 'ACTIVE' | 'CLOSED' | 'ARCHIVED';

export type FarmUnitType =
  | 'TERRITORY'
  | 'BUILDING'
  | 'BARN'
  | 'SECTOR'
  | 'PEN'
  | 'OTHER';

export type AnimalType =
  | 'SOWS'
  | 'PIGLETS'
  | 'BOARS'
  | 'NURSERY'
  | 'FINISHING'
  | 'GILTS'
  | 'OTHER';

export type DictionaryType =
  | 'MORTALITY_TYPE'
  | 'MORTALITY_CAUSE'
  | 'DISEASE'
  | 'PIG_CATEGORY'
  | 'INSEMINATION_TYPE'
  | 'OFFSPRING_TYPE';

export type ClientPlatform = 'WEB' | 'IOS' | 'ANDROID';

export interface AuditMetadata {
  createdAt: string;
  updatedAt: string;
  recordedById: string;
  createdByName?: string | null;
  updatedById?: string | null;
  updatedByName?: string | null;
  createdPlatform: ClientPlatform;
  updatedPlatform: ClientPlatform;
}

export type TransferStatus = 'PENDING' | 'CONFIRMED' | 'REJECTED';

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

export interface Holding {
  id: string;
  name: string;
  code: string;
  createdAt: string;
  farmsCount?: number;
}

export interface Farm {
  id: string;
  holdingId: string;
  holdingName?: string;
  name: string;
  code: string;
  address?: string | null;
  createdAt: string;
}

export interface RoleTemplate {
  id: string;
  name: string;
  description?: string | null;
  level: AccessLevel;
  holdingId?: string | null;
  farmId?: string | null;
  permissions: Permission[];
  createdAt: string;
}

export interface UserAccessGrant {
  id: string;
  userId: string;
  holdingId?: string | null;
  holdingName?: string | null;
  farmId?: string | null;
  farmName?: string | null;
  roleTemplateId: string;
  roleTemplateName?: string;
  permissions?: Permission[];
}

export interface User {
  id: string;
  email: string;
  phone?: string | null;
  fullName: string;
  shortName?: string | null;
  role: UserRole;
  accessLevel: AccessLevel;
  organizationId: string;
  organizationName?: string;
  permissions?: Permission[];
  grants?: UserAccessGrant[];
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export interface FarmUnit {
  id: string;
  farmId: string;
  parentId?: string | null;
  name: string;
  code: string;
  unitType: FarmUnitType;
  animalType: AnimalType;
  capacity: number;
  qrCode: string;
  occupiedCount: number;
  hasLinkedRecords: boolean;
  children?: FarmUnit[];
}

export interface DictionaryItem {
  id: string;
  holdingId?: string | null;
  type: DictionaryType;
  name: string;
  code?: string | null;
  description?: string | null;
  isActive: boolean;
}

export interface BatchPlacement {
  id: string;
  batchId: string;
  unitId: string;
  unitName?: string;
  unitCode?: string;
  unitType?: FarmUnitType;
  headcount: number;
}

export interface Batch {
  id: string;
  code: string;
  name: string;
  stage: ProductionStage;
  status: BatchStatus;
  genetics: string;
  farmId?: string | null;
  farmName?: string | null;
  barnId?: string | null;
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
  adgGrams: number;
  fcr: number;
  mortalityRate: number;
  placements?: BatchPlacement[];
  createdAt: string;
  updatedAt: string;
}

export interface InterFarmTransfer {
  id: string;
  fromFarmId: string;
  fromFarmName?: string;
  fromUnitId?: string | null;
  fromBatchId?: string | null;
  sourceBatchName?: string | null;
  toFarmId: string;
  toFarmName?: string;
  animalType: AnimalType;
  pigCategory: string;
  sentCount: number;
  sentTotalWeightKg: number;
  sentAvgWeightKg: number;
  receivedCount?: number | null;
  receivedTotalWeightKg?: number | null;
  receivedAvgWeightKg?: number | null;
  transitMortalityCount: number;
  status: TransferStatus;
  notes?: string | null;
  createdById: string;
  confirmedById?: string | null;
  createdAt: string;
  confirmedAt?: string | null;
}

export interface Barn {
  id: string;
  name: string;
  code: string;
  type: 'NURSERY' | 'FINISHING' | 'MIXED';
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

export interface WeightRecord extends AuditMetadata {
  id: string;
  batchId: string;
  sampleCount: number;
  totalWeightKg?: number | null;
  avgWeightKg: number;
  minWeightKg?: number | null;
  maxWeightKg?: number | null;
  daysSincePrev?: number | null;
  avgGainPerPigKg?: number | null;
  adgGrams?: number | null;
  totalGainKg?: number | null;
  recordedAt: string;
  location?: GeoLocation | null;
  notes?: string | null;
}

export interface FeedRecord extends AuditMetadata {
  id: string;
  batchId: string;
  feedType: string;
  quantityKg: number;
  costPerKg?: number | null;
  energyMj?: number | null;
  recordedAt: string;
  location?: GeoLocation | null;
  notes?: string | null;
}

export interface MortalityRecord extends AuditMetadata {
  id: string;
  batchId: string;
  unitId?: string | null;
  unitName?: string | null;
  count: number;
  reason: MortalityReason;
  mortalityTypeName?: string | null;
  mortalityCauseName?: string | null;
  ageDays?: number | null;
  totalWeightKg?: number | null;
  avgWeightKg?: number | null;
  recordedAt: string;
  location?: GeoLocation | null;
  notes?: string | null;
}

export interface SaleRecord extends AuditMetadata {
  id: string;
  batchId: string;
  count: number;
  totalWeightKg: number;
  avgWeightKg: number;
  pricePerKg?: number | null;
  totalAmount?: number | null;
  buyerName?: string | null;
  notes?: string | null;
  saleDate: string;
}

export interface BatchMovement extends AuditMetadata {
  id: string;
  sourceBatchId: string;
  sourceBatchCode?: string;
  sourceBatchName?: string;
  targetBatchId: string;
  targetBatchCode?: string;
  targetBatchName?: string;
  sourceUnitId?: string | null;
  targetUnitId?: string | null;
  count: number;
  totalWeightKg?: number | null;
  avgWeightKg?: number | null;
  notes?: string | null;
  movementDate: string;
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
  sales: SaleRecord[];
  movements: BatchMovement[];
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
  pendingTransfersCount?: number;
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
