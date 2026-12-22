(() => {
  const mathOptions = {
    delimiters: [
      { left: '\\(', right: '\\)', display: false },
      { left: '\\[', right: '\\]', display: true }
    ],
    ignoredTags: ['script', 'noscript', 'style', 'textarea', 'pre', 'code', 'select', 'option', 'svg'],
    ignoredClasses: ['katex', 'katex-display', 'no-math-render'],
    macros: { '\\Res': '\\operatorname{Res}', '\\Ind': '\\operatorname{Ind}' },
    trust: false
  };

  const bypass = 'script,noscript,style,textarea,pre,code,select,option,svg,.katex,.katex-display,.no-math-render';
  const body = document.body;
  const observeOptions = { childList: true, characterData: true, subtree: true };

  // Make long formulas reachable by keyboard only if the screen is too narrow.
  const scrollObserver = new ResizeObserver(entries => {
    for (const {target} of entries) {
      if (target.scrollWidth > target.clientWidth + 1) target.setAttribute('tabindex','0');
      else target.removeAttribute('tabindex');
    }
  });
  function render(element) {
    renderMathInElement(element, mathOptions);
    if (element.matches('.katex-display')) scrollObserver.observe(element);
    element.querySelectorAll('.katex-display').forEach(node => scrollObserver.observe(node));
  }

  // Existing interactions replace their own readouts. Render only new or changed DOM.
  const observer = new MutationObserver((records) => {
    const pending = new Set();
    for (const record of records) {
      for (const removed of record.removedNodes) {
        if (!(removed instanceof HTMLElement) || removed.isConnected) continue;
        if (removed.matches('.katex-display')) scrollObserver.unobserve(removed);
        removed.querySelectorAll('.katex-display').forEach(node => scrollObserver.unobserve(node));
      }
      const nodes = record.type === 'characterData' ? [record.target] : record.addedNodes;
      for (const node of nodes) {
        const element = node.nodeType === Node.TEXT_NODE ? node.parentElement : node;
        if (element instanceof HTMLElement && element.isConnected && !element.closest(bypass)) {
          pending.add(element);
        }
      }
    }
    if (!pending.size) return;

    observer.disconnect();
    try {
      for (const element of pending) {
        if (element.isConnected) render(element);
      }
    } finally {
      observer.observe(body, observeOptions);
    }
  });

  render(body);
  observer.observe(body, observeOptions);
})();
