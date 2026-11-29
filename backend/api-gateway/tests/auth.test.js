import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { User } from '../src/models/User.js';
import { Session } from '../src/models/Session.js';
import { CSRF_HEADERS, TEST_PASSWORD, buildTestApp, signIn, startMemoryDb, stopMemoryDb } from './helpers/testApp.js';

const ID = '3f2b8c1e-1a2b-4c3d-8e9f-0a1b2c3d4e5f';
const PROTECTED = [
  ['get', '/api/v1/models'], ['get', '/api/v1/experiments'], ['post', '/api/v1/experiments'],
  ['get', `/api/v1/experiments/${ID}`], ['delete', `/api/v1/experiments/${ID}`], ['get', '/api/v1/assets'],
  ['post', '/api/v1/assets'], ['get', `/api/v1/assets/${ID}/original`], ['get', '/api/v1/jobs'],
  ['get', `/api/v1/images/${ID}/enhanced`], ['post', '/api/v1/images'], ['post', '/api/v1/runs'],
  ['get', `/api/v1/batches/${ID}`], ['post', `/api/v1/batches/${ID}/retry`], ['get', `/api/v1/reports/jobs/${ID}`],
  ['get', '/api/v1/stats'],
];
const cookieOf = (res) => res.headers['set-cookie']?.find((c) => c.includes('lc_session')) ?? '';

describe('Authentication (C1)', () => {
  before(startMemoryDb);
  after(stopMemoryDb);

  it('rejects every data endpoint without a session (401)', async () => {
    const { app } = buildTestApp();
    for (const [method, path] of PROTECTED) {
      const res = await request(app)[method](path).set(CSRF_HEADERS);
      assert.equal(res.status, 401, `${method.toUpperCase()} ${path}`);
      assert.equal(res.body.error.code, 'UNAUTHORIZED');
    }
  });

  it('registers with a hardened session cookie and never returns the password hash', async () => {
    const { app } = buildTestApp();
    const res = await request(app).post('/api/v1/auth/register').set(CSRF_HEADERS)
      .send({ email: 'Alice@Lab.test', password: TEST_PASSWORD }).expect(201);
    const cookie = cookieOf(res);
    assert.match(cookie, /HttpOnly/);
    assert.match(cookie, /SameSite=Strict/);
    assert.match(cookie, /Path=\//);
    assert.equal(res.headers['cache-control'], 'no-store');
    assert.deepEqual(Object.keys(res.body.data.user).sort(), ['email', 'id', 'role']);
    assert.equal(res.body.data.user.email, 'alice@lab.test');
    const stored = await User.findOne({ email: 'alice@lab.test' }).select('+passwordHash');
    assert.match(stored.passwordHash, /^scrypt\$32768\$8\$1\$/);
    assert.ok(!(await Session.findOne()).tokenHash.includes(cookie.split('=')[1].split(';')[0]), 'only a token hash is stored');
  });

  it('uses a __Host- Secure cookie and HSTS when cookies are secure', async () => {
    const { app } = buildTestApp({}, { auth: { cookieSecure: true } });
    const res = await request(app).post('/api/v1/auth/register').set(CSRF_HEADERS)
      .send({ email: 'secure@lab.test', password: TEST_PASSWORD }).expect(201);
    assert.match(cookieOf(res), /^__Host-lc_session=.*; Secure$/);
    assert.match(res.headers['strict-transport-security'], /max-age=31536000/);
  });

  it('enforces the password policy and unique emails', async () => {
    const { app } = buildTestApp();
    const send = (body) => request(app).post('/api/v1/auth/register').set(CSRF_HEADERS).send(body);
    assert.equal((await send({ email: 'bob@lab.test', password: 'short' })).status, 400);
    assert.equal((await send({ email: 'bob@lab.test', password: 'aaaaaaaaaaaaaaaa' })).status, 400);
    assert.equal((await send({ email: 'not-an-email', password: TEST_PASSWORD })).status, 400);
    await send({ email: 'bob@lab.test', password: TEST_PASSWORD }).expect(201);
    assert.equal((await send({ email: 'BOB@lab.test', password: TEST_PASSWORD })).status, 409);
  });

  it('gives the same answer for a wrong password and an unknown email', async () => {
    const { app } = buildTestApp();
    await signIn(app, 'carol@lab.test');
    const login = (email, password) => request(app).post('/api/v1/auth/login').set(CSRF_HEADERS).send({ email, password });
    const wrong = await login('carol@lab.test', 'wrong password here');
    const unknown = await login('nobody@lab.test', 'wrong password here');
    assert.equal(wrong.status, 401);
    assert.deepEqual(wrong.body, unknown.body);
    assert.equal((await login({ $ne: null }, { $ne: null })).status, 401, 'operator objects are not queries');
  });

  it('locks an account after repeated failures', async () => {
    const { app } = buildTestApp({}, { auth: { maxFailedLogins: 3 } });
    await signIn(app, 'dave@lab.test');
    const login = (password) => request(app).post('/api/v1/auth/login').set(CSRF_HEADERS).send({ email: 'dave@lab.test', password });
    for (let i = 0; i < 3; i += 1) assert.equal((await login('wrong password here')).status, 401);
    const locked = await login(TEST_PASSWORD);
    assert.equal(locked.status, 423);
    assert.equal(locked.body.error.code, 'ACCOUNT_LOCKED');
  });

  it('rotates the session on login and fully revokes it on logout', async () => {
    const { app } = buildTestApp();
    const reg = await request(app).post('/api/v1/auth/register').set(CSRF_HEADERS)
      .send({ email: 'erin@lab.test', password: TEST_PASSWORD }).expect(201);
    const first = cookieOf(reg).split(';')[0];
    const login = await request(app).post('/api/v1/auth/login').set(CSRF_HEADERS).set('Cookie', first)
      .send({ email: 'erin@lab.test', password: TEST_PASSWORD }).expect(200);
    const second = cookieOf(login).split(';')[0];
    assert.notEqual(first, second);
    assert.equal((await request(app).get('/api/v1/experiments').set('Cookie', first)).status, 401, 'pre-login session revoked');
    const me = await request(app).get('/api/v1/auth/session').set('Cookie', second).expect(200);
    assert.equal(me.body.data.user.email, 'erin@lab.test');

    const out = await request(app).post('/api/v1/auth/logout').set(CSRF_HEADERS).set('Cookie', second).expect(204);
    assert.match(cookieOf(out), /Max-Age=0/);
    const replay = await request(app).get('/api/v1/experiments').set('Cookie', second);
    assert.equal(replay.status, 401, 'a captured cookie is useless after logout');
  });

  it('refuses self-registration when it is closed', async () => {
    const { app } = buildTestApp({}, { auth: { registrationMode: 'closed' } });
    const res = await request(app).post('/api/v1/auth/register').set(CSRF_HEADERS)
      .send({ email: 'frank@lab.test', password: TEST_PASSWORD });
    assert.equal(res.status, 403);
    assert.equal((await request(app).get('/api/v1/auth/session')).body.data.registrationOpen, false);
  });
});
