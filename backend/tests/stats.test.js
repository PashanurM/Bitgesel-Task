const request = require('supertest');
const express = require('express');
const { router: statsRouter, setDataPath } = require('../src/routes/stats');
const fs = require('fs/promises');
const path = require('path');
const os = require('os');

const app = express();
app.use('/api/stats', statsRouter);

const realDataPath = path.join(__dirname, '../data/items.json');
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

describe('Stats API', () => {
  // Happy path: should return stats correctly
  it('should return total items and average price', async () => {
    const res = await request(app).get('/api/stats');
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('total');
    expect(res.body).toHaveProperty('averagePrice');
    expect(typeof res.body.total).toBe('number');
    expect(typeof res.body.averagePrice).toBe('number');
  });

  // Error case: simulate invalid JSON file
  it('should handle JSON parse error gracefully', async () => {
    // Backups original file
    const original = await fs.readFile(tempFilePath, 'utf-8');

    await fs.writeFile(tempFilePath, 'INVALID_JSON', 'utf-8');

    const res = await request(app).get('/api/stats');
    
    expect(res.statusCode).toBe(500);

    // Restores original file
    await fs.writeFile(tempFilePath, original, 'utf-8');
  });

  // Error case: simulate missing file
  it('should handle missing file error', async () => {
    const tempPath = tempFilePath + '.bak';
    await fs.rename(tempFilePath, tempPath); // temporarily removes file

    const res = await request(app).get('/api/stats');
    expect(res.statusCode).toBe(500);

    // Restores file
    await fs.rename(tempPath, tempFilePath);
  });

  // Cache behavior test
  it('should recalculate stats when file changes', async () => {
    // Make initial request → populates cache
    const firstRes = await request(app).get('/api/stats');
    const firstStats = firstRes.body;

    // Modify file
    const raw = await fs.readFile(tempFilePath, 'utf-8');
    const items = JSON.parse(raw);
    items.push({ id: Date.now(), name: 'Temp', price: 50 });
    await fs.writeFile(tempFilePath, JSON.stringify(items, null, 2), 'utf-8');

    // Next request → cache should detect file change and recalc
    const secondRes = await request(app).get('/api/stats');
    const secondStats = secondRes.body;

    expect(secondStats.total).toBe(firstStats.total + 1);

    // Restore file
    items.pop();
    await fs.writeFile(tempFilePath, JSON.stringify(items, null, 2), 'utf-8');
  });
});
