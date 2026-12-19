export interface RepeatButtonOptions {
  isDisabled: () => boolean;
  onAction: () => void;
  delayMs?: number;
  intervalMs?: number;
  stopPropagation?: boolean;
}

export interface RepeatButtonHandle {
  stop: () => void;
}

/**
 * Настраивает автоповтор нажатия для кнопки при удержании указателя и поддержку клавиатурного клика.
 */
export function setupRepeatButton(
  btn: HTMLButtonElement,
  options: RepeatButtonOptions
): RepeatButtonHandle {
  const delayMs = options.delayMs ?? 400;
  const intervalMs = options.intervalMs ?? 60;

  let timeoutId: number | null = null;
  let intervalId: number | null = null;

  const stop = (): void => {
    if (timeoutId !== null) {
      window.clearTimeout(timeoutId);
      timeoutId = null;
    }
    if (intervalId !== null) {
      window.clearInterval(intervalId);
      intervalId = null;
    }
    window.removeEventListener("pointerup", stop);
  };

  const start = (e: PointerEvent): void => {
    if (options.isDisabled() || btn.disabled || e.button !== 0) return;
    if (options.stopPropagation) {
      e.stopPropagation();
    }
    options.onAction();

    stop();
    timeoutId = window.setTimeout(() => {
      intervalId = window.setInterval(() => {
        if (options.isDisabled() || btn.disabled) {
          stop();
          return;
        }
        options.onAction();
      }, intervalMs);
    }, delayMs);

    window.addEventListener("pointerup", stop, { once: true });
  };

  btn.addEventListener("click", (e: MouseEvent) => {
    if (options.stopPropagation) {
      e.stopPropagation();
    }
    // Обрабатываем только клавиатурный клик (Enter/Space); указатель уже сработал на pointerdown
    if (e.detail === 0 && !options.isDisabled() && !btn.disabled) {
      options.onAction();
    }
  });

  btn.addEventListener("pointerdown", start);
  btn.addEventListener("pointerup", stop);
  btn.addEventListener("pointercancel", stop);
  btn.addEventListener("pointerleave", stop);

  return { stop };
}
