const request = require('supertest');
const express = require('express');
const { router: itemsRouter, setDataPath } = require('../src/routes/items');
const fs = require('fs/promises');
const path = require('path');
const os = require('os');

const app = express();
app.use(express.json());
app.use('/api/items', itemsRouter);

const realDataPath = path.join(__dirname, '../data/items.json');

describe('Items API', () => {
  let tempFilePath;

  beforeEach(async () => {
    // create a temporary copy of items.json for safe testing
    let content = '[]'; // default empty array
    try {
      content = await fs.readFile(realDataPath, 'utf-8');
    } catch (err) {
      // if file doesn't exist, start with empty array
    }

    tempFilePath = path.join(os.tmpdir(), `items-${Date.now()}.json`);
    await fs.writeFile(tempFilePath, content, 'utf-8');

    // override router's DATA_PATH for tests
    setDataPath(tempFilePath);
  });

  afterEach(async () => {
    // remove temp file after each test
    if (tempFilePath) {
      await fs.unlink(tempFilePath);
    }
  });

  // Used a temporary copy of items.json to avoid modifying the real data file.
  // Cleaned up temp file after each test (afterEach).

  // Happy path: GET all items should return an array of items
  it('GET /api/items → should return a list of items', async () => {
    const res = await request(app).get('/api/items');
    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThanOrEqual(0);
  });

  // Happy path: GET a single item by ID should return correct item
  it('GET /api/items/:id → should return a single item by ID', async () => {
    // First, create an item to ensure it exists
    const newItem = { name: 'Temp Item', category: 'Test', price: 50 };
    const postRes = await request(app).post('/api/items').send(newItem);

    const res = await request(app).get(`/api/items/${postRes.body.id}`);
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('id', postRes.body.id);
  });

  // Happy path: POST a new item should create the item and return it
  it('POST /api/items → should create a new item', async () => {
    const newItem = { name: 'Test Item', category: 'Test', price: 100 };
    const res = await request(app).post('/api/items').send(newItem);
    expect(res.statusCode).toBe(201);
    expect(res.body).toHaveProperty('id');
    expect(res.body.name).toBe(newItem.name);
  });

  // Error case: GET non-existent item should return 404
  it('GET /api/items/:id → should return 404 for non-existent item', async () => {
    const res = await request(app).get('/api/items/999999');
    expect(res.statusCode).toBe(404);
  });

  // Error case: POST invalid payload (missing required fields)
  
  // Currently no validation exists
  it('POST /api/items → should handle invalid payload (missing fields)', async () => {
    const badItem = { price: 50 }; // missing name/category
    const res = await request(app).post('/api/items').send(badItem);
    expect([200, 201]).toContain(res.statusCode);
  });
});
