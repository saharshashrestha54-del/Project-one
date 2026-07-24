import { useEffect } from 'react'
import DashboardLayout from '../components/layout/DashboardLayout'
import { useSelector, useDispatch } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { getMyProfile } from '../api/employeeActions'
import { getMySalaries } from '../api/salaryActions'

function EmployeeDashboard() {
  const { user } = useSelector((state) => state.auth)
  const { myProfile: profile, loading: empLoading } = useSelector((state) => state.employees)
  const { salaries, loading: salLoading } = useSelector((state) => state.salaries)
  const dispatch = useDispatch()
  const navigate = useNavigate()
  
  const loading = empLoading || salLoading

  useEffect(() => {
    dispatch(getMyProfile())
    dispatch(getMySalaries())
  }, [dispatch])

  const basicSalary = Number(profile?.basic_salary || 0)
  const latestSalary = salaries[0]
  const deductions = latestSalary 
    ? (Number(latestSalary.tax_amount || 0) + Number(latestSalary.deductions_amount || 0)) 
    : 0
  const netSalary = latestSalary ? Number(latestSalary.net_amount || 0) : basicSalary

  const getMonthName = (m) => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    return months[m - 1] || m
  }

return (
    <DashboardLayout>
      <div className='topbar'>
        <div className='topbar-title'>Dashboard</div>
        <div className='logo-sub'>FY 2081/82</div>
      </div>

      <div className='page-content'>
        {}
        <div className='card mb-20'>
          <h3 className='mb-6'>Welcome back, {user?.name} 👋</h3>
          <p>Here's your payroll summary for this month.</p>
        </div>

        {/* Stat Cards */}
        <div className='stats-grid mb-20'>
          <div className='stat-card'>
            <div className='stat-value text-violet'>NRs {basicSalary.toLocaleString()}</div>
            <div className='stat-label'>Basic Salary</div>
            <div className='stat-change up'>Current rate</div>
          </div>
          <div className='stat-card'>
            <div className='stat-value text-gold'>NRs {netSalary.toLocaleString()}</div>
            <div className='stat-label'>Net Salary</div>
            <div className='stat-change up'>After deductions</div>
          </div>
          <div className='stat-card'>
            <div className='stat-value text-red'>NRs {deductions.toLocaleString()}</div>
            <div className='stat-label'>Total Deductions</div>
            <div className='stat-change warn'>PF + SSF + TDS</div>
          </div>
          <div className='stat-card'>
            <div className='stat-value text-green'>{salaries.filter(s => s.status === 'PAID').length}</div>
            <div className='stat-label'>Payslips Available</div>
            <div className='stat-change up'>Paid this fiscal year</div>
          </div>
        </div>

        {/* Recent Payslips */}
        <div className='card'>
          <div className='card-header'>
            <div className='card-title'>Recent Payslips</div>
            <button className='btn btn-outline btn-sm' onClick={() => navigate('/my-salaries')}>View All</button>
          </div>
          <div className='table-wrap'>
            <table>
              <thead>
                <tr>
                  <th>Period</th>
                  <th>Basic Salary</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {salaries.slice(0, 5).map((row, i) => (
                  <tr key={i}>
                    <td>{getMonthName(row.month)} {row.year}</td>
                    <td>NRs {Number(row.amount).toLocaleString()}</td>
                    <td>
                      <span className={`badge ${row.status === 'PAID' ? 'badge-green' : 'badge-amber'}`}>
                        {row.status}
                      </span>
                    </td>
                  </tr>
                ))}
                {salaries.length === 0 && !loading && (
                  <tr>
                    <td colSpan="3" className='p-12 text-muted'>No salary records found</td>
                  </tr>
                )}
                {/* {loading && (
                  <tr>
                    <td colSpan="3" className='p-12 text-muted'>Loading...</td>
                  </tr>
                )} */}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}

export default EmployeeDashboard