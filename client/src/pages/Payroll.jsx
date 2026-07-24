import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import DashboardLayout from '../components/layout/DashboardLayout'
import { Calendar, DollarSign, CheckCircle, Clock } from 'lucide-react'
import { getAllRuns, getPayrollRunDetails } from '../api/payrollActions'
import NepaliDate from 'nepali-date-converter'
import { getNepaliMonthName } from '../utils/dateHelper'

function Payroll() {
  const dispatch = useDispatch()
  const { user } = useSelector(state => state.auth)
  const { runs, currentRun, loading } = useSelector(state => state.payroll)
  const [selectedRun, setSelectedRun] = useState(null)
  const [payslips, setPayslips] = useState([])

const dateType = user?.date_format || 'AD'

  useEffect(() => {
    dispatch(getAllRuns())
  }, [dispatch])

useEffect(() => {
    if (selectedRun) {
      const fetchDetails = async () => {
        const result = await dispatch(getPayrollRunDetails(selectedRun.id))
        if (result && result.payslips) {
          setPayslips(result.payslips)
        }
      }
      fetchDetails()
    }
  }, [selectedRun, dispatch])

const formatRunDate = (run) => {
    if (dateType === 'BS' && run.year > 2050) {
      return `${getNepaliMonthName(run.month)} ${run.year}`
    }
    if (run.month === 0) {
      return `Full Year ${run.year}`
    }
    const d = new Date(run.year, run.month - 1)
    return d.toLocaleString('default', { month: 'long', year: 'numeric' })
  }

const totalGross = payslips.reduce((sum, p) => sum + Number(p.gross_salary || 0), 0)
  const totalNet = payslips.reduce((sum, p) => sum + Number(p.net_salary || 0), 0)
  const totalEncashment = payslips.reduce((sum, p) => sum + Number(p.leave_encashment || 0), 0)
  const totalTax = payslips.reduce((sum, p) => sum + Number(p.tax_amount || 0), 0)

  return (
    <DashboardLayout>
      <div className='topbar'>
        <div className='topbar-title'>Payroll Management</div>
        {loading && <span className='badge badge-amber'>Loading</span>}
      </div>

      <div className='page-content'>
        
        {}
        <div className='card mb-20'>
          <div className='card-header'>
            <div className='card-title'>Select Payroll Run</div>
          </div>
          <div className='p-16'>
            {runs && runs.length > 0 ? (
              <div className='grid-auto gap-8' style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))' }}>
                {runs.map(run => (
                  <button
                    key={run.id}
                    onClick={() => setSelectedRun(run)}
                    className={`card p-16 cursor-pointer transition-all ${
                      selectedRun?.id === run.id
                        ? 'border-gold bg-gold-dim'
                        : 'border-gray hover:border-gold'
                    }`}
                    style={{
                      border: selectedRun?.id === run.id ? '2px solid var(--gold)' : '1px solid var(--border)',
                    }}
                  >
                    <div className='font-semibold mb-4'>{formatRunDate(run)}</div>
                    <div className='text-xs text-muted mb-8'>
                      <div>Status: <span className={`badge badge-${run.status === 'PROCESSED' ? 'green' : 'amber'}`}>{run.status}</span></div>
                      <div className='mt-4'>Employees: {run.total_employees || 0}</div>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <p className='text-muted'>No payroll runs found. Create a payroll run first.</p>
            )}
          </div>
        </div>

        {}
        {selectedRun && (
          <>
            <div className='stats-grid mb-20'>
              <div className='stat-card'>
                <div className='flex-between-center mb-8'>
                  <div className='stat-label'>Total Gross Salary</div>
                  <div className='p-6 bg-blue-dim rounded-8 text-blue'>
                    <DollarSign size={16} />
                  </div>
                </div>
                <div className='stat-value'>Nrs{totalGross.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</div>
                <div className='stat-change text-muted'>{payslips.length} Employees</div>
              </div>

              <div className='stat-card'>
                <div className='flex-between-center mb-8'>
                  <div className='stat-label'>Total Net Salary</div>
                  <div className='p-6 bg-green-dim rounded-8 text-green'>
                    <CheckCircle size={16} />
                  </div>
                </div>
                <div className='stat-value'>Nrs{totalNet.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</div>
                <div className='stat-change up'>After deductions</div>
              </div>

              <div className='stat-card'>
                <div className='flex-between-center mb-8'>
                  <div className='stat-label'>Leave Encashment</div>
                  <div className='p-6 bg-purple-dim rounded-8 text-purple'>
                    <DollarSign size={16} />
                  </div>
                </div>
                <div className='stat-value'>Nrs{totalEncashment.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</div>
                <div className='stat-change text-muted'>Included in gross</div>
              </div>

              <div className='stat-card'>
                <div className='flex-between-center mb-8'>
                  <div className='stat-label'>Total Tax Deduction</div>
                  <div className='p-6 bg-orange-dim rounded-8 text-orange'>
                    <Clock size={16} />
                  </div>
                </div>
                <div className='stat-value'>Nrs{totalTax.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</div>
                <div className='stat-change text-muted'>From gross salary</div>
              </div>
            </div>

            {}
            <div className='card'>
              <div className='card-header'>
                <div className='card-title'>
                  Payroll Details — {formatRunDate(selectedRun)}
                </div>
              </div>
              <div className='table-wrap' style={{ overflowX: 'auto' }}>
                <table style={{ minWidth: '1400px' }}>
                  <thead>
                    <tr>
                      <th>Employee Name</th>
                      <th>Department</th>
                      <th>Position</th>
                      <th>Basic Salary</th>
                      <th>Allowances</th>
                      <th>Leave Encashment</th>
                      <th>Gross Salary</th>
                      <th>SST (1%)</th>
                      <th>Employee's SSF Contribution</th>
                      <th>PF (10%)</th>
                      <th>Tax</th>
                      <th>CIT</th>
                      <th>Other Deductions</th>
                      <th>Total Deductions</th>
                      <th>Net Salary</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payslips && payslips.length > 0 ? (
                      payslips.map((slip) => {
                        const totalDeductions = Number(slip.sst_amount || 0) + 
                          Number(slip.ssf_employee || 0) + 
                          Number(slip.pf_employee || 0) + 
                          Number(slip.tax_amount || 0) + 
                          Number(slip.cit_amount || 0) + 
                          Number(slip.other_deductions || 0);
                        return (
                          <tr key={slip.id}>
                            <td className='font-semibold'>{slip.employee?.users?.name || 'N/A'}</td>
                            <td>{slip.employee?.department?.name || '-'}</td>
                            <td>{slip.position || '-'}</td>
                            <td>Nrs{Number(slip.basic_salary || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}</td>
                            <td>Nrs{Number(slip.allowances || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}</td>
                            <td className='font-semibold text-purple'>{Number(slip.leave_encashment || 0) > 0 ? `Nrs${Number(slip.leave_encashment).toLocaleString('en-IN', { maximumFractionDigits: 0 })}` : '-'}</td>
                            <td className='font-semibold'>Nrs{Number(slip.gross_salary || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}</td>
                            <td>Nrs{Number(slip.sst_amount || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}</td>
                            <td>Nrs{Number(slip.ssf_employee || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}</td>
                            <td>Nrs{Number(slip.pf_employee || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}</td>
                            <td>Nrs{Number(slip.tax_amount || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}</td>
                            <td>Nrs{Number(slip.cit_amount || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}</td>
                            <td>Nrs{Number(slip.other_deductions || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}</td>
                            <td className='font-semibold text-orange'>Nrs{totalDeductions.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</td>
                            <td className='font-semibold text-green'>Nrs{Number(slip.net_salary || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}</td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan='15' className='p-24 text-center text-muted'>
                          {selectedRun ? 'No payslips found for this run.' : 'Select a payroll run to view details.'}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

      </div>
    </DashboardLayout>
  )
}

export default Payroll