import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { lazy, Suspense } from 'react'
import ProtectedRoutes from './routes/ProtectedRoutes'
import RoleProtectedRoute from './routes/RoleProtectedRoute'

const Register = lazy(() => import('./pages/Register'))
const OtpVerification = lazy(() => import('./pages/OtpVerification'))
const Login = lazy(() => import('./pages/Login'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const MainDashboard = lazy(() => import('./pages/MainDashboard'))
const Employees = lazy(() => import('./pages/Employees'))
const EmployeeDetail = lazy(() => import('./pages/EmployeeDetail'))
const Leave = lazy(() => import('./pages/Leave'))
const LeaveApprovals = lazy(() => import('./pages/LeaveApprovals'))
const LeaveSettlements = lazy(() => import('./pages/LeaveSettlements'))
const MySalaries = lazy(() => import('./pages/MySalaries'))
const MyAttendance = lazy(() => import('./pages/MyAttendance'))
const PayrollRun = lazy(() => import('./pages/PayrollRun'))
const Salaries = lazy(() => import('./pages/Salaries'))
const Payroll = lazy(() => import('./pages/Payroll'))
const Profile = lazy(() => import('./pages/Profile'))
const Plans = lazy(() => import('./pages/Plans'))
const Settings = lazy(() => import('./pages/Settings'))
const AttendanceOverview = lazy(() => import('./pages/AttendanceOverview'))
const Shifts = lazy(() => import('./pages/Shifts'))
const AuditLogs = lazy(() => import('./pages/AuditLogs'))
const LeaveManagement = lazy(() => import('./pages/LeaveManagement'))
const Allowances = lazy(() => import('./pages/Allowances'))

const ADMIN_ROLES       = ['ADMIN', 'HR', 'SUPER_ADMIN', 'DEPARTMENT_HEAD']
const SALARY_ROLES      = ['ADMIN', 'HR', 'SUPER_ADMIN']
const EMPLOYEE_ROLES    = ['EMPLOYEE']

function PageLoader() {
  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
      Loading…
    </div>
  )
}

function App() {
  const { isAuthenticated } = useSelector((state) => state.auth)

  return (
    <BrowserRouter>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path='/register' element={<Register />} />
          <Route path='/verify-otp' element={<OtpVerification />} />
          <Route path='/login' element={!isAuthenticated ? <Login /> : <Navigate to='/dashboard' />} />
          <Route path='/mainDashboard' element={<MainDashboard />} />
          <Route path='/' element={<Navigate to='/mainDashboard' />} />

          {}
          <Route element={<ProtectedRoutes />}>
            <Route path='/dashboard' element={<Dashboard />} />
            <Route path='/profile' element={<Profile />} />
            <Route path='/plans' element={<Plans />} />
            <Route path='/settings' element={<Settings />} />
          </Route>

          {}
          <Route element={<RoleProtectedRoute allowedRoles={ADMIN_ROLES} />}>
            <Route path='/employees' element={<Employees />} />
            <Route path='/employees/:id' element={<EmployeeDetail />} />
            <Route path='/shifts' element={<Shifts />} />
            <Route path='/leave-approvals' element={<LeaveApprovals />} />
            <Route path='/attendance' element={<AttendanceOverview />} />
            <Route path='/audit-logs' element={<AuditLogs />} />
            <Route path='/allowances' element={<Allowances />} />
          </Route>

          {}
          <Route element={<RoleProtectedRoute allowedRoles={SALARY_ROLES} />}>
            <Route path='/salaries' element={<Salaries />} />
            <Route path='/payroll' element={<Payroll />} />
            <Route path='/payroll-runs' element={<PayrollRun />} />
            <Route path='/leave-settlements' element={<LeaveSettlements />} />
          </Route>

          {}
          <Route element={<RoleProtectedRoute allowedRoles={['ADMIN', 'SUPER_ADMIN', 'HR', 'DEPARTMENT_HEAD']} />}>
            <Route path='/leave-management' element={<LeaveManagement />} />
          </Route>

          {}
          <Route element={<RoleProtectedRoute allowedRoles={EMPLOYEE_ROLES} />}>
            <Route path='/leaves' element={<Leave />} />
            <Route path='/my-salaries' element={<MySalaries />} />
            <Route path='/my-attendance' element={<MyAttendance />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}

export default App
