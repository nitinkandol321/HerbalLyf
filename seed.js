const fs = require('fs');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();

const imagesDir = path.join(__dirname, 'public', 'images');
if (!fs.existsSync(imagesDir)) fs.mkdirSync(imagesDir, { recursive: true });

const dbFile = path.join(__dirname, 'data.db');
const db = new sqlite3.Database(dbFile);

const products = [
  {
    name: 'Herbal Tea — Chamomile Blend',
    description: 'A calming chamomile and lemongrass blend to soothe and relax.',
    price: 8.99,
    image: '/images/product1.jpg'
  },
  {
    name: 'Organic Neem Soap',
    description: 'Handmade soap with neem and coconut oil for gentle cleansing.',
    price: 5.5,
    image: '/images/product2.jpg'
  },
  {
    name: 'Cold-pressed Neem Oil',
    description: 'Versatile neem oil for topical use and skincare routines.',
    price: 12.0,
    image: '/images/product3.jpg'
  },
  {
    name: 'Lavender Soothing Balm',
    description: 'A small balm made from lavender and beeswax for dry skin.',
    price: 7.25,
    image: '/images/product4.jpg'
  }
];

const blogs = [
  {
    title: 'Benefits of Herbal Tea',
    content: 'Herbal teas can help with relaxation, digestion, and immunity. Try chamomile for calming effects and peppermint for digestion.',
    image: '/images/blog1.jpg'
  },
  {
    title: 'How to Use Neem Oil Safely',
    content: 'Neem oil is potent — always dilute with a carrier oil before topical use and patch-test first. It can help soothe skin conditions and act as a natural pesticide for plants.',
    image: '/images/blog2.jpg'
  }
];

db.serialize(() => {
  const insertProduct = db.prepare('INSERT INTO products (name, description, price, image) VALUES (?, ?, ?, ?)');
  products.forEach(p => insertProduct.run(p.name, p.description, p.price, p.image));
  insertProduct.finalize();

  const insertBlog = db.prepare('INSERT INTO blogs (title, content, image) VALUES (?, ?, ?)');
  blogs.forEach(b => insertBlog.run(b.title, b.content, b.image));
  insertBlog.finalize();
});

db.close(() => console.log('Seed data inserted.'));
