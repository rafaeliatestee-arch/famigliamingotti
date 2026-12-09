/** Uma pequena cerimônia visual, uma vez por dia no horário do restaurante (Marabá). */
(() => {
  const root = document.documentElement;
  if (!root.classList.contains('fm-intro-pending')) return;

  const intro = document.getElementById('fm-intro');
  if (!intro) {
    root.classList.remove('fm-intro-pending');
    return;
  }

  const skip = document.getElementById('fm-intro-skip');
  let finished = false;
  let openingTimer;
  let removalTimer;

  const removeIntro = () => {
    root.classList.remove('fm-intro-pending', 'fm-intro-exiting');
    document.removeEventListener('keydown', onKeydown);
    document.removeEventListener('visibilitychange', onVisibility);
    intro.remove();
  };

  const closeIntro = () => {
    if (finished) return;
    finished = true;
    clearTimeout(openingTimer);
    root.classList.add('fm-intro-exiting');
    removalTimer = setTimeout(removeIntro, 1050);
  };

  const onKeydown = event => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeIntro();
    }
  };

  const onVisibility = () => {
    if (document.hidden) closeIntro();
  };

  // Anote a visita de hoje antes de abrir a página, inclusive se a pessoa pular.
  // ?intro=1 é apenas um modo de pré-visualização, portanto não altera a data salva.
  if (!window.__fmIntroForced) {
    try { localStorage.setItem('fm:intro:day', window.__fmIntroDay); } catch (_) { /* Navegador sem armazenamento. */ }
  }

  skip.addEventListener('click', closeIntro);
  document.addEventListener('keydown', onKeydown);
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('pageshow', event => { if (event.persisted) closeIntro(); }, { once: true });
  if (document.hidden) {
    removeIntro();
    return;
  }
  openingTimer = setTimeout(closeIntro, 2750);
})();
