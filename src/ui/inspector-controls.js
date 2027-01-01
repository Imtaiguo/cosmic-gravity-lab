/** Delegate inspector edit and delete actions from its dynamically rendered controls. */
export function bindInspectorControls({ root, onApply, onDelete }) {
  root.addEventListener('click', event => {
    const button = event.target.closest('[data-inspector-action]');
    if (!button || !root.contains(button)) return;
    if (button.dataset.inspectorAction === 'apply') onApply();
    if (button.dataset.inspectorAction === 'delete') onDelete();
  });
}
