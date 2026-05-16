function renderHeaderFooter() {
  const headerHtml = `
    <div class="site-header-olive" role="banner">
      <div class="site-header-inner">
        <a class="site-logo" href="/" aria-label="Herballyf home">
          <span class="site-title">Herballyf</span>
        </a>
        <nav>
          <a href="/products.html">Products</a>
          <a href="/blogs.html">Blogs</a>
          <a href="/contact.html">Contact</a>
          <a href="https://instagram.com/herballyf" class="header-instagram" target="_blank" rel="noopener">Instagram</a>
        </nav>
      </div>
    </div>
  `;
  const footerHtml = `
    <footer class="site-footer-olive">
      <div class="site-footer-inner">
        <div class="muted">© ${new Date().getFullYear()} Herballyf</div>
        <div class="footer-actions">
          <a class="footer-btn" href="/contact.html">Contact Us</a>
          <a class="footer-btn" href="/about.html">About Us</a>
        </div>
      </div>
    </footer>
  `;

  document.querySelectorAll('[data-insert="site-header"]').forEach(el => el.innerHTML = headerHtml);
  document.querySelectorAll('[data-insert="site-footer"]').forEach(el => el.innerHTML = footerHtml);
}

document.addEventListener('DOMContentLoaded', renderHeaderFooter);
