import API from "./config";
import toast from "react-hot-toast";
import {
  superAdminStart,
  superAdminFailure,
  fetchAnalyticsSuccess,
  fetchTenantsSuccess,
  fetchEmployeesSuccess,
  fetchSettingsSuccess,
  fetchAuditLogsSuccess,
  updateSettingsSuccess,
  updateTenantStatusInList,
} from "../features/superAdmin/superAdminSlice";

export const getSuperAdminAnalytics = () => async (dispatch) => {
  dispatch(superAdminStart());
  try {
    const res = await API.get("/superadmin/analytics");
    dispatch(fetchAnalyticsSuccess(res.data));
  } catch (err) {
    const errMsg = err.message || "Failed to load analytics";
    dispatch(superAdminFailure(errMsg));
    toast.error(errMsg);
  }
};

export const getSuperAdminTenants = () => async (dispatch) => {
  dispatch(superAdminStart());
  try {
    const res = await API.get("/superadmin/tenants");
    dispatch(fetchTenantsSuccess(res.data));
  } catch (err) {
    const errMsg = err.message || "Failed to load tenants";
    dispatch(superAdminFailure(errMsg));
    toast.error(errMsg);
  }
};

export const getSuperAdminEmployees = () => async (dispatch) => {
  dispatch(superAdminStart());
  try {
    const res = await API.get("/superadmin/employees");
    dispatch(fetchEmployeesSuccess(res.data));
  } catch (err) {
    const errMsg = err.message || "Failed to load employees";
    dispatch(superAdminFailure(errMsg));
    toast.error(errMsg);
  }
};

export const getSuperAdminSettings = () => async (dispatch) => {
  dispatch(superAdminStart());
  try {
    const res = await API.get("/superadmin/settings");
    dispatch(fetchSettingsSuccess(res.data));
  } catch (err) {
    const errMsg = err.message || "Failed to load settings";
    dispatch(superAdminFailure(errMsg));
    toast.error(errMsg);
  }
};

export const updateSuperAdminSettings = (rates) => async (dispatch) => {
  try {
    const res = await API.put("/superadmin/settings", rates);
    dispatch(updateSettingsSuccess(res.data.settings));
    toast.success("Settings updated globally");
    return true;
  } catch (err) {
    const errMsg = err.message || "Failed to update rates";
    toast.error(errMsg);
    return false;
  }
};

export const toggleTenantStatus = (id, is_active) => async (dispatch) => {
  try {
    const res = await API.put(`/superadmin/tenants/${id}/status`, { is_active });
    dispatch(updateTenantStatusInList(res.data));
    toast.success(`Tenant ${is_active ? "activated" : "deactivated"} successfully`);
    return true;
  } catch (err) {
    const errMsg = err.message || "Failed to toggle status";
    toast.error(errMsg);
    return false;
  }
};

export const getSuperAdminAuditLogs = () => async (dispatch) => {
  dispatch(superAdminStart());
  try {
    const res = await API.get("/superadmin/audit-logs");
    dispatch(fetchAuditLogsSuccess(res.data));
  } catch (err) {
    const errMsg = err.message || "Failed to load audit logs";
    dispatch(superAdminFailure(errMsg));
    toast.error(errMsg);
  }
};

