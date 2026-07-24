/**
 * Dredd Hooks for Mercury Payroll API Testing
 * 
 * This file contains setup/teardown code that runs before/after tests.
 * Use it to:
 * - Create test data
 * - Authenticate requests
 * - Mock responses
 * - Clean up test data
 */

const hooks = require('hooks');
const axios = require('axios');

const API_URL = `${process.env.API_SERVER_URL || 'http://localhost:5000'}/api`;
let authToken = null;
let testIds = {
  employeeId: null,
  leaveId: null,
  payrollRunId: null
};

/**
 * Setup: Register test user and get auth token
 * Runs ONCE before all tests
 */
hooks.beforeAll((transactions, callback) => {
  console.log('Setting up test environment...');
  
  // Register a test user
  axios.post(`${API_URL}/auth/register`, {
    name: 'Test Admin',
    email: `test-admin-${Date.now()}@test.local`,
    password: 'TestPass123456!',
    company_name: 'Test Company',
    pan_number: '123456789',
    address: '123 Test Street',
    location: 'Test City',
    ward_registration_number: 'TEST123'
  })
    .then((response) => {
      if (response.data.success && response.data.data.token) {
        authToken = response.data.data.token;
        console.log('✅ Test user created and authenticated');
        callback();
      } else {
        console.error('❌ Failed to get auth token:', response.data);
        callback(new Error('Authentication failed'));
      }
    })
    .catch((error) => {
      console.error('❌ Registration error:', error.message);
      // Continue anyway - some tests may not need auth
      callback();
    });
});

/**
 * Add authorization header to all authenticated requests
 */
hooks.beforeEach((transaction, callback) => {
  // Skip auth for login/register endpoints
  if (transaction.name.includes('Register') || 
      transaction.name.includes('Login') ||
      transaction.name.includes('Health')) {
    return callback();
  }

  // Add Bearer token to all other requests
  if (authToken) {
    transaction.request.headers = transaction.request.headers || {};
    transaction.request.headers['Authorization'] = `Bearer ${authToken}`;
  }

  callback();
});

/**
 * Cleanup: Optionally delete test data after tests complete
 */
hooks.afterAll((transactions, callback) => {
  console.log('Cleaning up test data...');
  // Add cleanup logic here if needed
  callback();
});

/**
 * Custom error handling for specific tests
 */
hooks.afterEach((transaction, callback) => {
  // You can inspect results and take action
  if (transaction.status === 'failed') {
    console.log(`⚠️  Test failed: ${transaction.name}`);
  }
  callback();
});

module.exports = hooks;
