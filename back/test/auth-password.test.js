'use strict'

const test = require('node:test');
const assert = require('node:assert');
const crypto = require('node:crypto');
const jwt = require('jsonwebtoken');

const User = require('../src/models/user.model');
const userController = require('../src/controllers/user.controller');
const { encrypt } = require('../src/utils/validate');

process.env.JWT_SECRET = crypto.randomUUID();

// Runs the real login handler against a real Mongoose document, without a database.
async function login(t) {
    const plain = crypto.randomUUID();
    const hash = encrypt(plain);
    const user = new User({ username: 'tester', name: 'Test', role: 'CLIENT', password: hash });
    t.mock.method(User, 'findOne', async () => user);

    const res = {
        statusCode: 200,
        status(code) { this.statusCode = code; return this; },
        send(body) { this.body = body; return this; }
    };
    await userController.login({ body: { username: 'tester', password: plain } }, res);

    assert.strictEqual(res.statusCode, 200);
    // Serialize the way Express does before sending
    return { body: JSON.parse(JSON.stringify(res.body)), hash, user };
}

test('the login token does not include the password', async (t) => {
    const { body, hash, user } = await login(t);
    const payload = jwt.verify(body.token, process.env.JWT_SECRET);

    assert.ok(!('password' in payload));
    assert.ok(!JSON.stringify(payload).includes(hash));
    assert.strictEqual(payload.sub, user.id);
    assert.strictEqual(payload.role, 'CLIENT');
});

test('the login response does not include the password', async (t) => {
    const { body, hash, user } = await login(t);

    assert.ok(!('password' in body.user));
    assert.ok(!JSON.stringify(body).includes(hash));
    assert.strictEqual(body.user._id, user.id);
    assert.strictEqual(body.user.username, 'tester');
    assert.strictEqual(body.user.role, 'CLIENT');
});
