// Runs before the page paints: applies the reader's saved colour theme, if they picked one.
try {
  const t = localStorage.getItem('tk-theme');
  if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t);
} catch {
  // Storage blocked (private mode, site data off): keep the system theme.
}
