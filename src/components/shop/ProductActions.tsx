"use client";

import { Minus, Plus } from "lucide-react";
import { useState } from "react";
import type { Product } from "@/data/products";
import { useCartStore } from "@/store/useCartStore";
import { formatPrice } from "@/lib/utils";

export default function ProductActions({ product }: { product: Product }) {
  const [quantity, setQuantity] = useState(1);
  const { addItem, currency } = useCartStore();
  const available = product.stock !== null && product.stock > 0;
  const atLimit = product.stock === null || quantity >= product.stock;

  return (
    <div className="space-y-4">
      <p className="font-mono text-2xl">{formatPrice(product.price, currency)}</p>
      <p className="font-ui text-[11px] font-medium uppercase tracking-[-.02em] text-graphite">
        {available ? `${product.stock} in stock` : "Sold out"}
      </p>
      <div className="flex gap-3">
        <div className="btn-outline flex h-14 w-32 justify-between border-stone px-2 text-ink">
          <button type="button" disabled={!available || quantity === 1} onClick={() => setQuantity((value) => Math.max(1, value - 1))} className="flex h-full w-10 items-center justify-center disabled:opacity-30" aria-label="Decrease quantity">
            <Minus size={14} />
          </button>
          <span className="text-center font-mono text-xs self-center">{quantity}</span>
          <button type="button" disabled={atLimit} onClick={() => setQuantity((value) => Math.min(value + 1, product.stock ?? value))} className="flex h-full w-10 items-center justify-center disabled:opacity-30" aria-label="Increase quantity">
            <Plus size={14} />
          </button>
        </div>
        <button type="button" disabled={!available} onClick={() => addItem(product, quantity)} className="btn-primary h-14 flex-1 justify-between px-5">
          {available ? <>Add to cart<span className="hidden sm:inline"> // {formatPrice(product.price * quantity, currency)}</span></> : "Sold out"}
        </button>
      </div>
    </div>
  );
}
