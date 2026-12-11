import { z } from 'zod';

export const geoLocationSchema = z
  .object({
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
    accuracy: z.number().nonnegative().optional(),
  })
  .optional()
  .nullable();

export const loginSchema = z.object({
  email: z.string().email('Введіть коректний email'),
  password: z.string().min(8, 'Пароль має містити щонайменше 8 символів'),
});

export const registerSchema = z.object({
  organizationName: z
    .string()
    .min(2, 'Назва господарства має містити щонайменше 2 символи')
    .max(100),
  fullName: z.string().min(2, "Введіть повне ім'я").max(100),
  email: z.string().email('Введіть коректний email'),
  password: z
    .string()
    .min(8, 'Пароль має містити щонайменше 8 символів')
    .regex(/[A-Z]/, 'Пароль має містити хоча б одну велику літеру')
    .regex(/[0-9]/, 'Пароль має містити хоча б одну цифру'),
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
  barnId: z.string().min(1, 'Оберіть корпус'),
  penId: z.string().optional().nullable(),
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

export const transferToFinishingSchema = z.object({
  targetBarnId: z.string().min(1, 'Оберіть корпус відгодівлі'),
  targetPenId: z.string().optional().nullable(),
  transferCount: z.coerce.number().int().min(1, 'Мінімум 1 голова'),
  avgWeightKg: z.coerce.number().positive('Вкажіть середню вагу переведення'),
  targetFinishingWeightKg: z.coerce
    .number()
    .positive()
    .default(115),
  notes: z.string().max(500).optional().nullable(),
});

export const weightRecordSchema = z.object({
  sampleCount: z.coerce.number().int().min(1, 'Мінімум 1 голова у вибірці'),
  avgWeightKg: z.coerce.number().positive('Середня вага має бути > 0').max(350),
  minWeightKg: z.coerce.number().positive().max(350).optional().nullable(),
  maxWeightKg: z.coerce.number().positive().max(350).optional().nullable(),
  location: geoLocationSchema,
  notes: z.string().max(500).optional().nullable(),
});

export const feedRecordSchema = z.object({
  feedType: z.string().min(2, 'Вкажіть тип/рецепт корму').max(100),
  quantityKg: z.coerce.number().positive('Кількість корму має бути > 0').max(100000),
  costPerKg: z.coerce.number().nonnegative().optional().nullable(),
  location: geoLocationSchema,
  notes: z.string().max(500).optional().nullable(),
});

export const mortalityRecordSchema = z.object({
  count: z.coerce.number().int().min(1, 'Мінімум 1 голова').max(10000),
  reason: z.enum(['DISEASE', 'INJURY', 'WEAKNESS', 'CULLING', 'UNKNOWN']),
  avgWeightKg: z.coerce.number().positive().max(350).optional().nullable(),
  location: geoLocationSchema,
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
export type CreateBatchInput = z.infer<typeof createBatchSchema>;
export type TransferToFinishingInput = z.infer<typeof transferToFinishingSchema>;
export type WeightRecordInput = z.infer<typeof weightRecordSchema>;
export type FeedRecordInput = z.infer<typeof feedRecordSchema>;
export type MortalityRecordInput = z.infer<typeof mortalityRecordSchema>;
export type MedicalEventInput = z.infer<typeof medicalEventSchema>;
