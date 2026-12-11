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
  BatchMovement,
  ClientPlatform,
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
  SaleRecord,
  User,
  WeightRecord,
} from '@farm/types';
import type {
  AssignUserAccessInput,
  BatchMovementInput,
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
  SaleRecordInput,
  TransferToFinishingInput,
  UpdateFarmUnitInput,
  WeightRecordInput,
} from '@farm/validation';

let configuredBaseUrl = 'http://localhost:4000';
let configuredPlatform: ClientPlatform = 'WEB';

export function setApiBaseUrl(url: string): void {
  configuredBaseUrl = url.replace(/\/+$/, '');
}

export function setClientPlatform(platform: ClientPlatform): void {
  configuredPlatform = platform;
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
      headers.set('x-client-platform', configuredPlatform);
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
    getDashboardKpi: builder.query<
      DashboardKpi,
      { holdingId?: string; farmId?: string } | void
    >({
      query: (params) => ({
        url: '/dashboard/kpi',
        params: params ?? undefined,
      }),
      providesTags: ['Dashboard'],
    }),
    getBarns: builder.query<Barn[], void>({
      query: () => '/barns',
      providesTags: ['Barns'],
    }),

    // Admin: Holdings, Farms, Roles, Users (Full CRUD)
    getHoldings: builder.query<Holding[], void>({
      query: () => '/admin/holdings',
      providesTags: ['Holdings'],
    }),
    createHolding: builder.mutation<Holding, CreateHoldingInput>({
      query: (body) => ({ url: '/admin/holdings', method: 'POST', body }),
      invalidatesTags: ['Holdings'],
    }),
    updateHolding: builder.mutation<
      Holding,
      { id: string; data: Partial<CreateHoldingInput> }
    >({
      query: ({ id, data }) => ({
        url: `/admin/holdings/${id}`,
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: ['Holdings', 'Farms'],
    }),
    deleteHolding: builder.mutation<{ deleted: boolean }, string>({
      query: (id) => ({ url: `/admin/holdings/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Holdings', 'Farms'],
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
    updateFarm: builder.mutation<
      Farm,
      { id: string; data: Partial<CreateFarmInput> }
    >({
      query: ({ id, data }) => ({
        url: `/admin/farms/${id}`,
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: ['Farms', 'Holdings'],
    }),
    deleteFarm: builder.mutation<{ deleted: boolean }, string>({
      query: (id) => ({ url: `/admin/farms/${id}`, method: 'DELETE' }),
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
    updateRoleTemplate: builder.mutation<
      RoleTemplate,
      { id: string; data: Partial<CreateRoleTemplateInput> }
    >({
      query: ({ id, data }) => ({
        url: `/admin/roles/${id}`,
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: ['Roles', 'Users'],
    }),
    deleteRoleTemplate: builder.mutation<{ deleted: boolean }, string>({
      query: (id) => ({ url: `/admin/roles/${id}`, method: 'DELETE' }),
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
    updateAdminUser: builder.mutation<
      User,
      {
        id: string;
        data: {
          fullName?: string;
          shortName?: string;
          phone?: string;
          email?: string;
          accessLevel?: User['accessLevel'];
        };
      }
    >({
      query: ({ id, data }) => ({
        url: `/admin/users/${id}`,
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: ['Users'],
    }),
    deleteAdminUser: builder.mutation<{ deleted: boolean }, string>({
      query: (id) => ({ url: `/admin/users/${id}`, method: 'DELETE' }),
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
    deleteUserGrant: builder.mutation<{ deleted: boolean }, string>({
      query: (grantId) => ({
        url: `/admin/grants/${grantId}`,
        method: 'DELETE',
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

    // Dictionaries (Full CRUD)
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
    updateDictionaryItem: builder.mutation<
      DictionaryItem,
      { id: string; data: Partial<CreateDictionaryItemInput> }
    >({
      query: ({ id, data }) => ({
        url: `/dictionaries/${id}`,
        method: 'PATCH',
        body: data,
      }),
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
      { farmId?: string; holdingId?: string; status?: string } | void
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
      invalidatesTags: ['Transfers', 'Batches', 'BatchDetail', 'Structure', 'Dashboard'],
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
      invalidatesTags: ['Transfers', 'Batches', 'BatchDetail', 'Structure', 'Dashboard'],
    }),

    // Batches + All Sub-Records (Weights, Feeds, Mortalities, Sales, Movements)
    getBatches: builder.query<
      Batch[],
      { stage?: ProductionStage; farmId?: string; holdingId?: string } | void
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
    createBatchMovement: builder.mutation<BatchMovement, BatchMovementInput>({
      query: (body) => ({ url: '/batches/movements', method: 'POST', body }),
      invalidatesTags: ['Batches', 'BatchDetail', 'Structure', 'Dashboard'],
    }),
    updateBatchMovement: builder.mutation<
      BatchMovement,
      { id: string; data: Partial<BatchMovementInput> }
    >({
      query: ({ id, data }) => ({
        url: `/batches/movements/${id}`,
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: ['Batches', 'BatchDetail', 'Structure', 'Dashboard'],
    }),
    deleteBatchMovement: builder.mutation<{ deleted: boolean }, string>({
      query: (id) => ({ url: `/batches/movements/${id}`, method: 'DELETE' }),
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
    updateWeight: builder.mutation<
      WeightRecord,
      { id: string; batchId: string; data: Partial<WeightRecordInput> }
    >({
      query: ({ id, data }) => ({
        url: `/batches/weights/${id}`,
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: (_res, _err, { batchId }) => [
        'Batches',
        'Dashboard',
        { type: 'BatchDetail', id: batchId },
      ],
    }),
    deleteWeight: builder.mutation<
      { deleted: boolean },
      { id: string; batchId: string }
    >({
      query: ({ id }) => ({
        url: `/batches/weights/${id}`,
        method: 'DELETE',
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
    updateFeed: builder.mutation<
      FeedRecord,
      { id: string; batchId: string; data: Partial<FeedRecordInput> }
    >({
      query: ({ id, data }) => ({
        url: `/batches/feeds/${id}`,
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: (_res, _err, { batchId }) => [
        'Batches',
        'Dashboard',
        { type: 'BatchDetail', id: batchId },
      ],
    }),
    deleteFeed: builder.mutation<
      { deleted: boolean },
      { id: string; batchId: string }
    >({
      query: ({ id }) => ({ url: `/batches/feeds/${id}`, method: 'DELETE' }),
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
    updateMortality: builder.mutation<
      MortalityRecord,
      { id: string; batchId: string; data: Partial<MortalityRecordInput> }
    >({
      query: ({ id, data }) => ({
        url: `/batches/mortality/${id}`,
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: (_res, _err, { batchId }) => [
        'Batches',
        'Dashboard',
        'Structure',
        { type: 'BatchDetail', id: batchId },
      ],
    }),
    deleteMortality: builder.mutation<
      { deleted: boolean },
      { id: string; batchId: string }
    >({
      query: ({ id }) => ({
        url: `/batches/mortality/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_res, _err, { batchId }) => [
        'Batches',
        'Dashboard',
        'Structure',
        { type: 'BatchDetail', id: batchId },
      ],
    }),

    recordSale: builder.mutation<
      SaleRecord,
      { batchId: string; data: SaleRecordInput }
    >({
      query: ({ batchId, data }) => ({
        url: `/batches/${batchId}/sales`,
        method: 'POST',
        body: data,
      }),
      invalidatesTags: (_res, _err, { batchId }) => [
        'Batches',
        'Dashboard',
        { type: 'BatchDetail', id: batchId },
      ],
    }),
    updateSale: builder.mutation<
      SaleRecord,
      { id: string; batchId: string; data: Partial<SaleRecordInput> }
    >({
      query: ({ id, data }) => ({
        url: `/batches/sales/${id}`,
        method: 'PATCH',
        body: data,
      }),
      invalidatesTags: (_res, _err, { batchId }) => [
        'Batches',
        'Dashboard',
        { type: 'BatchDetail', id: batchId },
      ],
    }),
    deleteSale: builder.mutation<
      { deleted: boolean },
      { id: string; batchId: string }
    >({
      query: ({ id }) => ({ url: `/batches/sales/${id}`, method: 'DELETE' }),
      invalidatesTags: (_res, _err, { batchId }) => [
        'Batches',
        'Dashboard',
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
  useUpdateHoldingMutation,
  useDeleteHoldingMutation,
  useGetFarmsQuery,
  useCreateFarmMutation,
  useUpdateFarmMutation,
  useDeleteFarmMutation,
  useGetRoleTemplatesQuery,
  useCreateRoleTemplateMutation,
  useUpdateRoleTemplateMutation,
  useDeleteRoleTemplateMutation,
  useGetAdminUsersQuery,
  useCreateAdminUserMutation,
  useUpdateAdminUserMutation,
  useDeleteAdminUserMutation,
  useAssignUserAccessMutation,
  useDeleteUserGrantMutation,
  useGetFarmUnitsQuery,
  useCreateFarmUnitMutation,
  useUpdateFarmUnitMutation,
  useDeleteFarmUnitMutation,
  useGetDictionariesQuery,
  useCreateDictionaryItemMutation,
  useUpdateDictionaryItemMutation,
  useDeleteDictionaryItemMutation,
  useGetTransfersQuery,
  useCreateTransferMutation,
  useConfirmTransferMutation,
  useGetBatchesQuery,
  useGetBatchDetailQuery,
  useCreateBatchMutation,
  useChangeBatchStageMutation,
  useMoveAnimalsMutation,
  useCreateBatchMovementMutation,
  useUpdateBatchMovementMutation,
  useDeleteBatchMovementMutation,
  useTransferBatchToFinishingMutation,
  useRecordWeightMutation,
  useUpdateWeightMutation,
  useDeleteWeightMutation,
  useRecordFeedMutation,
  useUpdateFeedMutation,
  useDeleteFeedMutation,
  useRecordMortalityMutation,
  useUpdateMortalityMutation,
  useDeleteMortalityMutation,
  useRecordSaleMutation,
  useUpdateSaleMutation,
  useDeleteSaleMutation,
  useRecordMedicalEventMutation,
  useSyncOfflineMutationsMutation,
} = farmApi;
