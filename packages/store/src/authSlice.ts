import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { AuthResponse, User } from '@farm/types';

export interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  selectedHoldingId: string | null;
  selectedFarmId: string | null;
}

const initialState: AuthState = {
  user: null,
  accessToken: null,
  refreshToken: null,
  isAuthenticated: false,
  selectedHoldingId: null,
  selectedFarmId: null,
};

export const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials: (state, action: PayloadAction<AuthResponse>) => {
      state.user = action.payload.user;
      state.accessToken = action.payload.accessToken;
      state.refreshToken = action.payload.refreshToken;
      state.isAuthenticated = true;
    },
    setAccessToken: (state, action: PayloadAction<string>) => {
      state.accessToken = action.payload;
    },
    setScope: (
      state,
      action: PayloadAction<{
        holdingId: string | null;
        farmId: string | null;
      }>,
    ) => {
      state.selectedHoldingId = action.payload.holdingId;
      state.selectedFarmId = action.payload.farmId;
    },
    logout: (state) => {
      state.user = null;
      state.accessToken = null;
      state.refreshToken = null;
      state.isAuthenticated = false;
      state.selectedHoldingId = null;
      state.selectedFarmId = null;
    },
  },
});

export const { setCredentials, setAccessToken, setScope, logout } =
  authSlice.actions;
export default authSlice.reducer;
