async function loadBlogsPage() {
  const res = await fetch('/api/blogs');
  const blogs = await res.json();
  const container = document.getElementById('blogs');
  container.innerHTML = '';
  blogs.forEach(b => {
    const el = document.createElement('article');
    el.className = 'blog';
    el.innerHTML = `
      <h3>${b.title}</h3>
      ${b.image ? `<img src="${b.image}" alt="${b.title}">` : ''}
      <p>${b.content}</p>
    `;
    container.appendChild(el);
  });
}

document.addEventListener('DOMContentLoaded', loadBlogsPage);
