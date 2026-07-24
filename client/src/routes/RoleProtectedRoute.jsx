import { useSelector } from 'react-redux'
import { Navigate, Outlet } from 'react-router-dom'

function RoleProtectedRoute({ allowedRoles = [] }) {
  const { user, isAuthenticated } = useSelector((state) => state.auth)

  if (!isAuthenticated) {
    return <Navigate to='/login' replace />
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user?.role)) {
    return <Navigate to='/dashboard' replace />
  }

  return <Outlet />
}

export default RoleProtectedRoute
