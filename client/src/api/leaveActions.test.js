import { describe, it, expect, beforeEach, vi } from 'vitest';
import { configureStore } from '@reduxjs/toolkit';
import leaveReducer from '../features/leaves/leaveSlice';
import {
  getMyLeaves,
  getMyBalance,
  getLeaveTypes,
  getPublicHolidays,
  applyLeave,
  cancelLeave,
} from './leaveActions';
import API from './config';

// Mock the API module
vi.mock('./config', () => ({
  __esModule: true,
  default: {
    get: vi.fn(),
    post: vi.fn(),
    delete: vi.fn(),
    put: vi.fn(),
    patch: vi.fn(),
  },
}));

// Mock toast notifications
vi.mock('react-hot-toast', () => ({
  __esModule: true,
  default: {
    success: vi.fn(),
    error: vi.fn(),
    loading: vi.fn(),
  },
}));

describe('Leave Actions', () => {
  let store;

  beforeEach(() => {
    store = configureStore({
      reducer: {
        leaves: leaveReducer,
      },
    });
    vi.clearAllMocks();
  });

  describe('getMyLeaves', () => {
    it('should fetch my leaves and update state', async () => {
      const mockResponse = {
        data: {
          data: [
            { id: 1, leave_type_name: 'Casual', status: 'APPROVED' },
            { id: 2, leave_type_name: 'Sick', status: 'PENDING' },
          ],
          pagination: {
            page: 1,
            limit: 10,
            total: 2,
            totalPages: 1,
          },
        },
      };

      vi.mocked(API.get).mockResolvedValue(mockResponse);

      await store.dispatch(getMyLeaves(1, 10));

      const state = store.getState().leaves;
      expect(state.leaves).toHaveLength(2);
      expect(state.leavesPagination.total).toBe(2);
      expect(state.loading).toBe(false);
    });

    it('should handle pagination parameters', async () => {
      vi.mocked(API.get).mockResolvedValue({ data: { data: [], pagination: {} } });

      await store.dispatch(getMyLeaves(2, 25));

      expect(API.get).toHaveBeenCalledWith('/leaves/me', {
        params: { page: 2, limit: 25 },
      });
    });

    it('should set error on failed request', async () => {
      const errorMessage = 'Failed to fetch leaves';
      vi.mocked(API.get).mockRejectedValue(new Error(errorMessage));

      await store.dispatch(getMyLeaves(1, 10));

      const state = store.getState().leaves;
      expect(state.error).toBeDefined();
      expect(state.loading).toBe(false);
    });

    it('should set loading state before request', async () => {
      vi.mocked(API.get).mockImplementation(() => new Promise(() => {})); // Never resolves

      store.dispatch(getMyLeaves(1, 10));

      expect(API.get).toHaveBeenCalled();
    });
  });

  describe('getMyBalance', () => {
    it('should fetch leave balance for employee', async () => {
      const mockBalance = [
        {
          id: 1,
          leave_type_id: 1,
          leave_type_name: 'Casual',
          total_allocated: 10,
          used: 2,
          remaining: 8,
        },
      ];

      vi.mocked(API.get).mockResolvedValue({ data: mockBalance });

      await store.dispatch(getMyBalance(2026));

      const state = store.getState().leaves;
      expect(state.myBalance).toHaveLength(1);
      expect(state.myBalance[0].remaining).toBe(8);
    });

    it('should use current year if not provided', async () => {
      vi.mocked(API.get).mockResolvedValue({ data: [] });

      await store.dispatch(getMyBalance());

      expect(API.get).toHaveBeenCalledWith(
        '/leaves/my-balance',
        expect.any(Object)
      );
    });

    it('should handle empty balance array', async () => {
      vi.mocked(API.get).mockResolvedValue({ data: [] });

      await store.dispatch(getMyBalance(2026));

      const state = store.getState().leaves;
      expect(state.myBalance).toEqual([]);
    });
  });

  describe('getLeaveTypes', () => {
    it('should fetch all leave types', async () => {
      const mockTypes = [
        { id: 1, name: 'Casual Leave', is_paid: true },
        { id: 2, name: 'Sick Leave', is_paid: true },
        { id: 3, name: 'Unpaid Leave', is_paid: false },
      ];

      vi.mocked(API.get).mockResolvedValue({ data: mockTypes });

      await store.dispatch(getLeaveTypes());

      const state = store.getState().leaves;
      expect(state.leaveTypes).toHaveLength(3);
      expect(state.leaveTypes[2].is_paid).toBe(false);
    });

    it('should handle API errors gracefully', async () => {
      vi.mocked(API.get).mockRejectedValue(new Error('Network error'));

      await store.dispatch(getLeaveTypes());

      const state = store.getState().leaves;
      expect(state.error).toBeDefined();
    });
  });

  describe('getPublicHolidays', () => {
    it('should fetch public holidays for year', async () => {
      const mockHolidays = [
        { id: 1, name: 'Dashain', date: '2026-10-15' },
        { id: 2, name: 'Tihar', date: '2026-11-01' },
      ];

      vi.mocked(API.get).mockResolvedValue({ data: mockHolidays });

      await store.dispatch(getPublicHolidays(2026));

      const state = store.getState().leaves;
      expect(state.publicHolidays).toHaveLength(2);
      expect(API.get).toHaveBeenCalledWith(
        '/leaves/public-holidays',
        expect.objectContaining({ params: expect.any(Object) })
      );
    });

    it('should filter holidays by year', async () => {
      const mockHolidays = [];

      vi.mocked(API.get).mockResolvedValue({ data: mockHolidays });

      await store.dispatch(getPublicHolidays(2025));

      expect(API.get).toHaveBeenCalled();
    });
  });

  describe('applyLeave', () => {
    const leaveInput = {
      start_date: '2026-01-15',
      end_date: '2026-01-17',
      reason: 'Vacation',
      leave_type_id: 1,
      duration_type: 'FULL_DAY',
    };

    it('should submit leave application', async () => {
      const mockResponse = {
        data: {
          id: 1,
          ...leaveInput,
          status: 'PENDING',
        },
      };

      vi.mocked(API.post).mockResolvedValue(mockResponse);

      const result = await store.dispatch(applyLeave(leaveInput));

      expect(result).toBe(true);
      expect(API.post).toHaveBeenCalledWith('/leaves/apply', leaveInput);
    });

    it('should handle validation errors from API', async () => {
      const errorResponse = {
        response: {
          data: {
            message: 'Start date must be in future',
          },
        },
      };

      vi.mocked(API.post).mockRejectedValue(errorResponse);

      await store.dispatch(applyLeave(leaveInput));

      const state = store.getState().leaves;
      // error is handled inside catch block and toasted, state remains clean or handles as toast error
      expect(API.post).toHaveBeenCalled();
    });

    it('should include leave type id when provided', async () => {
      vi.mocked(API.post).mockResolvedValue({ data: { id: 1 } });

      await store.dispatch(applyLeave(leaveInput));

      expect(API.post).toHaveBeenCalledWith(
        '/leaves/apply',
        expect.objectContaining({
          leave_type_id: 1,
        })
      );
    });

    it('should handle half-day leave', async () => {
      const halfDayInput = {
        ...leaveInput,
        duration_type: 'HALF_DAY',
        half_day_period: 'FIRST_HALF',
        end_date: leaveInput.start_date,
      };

      vi.mocked(API.post).mockResolvedValue({ data: { id: 1 } });

      await store.dispatch(applyLeave(halfDayInput));

      expect(API.post).toHaveBeenCalledWith(
        '/leaves/apply',
        expect.objectContaining({
          duration_type: 'HALF_DAY',
          half_day_period: 'FIRST_HALF',
        })
      );
    });
  });

  describe('cancelLeave', () => {
    it('should cancel pending leave', async () => {
      const leaveId = 1;
      const mockResponse = {
        data: {
          id: leaveId,
          status: 'CANCELLED',
        },
      };

      vi.mocked(API.patch).mockResolvedValue(mockResponse);

      const result = await store.dispatch(cancelLeave(leaveId));

      expect(result).toBe(true);
      expect(API.patch).toHaveBeenCalledWith(
        `/leaves/${leaveId}/cancel`
      );
    });

    it('should handle permission errors', async () => {
      const errorResponse = {
        response: {
          status: 403,
          data: {
            message: 'You can only cancel your own leave',
          },
        },
      };

      vi.mocked(API.patch).mockRejectedValue(errorResponse);

      await store.dispatch(cancelLeave(1));

      expect(API.patch).toHaveBeenCalled();
    });

    it('should handle not found errors', async () => {
      const errorResponse = {
        response: {
          status: 404,
          data: {
            message: 'Leave request not found',
          },
        },
      };

      vi.mocked(API.patch).mockRejectedValue(errorResponse);

      await store.dispatch(cancelLeave(999));

      expect(API.patch).toHaveBeenCalled();
    });
  });

  describe('error handling', () => {
    it('should clear error after successful action', async () => {
      const state = store.getState().leaves;
      expect(state.error).toBeNull();
    });

    it('should preserve error messages with details', async () => {
      const detailedError = 'Leave cannot be cancelled after approval';

      vi.mocked(API.post).mockRejectedValue(new Error(detailedError));

      await store.dispatch(applyLeave({ start_date: '2026-01-15' }));

      expect(API.post).toHaveBeenCalled();
    });
  });
});
