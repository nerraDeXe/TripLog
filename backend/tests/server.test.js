const request = require('supertest');
const express = require('express');

describe('Server Health Check', () => {
  let app;
  
  beforeAll(() => {
    app = express();
    app.get('/', (req, res) => {
      res.send('Smart Travel Planner API is running');
    });
  });

  it('should return 200 and the correct message on the root endpoint', async () => {
    const res = await request(app).get('/');
    expect(res.statusCode).toBe(200);
    expect(res.text).toBe('Smart Travel Planner API is running');
  });
});
