import { z } from 'zod';

export const geoLocationSchema = z
  .object({
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
    accuracy: z.number().nonnegative().optional(),
  })
  .optional()
  .nullable();

export const permissionEnum = z.enum([
  'MANAGE_HOLDINGS',
  'MANAGE_FARMS',
  'MANAGE_ROLES',
  'MANAGE_USERS',
  'MANAGE_STRUCTURE',
  'MANAGE_DICTIONARIES',
  'MANAGE_BATCHES',
  'TRANSFER_BETWEEN_FARMS',
  'RECORD_MORTALITY',
  'RECORD_MEDICAL',
  'VIEW_REPORTS',
]);

export const accessLevelEnum = z.enum([
  'SYSTEM_ADMIN',
  'HOLDING_ADMIN',
  'FARM_ADMIN',
  'USER',
]);

export const farmUnitTypeEnum = z.enum([
  'TERRITORY',
  'BUILDING',
  'BARN',
  'SECTOR',
  'PEN',
  'OTHER',
]);

export const animalTypeEnum = z.enum([
  'SOWS',
  'PIGLETS',
  'BOARS',
  'NURSERY',
  'FINISHING',
  'GILTS',
  'OTHER',
]);

export const dictionaryTypeEnum = z.enum([
  'MORTALITY_TYPE',
  'MORTALITY_CAUSE',
  'DISEASE',
  'PIG_CATEGORY',
  'INSEMINATION_TYPE',
  'OFFSPRING_TYPE',
]);

export const loginSchema = z.object({
  email: z.string().email('Введіть коректний email'),
  password: z.string().min(8, 'Пароль має містити щонайменше 8 символів'),
});

export const registerSchema = z.object({
  organizationName: z
    .string()
    .min(2, 'Назва господарства має містити щонайменше 2 символи')
    .max(100),
  fullName: z.string().min(2, 'Введіть ПІП').max(120),
  shortName: z.string().min(2, 'Введіть скорочене імʼя').max(50).optional(),
  phone: z.string().min(7, 'Введіть номер телефону').max(25).optional(),
  email: z.string().email('Введіть коректний email'),
  password: z
    .string()
    .min(8, 'Пароль має містити щонайменше 8 символів')
    .regex(/[A-Z]/, 'Пароль має містити хоча б одну велику літеру')
    .regex(/[0-9]/, 'Пароль має містити хоча б одну цифру'),
});

export const createHoldingSchema = z.object({
  name: z.string().min(2, 'Назва холдингу обовʼязкова').max(120),
  code: z.string().min(2, 'Код холдингу обовʼязковий').max(32),
});

export const createFarmSchema = z.object({
  holdingId: z.string().min(1, 'Оберіть холдинг'),
  name: z.string().min(2, 'Назва ферми обовʼязкова').max(120),
  code: z.string().min(2, 'Код ферми обовʼязковий').max(32),
  address: z.string().max(240).optional().nullable(),
});

export const createRoleTemplateSchema = z.object({
  name: z.string().min(2, 'Введіть назву ролі').max(80),
  description: z.string().max(240).optional().nullable(),
  level: accessLevelEnum,
  holdingId: z.string().optional().nullable(),
  farmId: z.string().optional().nullable(),
  permissions: z.array(permissionEnum).min(1, 'Оберіть хоча б одне право'),
});

export const createAdminUserSchema = z.object({
  phone: z.string().min(7, 'Номер телефону обовʼязковий').max(25),
  email: z.string().email('Введіть коректну пошту'),
  fullName: z.string().min(3, 'Введіть ПІП').max(150),
  shortName: z.string().min(2, 'Введіть скорочене імʼя').max(50),
  password: z.string().min(8, 'Пароль має містити щонайменше 8 символів'),
  accessLevel: accessLevelEnum,
  holdingId: z.string().optional().nullable(),
  farmId: z.string().optional().nullable(),
  roleTemplateId: z.string().min(1, 'Оберіть заготовлену роль'),
});

export const assignUserAccessSchema = z.object({
  userId: z.string().min(1),
  holdingId: z.string().optional().nullable(),
  farmId: z.string().optional().nullable(),
  roleTemplateId: z.string().min(1),
});

export const createFarmUnitSchema = z.object({
  farmId: z.string().min(1, 'Оберіть ферму'),
  parentId: z.string().optional().nullable(),
  name: z.string().min(1, 'Назва відділення обовʼязкова').max(100),
  code: z.string().min(1, 'Код обовʼязковий').max(40),
  unitType: farmUnitTypeEnum,
  animalType: animalTypeEnum.default('OTHER'),
  capacity: z.coerce.number().int().min(0).max(100000).default(0),
});

export const updateFarmUnitSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  code: z.string().min(1).max(40).optional(),
  unitType: farmUnitTypeEnum.optional(),
  animalType: animalTypeEnum.optional(),
  capacity: z.coerce.number().int().min(0).max(100000).optional(),
  parentId: z.string().optional().nullable(),
});

export const createDictionaryItemSchema = z.object({
  holdingId: z.string().optional().nullable(),
  type: dictionaryTypeEnum,
  name: z.string().min(1, 'Назва обовʼязкова').max(120),
  code: z.string().max(40).optional().nullable(),
  description: z.string().max(300).optional().nullable(),
});

export const batchPlacementInputSchema = z.object({
  unitId: z.string().min(1, 'Оберіть відділення'),
  headcount: z.coerce.number().int().min(1, 'Мінімум 1 голова'),
});

export const createBatchSchema = z.object({
  code: z
    .string()
    .min(2, 'Код партії обовʼязковий')
    .max(32)
    .regex(/^[A-Z0-9-]+$/i, 'Використовуйте лише латинські літери, цифри та дефіс'),
  name: z.string().min(2, 'Назва партії обовʼязкова').max(120),
  stage: z.enum(['NURSERY', 'FINISHING']),
  genetics: z.string().min(2, 'Вкажіть генетику (напр. DanBred / PIC)').max(80),
  farmId: z.string().optional().nullable(),
  barnId: z.string().optional().nullable(),
  penId: z.string().optional().nullable(),
  placements: z.array(batchPlacementInputSchema).optional(),
  initialCount: z.coerce
    .number()
    .int('Кількість голів має бути цілим числом')
    .min(1, 'Мінімум 1 голова')
    .max(50000),
  avgStartWeightKg: z.coerce
    .number()
    .positive('Вага має бути більшою за 0')
    .max(300),
  targetWeightKg: z.coerce
    .number()
    .positive('Цільова вага має бути більшою за 0')
    .max(300),
  startDate: z.string().min(1, 'Вкажіть дату старту'),
  expectedEndDate: z.string().optional().nullable(),
});

export const changeBatchStageSchema = z.object({
  targetStage: z.enum(['NURSERY', 'FINISHING']),
  targetWeightKg: z.coerce.number().positive().optional(),
  placements: z.array(batchPlacementInputSchema).optional(),
});

export const moveAnimalsSchema = z.object({
  sourceBatchId: z.string().min(1),
  sourceUnitId: z.string().min(1),
  targetBatchId: z.string().min(1),
  targetUnitId: z.string().min(1),
  count: z.coerce.number().int().min(1, 'Мінімум 1 голова'),
  notes: z.string().max(400).optional().nullable(),
});

export const transferToFinishingSchema = z.object({
  targetBarnId: z.string().optional().nullable(),
  targetPenId: z.string().optional().nullable(),
  targetFarmId: z.string().optional().nullable(),
  placements: z.array(batchPlacementInputSchema).optional(),
  transferCount: z.coerce.number().int().min(1, 'Мінімум 1 голова'),
  avgWeightKg: z.coerce.number().positive('Вкажіть середню вагу переведення'),
  targetFinishingWeightKg: z.coerce.number().positive().default(115),
  notes: z.string().max(500).optional().nullable(),
});

export const createInterFarmTransferSchema = z.object({
  fromFarmId: z.string().min(1, 'Оберіть ферму-відправника'),
  fromUnitId: z.string().optional().nullable(),
  fromBatchId: z.string().optional().nullable(),
  toFarmId: z.string().min(1, 'Оберіть ферму-отримувача'),
  animalType: animalTypeEnum,
  pigCategory: z.string().min(1, 'Вкажіть категорію свиней').max(100),
  sentCount: z.coerce.number().int().min(1, 'Мінімум 1 голова'),
  sentTotalWeightKg: z.coerce.number().positive('Вкажіть загальну живу вагу'),
  sentAvgWeightKg: z.coerce.number().positive('Вкажіть середню вагу'),
  sourceBatchName: z.string().max(120).optional().nullable(),
  notes: z.string().max(500).optional().nullable(),
});

export const confirmInterFarmTransferSchema = z.object({
  receivedCount: z.coerce.number().int().min(0),
  receivedTotalWeightKg: z.coerce.number().nonnegative(),
  receivedAvgWeightKg: z.coerce.number().nonnegative(),
  transitMortalityCount: z.coerce.number().int().min(0).default(0),
  mode: z.enum(['EXISTING_BATCH', 'NEW_BATCH']),
  targetBatchId: z.string().optional().nullable(),
  newBatchName: z.string().max(120).optional().nullable(),
  newBatchCode: z.string().max(40).optional().nullable(),
  newBatchStage: z.enum(['NURSERY', 'FINISHING']).default('FINISHING'),
  genetics: z.string().max(80).default('DanBred / PIC'),
  targetWeightKg: z.coerce.number().positive().default(115),
  placements: z
    .array(batchPlacementInputSchema)
    .min(1, 'Вкажіть хоча б одне відділення розміщення'),
  notes: z.string().max(500).optional().nullable(),
});

export const weightRecordSchema = z.object({
  sampleCount: z.coerce.number().int().min(1, 'Мінімум 1 голова у вибірці'),
  totalWeightKg: z.coerce.number().positive().max(1000000).optional().nullable(),
  avgWeightKg: z.coerce.number().positive('Середня вага має бути > 0').max(350),
  minWeightKg: z.coerce.number().positive().max(350).optional().nullable(),
  maxWeightKg: z.coerce.number().positive().max(350).optional().nullable(),
  recordedAt: z.string().optional(),
  location: geoLocationSchema,
  notes: z.string().max(500).optional().nullable(),
});

export const feedRecordSchema = z.object({
  feedType: z.string().min(2, 'Вкажіть тип/рецепт корму').max(100),
  quantityKg: z.coerce.number().positive('Кількість корму має бути > 0').max(100000),
  costPerKg: z.coerce.number().nonnegative().optional().nullable(),
  energyMj: z.coerce.number().nonnegative().optional().nullable(),
  recordedAt: z.string().optional(),
  location: geoLocationSchema,
  notes: z.string().max(500).optional().nullable(),
});

export const mortalityRecordSchema = z.object({
  unitId: z.string().optional().nullable(),
  count: z.coerce.number().int().min(1, 'Мінімум 1 голова').max(10000),
  reason: z.enum(['DISEASE', 'INJURY', 'WEAKNESS', 'CULLING', 'UNKNOWN']).default('UNKNOWN'),
  mortalityTypeName: z.string().max(120).optional().nullable(),
  mortalityCauseName: z.string().max(120).optional().nullable(),
  ageDays: z.coerce.number().int().min(0).max(2000).optional().nullable(),
  totalWeightKg: z.coerce.number().nonnegative().max(100000).optional().nullable(),
  avgWeightKg: z.coerce.number().nonnegative().max(350).optional().nullable(),
  recordedAt: z.string().optional(),
  location: geoLocationSchema,
  notes: z.string().max(500).optional().nullable(),
});

export const saleRecordSchema = z.object({
  count: z.coerce.number().int().min(1, 'Мінімум 1 голова').max(50000),
  totalWeightKg: z.coerce.number().positive('Загальна вага має бути > 0'),
  avgWeightKg: z.coerce.number().positive('Середня вага має бути > 0'),
  pricePerKg: z.coerce.number().nonnegative().optional().nullable(),
  totalAmount: z.coerce.number().nonnegative().optional().nullable(),
  buyerName: z.string().max(160).optional().nullable(),
  saleDate: z.string().optional(),
  notes: z.string().max(500).optional().nullable(),
});

export const batchMovementSchema = z.object({
  sourceBatchId: z.string().min(1),
  targetBatchId: z.string().min(1),
  sourceUnitId: z.string().optional().nullable(),
  targetUnitId: z.string().optional().nullable(),
  count: z.coerce.number().int().min(1, 'Мінімум 1 голова'),
  totalWeightKg: z.coerce.number().nonnegative().optional().nullable(),
  avgWeightKg: z.coerce.number().nonnegative().optional().nullable(),
  movementDate: z.string().optional(),
  notes: z.string().max(500).optional().nullable(),
});

export const medicalEventSchema = z.object({
  eventType: z.enum(['VACCINATION', 'TREATMENT', 'DEWORMING', 'VITAMINS']),
  medicationName: z.string().min(2, 'Вкажіть препарат').max(120),
  dosage: z.string().min(1, 'Вкажіть дозування').max(80),
  withdrawalDays: z.coerce.number().int().min(0).max(365),
  treatedCount: z.coerce.number().int().min(1),
  notes: z.string().max(500).optional().nullable(),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type CreateHoldingInput = z.infer<typeof createHoldingSchema>;
export type CreateFarmInput = z.infer<typeof createFarmSchema>;
export type CreateRoleTemplateInput = z.infer<typeof createRoleTemplateSchema>;
export type CreateAdminUserInput = z.infer<typeof createAdminUserSchema>;
export type AssignUserAccessInput = z.infer<typeof assignUserAccessSchema>;
export type CreateFarmUnitInput = z.infer<typeof createFarmUnitSchema>;
export type UpdateFarmUnitInput = z.infer<typeof updateFarmUnitSchema>;
export type CreateDictionaryItemInput = z.infer<typeof createDictionaryItemSchema>;
export type CreateBatchInput = z.infer<typeof createBatchSchema>;
export type ChangeBatchStageInput = z.infer<typeof changeBatchStageSchema>;
export type MoveAnimalsInput = z.infer<typeof moveAnimalsSchema>;
export type TransferToFinishingInput = z.infer<typeof transferToFinishingSchema>;
export type CreateInterFarmTransferInput = z.infer<typeof createInterFarmTransferSchema>;
export type ConfirmInterFarmTransferInput = z.infer<typeof confirmInterFarmTransferSchema>;
export type WeightRecordInput = z.infer<typeof weightRecordSchema>;
export type FeedRecordInput = z.infer<typeof feedRecordSchema>;
export type MortalityRecordInput = z.infer<typeof mortalityRecordSchema>;
export type SaleRecordInput = z.infer<typeof saleRecordSchema>;
export type BatchMovementInput = z.infer<typeof batchMovementSchema>;
export type MedicalEventInput = z.infer<typeof medicalEventSchema>;
