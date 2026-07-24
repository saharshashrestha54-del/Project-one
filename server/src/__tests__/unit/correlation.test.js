const { correlationMiddleware, correlationContext } = require('../../middleware/correlation');

describe('Correlation Middleware', () => {
  it('should generate a new correlation ID if not present in headers', (done) => {
    const req = { headers: {} };
    const res = {
      setHeader: jest.fn()
    };
    const next = () => {
      const store = correlationContext.getStore();
      expect(store).toBeDefined();
      expect(store.correlationId).toBeDefined();
      expect(typeof store.correlationId).toBe('string');
      expect(res.setHeader).toHaveBeenCalledWith('x-correlation-id', store.correlationId);
      done();
    };

    correlationMiddleware(req, res, next);
  });

  it('should reuse existing correlation ID from headers if it is a valid UUIDv4', (done) => {
    const existingCid = '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d';
    const req = { headers: { 'x-correlation-id': existingCid } };
    const res = {
      setHeader: jest.fn()
    };
    const next = () => {
      const store = correlationContext.getStore();
      expect(store).toBeDefined();
      expect(store.correlationId).toBe(existingCid);
      expect(res.setHeader).toHaveBeenCalledWith('x-correlation-id', existingCid);
      done();
    };

    correlationMiddleware(req, res, next);
  });

  it('should discard invalid correlation ID and generate a fresh UUIDv4', (done) => {
    const invalidCid = 'not-a-uuid-1234';
    const req = { headers: { 'x-correlation-id': invalidCid } };
    const res = {
      setHeader: jest.fn()
    };
    const next = () => {
      const store = correlationContext.getStore();
      expect(store).toBeDefined();
      expect(store.correlationId).not.toBe(invalidCid);
      expect(store.correlationId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
      expect(res.setHeader).toHaveBeenCalledWith('x-correlation-id', store.correlationId);
      done();
    };

    correlationMiddleware(req, res, next);
  });

  it('should reject injection attempts (CRLF, script tags) and fallback to a fresh UUIDv4', (done) => {
    const payload = '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d\r\nINJECTED_LOG_LINE\n<script>alert(1)</script>';
    const req = { headers: { 'x-correlation-id': payload } };
    const res = {
      setHeader: jest.fn()
    };
    const next = () => {
      const store = correlationContext.getStore();
      expect(store).toBeDefined();
      expect(store.correlationId).not.toBe(payload);
      expect(store.correlationId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
      expect(res.setHeader).toHaveBeenCalledWith('x-correlation-id', store.correlationId);
      done();
    };

    correlationMiddleware(req, res, next);
  });
});
