import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import toast from 'react-hot-toast'
import DashboardLayout from '../components/layout/DashboardLayout'
import DatePicker from 'react-datepicker'
import 'react-datepicker/dist/react-datepicker.css'
import NepaliDatePicker from '../components/NepaliDatePicker'
import { Calendar } from 'lucide-react'
import { getAllEmployees } from '../api/employeeActions'
import { getAllSalaries, createSalary, updateSalaryStatus } from '../api/salaryActions'
import { getNepaliMonthName } from '../utils/dateHelper'

const initialForm = {
  employee_id: '',
  period: null,
  amount: '',
  tax_amount: '0',
  is_tax_percentage: false,
  deductions_amount: '0',
  notes: ''
}

function Salaries() {
  const dispatch = useDispatch()
  const { user } = useSelector(state => state.auth)
  const { employees, loading: empLoading } = useSelector(state => state.employees)
  const { salaries: payments, loading: salLoading } = useSelector(state => state.salaries)
  const [form, setForm] = useState(initialForm)
  const loading = empLoading || salLoading
  const [currentPage, setCurrentPage] = useState(1)
  const pageSize = 10

const dateType = user?.date_format || 'AD'

  useEffect(() => {
    dispatch(getAllEmployees())
    dispatch(getAllSalaries())
  }, [dispatch])

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    if (name === 'employee_id') {
      const selectedEmp = employees.find(emp => emp.id === Number(value))
      setForm({
        ...form,
        employee_id: value,
        amount: selectedEmp ? String(Number(selectedEmp.basic_salary || 0)) : ''
      })
    } else {
      setForm({
        ...form,
        [name]: type === 'checkbox' ? checked : value
      })
    }
  }
  const handleDateChange = (date) => setForm({ ...form, period: date })

  const taxValue = form.is_tax_percentage
    ? Number(form.amount || 0) * (Number(form.tax_amount || 0) / 100)
    : Number(form.tax_amount || 0)

  const calculatedNet = Number(form.amount || 0) - taxValue - Number(form.deductions_amount || 0)

  const handleCreate = async (e) => {
    e.preventDefault()

    if (!form.period) {
      return toast.error('Please select a month and year')
    }

    const success = await dispatch(createSalary({
      employee_id: Number(form.employee_id),
      month: form.period.getMonth() + 1,
      year: form.period.getFullYear(),
      amount: Number(form.amount),
      tax_amount: taxValue,
      deductions_amount: Number(form.deductions_amount || 0),
      net_amount: calculatedNet,
      notes: form.notes
    }))
    
    if (success) {
      setForm(initialForm)
    }
  }

  const setStatus = async (id, status) => {
    dispatch(updateSalaryStatus(id, status))
  }

  return (
    <DashboardLayout>
      <div className='topbar'>
        <div className='topbar-title'>Salaries</div>
        {loading && <span className='badge badge-amber'>Loading</span>}
      </div>

      <div className='page-content'>
        <div className='card mb-20'>
          <div className='card-header'>
            <div className='card-title'>Add Salary Payment</div>
          </div>
          <form onSubmit={handleCreate} className='grid-2'>
            <div className='input-group'>
              <label className='input-label'>Employee</label>
              <select className='input' name='employee_id' value={form.employee_id} onChange={handleChange} required>
                <option value=''>Select</option>
                {employees.map((e) => (
                  <option key={e.id} value={e.id}>{e.first_name} {e.last_name} — {e.department}</option>
                ))}
              </select>
            </div>
            <div className='input-group'>
              <label className='input-label'>Gross Amount (Basic Salary)</label>
              <input className='input' name='amount' type='number' value={form.amount} onChange={handleChange} required />
            </div>
            <div className='input-group'>
              <div className='salaries-tax-header'>
                <label className='input-label salaries-tax-label'>Tax / TDS Overrides</label>
                <label className='salaries-checkbox-label'>
                  <input type='checkbox' name='is_tax_percentage' checked={form.is_tax_percentage || false} onChange={handleChange} />
                  Use percentage (%)
                </label>
              </div>
              <input className='input' name='tax_amount' type='number' value={form.tax_amount} onChange={handleChange} required />
            </div>
            <div className='input-group'>
              <label className='input-label'>Other Deductions (SSF/PF/CIT)</label>
              <input className='input' name='deductions_amount' type='number' value={form.deductions_amount} onChange={handleChange} required />
            </div>
            <div className='input-group'>
              <label className='input-label'>Calculated Net Salary</label>
              <input className='input salaries-input-disabled' type='text' value={`NRs ${calculatedNet.toLocaleString()}`} disabled />
            </div>
            <div className='input-group'>
              <label className='input-label'>Payroll Period</label>
              <div className='date-picker-wrapper'>
                {dateType === 'AD' ? (
                  <DatePicker
                    selected={form.period}
                    onChange={handleDateChange}
                    className='input'
                    placeholderText='Select a date'
                    required
                  />
                ) : (
                  <NepaliDatePicker
                    selected={form.period}
                    onChange={handleDateChange}
                    placeholderText='Select a date'
                    required
                  />
                )}
                {dateType === 'AD' && <Calendar className='date-icon' size={16} />}
              </div>
            </div>
            <div className='input-group salaries-grid-full-width'>
              <label className='input-label'>Notes</label>
              <input className='input' name='notes' value={form.notes} onChange={handleChange} />
            </div>
            <div className='salaries-actions-row salaries-grid-full-width'>
              <button type='submit' className='btn btn-gold btn-sm'>Add</button>
              <button type='button' className='btn btn-outline btn-sm' onClick={() => setForm(initialForm)}>Reset</button>
            </div>
          </form>
        </div>

        <div className='card'>
          <div className='card-header'>
            <div className='card-title'>Payments</div>
            <span className='text-xs text-muted'>{payments.length} total</span>
          </div>
          <div className='table-wrap'>
            <table>
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Period</th>
                  <th>Gross Amount</th>
                  <th>Tax (TDS)</th>
                  <th>Deductions</th>
                  <th>Net Paid</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {payments.slice((currentPage - 1) * pageSize, currentPage * pageSize).map((p) => (
                  <tr key={p.id}>
                    <td>{p.first_name} {p.last_name}</td>
                    <td>{dateType === 'BS' ? `${getNepaliMonthName(p.month - 1)} ${p.year}` : `${p.month}/${p.year}`}</td>
                    <td>NRs {Number(p.amount).toLocaleString()}</td>
                    <td>NRs {Number(p.tax_amount || 0).toLocaleString()}</td>
                    <td>NRs {Number(p.deductions_amount || 0).toLocaleString()}</td>
                    <td className='salaries-net-paid-cell'>NRs {Number(p.net_amount || p.amount).toLocaleString()}</td>
                    <td>
                      <span className={`badge ${p.status === 'PAID' ? 'badge-green' : 'badge-amber'}`}>{p.status}</span>
                    </td>
                    <td className='salaries-table-actions-cell'>
                      {p.status !== 'PAID' ? (
                        <button className='btn btn-outline btn-sm' onClick={() => setStatus(p.id, 'PAID')}>Mark Paid</button>
                      ) : (
                        <button className='btn btn-outline btn-sm' onClick={() => setStatus(p.id, 'PENDING')}>Mark Pending</button>
                      )}
                    </td>
                  </tr>
                ))}
                {payments.length === 0 && (
                  <tr>
                    <td colSpan='8' className='salaries-table-empty'>No salary payments yet</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {}
          {payments.length > pageSize && (
            <div className='flex-between-center mt-12 pt-10 border-top-1 p-16'>
              <span className='text-xxs text-muted'>
                Showing {(currentPage - 1) * pageSize + 1}–{Math.min(currentPage * pageSize, payments.length)} of {payments.length}
              </span>
              <div className='flex-align-center-gap-8'>
                <button
                  className='btn btn-outline btn-xs'
                  disabled={currentPage <= 1}
                  onClick={() => setCurrentPage(currentPage - 1)}
                >
                  Previous
                </button>
                <span className='text-xs font-semibold'>Page {currentPage} / {Math.ceil(payments.length / pageSize)}</span>
                <button
                  className='btn btn-outline btn-xs'
                  disabled={currentPage >= Math.ceil(payments.length / pageSize)}
                  onClick={() => setCurrentPage(currentPage + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  )
}

export default Salaries

