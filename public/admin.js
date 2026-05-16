function el(tag, attrs = {}, children = []) {
  const e = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => {
    if (k === 'class') e.className = v; else if (k === 'html') e.innerHTML = v; else e.setAttribute(k, v);
  });
  (Array.isArray(children) ? children : [children]).forEach(c => { if (typeof c === 'string') e.appendChild(document.createTextNode(c)); else if (c) e.appendChild(c); });
  return e;
}

async function postForm(form, url, msgEl) {
  const fd = new FormData(form);
  const res = await fetch(url, { method: 'POST', body: fd });
  const data = await res.json().catch(() => ({}));
  msgEl.textContent = res.ok ? 'Saved.' : (data.error || 'Error');
  form.reset();
  await refreshAdminLists();
}

async function refreshAdminLists() {
  await loadAdminProducts();
  await loadAdminBlogs();
}

async function loadAdminProducts() {
  const res = await fetch('/api/products');
  const items = await res.json();
  const container = document.getElementById('existingProducts');
  container.innerHTML = '';
  items.forEach(p => container.appendChild(renderAdminProduct(p)));
}

function renderAdminProduct(p) {
  const row = el('div', { class: 'admin-row' });
  const info = el('div', { class: 'admin-info', html: `<strong>${p.name}</strong> — $${Number(p.price||0).toFixed(2)}<div class="muted">${p.description||''}</div>` });
  const actions = el('div', { class: 'admin-actions' });

  const editBtn = el('button', {}, ['Edit']);
  editBtn.addEventListener('click', () => openProductEditor(p, row));
  const delBtn = el('button', {}, ['Delete']);
  delBtn.addEventListener('click', () => deleteProduct(p.id));

  actions.appendChild(editBtn);
  actions.appendChild(delBtn);
  row.appendChild(info);
  row.appendChild(actions);
  return row;
}

function openProductEditor(p, containerRow) {
  // replace row with an edit form
  const form = el('form', { class: 'admin-edit-form' });
  form.innerHTML = `
    <input name="name" value="${escapeHtml(p.name||'')}" required />
    <input name="price" type="number" step="0.01" value="${Number(p.price||0)}" />
    <textarea name="description">${escapeHtml(p.description||'')}</textarea>
    <input name="image" type="file" accept="image/*" />
    <div class="admin-edit-actions"></div>
  `;
  const save = form.querySelector('.admin-edit-actions');
  const okBtn = el('button', {}, ['Save']);
  const cancelBtn = el('button', {}, ['Cancel']);
  okBtn.type = 'submit'; cancelBtn.type = 'button';
  cancelBtn.addEventListener('click', refreshAdminLists);
  save.appendChild(okBtn); save.appendChild(cancelBtn);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    // include fields even if empty
    const res = await fetch('/api/products/' + p.id, { method: 'PUT', body: fd });
    const data = await res.json().catch(() => ({}));
    if (res.ok) await refreshAdminLists(); else alert(data.error || 'Update failed');
  });

  containerRow.replaceWith(form);
}

async function deleteProduct(id) {
  if (!confirm('Delete this product?')) return;
  const res = await fetch('/api/products/' + id, { method: 'DELETE' });
  if (res.ok) await refreshAdminLists(); else alert('Delete failed');
}

// Blogs
async function loadAdminBlogs() {
  const res = await fetch('/api/blogs');
  const items = await res.json();
  const container = document.getElementById('existingBlogs');
  container.innerHTML = '';
  items.forEach(b => container.appendChild(renderAdminBlog(b)));
}

function renderAdminBlog(b) {
  const row = el('div', { class: 'admin-row' });
  const info = el('div', { class: 'admin-info', html: `<strong>${b.title}</strong><div class="muted">${b.content?.slice(0,120)||''}</div>` });
  const actions = el('div', { class: 'admin-actions' });
  const editBtn = el('button', {}, ['Edit']);
  editBtn.addEventListener('click', () => openBlogEditor(b, row));
  const delBtn = el('button', {}, ['Delete']);
  delBtn.addEventListener('click', () => deleteBlog(b.id));
  actions.appendChild(editBtn); actions.appendChild(delBtn);
  row.appendChild(info); row.appendChild(actions);
  return row;
}

function openBlogEditor(b, containerRow) {
  const form = el('form', { class: 'admin-edit-form' });
  form.innerHTML = `
    <input name="title" value="${escapeHtml(b.title||'')}" required />
    <textarea name="content">${escapeHtml(b.content||'')}</textarea>
    <input name="image" type="file" accept="image/*" />
    <div class="admin-edit-actions"></div>
  `;
  const save = form.querySelector('.admin-edit-actions');
  const okBtn = el('button', {}, ['Save']);
  const cancelBtn = el('button', {}, ['Cancel']);
  okBtn.type = 'submit'; cancelBtn.type = 'button';
  cancelBtn.addEventListener('click', refreshAdminLists);
  save.appendChild(okBtn); save.appendChild(cancelBtn);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const res = await fetch('/api/blogs/' + b.id, { method: 'PUT', body: fd });
    const data = await res.json().catch(() => ({}));
    if (res.ok) await refreshAdminLists(); else alert(data.error || 'Update failed');
  });

  containerRow.replaceWith(form);
}

async function deleteBlog(id) {
  if (!confirm('Delete this blog?')) return;
  const res = await fetch('/api/blogs/' + id, { method: 'DELETE' });
  if (res.ok) await refreshAdminLists(); else alert('Delete failed');
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":"&#39;"})[c]);
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('productForm').addEventListener('submit', (e) => {
    e.preventDefault(); postForm(e.target, '/api/products', document.getElementById('productMsg'));
  });
  document.getElementById('blogForm').addEventListener('submit', (e) => {
    e.preventDefault(); postForm(e.target, '/api/blogs', document.getElementById('blogMsg'));
  });
  refreshAdminLists();
});
