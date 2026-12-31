"use client";

import { Minus, Plus } from "lucide-react";
import { useState } from "react";
import { productPrice, productSaveLabel, type Product } from "@/data/products";
import { useCartStore } from "@/store/useCartStore";
import { formatPrice } from "@/lib/utils";

export default function ProductActions({ product }: { product: Product }) {
  const [quantity, setQuantity] = useState(1);
  const addItem = useCartStore((state) => state.addItem);
  const currency = useCartStore((state) => state.currency);

  const unit = productPrice(product, currency);
  const available = product.stock > 0;
  const saveLabel = productSaveLabel(product, currency);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <p className="font-mono text-[30px] font-medium text-ink">{formatPrice(unit * quantity, currency)}</p>
        {saveLabel && (
          <span className="rounded-full border border-ink px-3 py-1 font-mono text-[12px] font-medium uppercase text-ink">
            {saveLabel}
          </span>
        )}
      </div>
      <p className="font-mono text-[12px] uppercase tracking-[0.06em] text-graphite">
        {available ? `${product.stock} available // Ships from Milano` : "Sold out"}
      </p>
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="flex h-14 items-center justify-between rounded-lg border border-graphite px-1 sm:w-36">
          <button
            type="button"
            disabled={!available || quantity <= 1}
            onClick={() => setQuantity((value) => Math.max(1, value - 1))}
            className="flex h-full w-11 items-center justify-center text-ink disabled:opacity-30"
            aria-label="Decrease quantity"
          >
            <Minus size={15} />
          </button>
          <span className="text-center font-mono text-[15px] text-ink">{quantity}</span>
          <button
            type="button"
            disabled={!available || quantity >= product.stock}
            onClick={() => setQuantity((value) => Math.min(product.stock, value + 1))}
            className="flex h-full w-11 items-center justify-center text-ink disabled:opacity-30"
            aria-label="Increase quantity"
          >
            <Plus size={15} />
          </button>
        </div>
        <button
          type="button"
          disabled={!available}
          onClick={() => addItem(product, quantity, true)}
          className="btn-primary h-14 flex-1 px-5"
        >
          {available ? `Add to cart — ${formatPrice(unit * quantity, currency)}` : "Sold out"}
        </button>
      </div>
    </div>
  );
}
