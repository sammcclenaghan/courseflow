export interface MountOptions {
  /** Element whose CSS variables are read and written. Default: document.documentElement. */
  root?: HTMLElement;
  /** Start expanded. Default false. */
  open?: boolean;
  tab?: 'theme' | 'design';
  position?: 'right' | 'left';
}

/** Mounts the Tint editor overlay (idempotent). Returns an unmount function. */
export function mount(options?: MountOptions): () => void;

/** Selects an element in the mounted editor (for tests and scripting). */
export function selectElement(el: Element): void;
