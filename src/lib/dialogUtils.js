/**
 * Fallback light-dismiss listener for <dialog closedby="any"> on browsers that
 * do not yet support HTMLDialogElement.prototype.closedBy (e.g. Safari).
 * Returns a cleanup function that removes the listeners.
 */
export function attachDialogLightDismissFallback(dialog, onDismiss) {
  if (!dialog || "closedBy" in HTMLDialogElement.prototype) {
    return () => {};
  }

  const isOutside = (event) => {
    const r = dialog.getBoundingClientRect();
    return (
      event.clientX < r.left ||
      event.clientX > r.right ||
      event.clientY < r.top ||
      event.clientY > r.bottom
    );
  };

  let pressedOutside = false;

  const handlePointerDown = (event) => {
    pressedOutside = isOutside(event);
  };

  const handlePointerUp = (event) => {
    if (pressedOutside && isOutside(event)) {
      pressedOutside = false;
      onDismiss?.();
      return;
    }
    pressedOutside = false;
  };

  dialog.addEventListener("pointerdown", handlePointerDown);
  dialog.addEventListener("pointerup", handlePointerUp);

  return () => {
    dialog.removeEventListener("pointerdown", handlePointerDown);
    dialog.removeEventListener("pointerup", handlePointerUp);
  };
}
