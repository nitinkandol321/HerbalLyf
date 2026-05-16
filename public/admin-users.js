async function loadAdmins() {
  const res = await fetch('/api/admins');
  if (!res.ok) return;
  const admins = await res.json();
  const cont = document.getElementById('adminsList');
  cont.innerHTML = '';
  admins.forEach(a => {
    const row = document.createElement('div');
    row.style.display = 'flex';
    row.style.justifyContent = 'space-between';
    row.style.alignItems = 'center';
    row.style.padding = '8px 0';
    row.innerHTML = `<div><strong>${a.username}</strong> <span class="muted">${a.created_at}</span></div>`;
    const del = document.createElement('button');
    del.textContent = 'Delete';
    del.addEventListener('click', async () => {
      if (!confirm('Delete admin?')) return;
      const r = await fetch('/api/admins/' + a.id, { method: 'DELETE' });
      if (r.ok) loadAdmins(); else alert('Delete failed');
    });
    row.appendChild(del);
    cont.appendChild(row);
  });
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('createAdminForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const body = { username: fd.get('username'), password: fd.get('password') };
    const res = await fetch('/api/admins', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (res.ok) { e.target.reset(); loadAdmins(); } else { alert('Create failed'); }
  });
  loadAdmins();
});
