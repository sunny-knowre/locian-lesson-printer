# Locian Lesson Printer

Internal tool to browse course curricula and print lesson problem sets.

## Setup

1. Copy `.env.example` to `.env` and fill in your DB credentials:
   ```
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=your_user
   DB_PASS=your_password
   DB_NAME=your_db
   PORT=3334
   ```

2. Install dependencies and start:
   ```bash
   npm install
   npm start        # port 3334
   # or
   npm run dev      # with auto-reload
   ```

## Usage

Open `http://localhost:3334` in your browser.

### Browsing a curriculum

1. Enter a **T_NO** (curriculum ID) in the top bar and click **load** (or press Enter)
2. The left panel populates with chapters and lessons
3. Click any lesson to preview its problems in the main panel
4. Toggle **Show solution** to include/hide answer blocks

### Printing a single lesson

1. Select a lesson in the tree
2. Click **⎙ Print** in the main header
3. A print page opens — adjust zoom if needed, then click **⎙ Print** and save as PDF

### Printing all lessons (full curriculum)

1. After loading a curriculum, click **⎙ Print All** in the top bar
2. A print page opens and begins loading all lessons sequentially
3. **Wait for all pages to finish loading** — the Table of Contents appears at the top only once every lesson has been fetched and rendered
4. Adjust zoom using the **−** / **+** buttons until the layout looks right
5. Click **⎙ Print** and save as PDF (use landscape orientation if needed)

> The print page loads lessons one by one from the DB, so larger curricula take a moment. Do not print before the TOC appears — content will be incomplete.
> used 70% zoom last time
