const { loginDto, registerDto } = require('../../dtos/auth.dto')
const { createEmployeeDto, updateEmployeeDto } = require('../../dtos/employee.dto')
const { applyLeaveDto } = require('../../dtos/leave.dto')
const { createSalaryDto } = require('../../dtos/salary.dto')

describe('DTO Validation Unit Tests', () => {
  describe('Auth DTOs', () => {
    describe('loginDto', () => {
      it('should validate correct login data', () => {
        const data = {
          email: 'user@example.com',
          password: 'ValidPassword123'
        }
        const result = loginDto.safeParse(data)
        expect(result.success).toBe(true)
      })

      it('should reject invalid email', () => {
        const data = {
          email: 'not-an-email',
          password: 'ValidPassword123'
        }
        const result = loginDto.safeParse(data)
        expect(result.success).toBe(false)
      })

      it('should reject empty password', () => {
        const data = {
          email: 'user@example.com',
          password: ''
        }
        const result = loginDto.safeParse(data)
        expect(result.success).toBe(false)
      })

      it('should require both email and password', () => {
        const data = {
          email: 'user@example.com'
        }
        const result = loginDto.safeParse(data)
        expect(result.success).toBe(false)
      })
    })

    describe('registerDto', () => {
      const validData = {
        name: 'John Doe',
        email: 'john@company.com',
        password: 'SecurePassword123',
        company_name: 'ABC Corp',
        pan_number: '123456789',
        address: '123 Main Street',
        location: 'Kathmandu',
        ward_registration_number: 'WRN123'
      }

      it('should validate correct registration data', () => {
        const result = registerDto.safeParse(validData)
        expect(result.success).toBe(true)
      })

      it('should reject short password', () => {
        const data = { ...validData, password: 'short' }
        const result = registerDto.safeParse(data)
        expect(result.success).toBe(false)
      })

      it('should reject invalid PAN number', () => {
        const data = { ...validData, pan_number: 'INVALID' }
        const result = registerDto.safeParse(data)
        expect(result.success).toBe(false)
      })

      it('should accept PAN with exactly 9 digits', () => {
        const data = { ...validData, pan_number: '987654321' }
        const result = registerDto.safeParse(data)
        expect(result.success).toBe(true)
      })

      it('should require all mandatory fields', () => {
        const data = { name: 'John Doe' }
        const result = registerDto.safeParse(data)
        expect(result.success).toBe(false)
      })

      it('should accept optional branches', () => {
        const data = {
          ...validData,
          branches: [
            {
              name: 'Main Branch',
              ward_registration_number: 'WRN001',
              departments: ['Engineering', 'HR']
            }
          ]
        }
        const result = registerDto.safeParse(data)
        expect(result.success).toBe(true)
      })
    })
  })

  describe('Employee DTOs', () => {
    describe('createEmployeeDto', () => {
      const validData = {
        name: 'alice',
        password: 'Password123!',
        first_name: 'Alice',
        last_name: 'Smith',
        email: 'alice@company.com',
        phone: '9841234567',
        date_of_birth: '1990-05-15',
        branch_id: 1,
        department_id: 2,
        position: 'Developer',
        basic_salary: 50000,
        join_date: '2024-01-01',
        contract_type: 'PERMANENT'
      }

      it('should validate correct employee data', () => {
        const result = createEmployeeDto.safeParse(validData)
        expect(result.success).toBe(true)
      })

      it('should require all mandatory fields', () => {
        const data = { first_name: 'Alice' }
        const result = createEmployeeDto.safeParse(data)
        expect(result.success).toBe(false)
      })

      it('should validate valid email format', () => {
        const data = { ...validData, email: 'not-an-email' }
        const result = createEmployeeDto.safeParse(data)
        expect(result.success).toBe(false)
      })

      it('should accept valid phone number', () => {
        const data = { ...validData, phone: '9841234567' }
        const result = createEmployeeDto.safeParse(data)
        expect(result.success).toBe(true)
      })
    })

    describe('updateEmployeeDto', () => {
      it('should allow partial updates', () => {
        const data = {
          position: 'Senior Developer',
          department: 'Engineering'
        }
        const result = updateEmployeeDto.safeParse(data)
        expect(result.success).toBe(true)
      })

      it('should accept full updates', () => {
        const data = {
          first_name: 'Bob',
          last_name: 'Johnson',
          email: 'bob@company.com',
          phone: '9841234568',
          position: 'Manager'
        }
        const result = updateEmployeeDto.safeParse(data)
        expect(result.success).toBe(true)
      })
    })
  })

  describe('Leave DTOs', () => {
    describe('applyLeaveDto', () => {
      const validData = {
        leave_type_id: 1,
        start_date: '2026-07-01',
        end_date: '2026-07-05',
        reason: 'Personal work'
      }

      it('should validate correct leave application', () => {
        const result = applyLeaveDto.safeParse(validData)
        expect(result.success).toBe(true)
      })

      it('should accept empty leave_type_id', () => {
        const data = { ...validData, leave_type_id: null }
        const result = applyLeaveDto.safeParse(data)
        expect(result.success).toBe(true)
      })

      it('should require start and end dates', () => {
        const data = { ...validData, start_date: '' }
        const result = applyLeaveDto.safeParse(data)
        expect(result.success).toBe(false)
      })
    })
  })

  describe('Salary DTOs', () => {
    describe('createSalaryDto', () => {
      const validData = {
        employee_id: 123,
        basic_salary: 50000,
        month: 5,
        year: 2026,
        amount: 50000,
        effective_date: '2024-01-01'
      }

      it('should validate correct salary data', () => {
        const result = createSalaryDto.safeParse(validData)
        expect(result.success).toBe(true)
      })

      it('should require employee_id', () => {
        const data = { ...validData, employee_id: null }
        const result = createSalaryDto.safeParse(data)
        expect(result.success).toBe(false)
      })

      it('should require positive salary amount', () => {
        const data = { ...validData, amount: -1000 }
        const result = createSalaryDto.safeParse(data)
        expect(result.success).toBe(false)
      })
    })
  })
})
