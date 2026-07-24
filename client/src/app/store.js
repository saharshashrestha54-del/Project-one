import { configureStore } from '@reduxjs/toolkit'
import authReducer from '../features/auth/authSlice'
import employeeReducer from '../features/employees/employeeSlice'
import payrollReducer from '../features/payroll/payrollSlice'
import leaveReducer from '../features/leaves/leaveSlice'
import salaryReducer from '../features/salaries/salarySlice'
import superAdminReducer from '../features/superAdmin/superAdminSlice'
import attendanceReducer from '../features/attendance/attendanceSlice'
import shiftReducer from '../features/shifts/shiftSlice'
import auditLogReducer from '../features/auditLogs/auditLogSlice'
import leaveSettlementReducer from '../features/leaveSettlements/leaveSettlementSlice'
import payrollRunReducer from '../features/payrollRun/payrollRunSlice'
import allowanceTypeReducer from '../features/allowanceTypes/allowanceTypeSlice'
import employeeAllowanceReducer from '../features/employees/employeeAllowanceSlice'

export const store = configureStore({
  reducer: {
    auth: authReducer,
    employees: employeeReducer,
    payroll: payrollReducer,
    leaves: leaveReducer,
    salaries: salaryReducer,
    superAdmin: superAdminReducer,
    attendance: attendanceReducer,
    shifts: shiftReducer,
    auditLogs: auditLogReducer,
    leaveSettlements: leaveSettlementReducer,
    payrollRun: payrollRunReducer,
    allowanceTypes: allowanceTypeReducer,
    employeeAllowances: employeeAllowanceReducer,
  },
})

export default store