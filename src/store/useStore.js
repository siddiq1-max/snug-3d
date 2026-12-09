'use client';

import { create } from 'zustand';
import { PRODUCTS } from '@/data/products';

const CART_STORAGE_KEY = 'snug_wrld_cart_v1';

function saveCartToStorage(cart) {
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    }
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

function readCartFromStorage() {
  try {
    if (typeof window === 'undefined') return [];
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

const useStore = create((set, get) => ({
  // Rack & zoom state
  selected: null, // null = rack overview, number = index of zoomed garment
  variant: 0, // active colour variant index for selected garment
  side: 'front', // "front" | "back"
  hovered: null, // null | number
  transitionDir: 0, // -1 (prev) | 0 | 1 (next) for slide transitions
  mobileOffset: 0, // starting index on mobile 3-item rack viewport

  // Cart state
  cart: [],
  cartHydrated: false,

  hydrateCart: () => {
    if (get().cartHydrated) return;
    const stored = readCartFromStorage();
    set({ cart: stored, cartHydrated: true });
  },

  select: (index) =>
    set({
      selected: index,
      variant: 0,
      side: 'front',
      hovered: null,
      transitionDir: 0,
    }),

  clearSelection: () =>
    set({
      selected: null,
      side: 'front',
      hovered: null,
      transitionDir: 0,
    }),

  next: () => {
    const { selected } = get();
    const total = PRODUCTS.length;
    const nextIndex = selected === null ? 0 : (selected + 1) % total;
    set({
      selected: nextIndex,
      variant: 0,
      side: 'front',
      transitionDir: 1,
    });
  },

  prev: () => {
    const { selected } = get();
    const total = PRODUCTS.length;
    const prevIndex = selected === null ? total - 1 : (selected - 1 + total) % total;
    set({
      selected: prevIndex,
      variant: 0,
      side: 'front',
      transitionDir: -1,
    });
  },

  setVariant: (variantIndex) => set({ variant: variantIndex }),

  flip: () =>
    set((state) => {
      const product =
        state.selected !== null ? PRODUCTS[state.selected] : null;
      if (product && product.backAvailable === false) {
        return { side: 'front' };
      }
      return { side: state.side === 'front' ? 'back' : 'front' };
    }),

  setHovered: (index) => set({ hovered: index }),

  setMobileOffset: (offset) => {
    const maxOffset = Math.max(0, PRODUCTS.length - 3);
    const clamped = Math.max(0, Math.min(maxOffset, offset));
    set({ mobileOffset: clamped });
  },

  addToCart: (item) => {
    const qtyToAdd = Math.max(1, Number(item.qty) || 1);
    const current = get().cart;
    const existingIdx = current.findIndex(
      (c) =>
        c.id === item.id &&
        c.variantIndex === item.variantIndex &&
        c.size === item.size
    );

    let updated;
    if (existingIdx >= 0) {
      updated = current.map((c, idx) =>
        idx === existingIdx ? { ...c, qty: c.qty + qtyToAdd } : c
      );
    } else {
      updated = [
        ...current,
        {
          id: item.id,
          variantIndex: item.variantIndex ?? 0,
          size: item.size || 'M',
          qty: qtyToAdd,
        },
      ];
    }

    saveCartToStorage(updated);
    set({ cart: updated });
  },

  updateCartQty: (index, delta) => {
    const current = get().cart;
    const updated = current
      .map((item, idx) =>
        idx === index ? { ...item, qty: item.qty + delta } : item
      )
      .filter((item) => item.qty > 0);
    saveCartToStorage(updated);
    set({ cart: updated });
  },

  removeFromCart: (index) => {
    const updated = get().cart.filter((_, idx) => idx !== index);
    saveCartToStorage(updated);
    set({ cart: updated });
  },
}));

export default useStore;
