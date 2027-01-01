/**
 * Update optional workspace panels without assuming every workspace page
 * contains every experiment panel.
 */
export function setHiddenIfPresent($, ids, hidden = true) {
  for (const id of ids) {
    const element = $(id);
    if (element) element.hidden = hidden;
  }
}
