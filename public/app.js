async function loadProducts() {
  const res = await fetch('/api/products');
  const products = await res.json();
  // default container for products pages
  const container = document.getElementById('products');
  if (container) {
    container.innerHTML = '';
    products.forEach(p => container.appendChild(renderProductCard(p)));
    return;
  }

  // featured on homepage
  const featured = document.getElementById('featured');
  if (featured) {
    featured.innerHTML = '';
    products.slice(0,6).forEach(p => featured.appendChild(renderProductCard(p)));
  }
}

function renderProductCard(p) {
  const card = document.createElement('div');
  card.className = 'card';
  card.innerHTML = `
    ${p.image ? `<img src="${p.image}" alt="${p.name}">` : ''}
    <h3>${p.name}</h3>
    <p class="price">$${Number(p.price || 0).toFixed(2)}</p>
    <p>${p.description || ''}</p>
  `;
  return card;
}

async function loadBlogs() {
  const res = await fetch('/api/blogs');
  const blogs = await res.json();
  const container = document.getElementById('blogs');
  if (container) {
    container.innerHTML = '';
    blogs.forEach(b => container.appendChild(renderBlog(b)));
    return;
  }

  const recent = document.getElementById('recent-blogs');
  if (recent) {
    recent.innerHTML = '';
    blogs.slice(0,3).forEach(b => recent.appendChild(renderBlog(b)));
  }
}

function renderBlog(b) {
  const el = document.createElement('article');
  el.className = 'blog';
  el.innerHTML = `
    <h3>${b.title}</h3>
    ${b.image ? `<img src="${b.image}" alt="${b.title}">` : ''}
    <p>${b.content}</p>
  `;
  return el;
}

document.addEventListener('DOMContentLoaded', () => {
  loadProducts();
  loadBlogs();
});
