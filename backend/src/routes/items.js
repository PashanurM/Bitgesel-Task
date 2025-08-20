const express = require('express');
const fs = require('fs/promises'); // Use async file operations (non-blocking)
const path = require('path');
const router = express.Router();

// Path to items.json file
let DATA_PATH = path.join(__dirname, '../../../data/items.json');

// Set DATA_PATH dynamically (used in tests)

function setDataPath(newPath) {
  DATA_PATH = newPath;
}

//Utility function to read items.json asynchronously. Returns parsed JSON array of items.

async function readData() {
  const raw = await fs.readFile(DATA_PATH, 'utf-8'); 
  return JSON.parse(raw);
}

// GET /api/items
// optional pagination and search via query params
router.get('/', async (req, res, next) => { 
  try {
    const data = await readData();
    const { limit = 10, page = 1, q } = req.query; // default values
    let results = data;

    // Server-side search by name
    if (q) {
      results = results.filter(item =>
        item.name.toLowerCase().includes(q.toLowerCase())
      );
    }

    // Pagination calculation
    const startIndex = (parseInt(page) - 1) * parseInt(limit);
    const endIndex = startIndex + parseInt(limit);
    results = results.slice(startIndex, endIndex);

    res.json(results);
  } catch (err) {
    next(err); // Pass errors to Express error handler
  }
});

// GET /api/items/:id
// Fetch single item by ID, 404 if not found
router.get('/:id', async (req, res, next) => {
  try {
    const data = await readData();
    const item = data.find(i => i.id === parseInt(req.params.id));
    if (!item) {
      const err = new Error('Item not found');
      err.status = 404;
      throw err;
    }
    res.json(item);
  } catch (err) {
    next(err);
  }
});

// POST /api/items
// Adds a new item to items.json
router.post('/', async (req, res, next) => {
  try {
    const item = req.body;
    const data = await readData();
    item.id = Date.now(); // simple unique ID
    data.push(item);

    await fs.writeFile(DATA_PATH, JSON.stringify(data, null, 2), 'utf-8');
    res.status(201).json(item);
  } catch (err) {
    next(err);
  }
});

module.exports = { router, setDataPath };
