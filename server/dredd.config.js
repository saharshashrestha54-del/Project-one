/**
 * Dredd Configuration for Mercury Payroll API
 * 
 * Dredd automatically generates tests from your OpenAPI/Swagger spec
 * and validates that your API implements the spec correctly.
 */

module.exports = {
  // URL to your API server
  endpoint: process.env.API_SERVER_URL || 'http://localhost:5000',

  // Path to your OpenAPI/Swagger spec
  // You can provide a local file or URL
  spec: `${process.env.API_SERVER_URL || 'http://localhost:5000'}/api/docs/swagger.json`,

  // Output format
  reporter: ['json', 'cli'],

  // Output file for JSON report
  output: ['server/test-results/dredd-report.json'],

  // Additional Dredd options
  timeout: 5000,          // timeout per test in ms
  slowTests: 1000,        // tests slower than this are marked slow
  
  // Allow additional properties not in spec (relaxed validation)
  relaxedBodyValidation: false,
  
  // Do not fail on validation errors in responses
  relaxedHeadersValidation: false,

  // Hooks file for custom test setup/teardown
  hookfiles: ['server/dredd-hooks.js'],

  // Exclude certain endpoints from testing (if needed)
  // dry: true,            // parse tests but don't run them
  // only: [],             // only run tests matching these patterns
  // skip: []              // skip tests matching these patterns
};
