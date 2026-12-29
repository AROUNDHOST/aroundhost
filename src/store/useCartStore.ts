"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Product } from "@/data/products";

export type CartItem = Product & { quantity: number };

type CartState = {
  items: CartItem[];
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
};

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      currency: "EUR",
      cartOpen: false,
      setCurrency: (currency) => set({ currency }),
      setCartOpen: (cartOpen) => set({ cartOpen }),
      addItem: (product, quantity = 1) =>
        set((state) => {
          const existing = state.items.find((item) => item.id === product.id);
          return {
            cartOpen: true,
            items: existing
              ? state.items.map((item) =>
                  item.id === product.id ? { ...item, quantity: item.quantity + quantity } : item,
                )
              : [...state.items, { ...product, quantity }],
          };
        }),
      increment: (id) =>
        set((state) => ({
          items: state.items.map((item) => (item.id === id ? { ...item, quantity: item.quantity + 1 } : item)),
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
    }),
    { name: "vortex-cart" },
  ),
);
