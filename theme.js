(() => {
  const root = document.documentElement;
  const meta = document.querySelector('meta[name="theme-color"]');
  const button = document.querySelector('[data-theme-toggle]');
  function render(theme) {
    const dark = theme === 'dark';
    root.dataset.theme = theme;
    meta.content = dark ? '#17181b' : '#f6f7f8';
    button.title = dark ? 'Switch to light mode' : 'Switch to dark mode';
    button.setAttribute('aria-label', button.title);
    button.querySelector('.theme-toggle-icon').textContent = dark ? '☼' : '☾';
  }
  render(root.dataset.theme || 'dark');
  button.addEventListener('click', () => {
    render(root.dataset.theme === 'dark' ? 'light' : 'dark');
    try { localStorage.setItem('apex-theme', root.dataset.theme); } catch (_) {}
  });
})();
