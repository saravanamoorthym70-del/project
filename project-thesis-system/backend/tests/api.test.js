/* HTTP-level checks that do not need a database (auth gate, validation, security headers). */
const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../app');

describe('API without a database', () => {
  test('health endpoint', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });
  test('security headers are set', async () => {
    const res = await request(app).get('/api/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });
  test('protected routes need a token', async () => {
    for (const path of ['/api/projects', '/api/users', '/api/reports/summary', '/api/audit-logs', '/api/notifications']) {
      expect((await request(app).get(path)).status).toBe(401);
    }
  });
  test('garbage and wrong-secret tokens are rejected', async () => {
    expect((await request(app).get('/api/projects').set('Authorization', 'Bearer abc')).status).toBe(401);
    const forged = jwt.sign({ sub: '507f1f77bcf86cd799439011', role: 'ADMIN' }, 'not-the-secret');
    expect((await request(app).get('/api/users').set('Authorization', `Bearer ${forged}`)).status).toBe(401);
  });
  test('registration validates input before touching the database', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: 'A', email: 'nope', password: 'short' });
    expect(res.status).toBe(422);
    expect(res.body.details.map((d) => d.field)).toEqual(expect.arrayContaining(['name', 'email', 'password', 'rollNumber', 'department']));
  });
  test('login validates input', async () => {
    expect((await request(app).post('/api/auth/login').send({})).status).toBe(422);
  });
  test('refresh without cookie is 401', async () => {
    expect((await request(app).post('/api/auth/refresh')).status).toBe(401);
  });
  test('cron endpoint rejects callers without the secret', async () => {
    expect((await request(app).get('/api/cron/deadline-reminders')).status).toBe(401);
    expect((await request(app).get('/api/cron/deadline-reminders').set('Authorization', 'Bearer guess')).status).toBe(401);
  });
  test('root route identifies the API', async () => {
    expect((await request(app).get('/')).body.health).toBe('/api/health');
  });
  test('unknown route returns JSON 404', async () => {
    const res = await request(app).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });
});
