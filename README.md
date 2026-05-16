# Herballyf — Local Development

This is a minimal product + blog site with a simple admin UI and a REST API.

Prerequisites
- Node.js (16+ recommended)

Install

```bash
cd /Users/ritik/Desktop/moringa
npm install
```

Run

```bash
npm start
# or for development with auto-reload (if you installed dev deps):
npm run dev
```

Open the site at http://localhost:3000

Features
- Public pages: `public/index.html` shows products and blogs.
-- Admin page: `GET /admin` (requires admin login) provides forms to add products and blogs. Use `/admin-login.html` to sign in.
- API endpoints:
  - `GET /api/products` — list products
  - `POST /api/products` — add product (multipart/form-data; field name `image`)
  - `PUT /api/products/:id` — update
  - `DELETE /api/products/:id` — delete
  - `GET /api/blogs`, `POST /api/blogs`, `PUT /api/blogs/:id`, `DELETE /api/blogs/:id`

Images uploaded via the admin form are stored in `public/images` and served at `/images/*`.

Next steps you might want me to help with:
- Add authentication for the admin page
- Replace SQLite with a hosted database
- Add product categories and search
