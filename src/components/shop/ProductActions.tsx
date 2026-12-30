"use client";

import { Minus, Plus } from "lucide-react";
import { useState } from "react";
import type { Product } from "@/data/products";
import { useCartStore } from "@/store/useCartStore";

export default function ProductActions({ product }: { product: Product }) {
  const [quantity, setQuantity] = useState(1);
  const addItem = useCartStore((state) => state.addItem);

  return (
    <div className="mt-8 space-y-4">
      {product.stock !== null && (
        <p className="technical-label text-signal">IN STOCK // {product.stock} LEFT</p>
      )}
      {product.stock === null && (
        <p className="technical-label text-signal">ARCHIVAL OBJECT // LIMITED RELEASE</p>
      )}
      <div className="flex h-14">
        <div className="flex w-32 items-center border border-ink/20">
          <button type="button" onClick={() => setQuantity((value) => Math.max(1, value - 1))} className="flex h-full w-10 items-center justify-center" aria-label="Decrease quantity">
            <Minus size={14} />
          </button>
          <span className="w-12 text-center font-mono text-xs">{quantity}</span>
          <button type="button" onClick={() => setQuantity((value) => value + 1)} className="flex h-full w-10 items-center justify-center" aria-label="Increase quantity">
            <Plus size={14} />
          </button>
        </div>
        <button type="button" onClick={() => addItem(product, quantity)} className="flex-1 bg-signal text-xs font-bold uppercase text-white">
          Add to cart // €{product.price * quantity}
        </button>
      </div>
    </div>
  );
}
