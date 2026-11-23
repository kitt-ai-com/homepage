/* ============================================================
   Portfolio — project detail popup
   Cards with data-detail="<key>" open a dialog filled from
   <template id="detail-<key>">. Photos live in the template, so
   they are only fetched once a visitor opens the popup.
   ============================================================ */
(() => {
  const modal = document.querySelector('.pf-modal');
  if (!modal) return;
  const body     = modal.querySelector('.pf-modal-body');
  const panel    = modal.querySelector('.pf-modal-panel');
  const closeBtn = modal.querySelector('.pf-modal-close');
  let trigger = null;

  const focusables = () => Array.from(
    panel.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')
  );

  function open(card) {
    const tpl = document.getElementById('detail-' + card.dataset.detail);
    if (!tpl) return;
    trigger = card;
    body.replaceChildren(tpl.content.cloneNode(true));
    modal.hidden = false;
    document.body.classList.add('pf-modal-open');
    panel.scrollTop = 0;
    closeBtn.focus();
  }

  function close() {
    if (modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove('pf-modal-open');
    body.replaceChildren();
    if (trigger) trigger.focus();
    trigger = null;
  }

  document.querySelectorAll('.pf-card[data-detail]').forEach((card) => {
    card.addEventListener('click', () => open(card));
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(card); }
    });
  });

  closeBtn.addEventListener('click', close);
  modal.addEventListener('click', (e) => { if (e.target === modal) close(); });
  document.addEventListener('keydown', (e) => {
    if (modal.hidden) return;
    if (e.key === 'Escape') { close(); return; }
    if (e.key !== 'Tab') return;
    const items = focusables();
    if (!items.length) return;
    const first = items[0], last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
})();
