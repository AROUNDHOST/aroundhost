"use client";

import { create } from "zustand";
import { persist, type PersistOptions } from "zustand/middleware";
import { products, SHIPPING_COST, SHIPPING_THRESHOLD, productPrice, type Product } from "@/data/products";
import type { Currency } from "@/lib/utils";

export type CartItem = Product & { quantity: number };

export type CustomerDetails = {
  email: string;
  name: string;
  address: string;
  city: string;
  postcode: string;
  country: string;
  shippingMethod: "standard" | "express";
};

export type Order = {
  id: string;
  items: CartItem[];
  subtotal: number;
  shipping: number;
  total: number;
  currency: Currency;
  customer: CustomerDetails;
  createdAt: string;
};

type CartState = {
  items: CartItem[];
  lastOrder: Order | null;
  currency: Currency;
  cartOpen: boolean;
  setCurrency: (currency: Currency) => void;
  setCartOpen: (open: boolean) => void;
  addItem: (product: Product, quantity?: number, openDrawer?: boolean) => void;
  increment: (id: string) => void;
  decrement: (id: string) => void;
  removeItem: (id: string) => void;
  clearCart: () => void;
  shippingFor: (method: "standard" | "express", currency?: Currency) => number;
  placeOrder: (customer: CustomerDetails) => Order | null;
};

type PersistedCart = {
  items: { id: string; quantity: number }[];
  lastOrder: Order | null;
  currency: Currency;
};

const persistOptions: PersistOptions<CartState, PersistedCart> = {
  name: "around-cart-v2",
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
      if (!product || product.stock <= 0) continue;
      const rawQty = Number.isFinite(entry.quantity) ? Math.floor(entry.quantity) : 1;
      const quantity = Math.min(Math.max(1, rawQty), product.stock);
      items.push({ ...product, quantity });
    }

    return {
      ...currentState,
      items,
      lastOrder: persisted.lastOrder ?? null,
      currency: persisted.currency === "EUR" ? "EUR" : "USD",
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
      addItem: (product, quantity = 1, openDrawer = true) =>
        set((state) => {
          const catalogProduct = products.find((item) => item.id === product.id) ?? product;
          if (catalogProduct.stock <= 0 || quantity <= 0) return state;
          const existing = state.items.find((item) => item.id === catalogProduct.id);
          const nextQuantity = Math.min((existing?.quantity ?? 0) + quantity, catalogProduct.stock);
          return {
            cartOpen: openDrawer ? true : state.cartOpen,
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
            item.id === id && item.quantity < item.stock ? { ...item, quantity: item.quantity + 1 } : item,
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
      shippingFor: (method, currency) => {
        const state = get();
        const curr = currency ?? state.currency;
        const subtotal = state.items.reduce((sum, item) => sum + productPrice(item, curr) * item.quantity, 0);
        if (subtotal >= SHIPPING_THRESHOLD[curr]) return 0;
        return SHIPPING_COST[curr][method];
      },
      placeOrder: (customer) => {
        const state = get();
        if (state.items.length === 0) return null;
        const subtotal = state.items.reduce(
          (sum, item) => sum + productPrice(item, state.currency) * item.quantity,
          0,
        );
        const shipping = state.shippingFor(customer.shippingMethod, state.currency);
        const order: Order = {
          id: `ARO-${String(Math.floor(10000 + Math.random() * 89999))}`,
          items: state.items.map((item) => ({ ...item })),
          subtotal,
          shipping,
          total: subtotal + shipping,
          currency: state.currency,
          customer: { ...customer },
          createdAt: new Date().toISOString(),
        };
        set({ lastOrder: order, items: [], cartOpen: false });
        return order;
      },
    }),
    persistOptions,
  ),
);
