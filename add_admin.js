const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const bcrypt = require('bcryptjs');

const dbFile = path.join(__dirname, 'data.db');
const db = new sqlite3.Database(dbFile);

const username = 'Nitin';
const password = 'Nitin@123';

db.serialize(() => {
  db.get('SELECT * FROM admins WHERE username = ?', [username], (err, row) => {
    if (err) {
      console.error('DB error', err.message);
      process.exit(1);
    }
    if (row) {
      console.log('Admin already exists:', username);
      db.close();
      return;
    }

    const hash = bcrypt.hashSync(password, 10);
    db.run('INSERT INTO admins (username, password_hash) VALUES (?, ?)', [username, hash], function (e) {
      if (e) {
        console.error('Insert error', e.message);
        process.exit(1);
      }
      console.log('Admin created:', username);
      db.close();
    });
  });
});
