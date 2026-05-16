async function loadProductsPage() {
  const res = await fetch('/api/products');
  const products = await res.json();
  const container = document.getElementById('products');
  container.innerHTML = '';
  products.forEach(p => {
    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `
      ${p.image ? `<img src="${p.image}" alt="${p.name}">` : ''}
      <h3>${p.name}</h3>
      <p class="price">$${Number(p.price).toFixed(2)}</p>
      <p>${p.description || ''}</p>
    `;
    container.appendChild(card);
  });
}

document.addEventListener('DOMContentLoaded', loadProductsPage);
