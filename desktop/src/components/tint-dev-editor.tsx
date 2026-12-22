'use client';
import { useEffect } from 'react';
import type { MountOptions } from './tint-editor.js';

declare const process: { env: Record<string, string | undefined> };

function isDev(): boolean {
  if (typeof process !== 'undefined' && process.env.NODE_ENV === 'development') return true;
  return Boolean(import.meta.env?.DEV);
}

/** Dev-only Tint editor overlay. Renders nothing; mounts into a Shadow DOM host. */
export function TintDevEditor(props: Omit<MountOptions, 'root'>) {
  const { open, tab, position } = props;
  useEffect(() => {
    if (!isDev()) return;
    let unmount: (() => void) | undefined;
    let cancelled = false;
    import('./tint-editor.js').then((m) => {
      if (!cancelled) unmount = m.mount({ open, tab, position });
    });
    return () => {
      cancelled = true;
      unmount?.();
    };
  }, [open, tab, position]);
  return null;
}
