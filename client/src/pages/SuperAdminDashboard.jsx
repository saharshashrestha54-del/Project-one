import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import DashboardLayout from "../components/layout/DashboardLayout";
import ConfirmationModal from "../components/ConfirmationModal";
import {
  getSuperAdminAnalytics,
  getSuperAdminTenants,
  getSuperAdminSettings,
  updateSuperAdminSettings,
  toggleTenantStatus,
  getSuperAdminAuditLogs,
} from "../api/superAdminActions";

function SuperAdminDashboard() {
  const dispatch = useDispatch();
  const [activeTab, setActiveTab] = useState("analytics");

  const { tenants, auditLogs, loading, settings, analytics } = useSelector(
    (state) => state.superAdmin
  );

  const [localSettings, setLocalSettings] = useState({ tds_rate: 15, cit_rate: 10, ssf_employee_rate: 11, ssf_employer_rate: 20 });
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    dispatch(getSuperAdminAnalytics());
    dispatch(getSuperAdminSettings());
  }, [dispatch]);

  useEffect(() => {
    if (activeTab === "tenants") {
      dispatch(getSuperAdminTenants());
    } else if (activeTab === "audit") {
      dispatch(getSuperAdminAuditLogs());
    }
  }, [activeTab, dispatch]);

  useEffect(() => {
    if (settings) {
      setLocalSettings(settings);
    }
  }, [settings]);

  const [showSaveRatesConfirm, setShowSaveRatesConfirm] = useState(false);

  const handleSaveRatesClick = (e) => {
    e.preventDefault();
    setShowSaveRatesConfirm(true);
  };

  const handleConfirmSaveRates = async () => {
    setShowSaveRatesConfirm(false);
    setSavingSettings(true);
    const success = await dispatch(updateSuperAdminSettings(localSettings));
    if (success) {
      dispatch(getSuperAdminAnalytics());
    }
    setSavingSettings(false);
  };

  const [confirmToggleTenantId, setConfirmToggleTenantId] = useState(null);
  const [confirmToggleStatus, setConfirmToggleStatus] = useState(null);
  const [confirmToggleName, setConfirmToggleName] = useState("");
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  const handleToggleTenant = (tenantId, currentStatus, tenantName) => {
    setConfirmToggleTenantId(tenantId);
    setConfirmToggleStatus(currentStatus);
    setConfirmToggleName(tenantName);
    setShowConfirmModal(true);
  };

  const handleConfirmToggleTenant = async () => {
    if (confirmToggleTenantId !== null) {
      await dispatch(toggleTenantStatus(confirmToggleTenantId, !confirmToggleStatus));
      setShowConfirmModal(false);
      setConfirmToggleTenantId(null);
      setConfirmToggleStatus(null);
      setConfirmToggleName("");
    }
  };

  return (
    <DashboardLayout>
      <div className="topbar">
        <div className="topbar-title">Super Admin Control Hub</div>
        <div>
          <span className="logo-sub">Global System Config (Redux Managed)</span>
        </div>
      </div>

      <div className="page-content">
        <div className="tabs mb-20 super-tabs">
          <button
            className={`btn ${activeTab === "analytics" ? "btn-gold" : "btn-outline"} btn-sm`}
            onClick={() => setActiveTab("analytics")}
          >
            Overview & Settings
          </button>
          <button
            className={`btn ${activeTab === "tenants" ? "btn-gold" : "btn-outline"} btn-sm`}
            onClick={() => setActiveTab("tenants")}
          >
            Manage Tenants
          </button>
          <button
            className={`btn ${activeTab === "audit" ? "btn-gold" : "btn-outline"} btn-sm`}
            onClick={() => setActiveTab("audit")}
          >
            System Audit Logs
          </button>
        </div>

        {activeTab === "analytics" && (
          <div>
            <div className="stats-grid mb-20">
              <div className="stat-card">
                <div className="stat-value super-stat-violet">
                  {analytics?.totalTenants ?? "..."}
                </div>
                <div className="stat-label">Total Tenants (Admins)</div>
                <div className="stat-change up">Active Accounts</div>
              </div>
              <div className="stat-card">
                <div className="stat-value super-stat-gold">
                  {analytics?.activeEmployees ?? "..."} / {analytics?.totalEmployees ?? "..."}
                </div>
                <div className="stat-label">Active / Total Employees</div>
                <div className="stat-change up">Cross-tenant count</div>
              </div>
              <div className="stat-card">
                <div className="stat-value super-stat-blue">
                  NRs {(analytics?.totalPlatformPayroll ?? 0).toLocaleString()}
                </div>
                <div className="stat-label">Platform Monthly Payroll</div>
                <div className="stat-change up">All active employees</div>
              </div>
              <div className="stat-card">
                <div className="stat-value super-stat-green">
                  {analytics?.totalPayrollRuns ?? "..."}
                </div>
                <div className="stat-label">Total Payroll Runs</div>
                <div className="stat-change up">Processed</div>
              </div>
            </div>

            <div className="grid-2 mb-20">
              <div className="card">
                <div className="card-header">
                  <div className="card-title">Tenant Employee Share & Payroll</div>
                </div>
                {analytics?.tenantBreakdown?.map((t, index) => {
                  const bgClasses = ['bg-violet', 'bg-gold', 'bg-blue', 'bg-orange', 'bg-green'];
                  const bgClass = bgClasses[index % bgClasses.length];
                  const totalPlatformEmployees = analytics?.totalEmployees || 1;
                  const pctValue = Math.min(Math.round((t.employeeCount / totalPlatformEmployees) * 100), 100);
                  const pct = `${pctValue}%`;
                  return (
                    <div key={t.id} className="mb-12">
                      <div className="flex-between-center text-xs mb-4">
                        <span className="text-normal">{t.name} ({t.employeeCount} active)</span>
                        <span className="text-main">NRs {t.totalPayroll.toLocaleString()}</span>
                      </div>
                      <div className="progress">
                        <div
                          style={{ '--width': pct }}
                          className={`prog-fill ${bgClass}`}
                        ></div>
                      </div>
                    </div>
                  );
                })}
                {(!analytics?.tenantBreakdown || analytics.tenantBreakdown.length === 0) && (
                  <p className="text-sm super-empty-text">No tenant data found.</p>
                )}
              </div>

              <div className="card">
                <div className="card-header">
                  <div className="card-title">Manage Global Tax & SSF Rates</div>
                </div>
                <form onSubmit={handleSaveRatesClick}>
                  <div className="input-group mb-16">
                    <label className="input-label">Manual TDS Rate (%)</label>
                    <input
                      type="number"
                      step="0.01"
                      className="input"
                      value={localSettings.tds_rate}
                      onChange={(e) => setLocalSettings({ ...localSettings, tds_rate: e.target.value })}
                      required
                    />
                  </div>
                  <div className="input-group mb-16">
                    <label className="input-label">Manual CIT Deduction Rate (%)</label>
                    <input
                      type="number"
                      step="0.01"
                      className="input"
                      value={localSettings.cit_rate}
                      onChange={(e) => setLocalSettings({ ...localSettings, cit_rate: e.target.value })}
                      required
                    />
                  </div>
                  <div className="grid-2 mb-16">
                    <div className="input-group">
                      <label className="input-label">Global SSF Employee Rate (%)</label>
                      <input
                        type="number"
                        step="0.01"
                        className="input"
                        value={localSettings.ssf_employee_rate}
                        onChange={(e) => setLocalSettings({ ...localSettings, ssf_employee_rate: e.target.value })}
                        required
                      />
                    </div>
                    <div className="input-group">
                      <label className="input-label">Global SSF Employer Rate (%)</label>
                      <input
                        type="number"
                        step="0.01"
                        className="input"
                        value={localSettings.ssf_employer_rate}
                        onChange={(e) => setLocalSettings({ ...localSettings, ssf_employer_rate: e.target.value })}
                        required
                      />
                    </div>
                  </div>
                  <button type="submit" className="btn btn-gold btn-sm" disabled={savingSettings}>
                    {savingSettings ? "Updating Rates..." : "Apply Rates Globally"}
                  </button>
                </form>
              </div>
            </div>

            <div className="grid-2 mb-20">
              <div className="card">
                <div className="card-header">
                  <div className="card-title">Recent System Activities</div>
                </div>
                {analytics?.recentLogs?.length > 0 ? (
                  analytics.recentLogs.map((log) => (
                    <div key={log.id} className="alert-item mb-8">
                      <div className="alert-dot super-alert-violet"></div>
                      <div className="super-alert-content">
                        <p className="super-alert-text">
                          <strong>{log.users?.name || "System"}</strong> performed{" "}
                          <code>{log.action}</code> on <code>{log.entity}</code>
                        </p>
                        <span className="super-alert-time">
                          {new Date(log.created_at).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-sm super-empty-text">
                    No recent log records found.
                  </p>
                )}
              </div>

              <div className="card">
                <div className="card-header">
                  <div className="card-title">Platform Settings & Health</div>
                  <span className="badge badge-green">Healthy</span>
                </div>
                <div className="flex-column gap-16 mt-12">
                  <div className="flex-between-center text-xs">
                    <span className="text-muted">Global TDS Rate</span>
                    <span className="text-semibold text-gold">{localSettings.tds_rate}%</span>
                  </div>
                  <div className="flex-between-center text-xs">
                    <span className="text-muted">Global CIT Rate</span>
                    <span className="text-semibold text-gold">{localSettings.cit_rate}%</span>
                  </div>
                  <div className="flex-between-center text-xs">
                    <span className="text-muted">Global SSF Employee Rate</span>
                    <span className="text-semibold text-gold">{localSettings.ssf_employee_rate}%</span>
                  </div>
                  <div className="flex-between-center text-xs">
                    <span className="text-muted">Global SSF Employer Rate</span>
                    <span className="text-semibold text-gold">{localSettings.ssf_employer_rate}%</span>
                  </div>
                  <div className="flex-between-center text-xs border-top-1 pt-12">
                    <span className="text-muted">Overall Services Status</span>
                    <span className="badge badge-green">All Systems Operational</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "tenants" && (
          <div className="card">
            <div className="card-header">
              <div className="card-title">All Platform Tenants</div>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Administrator</th>
                    <th>Organization Name</th>
                    <th>Email Address</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Joined At</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {tenants.map((tenant) => (
                    <tr key={tenant.id}>
                      <td>{tenant.name}</td>
                      <td>
                        <span className="badge badge-violet">{tenant.organization_name}</span>
                      </td>
                      <td>{tenant.email}</td>
                      <td>
                        <span className="badge badge-amber">{tenant.role}</span>
                      </td>
                      <td>
                        <span className={`badge ${tenant.is_active ? "badge-green" : "badge-red"}`}>
                          {tenant.is_active ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td>{new Date(tenant.created_at).toLocaleDateString()}</td>
                      <td>
                        <button
                          onClick={() => handleToggleTenant(tenant.id, tenant.is_active, tenant.organization_name || tenant.name)}
                          className={`btn ${tenant.is_active ? "btn-outline" : "btn-gold"} btn-sm super-btn-action`}
                        >
                          {tenant.is_active ? "Deactivate" : "Activate"}
                        </button>
                      </td>
                    </tr>
                  ))}
                  {tenants.length === 0 && !loading && (
                    <tr>
                      <td colSpan="6" className="table-cell-empty">
                        No tenants registered yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

{activeTab === "audit" && (
          <div className="card">
            <div className="card-header">
              <div className="card-title">System-wide Security Audit Trail</div>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Performed By</th>
                    <th>Action Type</th>
                    <th>Entity</th>
                    <th>Entity ID</th>
                    <th>Metadata Payload</th>
                    <th>Logged At</th>
                  </tr>
                </thead>
                <tbody>
                  {auditLogs.map((log) => (
                    <tr key={log.id}>
                      <td>
                        <div>
                          <strong>{log.users?.name || "System"}</strong>
                        </div>
                        <div className="super-audit-user-email">
                          {log.users?.email || ""}
                        </div>
                      </td>
                      <td>
                        <code className="super-audit-code">
                          {log.action}
                        </code>
                      </td>
                      <td>{log.entity}</td>
                      <td>{log.entity_id ?? "-"}</td>
                      <td>
                        <pre className="super-audit-pre">
                          {log.metadata ? JSON.stringify(log.metadata) : "{}"}
                        </pre>
                      </td>
                      <td>{new Date(log.created_at).toLocaleString()}</td>
                    </tr>
                  ))}
                  {auditLogs.length === 0 && !loading && (
                    <tr>
                      <td colSpan="6" className="table-cell-empty">
                        Audit trail is empty.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
      <ConfirmationModal
        isOpen={showConfirmModal}
        onClose={() => { setShowConfirmModal(false); setConfirmToggleTenantId(null); setConfirmToggleStatus(null); setConfirmToggleName(""); }}
        onConfirm={handleConfirmToggleTenant}
        title={confirmToggleStatus ? "Deactivate Organization Account" : "Activate Organization Account"}
        message={`Are you sure you want to ${confirmToggleStatus ? "deactivate" : "activate"} the organization account for "${confirmToggleName}"? ${confirmToggleStatus ? "Deactivating will prevent all employees and administrators of this organization from logging in." : "Activating will restore system access for all employees and administrators of this organization."}`}
        confirmText={confirmToggleStatus ? "Deactivate" : "Activate"}
        cancelText="Cancel"
        type={confirmToggleStatus ? "danger" : "info"}
      />
      <ConfirmationModal
        isOpen={showSaveRatesConfirm}
        onClose={() => setShowSaveRatesConfirm(false)}
        onConfirm={handleConfirmSaveRates}
        title="Apply Tax & CIT Rates Globally"
        message={`Are you sure you want to update global tax and deduction configurations? This will apply TDS Rate of ${localSettings.tds_rate}%, CIT Rate of ${localSettings.cit_rate}%, SSF Employee Rate of ${localSettings.ssf_employee_rate}%, and SSF Employer Rate of ${localSettings.ssf_employer_rate}% to payroll processing across all tenants in the system.`}
        confirmText="Apply Rates"
        cancelText="Cancel"
        type="warning"
      />
    </DashboardLayout>
  );
}

export default SuperAdminDashboard;
