import { describe, it, expect } from 'vitest';
import leaveSlice, {
  fetchStart,
  fetchError,
  setMyLeaves,
  setLeaveTypes,
  setPublicHolidays,
  setMyBalance,
  setLeavesPagination,
  addLeave,
  updateLeave,
  clearError,
} from './leaveSlice';

describe('leaveSlice reducer', () => {
  const initialState = {
    leaves: [],
    myBalance: [],
    leavesPagination: null,
    leaveTypes: [],
    groups: [],
    allBalances: [],
    publicHolidays: [],
    pendingLeaves: [],
    allLeaves: [],
    loading: false,
    error: null,
  };

  describe('initial state', () => {
    it('should return initial state', () => {
      const state = leaveSlice(undefined, { type: 'UNKNOWN' });
      expect(state).toEqual(initialState);
    });
  });

  describe('fetchStart', () => {
    it('should set loading to true and clear error', () => {
      const state = { ...initialState, error: 'Previous error' };
      const action = fetchStart();

      const newState = leaveSlice(state, action);

      expect(newState.loading).toBe(true);
      expect(newState.error).toBe(null);
    });
  });

  describe('fetchError', () => {
    it('should set loading to false and store error message', () => {
      const state = { ...initialState, loading: true };
      const errorMessage = 'Failed to fetch leaves';
      const action = fetchError(errorMessage);

      const newState = leaveSlice(state, action);

      expect(newState.loading).toBe(false);
      expect(newState.error).toBe(errorMessage);
    });
  });

  describe('setMyLeaves', () => {
    it('should set leaves and pagination from response with pagination', () => {
      const state = initialState;
      const payload = {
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
      };

      const action = setMyLeaves(payload);
      const newState = leaveSlice(state, action);

      expect(newState.leaves).toHaveLength(2);
      expect(newState.leaves[0].id).toBe(1);
      expect(newState.leavesPagination).toEqual(payload.pagination);
      expect(newState.loading).toBe(false);
    });

    it('should handle backward compatibility for non-paginated responses', () => {
      const state = initialState;
      const leaves = [
        { id: 1, leave_type_name: 'Casual', status: 'APPROVED' },
      ];

      const action = setMyLeaves(leaves);
      const newState = leaveSlice(state, action);

      expect(newState.leaves).toEqual(leaves);
    });

    it('should clear loading flag after setting leaves', () => {
      const state = { ...initialState, loading: true };
      const payload = {
        data: [],
        pagination: null,
      };

      const action = setMyLeaves(payload);
      const newState = leaveSlice(state, action);

      expect(newState.loading).toBe(false);
    });
  });

  describe('setLeaveTypes', () => {
    it('should set leave types and clear loading', () => {
      const state = { ...initialState, loading: true };
      const types = [
        { id: 1, name: 'Casual Leave', is_paid: true },
        { id: 2, name: 'Sick Leave', is_paid: true },
      ];

      const action = setLeaveTypes(types);
      const newState = leaveSlice(state, action);

      expect(newState.leaveTypes).toEqual(types);
      expect(newState.loading).toBe(false);
    });

    it('should handle empty leave types array', () => {
      const state = initialState;
      const action = setLeaveTypes([]);
      const newState = leaveSlice(state, action);

      expect(newState.leaveTypes).toEqual([]);
    });
  });

  describe('setPublicHolidays', () => {
    it('should set public holidays and clear loading', () => {
      const state = { ...initialState, loading: true };
      const holidays = [
        { id: 1, name: 'Dashain', date: '2026-10-15' },
        { id: 2, name: 'Tihar', date: '2026-11-01' },
      ];

      const action = setPublicHolidays(holidays);
      const newState = leaveSlice(state, action);

      expect(newState.publicHolidays).toEqual(holidays);
      expect(newState.loading).toBe(false);
    });
  });

  describe('setMyBalance', () => {
    it('should set leave balance for employee', () => {
      const state = initialState;
      const balances = [
        {
          id: 1,
          leave_type_id: 1,
          leave_type_name: 'Casual',
          total_allocated: 10,
          used: 2,
          remaining: 8,
        },
      ];

      const action = setMyBalance(balances);
      const newState = leaveSlice(state, action);

      expect(newState.myBalance).toEqual(balances);
      expect(newState.myBalance[0].remaining).toBe(8);
    });
  });

  describe('setLeavesPagination', () => {
    it('should update pagination state', () => {
      const state = initialState;
      const pagination = {
        page: 2,
        limit: 10,
        total: 25,
        totalPages: 3,
      };

      const action = setLeavesPagination(pagination);
      const newState = leaveSlice(state, action);

      expect(newState.leavesPagination).toEqual(pagination);
    });
  });

  describe('addLeave', () => {
    it('should add new leave to the leaves array', () => {
      const state = {
        ...initialState,
        leaves: [{ id: 1, leave_type_name: 'Casual' }],
      };

      const newLeave = { id: 2, leave_type_name: 'Sick', status: 'PENDING' };
      const action = addLeave(newLeave);
      const newState = leaveSlice(state, action);

      expect(newState.leaves).toHaveLength(2);
      expect(newState.leaves[0]).toEqual(newLeave);
    });

    it('should add leave to empty array', () => {
      const state = initialState;
      const newLeave = { id: 1, leave_type_name: 'Casual' };

      const action = addLeave(newLeave);
      const newState = leaveSlice(state, action);

      expect(newState.leaves).toHaveLength(1);
      expect(newState.leaves[0]).toEqual(newLeave);
    });
  });

  describe('updateLeave', () => {
    it('should update existing leave by id', () => {
      const state = {
        ...initialState,
        leaves: [
          { id: 1, leave_type_name: 'Casual', status: 'PENDING' },
          { id: 2, leave_type_name: 'Sick', status: 'APPROVED' },
        ],
      };

      const updatedLeave = { id: 1, leave_type_name: 'Casual', status: 'APPROVED' };
      const action = updateLeave(updatedLeave);
      const newState = leaveSlice(state, action);

      expect(newState.leaves[0].status).toBe('APPROVED');
      expect(newState.leaves[1].status).toBe('APPROVED'); // Other leave unchanged
    });

    it('should not modify array if leave not found', () => {
      const state = {
        ...initialState,
        leaves: [{ id: 1, leave_type_name: 'Casual' }],
      };

      const updatedLeave = { id: 999, leave_type_name: 'Unknown' };
      const action = updateLeave(updatedLeave);
      const newState = leaveSlice(state, action);

      expect(newState.leaves).toHaveLength(1);
      expect(newState.leaves[0].id).toBe(1);
    });
  });

  describe('clearError', () => {
    it('should clear error message', () => {
      const state = { ...initialState, error: 'Some error' };
      const action = clearError();
      const newState = leaveSlice(state, action);

      expect(newState.error).toBeNull();
    });
  });

  describe('state immutability', () => {
    it('should not mutate original state on fetchStart', () => {
      const state = { ...initialState };
      const stateCopy = JSON.parse(JSON.stringify(state));

      leaveSlice(state, fetchStart());

      expect(state).toEqual(stateCopy);
    });

    it('should not mutate original state on addLeave', () => {
      const state = { ...initialState, leaves: [{ id: 1 }] };
      const stateCopy = JSON.parse(JSON.stringify(state));

      leaveSlice(state, addLeave({ id: 2 }));

      expect(state).toEqual(stateCopy);
    });
  });
});
