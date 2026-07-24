const employeeAllowanceService = require('../../services/impl/employeeAllowance.serviceImpl');
const employeeAllowanceModel = require('../../models/employeeAllowanceModel');
const employeeModel = require('../../models/employeeModel');
const allowanceTypeModel = require('../../models/allowanceTypeModel');
const NotFoundError = require('../../exceptions/NotFoundError');
const ForbiddenError = require('../../exceptions/ForbiddenError');
const BadRequestError = require('../../exceptions/BadRequestError');

jest.mock('../../models/employeeAllowanceModel');
jest.mock('../../models/employeeModel');
jest.mock('../../models/allowanceTypeModel');

describe('EmployeeAllowanceService Unit Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('list', () => {
    it('should list allowances if employee belongs to tenant', async () => {
      employeeModel.findById.mockResolvedValue({ id: 1, tenant_id: 10 });
      employeeAllowanceModel.list.mockResolvedValue([{ id: 5, amount: 2000 }]);

      const result = await employeeAllowanceService.list(1, 10);
      expect(result).toEqual([{ id: 5, amount: 2000 }]);
      expect(employeeAllowanceModel.list).toHaveBeenCalledWith(1);
    });

    it('should throw NotFoundError if employee not found', async () => {
      employeeModel.findById.mockResolvedValue(null);

      await expect(employeeAllowanceService.list(1, 10)).rejects.toThrow(NotFoundError);
    });

    it('should throw ForbiddenError if employee tenant mismatch', async () => {
      employeeModel.findById.mockResolvedValue({ id: 1, tenant_id: 20 });

      await expect(employeeAllowanceService.list(1, 10)).rejects.toThrow(ForbiddenError);
    });
  });

  describe('create', () => {
    it('should assign allowance successfully', async () => {
      employeeModel.findById.mockResolvedValue({ id: 1, tenant_id: 10 });
      allowanceTypeModel.findById.mockResolvedValue({ id: 2, name: 'Food Allowance', is_active: true });
      employeeAllowanceModel.list.mockResolvedValue([]);
      employeeAllowanceModel.create.mockResolvedValue({ id: 5, amount: 1500 });

      const result = await employeeAllowanceService.create(1, 10, { allowance_type_id: 2, amount: 1500 });
      expect(result).toEqual({ id: 5, amount: 1500 });
    });

    it('should throw BadRequestError if allowance type is already assigned', async () => {
      employeeModel.findById.mockResolvedValue({ id: 1, tenant_id: 10 });
      allowanceTypeModel.findById.mockResolvedValue({ id: 2, name: 'Food Allowance', is_active: true });
      employeeAllowanceModel.list.mockResolvedValue([{ allowance_type_id: 2 }]);

      await expect(
        employeeAllowanceService.create(1, 10, { allowance_type_id: 2, amount: 1500 })
      ).rejects.toThrow(BadRequestError);
    });

    it('should throw NotFoundError if allowance type not found', async () => {
      employeeModel.findById.mockResolvedValue({ id: 1, tenant_id: 10 });
      allowanceTypeModel.findById.mockResolvedValue(null);

      await expect(
        employeeAllowanceService.create(1, 10, { allowance_type_id: 2, amount: 1500 })
      ).rejects.toThrow(NotFoundError);
    });
  });

  describe('update', () => {
    it('should update assigned allowance successfully', async () => {
      employeeModel.findById.mockResolvedValue({ id: 1, tenant_id: 10 });
      employeeAllowanceModel.findById.mockResolvedValue({ id: 5, employee_id: 1 });
      employeeAllowanceModel.update.mockResolvedValue({ id: 5, amount: 1800 });

      const result = await employeeAllowanceService.update(5, 1, 10, { amount: 1800 });
      expect(result).toEqual({ id: 5, amount: 1800 });
    });

    it('should throw NotFoundError if assignment not found', async () => {
      employeeModel.findById.mockResolvedValue({ id: 1, tenant_id: 10 });
      employeeAllowanceModel.findById.mockResolvedValue(null);

      await expect(
        employeeAllowanceService.update(5, 1, 10, { amount: 1800 })
      ).rejects.toThrow(NotFoundError);
    });
  });

  describe('delete', () => {
    it('should delete assigned allowance successfully', async () => {
      employeeModel.findById.mockResolvedValue({ id: 1, tenant_id: 10 });
      employeeAllowanceModel.findById.mockResolvedValue({ id: 5, employee_id: 1 });
      employeeAllowanceModel.delete.mockResolvedValue(true);

      const result = await employeeAllowanceService.delete(5, 1, 10);
      expect(result).toEqual({ message: 'Employee allowance deleted successfully' });
    });
  });
});
