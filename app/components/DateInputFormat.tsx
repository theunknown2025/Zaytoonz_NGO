'use client';

import { useEffect } from 'react';

function syncDateInput(input: HTMLInputElement) {
  if (input.type !== 'date') return;
  input.dataset.empty = input.value ? 'false' : 'true';
}

function syncDateInputs(root: ParentNode) {
  root.querySelectorAll<HTMLInputElement>('input[type="date"]').forEach(syncDateInput);
}

export default function DateInputFormat() {
  useEffect(() => {
    syncDateInputs(document);

    const onEvent = (event: Event) => {
      const target = event.target;
      if (target instanceof HTMLInputElement) syncDateInput(target);
    };

    document.addEventListener('input', onEvent, true);
    document.addEventListener('change', onEvent, true);

    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.type === 'attributes' && mutation.target instanceof HTMLInputElement) {
          syncDateInput(mutation.target);
          continue;
        }
        mutation.addedNodes.forEach((node) => {
          if (node instanceof HTMLInputElement) syncDateInput(node);
          else if (node instanceof HTMLElement) syncDateInputs(node);
        });
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['value', 'type'],
    });

    return () => {
      document.removeEventListener('input', onEvent, true);
      document.removeEventListener('change', onEvent, true);
      observer.disconnect();
    };
  }, []);

  return null;
}
