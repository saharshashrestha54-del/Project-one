import { useSelector } from 'react-redux'
import AdminDashboard from './AdminDashboard'
import EmployeeDashboard from './EmployeeDashboard'
import SuperAdminDashboard from './SuperAdminDashboard'

function Dashboard() {
  const { user } = useSelector((state) => state.auth)

  if (user?.role === 'SUPER_ADMIN') {
    return <SuperAdminDashboard />
  }

  if (
    user?.role === 'ADMIN' ||
    user?.role === 'HR' ||
    user?.role === 'DEPARTMENT_HEAD'
  ) {
    return <AdminDashboard />
  }

  return <EmployeeDashboard />
}

export default Dashboard

