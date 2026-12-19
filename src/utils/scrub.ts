export interface ScrubMoveInfo {
  dx: number;
  totalDx: number;
  shiftKey: boolean;
  altKey: boolean;
  event: PointerEvent;
}

export interface ScrubEndInfo {
  wasDragging: boolean;
  completed: boolean;
}

export interface ScrubOptions {
  host: HTMLElement;
  isDisabled: () => boolean;
  canStart?: (e: PointerEvent) => boolean;
  thresholdPx?: number;
  onAltPointerDown?: (e: PointerEvent) => void;
  onPointerDown?: (e: PointerEvent) => void;
  onDragStart?: (e: PointerEvent) => void;
  onDragMove: (info: ScrubMoveInfo) => void;
  onDragEnd?: (info: ScrubEndInfo) => void;
  onCleanup?: () => void;
}

/**
 * Настраивает горизонтальный pointer-скраббинг с глобальными window-слушателями и поддержкой Shift/Alt модификаторов.
 * Возвращает функцию принудительной очистки активного перетаскивания (например, для disconnectedCallback).
 */
export function setupScrub(target: HTMLElement, options: ScrubOptions): () => void {
  const thresholdPx = options.thresholdPx ?? 4;

  let pointerId: number | null = null;
  let startX = 0;
  let lastX = 0;
  let isDragging = false;

  const cleanup = (): void => {
    if (pointerId !== null && target.hasPointerCapture(pointerId)) {
      target.releasePointerCapture(pointerId);
    }
    pointerId = null;
    isDragging = false;
    options.host.removeAttribute("data-dragging");
    options.onCleanup?.();

    window.removeEventListener("pointermove", onMove, true);
    window.removeEventListener("pointerup", onUp, true);
    window.removeEventListener("pointercancel", onCancel, true);
    window.removeEventListener("blur", onBlur);
    target.removeEventListener("lostpointercapture", onLostCapture);
  };

  const finishScrub = (completed: boolean): void => {
    const wasDragging = isDragging;
    cleanup();
    options.onDragEnd?.({ wasDragging, completed });
  };

  const onMove = (e: PointerEvent): void => {
    if (pointerId !== e.pointerId || options.isDisabled()) return;
    if (e.pointerType === "mouse" && (e.buttons & 1) === 0) {
      finishScrub(false);
      return;
    }

    const totalDx = e.clientX - startX;
    if (!isDragging) {
      if (Math.abs(totalDx) < thresholdPx) return;
      isDragging = true;
      lastX = e.clientX;
      options.host.setAttribute("data-dragging", "");
      try {
        target.setPointerCapture(pointerId);
      } catch {
        // Игнорируем, если указатель уже не активен
      }
      options.onDragStart?.(e);
    }

    e.preventDefault();
    const dx = e.clientX - lastX;
    lastX = e.clientX;

    options.onDragMove({
      dx,
      totalDx,
      shiftKey: e.shiftKey,
      altKey: e.altKey,
      event: e,
    });
  };

  const onUp = (e: PointerEvent): void => {
    if (pointerId !== e.pointerId) return;
    finishScrub(true);
  };

  const onCancel = (e: PointerEvent): void => {
    if (pointerId !== e.pointerId) return;
    finishScrub(false);
  };

  const onLostCapture = (e: PointerEvent): void => {
    if (pointerId !== e.pointerId) return;
    finishScrub(false);
  };

  const onBlur = (): void => {
    if (pointerId === null) return;
    finishScrub(false);
  };

  target.addEventListener("pointerdown", (e: PointerEvent) => {
    if (options.isDisabled() || e.button !== 0) return;
    if (options.canStart && !options.canStart(e)) return;

    if (e.altKey) {
      options.onAltPointerDown?.(e);
      return;
    }

    if (pointerId !== null) {
      cleanup();
    }

    pointerId = e.pointerId;
    startX = e.clientX;
    lastX = e.clientX;
    isDragging = false;
    options.onPointerDown?.(e);

    window.addEventListener("pointermove", onMove, true);
    window.addEventListener("pointerup", onUp, true);
    window.addEventListener("pointercancel", onCancel, true);
    window.addEventListener("blur", onBlur);
    target.addEventListener("lostpointercapture", onLostCapture);
  });

  return cleanup;
}
