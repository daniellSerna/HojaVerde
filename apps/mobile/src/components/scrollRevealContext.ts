import { createContext } from 'react';
import type { HostInstance } from 'react-native';

type RevealEntry = {
  view: HostInstance;
  reveal: () => void;
  top?: number;
  bottom?: number;
};

export type ScrollRevealController = {
  register: (view: HostInstance, reveal: () => void) => () => void;
  refresh: () => void;
  setContentView: (view: HostInstance | null) => void;
  setViewport: (height: number) => void;
  setScrollTop: (scrollTop: number) => void;
};

export function createScrollRevealController(): ScrollRevealController {
  const entries = new Set<RevealEntry>();
  let contentView: HostInstance | null = null;
  let viewportHeight = 0;
  let scrollTop = 0;

  const checkVisibility = () => {
    for (const entry of entries) {
      if (entry.top === undefined || entry.bottom === undefined) continue;
      if (
        entry.bottom >= scrollTop &&
        entry.top <= scrollTop + viewportHeight
      ) {
        entry.reveal();
        entries.delete(entry);
      }
    }
  };

  const refresh = () => {
    if (!contentView) return;
    for (const entry of entries) {
      entry.view.measureLayout(
        contentView,
        (_x, y, _width, height) => {
          entry.top = y;
          entry.bottom = y + height;
          checkVisibility();
        },
        () => undefined,
      );
    }
  };

  return {
    register: (view, reveal) => {
      const entry = { view, reveal } as RevealEntry;
      entries.add(entry);
      refresh();
      return () => entries.delete(entry);
    },
    refresh,
    setContentView: (view) => {
      contentView = view;
      refresh();
    },
    setViewport: (height) => {
      viewportHeight = height;
      checkVisibility();
    },
    setScrollTop: (value) => {
      scrollTop = value;
      checkVisibility();
    },
  };
}

export const ScrollRevealContext = createContext<ScrollRevealController | null>(
  null,
);
