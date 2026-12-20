(() => {
  const compact = matchMedia('(max-width: 700px)');
  const sections = [...document.querySelectorAll('[data-faq] section')];
  let selected = null;

  const items = sections.map((section, index) => {
    const title = section.querySelector('h2');
    const answer = section.querySelector('p');
    // A grid row can animate to the natural height even when the answer wraps.
    const panel = document.createElement('div');
    panel.className = 'faq__answer';
    panel.id = 'answer-' + index;
    answer.before(panel);
    panel.append(answer);
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = title.textContent;
    button.setAttribute('aria-controls', panel.id);
    button.addEventListener('click', () => {
      selected = selected === section ? null : section;
      updateAnswers();
    });
    return { section, title, panel, button };
  });

  function updateAnswers() {
    for (const { section, panel, button } of items) {
      const open = !compact.matches && selected === section;
      section.classList.toggle('is-open', open);
      panel.setAttribute('aria-hidden', String(!compact.matches && !open));
      button.setAttribute('aria-expanded', String(open));
    }
  }

  function updateLayout() {
    for (const { title, button } of items) {
      title.replaceChildren(compact.matches ? button.textContent : button);
    }
    updateAnswers();
  }
  compact.addEventListener('change', updateLayout);
  updateLayout();
})();
