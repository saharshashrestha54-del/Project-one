const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Mercury Payroll API',
      version: '1.0.0',
      description: 'Comprehensive payroll management system API with multi-tenant support, leave management, attendance tracking, and automated payroll processing.',
      contact: {
        name: 'Mercury Payroll Team',
        url: 'https://mercurypayroll.com'
      }
    },
    servers: [
      {
        url: process.env.API_SERVER_URL || 'http://localhost:5000',
        description: process.env.NODE_ENV === 'production' ? 'Production Server' : 'Development Server'
      },
      ...(process.env.NODE_ENV === 'development' ? [{
        url: 'https://api.mercurypayroll.com',
        description: 'Production Server (reference)'
      }] : [])
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'JWT token from login endpoint'
        }
      },
      schemas: {
        User: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              format: 'uuid'
            },
            name: {
              type: 'string'
            },
            email: {
              type: 'string',
              format: 'email'
            },
            role: {
              type: 'string',
              enum: ['SUPER_ADMIN', 'ADMIN', 'HR', 'DEPARTMENT_HEAD', 'EMPLOYEE']
            },
            date_format: {
              type: 'string',
              enum: ['AD', 'BS'],
              default: 'AD'
            },
            company_name: {
              type: 'string'
            }
          },
          required: ['id', 'name', 'email', 'role']
        },
        LoginRequest: {
          type: 'object',
          properties: {
            email: {
              type: 'string',
              format: 'email'
            },
            password: {
              type: 'string',
              minLength: 1
            }
          },
          required: ['email', 'password']
        },
        RegisterRequest: {
          type: 'object',
          properties: {
            name: {
              type: 'string'
            },
            email: {
              type: 'string',
              format: 'email'
            },
            password: {
              type: 'string',
              minLength: 8
            },
            company_name: {
              type: 'string'
            },
            pan_number: {
              type: 'string',
              pattern: '^\d{9}$'
            },
            address: {
              type: 'string'
            },
            location: {
              type: 'string'
            },
            ward_registration_number: {
              type: 'string'
            },
            branches: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: {
                    type: 'string'
                  },
                  ward_registration_number: {
                    type: 'string'
                  },
                  departments: {
                    type: 'array',
                    items: {
                      type: 'string'
                    }
                  }
                },
                required: ['name', 'ward_registration_number', 'departments']
              }
            }
          },
          required: ['name', 'email', 'password', 'company_name', 'pan_number', 'address', 'location', 'ward_registration_number']
        },
        AuthResponse: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean'
            },
            message: {
              type: 'string'
            },
            data: {
              type: 'object',
              properties: {
                user: {
                  $ref: '#/components/schemas/User'
                },
                token: {
                  type: 'string'
                }
              }
            }
          }
        },
        Error: {
          type: 'object',
          properties: {
            success: {
              type: 'boolean',
              example: false
            },
            message: {
              type: 'string'
            },
            error: {
              type: 'string'
            },
            code: {
              type: 'string'
            }
          }
        },
        PaginationMeta: {
          type: 'object',
          properties: {
            page: {
              type: 'integer'
            },
            limit: {
              type: 'integer'
            },
            total: {
              type: 'integer'
            },
            pages: {
              type: 'integer'
            }
          }
        },
        Employee: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              format: 'uuid'
            },
            user_id: {
              type: 'string',
              format: 'uuid'
            },
            first_name: {
              type: 'string'
            },
            middle_name: {
              type: 'string',
              nullable: true
            },
            last_name: {
              type: 'string'
            },
            email: {
              type: 'string',
              format: 'email'
            },
            phone: {
              type: 'string'
            },
            date_of_birth: {
              type: 'string',
              format: 'date'
            },
            citizenship_number: {
              type: 'string'
            },
            branch_id: {
              type: 'string',
              format: 'uuid'
            },
            department: {
              type: 'string'
            },
            position: {
              type: 'string'
            },
            join_date: {
              type: 'string',
              format: 'date'
            },
            is_active: {
              type: 'boolean'
            },
            created_at: {
              type: 'string',
              format: 'date-time'
            },
            updated_at: {
              type: 'string',
              format: 'date-time'
            }
          },
          required: ['id', 'first_name', 'last_name', 'email', 'phone', 'citizenship_number', 'branch_id', 'department', 'position', 'join_date']
        },
        Leave: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              format: 'uuid'
            },
            employee_id: {
              type: 'string',
              format: 'uuid'
            },
            leave_type: {
              type: 'string',
              enum: ['CASUAL', 'SICK', 'EARNED', 'MATERNAL', 'PATERNAL', 'STUDY', 'SABBATICAL', 'UNPAID']
            },
            start_date: {
              type: 'string',
              format: 'date'
            },
            end_date: {
              type: 'string',
              format: 'date'
            },
            days: {
              type: 'number'
            },
            reason: {
              type: 'string'
            },
            status: {
              type: 'string',
              enum: ['PENDING', 'APPROVED_BY_DEPT_HEAD', 'APPROVED_BY_HR', 'REJECTED', 'CANCELLED']
            },
            dept_head_status: {
              type: 'string',
              enum: ['PENDING', 'APPROVED', 'REJECTED'],
              nullable: true
            },
            hr_status: {
              type: 'string',
              enum: ['PENDING', 'APPROVED', 'REJECTED'],
              nullable: true
            },
            created_at: {
              type: 'string',
              format: 'date-time'
            }
          },
          required: ['id', 'employee_id', 'leave_type', 'start_date', 'end_date', 'days', 'status']
        },
        Attendance: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              format: 'uuid'
            },
            employee_id: {
              type: 'string',
              format: 'uuid'
            },
            date: {
              type: 'string',
              format: 'date'
            },
            clock_in: {
              type: 'string',
              format: 'time',
              nullable: true
            },
            clock_out: {
              type: 'string',
              format: 'time',
              nullable: true
            },
            status: {
              type: 'string',
              enum: ['PRESENT', 'ABSENT', 'ON_LEAVE', 'HOLIDAY']
            },
            created_at: {
              type: 'string',
              format: 'date-time'
            }
          },
          required: ['id', 'employee_id', 'date', 'status']
        },
        Salary: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              format: 'uuid'
            },
            employee_id: {
              type: 'string',
              format: 'uuid'
            },
            basic_salary: {
              type: 'number'
            },
            dearness_allowance: {
              type: 'number'
            },
            house_rent_allowance: {
              type: 'number'
            },
            conveyance_allowance: {
              type: 'number'
            },
            other_allowance: {
              type: 'number',
              nullable: true
            },
            effective_date: {
              type: 'string',
              format: 'date'
            },
            is_active: {
              type: 'boolean'
            },
            created_at: {
              type: 'string',
              format: 'date-time'
            }
          },
          required: ['id', 'employee_id', 'basic_salary', 'effective_date']
        },
        PayrollRun: {
          type: 'object',
          properties: {
            id: {
              type: 'string',
              format: 'uuid'
            },
            year: {
              type: 'integer'
            },
            month: {
              type: 'integer'
            },
            status: {
              type: 'string',
              enum: ['DRAFT', 'LOCKED', 'PROCESSED', 'FINALIZED']
            },
            created_by: {
              type: 'string',
              format: 'uuid'
            },
            created_at: {
              type: 'string',
              format: 'date-time'
            }
          },
          required: ['id', 'year', 'month', 'status']
        }
      }
    },
    security: [
      {
        bearerAuth: []
      }
    ]
  },
  apis: [
    require('path').join(__dirname, '../routes/*.js'),
    require('path').join(__dirname, '../controllers/*.js')
  ]
};

const specs = swaggerJsdoc(options);
module.exports = specs;
