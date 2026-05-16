const express = require('express');
const multer = require('multer');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const session = require('express-session');

const app = express();
const PORT = process.env.PORT || 3000;

// Ensure image folder exists
const imagesDir = path.join(__dirname, 'public', 'images');
fs.mkdirSync(imagesDir, { recursive: true });

// Multer setup
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, imagesDir),
  filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname.replace(/[^a-zA-Z0-9.\-\_]/g, '_'))
});
const upload = multer({ storage });

// Middleware to optionally run multer only for multipart/form-data requests
function optionalUpload(req, res, next) {
  const ct = (req.headers['content-type'] || '').toLowerCase();
  if (ct.startsWith('multipart/form-data')) {
    return upload.single('image')(req, res, next);
  }
  next();
}

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Sessions for admin auth (development: MemoryStore)
app.use(session({
  secret: process.env.SESSION_SECRET || 'change-this-secret',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 24 * 60 * 60 * 1000 }
}));

function requireAdmin(req, res, next) {
  if (req.session && req.session.admin) return next();
  return res.status(401).json({ error: 'Unauthorized' });
}

// Serve static frontend and images
app.use('/images', express.static(path.join(__dirname, 'public', 'images')));
// Prevent direct public access to the admin HTML file — always require login
app.use((req, res, next) => {
  if (req.path === '/admin.html') return res.redirect('/admin-login.html');
  next();
});

// --- NEW: inject CSS+JS into served HTML pages to move "Herballyf" left and other header content right ---
// (replaced/updated implementation)
function injectHeaderAdjust(req, res, next) {
  const acceptsHtml = req.accepts && req.accepts('html');
  if (!acceptsHtml) return next();

  // map "/" to index.html
  let relPath = req.path === '/' ? '/index.html' : req.path;
  if (!relPath.endsWith('.html')) return next();

  const filePath = path.join(__dirname, 'public', relPath.replace(/^\//, ''));
  fs.readFile(filePath, 'utf8', (err, data) => {
    if (err) return next(); // file not found or other -> let static middleware handle

    const css = `
      <style>
        /* Keep all header items left-aligned */
        .header-adjust{display:flex;justify-content:flex-start;align-items:center;gap:1rem;flex-wrap:wrap;}
        @media(max-width:600px){ .header-adjust{flex-direction:column;align-items:flex-start;} }
      </style>
    `;
    const script = `
      <script>
      (function(){
        try {
          document.addEventListener('DOMContentLoaded', function(){
            // No header rearrange — keep all header items left-aligned.

            // If this is the main page, remove blog sections (client-side) to keep index.html unchanged on disk
            if (location.pathname === '/' || /index\\.html$/.test(location.pathname)) {
              try {
                var candidates = document.querySelectorAll('[id*=\"blog\"], [class*=\"blog\"], [id*=\"blogs\"], [class*=\"blogs\"]');
                Array.prototype.slice.call(candidates).forEach(function(el){
                  var s = el.closest('section') || el.closest('div') || el;
                  if (s) s.parentNode && s.parentNode.removeChild(s);
                });
                // remove headings / elements that explicitly mention 'blog' (extra safety)
                var nodes = Array.prototype.slice.call(document.querySelectorAll('h1,h2,h3,h4,p,div'));
                nodes.forEach(function(n){
                  if (n && n.textContent && /\\bblog(s)?\\b/i.test(n.textContent)) {
                    var s = n.closest('section') || n.closest('div') || n;
                    if (s) s.parentNode && s.parentNode.removeChild(s);
                  }
                });
              } catch(e){}
            }

            // Rewire or fix any "Blog"/"Blogs" links/buttons to point to /blogs.html
            try {
              var els = Array.prototype.slice.call(document.querySelectorAll('a,button'));
              els.forEach(function(el){
                var t = (el.textContent || '').trim();
                if (!t) return;
                if (/\\bblogs?\\b/i.test(t)) {
                  if (el.tagName === 'A') {
                    el.setAttribute('href', '/blogs.html');
                    el.addEventListener && el.addEventListener('click', function(e){ /* natural navigation */ });
                  } else {
                    el.addEventListener('click', function(){ location.href = '/blogs.html'; });
                  }
                }
              });
            } catch(e){}
          });
        } catch(e){}
      })();
      </script>
    `;
    // inject CSS before </head> and script before </body>
    let out = data.replace(/<\/head>/i, css + '</head>');
    out = out.replace(/<\/body>/i, script + '</body>');
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(out);
  });
}
app.use(injectHeaderAdjust);
// --- END NEW ---

app.use(express.static(path.join(__dirname, 'public')));

// Admin routes
app.get('/admin', (req, res) => {
  if (req.session && req.session.admin) {
    return res.sendFile(path.join(__dirname, 'public', 'admin.html'));
  }
  return res.redirect('/admin-login.html');
});

app.post('/admin/login', (req, res) => {
  const user = req.body.username;
  const pass = req.body.password;

  db.get('SELECT * FROM admins WHERE username = ?', [user], (err, row) => {
    if (err) return res.status(500).send('Server error');
    if (row) {
      const ok = bcrypt.compareSync(pass, row.password_hash);
      if (ok) {
        req.session.admin = true;
        return res.redirect('/admin');
      }
      return res.status(401).send('Invalid credentials');
    }

    // fallback to env-based credentials (for bootstrapping)
    const ADMIN_USER = process.env.ADMIN_USER || 'admin';
    const ADMIN_PASS = process.env.ADMIN_PASS || 'password';
    if (user === ADMIN_USER && pass === ADMIN_PASS) {
      req.session.admin = true;
      return res.redirect('/admin');
    }
    return res.status(401).send('Invalid credentials');
  });
});

app.get('/admin/logout', (req, res) => {
  req.session.destroy(() => res.redirect('/'));
});

// Setup SQLite DB
const dbFile = path.join(__dirname, 'data.db');
const db = new sqlite3.Database(dbFile);

db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    description TEXT,
    price REAL,
    image TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS blogs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT,
    content TEXT,
    image TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // Admin users table
  db.run(`CREATE TABLE IF NOT EXISTS admins (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE,
    password_hash TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);
});

// Helpers
function deleteImageIfExists(imagePath) {
  if (!imagePath) return;
  const full = path.join(__dirname, 'public', imagePath.replace(/^\//, ''));
  fs.unlink(full, (err) => {});
}

// Products API
app.get('/api/products', (req, res) => {
  db.all('SELECT * FROM products ORDER BY id DESC', (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.get('/api/products/:id', (req, res) => {
  db.get('SELECT * FROM products WHERE id = ?', [req.params.id], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(row);
  });
});

app.post('/api/products', requireAdmin, upload.single('image'), (req, res) => {
  const { name, description, price } = req.body;
  const image = req.file ? `/images/${req.file.filename}` : null;
  db.run(
    'INSERT INTO products (name, description, price, image) VALUES (?, ?, ?, ?)',
    [name, description, price || 0, image],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      db.get('SELECT * FROM products WHERE id = ?', [this.lastID], (e, row) => res.json(row));
    }
  );
});

app.put('/api/products/:id', requireAdmin, optionalUpload, (req, res) => {
  const id = req.params.id;
  db.get('SELECT * FROM products WHERE id = ?', [id], (err, existing) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!existing) return res.status(404).json({ error: 'Not found' });

    const { name, description, price } = req.body;
    const image = req.file ? `/images/${req.file.filename}` : existing.image;

    db.run(
      'UPDATE products SET name = ?, description = ?, price = ?, image = ? WHERE id = ?',
      [name || existing.name, description || existing.description, price || existing.price, image, id],
      function (e) {
        if (e) return res.status(500).json({ error: e.message });
        if (req.file && existing.image) deleteImageIfExists(existing.image);
        db.get('SELECT * FROM products WHERE id = ?', [id], (er, row) => res.json(row));
      }
    );
  });
});

app.delete('/api/products/:id', requireAdmin, (req, res) => {
  const id = req.params.id;
  db.get('SELECT * FROM products WHERE id = ?', [id], (err, existing) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!existing) return res.status(404).json({ error: 'Not found' });
    db.run('DELETE FROM products WHERE id = ?', [id], function (e) {
      if (e) return res.status(500).json({ error: e.message });
      if (existing.image) deleteImageIfExists(existing.image);
      res.json({ success: true });
    });
  });
});

// Blogs API
app.get('/api/blogs', (req, res) => {
  db.all('SELECT * FROM blogs ORDER BY id DESC', (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.post('/api/blogs', requireAdmin, upload.single('image'), (req, res) => {
  const { title, content } = req.body;
  const image = req.file ? `/images/${req.file.filename}` : null;
  db.run(
    'INSERT INTO blogs (title, content, image) VALUES (?, ?, ?)',
    [title, content, image],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      db.get('SELECT * FROM blogs WHERE id = ?', [this.lastID], (e, row) => res.json(row));
    }
  );
});

app.put('/api/blogs/:id', requireAdmin, optionalUpload, (req, res) => {
  const id = req.params.id;
  db.get('SELECT * FROM blogs WHERE id = ?', [id], (err, existing) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!existing) return res.status(404).json({ error: 'Not found' });

    const { title, content } = req.body;
    const image = req.file ? `/images/${req.file.filename}` : existing.image;

    db.run(
      'UPDATE blogs SET title = ?, content = ?, image = ? WHERE id = ?',
      [title || existing.title, content || existing.content, image, id],
      function (e) {
        if (e) return res.status(500).json({ error: e.message });
        if (req.file && existing.image) deleteImageIfExists(existing.image);
        db.get('SELECT * FROM blogs WHERE id = ?', [id], (er, row) => res.json(row));
      }
    );
  });
});

app.delete('/api/blogs/:id', requireAdmin, (req, res) => {
  const id = req.params.id;
  db.get('SELECT * FROM blogs WHERE id = ?', [id], (err, existing) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!existing) return res.status(404).json({ error: 'Not found' });
    db.run('DELETE FROM blogs WHERE id = ?', [id], function (e) {
      if (e) return res.status(500).json({ error: e.message });
      if (existing.image) deleteImageIfExists(existing.image);
      res.json({ success: true });
    });
  });
});

// Admin registration (only when no admins exist, or by logged-in admin)
app.post('/admin/register', (req, res) => {
  const username = req.body.username;
  const password = req.body.password;
  if (!username || !password) return res.status(400).send('username and password required');

  db.get('SELECT COUNT(1) AS cnt FROM admins', (err, row) => {
    if (err) return res.status(500).send('Server error');
    const any = row && row.cnt > 0;
    if (any && !(req.session && req.session.admin)) {
      return res.status(403).send('Registration disabled');
    }

    const hash = bcrypt.hashSync(password, 10);
    db.run('INSERT INTO admins (username, password_hash) VALUES (?, ?)', [username, hash], function (e) {
      if (e) return res.status(500).send('Could not create admin');
      req.session.admin = true;
      return res.redirect('/admin');
    });
  });
});

// Admin management APIs
app.get('/api/admins', requireAdmin, (req, res) => {
  db.all('SELECT id, username, created_at FROM admins ORDER BY id', (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.post('/api/admins', requireAdmin, (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) return res.status(400).json({ error: 'username and password required' });
  const hash = bcrypt.hashSync(password, 10);
  db.run('INSERT INTO admins (username, password_hash) VALUES (?, ?)', [username, hash], function (e) {
    if (e) return res.status(500).json({ error: e.message });
    db.get('SELECT id, username, created_at FROM admins WHERE id = ?', [this.lastID], (er, row) => res.json(row));
  });
});

app.delete('/api/admins/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  db.get('SELECT COUNT(1) AS cnt FROM admins', (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (row.cnt <= 1) return res.status(400).json({ error: 'Cannot delete last admin' });
    db.run('DELETE FROM admins WHERE id = ?', [id], function (e) {
      if (e) return res.status(500).json({ error: e.message });
      res.json({ success: true });
    });
  });
});

app.listen(PORT, () => console.log(`Herballyf server running on http://localhost:${PORT}`));
