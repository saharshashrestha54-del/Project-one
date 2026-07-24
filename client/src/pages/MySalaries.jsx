import { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import DashboardLayout from '../components/layout/DashboardLayout'
import API from '../api/config'
import { getNepaliMonthName } from '../utils/dateHelper'

function MySalaries() {
  const { user } = useSelector(state => state.auth)
  const [payslips, setPayslips] = useState([])
  const [loading, setLoading] = useState(true)

  const dateType = user?.date_format || 'AD'

  useEffect(() => {
    const fetchPayslips = async () => {
      try {
        const res = await API.get('/payroll-runs/my-payslips')
        setPayslips(res.data.payslips || [])
      } catch {
        setPayslips([])
      } finally {
        setLoading(false)
      }
    }
    fetchPayslips()
  }, [])

  const fmt = (n) => `NRs ${Number(n || 0).toLocaleString()}`

  return (
    <DashboardLayout>
      <div className='topbar'>
        <div className='topbar-title'>My Salary</div>
        {loading && <span className='badge badge-amber'>Loading</span>}
      </div>

      <div className='page-content'>
        <div className='card'>
          <div className='card-header'>
            <div className='card-title'>Payslips</div>
            <span className='text-xs text-muted'>{payslips.length} records</span>
          </div>
          <div className='table-wrap'>
            <table>
              <thead>
                <tr>
                  <th>Period</th>
                  <th>Basic</th>
                  <th>Gross</th>
                  <th>SSF</th>
                  <th>TDS</th>
                  <th>Deductions</th>
                  <th>Net Salary</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {payslips.map((p) => (
                  <tr key={p.id}>
                    <td className='font-semibold'>
                      {dateType === 'BS' && p.payroll_run
                        ? `${getNepaliMonthName(p.payroll_run.month - 1)} ${p.payroll_run.year}`
                        : p.payroll_run?.period || `${p.payroll_run?.month}/${p.payroll_run?.year}`}
                    </td>
                    <td>{fmt(p.basic_salary)}</td>
                    <td>{fmt(p.gross_salary)}</td>
                    <td>{fmt(p.ssf_employee)}</td>
                    <td>{fmt(p.tax_amount)}</td>
                    <td>{fmt(p.total_deductions)}</td>
                    <td className='font-semibold text-green'>{fmt(p.net_salary)}</td>
                    <td>
                      <span className={`badge ${p.status === 'PAID' ? 'badge-green' : 'badge-blue'}`}>
                        {p.status}
                      </span>
                    </td>
                  </tr>
                ))}
                {payslips.length === 0 && !loading && (
                  <tr>
                    <td colSpan='8' className='p-24 text-align-center text-muted'>
                      No payslips available yet. Payslips appear here once payroll is finalized.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}

export default MySalaries
