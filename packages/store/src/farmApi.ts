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
  FeedRecord,
  MedicalEvent,
  MortalityRecord,
  OfflineMutation,
  ProductionStage,
  WeightRecord,
} from '@farm/types';
import type {
  CreateBatchInput,
  FeedRecordInput,
  LoginInput,
  MedicalEventInput,
  MortalityRecordInput,
  RegisterInput,
  TransferToFinishingInput,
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
  tagTypes: ['Dashboard', 'Batches', 'BatchDetail', 'Barns'],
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
    getBatches: builder.query<Batch[], { stage?: ProductionStage } | void>({
      query: (params) => ({
        url: '/batches',
        params: params?.stage ? { stage: params.stage } : undefined,
      }),
      providesTags: ['Batches'],
    }),
    getBatchDetail: builder.query<BatchDetail, string>({
      query: (id) => `/batches/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'BatchDetail', id }],
    }),
    createBatch: builder.mutation<Batch, CreateBatchInput>({
      query: (body) => ({ url: '/batches', method: 'POST', body }),
      invalidatesTags: ['Batches', 'Dashboard', 'Barns'],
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
      { syncedIds: string[]; failed: Array<{ clientMutationId: string; error: string }> },
      { mutations: OfflineMutation[] }
    >({
      query: (body) => ({
        url: '/sync/offline',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Batches', 'Dashboard', 'Barns', 'BatchDetail'],
    }),
  }),
});

export const {
  useLoginMutation,
  useRegisterMutation,
  useGetDashboardKpiQuery,
  useGetBarnsQuery,
  useGetBatchesQuery,
  useGetBatchDetailQuery,
  useCreateBatchMutation,
  useTransferBatchToFinishingMutation,
  useRecordWeightMutation,
  useRecordFeedMutation,
  useRecordMortalityMutation,
  useRecordMedicalEventMutation,
  useSyncOfflineMutationsMutation,
} = farmApi;
