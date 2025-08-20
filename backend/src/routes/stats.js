const express = require('express');
const fs = require('fs/promises'); // async file I/O
const path = require('path');
const router = express.Router();

// Path to items.json file
let DATA_PATH = path.join(__dirname, '../../../data/items.json');

/**
 * Set DATA_PATH dynamically (used in tests)
 */
function setDataPath(newPath) {
  DATA_PATH = newPath;
}

// Cache to avoid recalculating stats on every request
let cachedStats = null;
let lastModified = 0;

// Compute total items and average price from items.json
async function computeStats() {
  const raw = await fs.readFile(DATA_PATH, 'utf-8');
  const items = JSON.parse(raw);

  const total = items.length;

  // Sum only valid prices
  const sumPrice = items.reduce((acc, cur) => acc + (typeof cur.price === 'number' ? cur.price : 0), 0);

  const averagePrice = total > 0 ? sumPrice / total : 0;

  return {
    total,
    averagePrice
  };
}

// GET /api/stats
// Returns total items and average price
// Used cache and file modification timestamp to avoid unnecessary recalculation
router.get('/', async (req, res, next) => {
  try {
    const stat = await fs.stat(DATA_PATH); // get file modification time

    if (!cachedStats || stat.mtimeMs > lastModified) {
      cachedStats = await computeStats();
      lastModified = stat.mtimeMs;
    }

    res.json(cachedStats);
  } catch (err) {
    next(err);
  }
});

module.exports = { router, setDataPath };
