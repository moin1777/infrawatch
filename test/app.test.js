const request = require('supertest');
const express = require('express');

// Setting up a dummy app test since supertest needs an app instance
const app = express();
app.get('/health', (req, res) => res.status(200).json({ status: 'UP' }));

describe('GET /health', () => {
  it('responds with 200 and status UP', (done) => {
    request(app)
      .get('/health')
      .expect('Content-Type', /json/)
      .expect(200, { status: 'UP' }, done);
  });
});