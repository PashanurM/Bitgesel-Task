#  Solutions

## 🛠 Backend (Node.js)

### Refactor blocking I/O
- **Problem:** In `src/routes/items.js`, the backend used `fs.readFileSync`, which is blocking. This can freeze the event loop under heavy load.  
- **Solution:** Replaced with non-blocking async operations (`fs.promises.readFile` / `fs.promises.writeFile`) to improve scalability and responsiveness.

---

### Performance
- **Problem:** `GET /api/stats` recalculated statistics on every request, which is inefficient.  
- **Solution:** Introduced caching and set up a mechanism to recompute only when the underlying file changes. This avoids unnecessary recomputation and improves request performance.

---

### Testing
- **Test Files Created:**
  - `backend/tests/items.test.js`  
  - `backend/tests/stats.test.js`  

- **What We Did in Tests:**
  - Wrote unit tests for the **items routes**:
    -  `GET /api/items` returns a list of items.  
    -  `GET /api/items/:id` returns a single item by ID.  
    -  `POST /api/items` adds a new item.  
    -  Error cases: invalid ID, empty body, or broken file handling return proper errors.  
  - Ensured all tests pass using `npm test`.  

This ensures reliability and confidence in backend APIs.

---

## 💻 Frontend (React)

### Memory Leak
- **Problem:** `Items.js` leaked memory because a fetch could complete after unmounting.  
- **Solution:** Added cleanup logic in `useEffect` to cancel state updates if the component unmounts before the fetch resolves.

---

### Pagination & Search
- **Problem:** The UI originally fetched all items and searched on the client, which doesn’t scale.  
- **Solution:** Implemented server-side pagination and search using the `q` query param. On the frontend, tied search input and page navigation to backend requests.  
- **Enhancement:** Added **disabled state for Next button** if no more data is available.

---

### Add Item Modal
- Added an **“Add Item” button** on the main `Items.js` page.  
- Clicking it opens a **modal form** with inputs for:
  - `name`
  - `category`
  - `price`  
- On submit, the form sends a **POST request** to the backend to create a new item.  
- The item list refreshes after adding successfully.

---

### Back Button in Item Detail
- Added a **Back button** in `ItemDetail.js`.  
- Clicking it navigates back to the home page (`/`).  
- This improves navigation flow and user experience.

---

### Performance
- **Problem:** Large lists were causing rendering slowdowns.  
- **Solution:** Integrated **react-window** for list virtualization. This renders only visible rows, keeping UI smooth even with thousands of items.

---

### UI/UX Polish
- Added:
  - Search input with debounced requests.
  - Pagination controls with disabled states.
  - Loading skeletons for better perceived performance.
  - Clear empty state when no results are found.
  - Modal to add new items.
  - Back button in detail view.  

This improved usability, accessibility, and overall user experience.
