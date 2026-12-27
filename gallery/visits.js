// Keep actual GitHub destinations as fallbacks when native dialogs are unavailable.
for (const entry of document.querySelectorAll('[data-lab]')) {
  const sheet = document.getElementById(entry.dataset.lab);
  if (!sheet?.showModal) continue;
  entry.setAttribute('aria-haspopup', 'dialog');
  entry.setAttribute('aria-controls', sheet.id);
  entry.addEventListener('click', event => {
    if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    sheet.showModal();
    sheet.scrollTop = 0;
  });
  sheet.addEventListener('click', event => {
    if (event.target === sheet || event.target.closest('a[href^="#"]')) sheet.close();
  });
}

function revealDay() {
  if (!/^#day-\d\d$/.test(location.hash)) return;
  const row = document.getElementById(location.hash.slice(1));
  if (!row) return;
  row.closest('details').open = true;
  row.scrollIntoView({ block: 'center' });
}
window.addEventListener('hashchange', revealDay);
document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#day-"]');
  if (link && link.hash === location.hash) requestAnimationFrame(revealDay);
});
revealDay();
