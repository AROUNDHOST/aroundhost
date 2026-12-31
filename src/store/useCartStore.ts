"use client";

import { create } from "zustand";
import { persist, type PersistOptions } from "zustand/middleware";
import { products, type Product } from "@/data/products";

export const FREE_SHIPPING_THRESHOLD = 80;

export type CartItem = Product & { quantity: number };
export type DemoOrder = {
  id: string;
  items: CartItem[];
  subtotal: number;
  currency: "EUR" | "USD";
  createdAt: string;
};

type CartState = {
  items: CartItem[];
  lastOrder: DemoOrder | null;
  currency: "EUR" | "USD";
  cartOpen: boolean;
  setCurrency: (currency: "EUR" | "USD") => void;
  setCartOpen: (open: boolean) => void;
  addItem: (product: Product, quantity?: number) => void;
  increment: (id: string) => void;
  decrement: (id: string) => void;
  removeItem: (id: string) => void;
  clearCart: () => void;
  subtotal: () => number;
  placeDemoOrder: () => DemoOrder | null;
};

type PersistedCart = {
  items: { id: string; quantity: number }[];
  lastOrder: DemoOrder | null;
  currency: "EUR" | "USD";
};

const persistOptions: PersistOptions<CartState, PersistedCart> = {
  name: "around-cart",
  version: 1,
  skipHydration: true,
  partialize: (state) => ({
    items: state.items.map(({ id, quantity }) => ({ id, quantity })),
    lastOrder: state.lastOrder,
    currency: state.currency,
  }),
  merge: (persistedState, currentState) => {
    const persisted = (persistedState ?? {}) as Partial<PersistedCart>;
    const items: CartItem[] = [];

    for (const entry of persisted.items ?? []) {
      const product = products.find((item) => item.id === entry.id);
      if (!product || product.stock === null || product.stock <= 0) continue;
      const rawQuantity = Number.isFinite(entry.quantity) ? Math.floor(entry.quantity) : 1;
      const quantity = Math.min(Math.max(1, rawQuantity), product.stock);
      items.push({ ...product, quantity });
    }

    return {
      ...currentState,
      items,
      lastOrder: persisted.lastOrder ?? null,
      currency: persisted.currency === "USD" ? "USD" : "EUR",
      cartOpen: false,
    };
  },
};

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      lastOrder: null,
      currency: "USD",
      cartOpen: false,
      setCurrency: (currency) => set({ currency }),
      setCartOpen: (cartOpen) => set({ cartOpen }),
      addItem: (product, quantity = 1) =>
        set((state) => {
          const catalogProduct = products.find((item) => item.id === product.id) ?? product;
          if (catalogProduct.stock === null || catalogProduct.stock <= 0 || quantity <= 0) return state;
          const existing = state.items.find((item) => item.id === catalogProduct.id);
          const nextQuantity = Math.min((existing?.quantity ?? 0) + quantity, catalogProduct.stock);
          return {
            cartOpen: true,
            items: existing
              ? state.items.map((item) =>
                  item.id === catalogProduct.id ? { ...item, quantity: nextQuantity } : item,
                )
              : [...state.items, { ...catalogProduct, quantity: nextQuantity }],
          };
        }),
      increment: (id) =>
        set((state) => ({
          items: state.items.map((item) =>
            item.id === id && item.stock !== null && item.quantity < item.stock
              ? { ...item, quantity: item.quantity + 1 }
              : item,
          ),
        })),
      decrement: (id) =>
        set((state) => ({
          items: state.items
            .map((item) => (item.id === id ? { ...item, quantity: item.quantity - 1 } : item))
            .filter((item) => item.quantity > 0),
        })),
      removeItem: (id) => set((state) => ({ items: state.items.filter((item) => item.id !== id) })),
      clearCart: () => set({ items: [] }),
      subtotal: () => get().items.reduce((sum, item) => sum + item.price * item.quantity, 0),
      placeDemoOrder: () => {
        const state = get();
        if (state.items.length === 0) return null;
        const order: DemoOrder = {
          id: `ARO-${Math.floor(10000 + Math.random() * 89999)}`,
          items: state.items.map((item) => ({ ...item })),
          subtotal: state.items.reduce((sum, item) => sum + item.price * item.quantity, 0),
          currency: state.currency,
          createdAt: new Date().toISOString(),
        };
        set({ lastOrder: order, items: [] });
        return order;
      },
    }),
    persistOptions,
  ),
);
