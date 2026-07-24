import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  analytics: null,
  tenants: [],
  employees: [],
  settings: { tds_rate: 15, cit_rate: 10 },
  auditLogs: [],
  loading: false,
  error: null,
};

const superAdminSlice = createSlice({
  name: "superAdmin",
  initialState,
  reducers: {
    superAdminStart: (state) => {
      state.loading = true;
      state.error = null;
    },
    superAdminFailure: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },
    fetchAnalyticsSuccess: (state, action) => {
      state.loading = false;
      state.analytics = action.payload;
    },
    fetchTenantsSuccess: (state, action) => {
      state.loading = false;
      state.tenants = action.payload;
    },
    fetchEmployeesSuccess: (state, action) => {
      state.loading = false;
      state.employees = action.payload;
    },
    fetchSettingsSuccess: (state, action) => {
      state.loading = false;
      state.settings = action.payload;
    },
    fetchAuditLogsSuccess: (state, action) => {
      state.loading = false;
      state.auditLogs = action.payload;
    },
    updateSettingsSuccess: (state, action) => {
      state.settings = action.payload;
    },
    updateTenantStatusInList: (state, action) => {
      const index = state.tenants.findIndex((t) => t.id === action.payload.id);
      if (index !== -1) {
        state.tenants[index].is_active = action.payload.is_active;
      }
    },
  },
});

export const {
  superAdminStart,
  superAdminFailure,
  fetchAnalyticsSuccess,
  fetchTenantsSuccess,
  fetchEmployeesSuccess,
  fetchSettingsSuccess,
  fetchAuditLogsSuccess,
  updateSettingsSuccess,
  updateTenantStatusInList,
} = superAdminSlice.actions;

export default superAdminSlice.reducer;
