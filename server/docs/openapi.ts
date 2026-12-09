export function buildOpenApiSpec(serverUrl = 'http://localhost:4000') {
  return {
    openapi: '3.0.3',
    info: {
      title: 'Office Survivor 3D API',
      version: '1.0.0',
      description:
        'Production REST API for Office Survivor 3D (CH Play & Web): JWT Access + Rotating Refresh Tokens, Cloud Save Versioning, Server-Authoritative Anti-Cheat Runs, Google Play IAP Verification, Remote Config & In-App Account Deletion.',
    },
    servers: [{ url: serverUrl }],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
      schemas: {
        ErrorResponse: {
          type: 'object',
          properties: {
            error: { type: 'string' },
            code: { type: 'string' },
            requestId: { type: 'string' },
          },
          required: ['error', 'code'],
        },
      },
    },
    paths: {
      '/api/health': {
        get: {
          tags: ['Operations'],
          summary: 'Liveness probe',
          responses: { '200': { description: 'Service is running' } },
        },
      },
      '/api/ready': {
        get: {
          tags: ['Operations'],
          summary: 'Readiness probe (verifies database connectivity)',
          responses: {
            '200': { description: 'Database connected' },
            '503': { description: 'Database unavailable' },
          },
        },
      },
      '/api/config': {
        get: {
          tags: ['Remote Config'],
          summary: 'Get client version bounds, feature flags, balance multipliers & announcements',
          responses: { '200': { description: 'Remote config payload' } },
        },
      },
      '/api/auth/register': {
        post: {
          tags: ['Auth'],
          summary: 'Register a new Intern employee account',
          responses: {
            '201': { description: 'Account created with Access + Refresh tokens' },
            '409': { description: 'Username or email already registered' },
          },
        },
      },
      '/api/auth/login': {
        post: {
          tags: ['Auth'],
          summary: 'Login by username or email',
          responses: {
            '200': { description: 'Authenticated session + Access/Refresh tokens' },
            '401': { description: 'Invalid credentials' },
          },
        },
      },
      '/api/auth/refresh': {
        post: {
          tags: ['Auth'],
          summary: 'Rotate refresh token and issue a fresh Access + Refresh token pair',
          responses: {
            '200': { description: 'New token pair issued' },
            '401': { description: 'Expired, invalid, or reused refresh token' },
          },
        },
      },
      '/api/auth/logout': {
        post: {
          tags: ['Auth'],
          security: [{ bearerAuth: [] }],
          summary: 'Revoke current refresh token session',
          responses: { '200': { description: 'Logged out' } },
        },
      },
      '/api/auth/logout-all': {
        post: {
          tags: ['Auth'],
          security: [{ bearerAuth: [] }],
          summary: 'Revoke all active refresh sessions for this user',
          responses: { '200': { description: 'All sessions revoked' } },
        },
      },
      '/api/auth/me': {
        get: {
          tags: ['Auth'],
          security: [{ bearerAuth: [] }],
          summary: 'Get hydrated account, profile, entitlements, cloud save and recent runs',
          responses: { '200': { description: 'Account payload' } },
        },
      },
      '/api/auth/password': {
        put: {
          tags: ['Auth'],
          security: [{ bearerAuth: [] }],
          summary: 'Change password and rotate all active sessions',
          responses: {
            '200': { description: 'Password updated and fresh tokens returned' },
            '401': { description: 'Current password mismatch' },
          },
        },
      },
      '/api/auth/account': {
        delete: {
          tags: ['Auth'],
          security: [{ bearerAuth: [] }],
          summary: 'Google Play compliance: permanently delete user account & all personal data',
          responses: {
            '200': { description: 'Account permanently deleted' },
            '401': { description: 'Password confirmation failed' },
          },
        },
      },
      '/api/profile': {
        put: {
          tags: ['Profile'],
          security: [{ bearerAuth: [] }],
          summary: 'Update employee profile & 3D avatar configuration',
          responses: { '200': { description: 'Updated profile' } },
        },
      },
      '/api/game/sessions/start': {
        post: {
          tags: ['Gameplay'],
          security: [{ bearerAuth: [] }],
          summary: 'Start an anti-cheat tracked shift session',
          responses: { '201': { description: 'Shift session created' } },
        },
      },
      '/api/game/save': {
        put: {
          tags: ['Gameplay'],
          security: [{ bearerAuth: [] }],
          summary: 'Save active cloud progress (supports optimistic expectedVersion)',
          responses: {
            '200': { description: 'Save persisted' },
            '409': { description: 'Save version conflict' },
          },
        },
        delete: {
          tags: ['Gameplay'],
          security: [{ bearerAuth: [] }],
          summary: 'Clear active cloud save',
          responses: { '200': { description: 'Cleared' } },
        },
      },
      '/api/game/runs': {
        post: {
          tags: ['Gameplay'],
          security: [{ bearerAuth: [] }],
          summary: 'Submit completed shift/run with server-authoritative anti-cheat checks',
          responses: {
            '201': { description: 'Run recorded & profile/leaderboard updated' },
            '422': { description: 'Run failed anti-cheat validation' },
          },
        },
        get: {
          tags: ['Gameplay'],
          security: [{ bearerAuth: [] }],
          summary: 'List paginated run history for current player',
          responses: { '200': { description: 'Paginated run list' } },
        },
      },
      '/api/leaderboard': {
        get: {
          tags: ['Leaderboard'],
          summary: 'Paginated company leaderboard (optional department filter)',
          parameters: [
            { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 } },
            { name: 'offset', in: 'query', schema: { type: 'integer', default: 0 } },
            { name: 'department', in: 'query', schema: { type: 'string' } },
          ],
          responses: { '200': { description: 'Leaderboard entries + pagination metadata' } },
        },
      },
      '/api/store/catalog': {
        get: {
          tags: ['Store & IAP'],
          summary: 'List purchasable Google Play / Web products',
          responses: { '200': { description: 'Product catalog' } },
        },
      },
      '/api/store/entitlements': {
        get: {
          tags: ['Store & IAP'],
          security: [{ bearerAuth: [] }],
          summary: 'List entitlements owned by the current user',
          responses: { '200': { description: 'List of product IDs' } },
        },
      },
      '/api/store/verify-purchase': {
        post: {
          tags: ['Store & IAP'],
          security: [{ bearerAuth: [] }],
          summary: 'Verify Google Play / Web purchase receipt idempotently and grant entitlements',
          responses: {
            '200': { description: 'Purchase verified and entitlements synced' },
            '409': { description: 'Receipt already claimed by another user' },
          },
        },
      },
    },
  };
}
