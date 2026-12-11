import {
  createApi,
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from '@reduxjs/toolkit/query/react';
import type {
  AuthResponse,
  Barn,
  Batch,
  BatchDetail,
  DashboardKpi,
  DictionaryItem,
  DictionaryType,
  Farm,
  FarmUnit,
  FeedRecord,
  Holding,
  InterFarmTransfer,
  MedicalEvent,
  MortalityRecord,
  OfflineMutation,
  ProductionStage,
  RoleTemplate,
  User,
  WeightRecord,
} from '@farm/types';
import type {
  AssignUserAccessInput,
  ChangeBatchStageInput,
  ConfirmInterFarmTransferInput,
  CreateAdminUserInput,
  CreateBatchInput,
  CreateDictionaryItemInput,
  CreateFarmInput,
  CreateFarmUnitInput,
  CreateHoldingInput,
  CreateInterFarmTransferInput,
  CreateRoleTemplateInput,
  FeedRecordInput,
  LoginInput,
  MedicalEventInput,
  MortalityRecordInput,
  MoveAnimalsInput,
  RegisterInput,
  TransferToFinishingInput,
  UpdateFarmUnitInput,
  WeightRecordInput,
} from '@farm/validation';

let configuredBaseUrl = 'http://localhost:4000';

export function setApiBaseUrl(url: string): void {
  configuredBaseUrl = url.replace(/\/+$/, '');
}

const dynamicBaseQuery: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  const rawBaseQuery = fetchBaseQuery({
    baseUrl: `${configuredBaseUrl}/api/v1`,
    prepareHeaders: (headers, { getState }) => {
      const state = getState() as { auth?: { accessToken?: string | null } };
      const token = state.auth?.accessToken;
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      return headers;
    },
  });
  return rawBaseQuery(args, api, extraOptions);
};

export const farmApi = createApi({
  reducerPath: 'farmApi',
  baseQuery: dynamicBaseQuery,
  tagTypes: [
    'Dashboard',
    'Batches',
    'BatchDetail',
    'Barns',
    'Holdings',
    'Farms',
    'Roles',
    'Users',
    'Structure',
    'Dictionaries',
    'Transfers',
  ],
  endpoints: (builder) => ({
    login: builder.mutation<AuthResponse, LoginInput>({
      query: (body) => ({ url: '/auth/login', method: 'POST', body }),
    }),
    register: builder.mutation<AuthResponse, RegisterInput>({
      query: (body) => ({ url: '/auth/register', method: 'POST', body }),
    }),
    getDashboardKpi: builder.query<DashboardKpi, void>({
      query: () => '/dashboard/kpi',
      providesTags: ['Dashboard'],
    }),
    getBarns: builder.query<Barn[], void>({
      query: () => '/barns',
      providesTags: ['Barns'],
    }),

    // Admin: Holdings, Farms, Roles, Users
    getHoldings: builder.query<Holding[], void>({
      query: () => '/admin/holdings',
      providesTags: ['Holdings'],
    }),
    createHolding: builder.mutation<Holding, CreateHoldingInput>({
      query: (body) => ({ url: '/admin/holdings', method: 'POST', body }),
      invalidatesTags: ['Holdings'],
    }),
    getFarms: builder.query<Farm[], { holdingId?: string } | void>({
      query: (params) => ({
        url: '/admin/farms',
        params: params?.holdingId ? { holdingId: params.holdingId } : undefined,
      }),
      providesTags: ['Farms'],
    }),
    createFarm: builder.mutation<Farm, CreateFarmInput>({
      query: (body) => ({ url: '/admin/farms', method: 'POST', body }),
      invalidatesTags: ['Farms', 'Holdings'],
    }),
    getRoleTemplates: builder.query<RoleTemplate[], void>({
      query: () => '/admin/roles',
      providesTags: ['Roles'],
    }),
    createRoleTemplate: builder.mutation<RoleTemplate, CreateRoleTemplateInput>({
      query: (body) => ({ url: '/admin/roles', method: 'POST', body }),
      invalidatesTags: ['Roles'],
    }),
    getAdminUsers: builder.query<User[], void>({
      query: () => '/admin/users',
      providesTags: ['Users'],
    }),
    createAdminUser: builder.mutation<User, CreateAdminUserInput>({
      query: (body) => ({ url: '/admin/users', method: 'POST', body }),
      invalidatesTags: ['Users'],
    }),
    assignUserAccess: builder.mutation<unknown, AssignUserAccessInput>({
      query: ({ userId, ...body }) => ({
        url: `/admin/users/${userId}/grants`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Users'],
    }),

    // Hierarchical Farm Structure
    getFarmUnits: builder.query<FarmUnit[], { farmId?: string } | void>({
      query: (params) => ({
        url: '/structure',
        params: params?.farmId ? { farmId: params.farmId } : undefined,
      }),
      providesTags: ['Structure'],
    }),
    createFarmUnit: builder.mutation<FarmUnit, CreateFarmUnitInput>({
      query: (body) => ({ url: '/structure', method: 'POST', body }),
      invalidatesTags: ['Structure'],
    }),
    updateFarmUnit: builder.mutation<
      FarmUnit,
      { id: string; data: UpdateFarmUnitInput }
    >({
      query: ({ id, data }) => ({
        url: `/structure/${id}`,
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: ['Structure'],
    }),
    deleteFarmUnit: builder.mutation<{ deleted: boolean; id: string }, string>({
      query: (id) => ({ url: `/structure/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Structure'],
    }),

    // Dictionaries
    getDictionaries: builder.query<
      DictionaryItem[],
      { type?: DictionaryType } | void
    >({
      query: (params) => ({
        url: '/dictionaries',
        params: params?.type ? { type: params.type } : undefined,
      }),
      providesTags: ['Dictionaries'],
    }),
    createDictionaryItem: builder.mutation<
      DictionaryItem,
      CreateDictionaryItemInput
    >({
      query: (body) => ({ url: '/dictionaries', method: 'POST', body }),
      invalidatesTags: ['Dictionaries'],
    }),
    deleteDictionaryItem: builder.mutation<
      { deleted: boolean; id: string },
      string
    >({
      query: (id) => ({ url: `/dictionaries/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Dictionaries'],
    }),

    // Inter-Farm Transfers
    getTransfers: builder.query<
      InterFarmTransfer[],
      { farmId?: string; status?: string } | void
    >({
      query: (params) => ({
        url: '/transfers',
        params: params ?? undefined,
      }),
      providesTags: ['Transfers'],
    }),
    createTransfer: builder.mutation<
      InterFarmTransfer,
      CreateInterFarmTransferInput
    >({
      query: (body) => ({ url: '/transfers', method: 'POST', body }),
      invalidatesTags: ['Transfers', 'Batches', 'Structure', 'Dashboard'],
    }),
    confirmTransfer: builder.mutation<
      { transfer: InterFarmTransfer; targetBatchId: string },
      { id: string; data: ConfirmInterFarmTransferInput }
    >({
      query: ({ id, data }) => ({
        url: `/transfers/${id}/confirm`,
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Transfers', 'Batches', 'Structure', 'Dashboard'],
    }),

    // Batches
    getBatches: builder.query<
      Batch[],
      { stage?: ProductionStage; farmId?: string } | void
    >({
      query: (params) => ({
        url: '/batches',
        params: params ?? undefined,
      }),
      providesTags: ['Batches'],
    }),
    getBatchDetail: builder.query<BatchDetail, string>({
      query: (id) => `/batches/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'BatchDetail', id }],
    }),
    createBatch: builder.mutation<Batch, CreateBatchInput>({
      query: (body) => ({ url: '/batches', method: 'POST', body }),
      invalidatesTags: ['Batches', 'Dashboard', 'Barns', 'Structure'],
    }),
    changeBatchStage: builder.mutation<
      Batch,
      { batchId: string; data: ChangeBatchStageInput }
    >({
      query: ({ batchId, data }) => ({
        url: `/batches/${batchId}/stage`,
        method: 'POST',
        body: data,
      }),
      invalidatesTags: (_res, _err, { batchId }) => [
        'Batches',
        'Dashboard',
        'Structure',
        { type: 'BatchDetail', id: batchId },
      ],
    }),
    moveAnimals: builder.mutation<{ moved: boolean; count: number }, MoveAnimalsInput>({
      query: (body) => ({ url: '/batches/move', method: 'POST', body }),
      invalidatesTags: ['Batches', 'BatchDetail', 'Structure', 'Dashboard'],
    }),
    transferBatchToFinishing: builder.mutation<
      { sourceBatch: Batch; targetBatch: Batch },
      { batchId: string; data: TransferToFinishingInput }
    >({
      query: ({ batchId, data }) => ({
        url: `/batches/${batchId}/transfer`,
        method: 'POST',
        body: data,
      }),
      invalidatesTags: (_res, _err, { batchId }) => [
        'Batches',
        'Dashboard',
        'Barns',
        'Structure',
        { type: 'BatchDetail', id: batchId },
      ],
    }),
    recordWeight: builder.mutation<
      WeightRecord,
      { batchId: string; data: WeightRecordInput }
    >({
      query: ({ batchId, data }) => ({
        url: `/batches/${batchId}/weights`,
        method: 'POST',
        body: data,
      }),
      invalidatesTags: (_res, _err, { batchId }) => [
        'Batches',
        'Dashboard',
        { type: 'BatchDetail', id: batchId },
      ],
    }),
    recordFeed: builder.mutation<
      FeedRecord,
      { batchId: string; data: FeedRecordInput }
    >({
      query: ({ batchId, data }) => ({
        url: `/batches/${batchId}/feeds`,
        method: 'POST',
        body: data,
      }),
      invalidatesTags: (_res, _err, { batchId }) => [
        'Batches',
        'Dashboard',
        { type: 'BatchDetail', id: batchId },
      ],
    }),
    recordMortality: builder.mutation<
      MortalityRecord,
      { batchId: string; data: MortalityRecordInput }
    >({
      query: ({ batchId, data }) => ({
        url: `/batches/${batchId}/mortality`,
        method: 'POST',
        body: data,
      }),
      invalidatesTags: (_res, _err, { batchId }) => [
        'Batches',
        'Dashboard',
        'Barns',
        'Structure',
        { type: 'BatchDetail', id: batchId },
      ],
    }),
    recordMedicalEvent: builder.mutation<
      MedicalEvent,
      { batchId: string; data: MedicalEventInput }
    >({
      query: ({ batchId, data }) => ({
        url: `/batches/${batchId}/medical`,
        method: 'POST',
        body: data,
      }),
      invalidatesTags: (_res, _err, { batchId }) => [
        'Dashboard',
        { type: 'BatchDetail', id: batchId },
      ],
    }),
    syncOfflineMutations: builder.mutation<
      {
        syncedIds: string[];
        failed: Array<{ clientMutationId: string; error: string }>;
      },
      { mutations: OfflineMutation[] }
    >({
      query: (body) => ({
        url: '/sync/offline',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Batches', 'Dashboard', 'Barns', 'BatchDetail', 'Structure'],
    }),
  }),
});

export const {
  useLoginMutation,
  useRegisterMutation,
  useGetDashboardKpiQuery,
  useGetBarnsQuery,
  useGetHoldingsQuery,
  useCreateHoldingMutation,
  useGetFarmsQuery,
  useCreateFarmMutation,
  useGetRoleTemplatesQuery,
  useCreateRoleTemplateMutation,
  useGetAdminUsersQuery,
  useCreateAdminUserMutation,
  useAssignUserAccessMutation,
  useGetFarmUnitsQuery,
  useCreateFarmUnitMutation,
  useUpdateFarmUnitMutation,
  useDeleteFarmUnitMutation,
  useGetDictionariesQuery,
  useCreateDictionaryItemMutation,
  useDeleteDictionaryItemMutation,
  useGetTransfersQuery,
  useCreateTransferMutation,
  useConfirmTransferMutation,
  useGetBatchesQuery,
  useGetBatchDetailQuery,
  useCreateBatchMutation,
  useChangeBatchStageMutation,
  useMoveAnimalsMutation,
  useTransferBatchToFinishingMutation,
  useRecordWeightMutation,
  useRecordFeedMutation,
  useRecordMortalityMutation,
  useRecordMedicalEventMutation,
  useSyncOfflineMutationsMutation,
} = farmApi;
