const label = (root) => {
  root.querySelectorAll?.('.switcher__link:not([data-label])').forEach((link) => {
    link.dataset.label = link.textContent.trim();
  });
};

label(document);
new MutationObserver((records) => records.forEach((record) => record.addedNodes.forEach((node) => {
  if (node.nodeType !== 1) return;
  if (node.matches('.switcher__link:not([data-label])')) node.dataset.label = node.textContent.trim();
  label(node);
}))).observe(document.body, { childList: true, subtree: true });
