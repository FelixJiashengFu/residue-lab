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

  // Existing interactions replace their own readouts. Render only new or changed DOM.
  const observer = new MutationObserver((records) => {
    const pending = new Set();
    for (const record of records) {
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
        if (element.isConnected) renderMathInElement(element, mathOptions);
      }
    } finally {
      observer.observe(body, observeOptions);
    }
  });

  renderMathInElement(body, mathOptions);
  observer.observe(body, observeOptions);
})();
