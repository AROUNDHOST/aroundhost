"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, Check } from "lucide-react";
import { productPrice } from "@/data/products";
import { useCartStore, type CustomerDetails, type Order } from "@/store/useCartStore";
import { assetUrl, formatPrice } from "@/lib/utils";

const COUNTRIES = [
  "Italy",
  "United States",
  "United Kingdom",
  "Germany",
  "France",
  "Spain",
  "Netherlands",
  "Switzerland",
  "Austria",
  "Belgium",
  "Sweden",
  "Japan",
  "Canada",
  "Australia",
];

const inputClass =
  "h-12 w-full rounded-lg border border-stone bg-paper px-4 font-ui text-[14px] text-ink placeholder:text-graphite focus:border-ink focus:outline-none";

export default function CheckoutForm() {
  const items = useCartStore((state) => state.items);
  const currency = useCartStore((state) => state.currency);
  const placeOrder = useCartStore((state) => state.placeOrder);
  const shippingFor = useCartStore((state) => state.shippingFor);
  const lastOrder = useCartStore((state) => state.lastOrder);

  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [postcode, setPostcode] = useState("");
  const [country, setCountry] = useState("Italy");
  const [shippingMethod, setShippingMethod] = useState<"standard" | "express">("standard");
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);
  const [restoredOrder, setRestoredOrder] = useState<Order | null>(null);

  useEffect(() => {
    void Promise.resolve(useCartStore.persist.rehydrate()).then(() => {
      const state = useCartStore.getState();
      if (state.items.length === 0 && state.lastOrder) {
        setRestoredOrder(state.lastOrder);
      }
    });
  }, []);

  const subtotal = items.reduce((sum, item) => sum + productPrice(item, currency) * item.quantity, 0);
  const shippingCost = shippingFor(shippingMethod, currency);
  const total = subtotal + shippingCost;

  const stdCost = shippingFor("standard", currency);
  const expCost = shippingFor("express", currency);

  const activeOrder = placedOrder ?? (items.length === 0 ? restoredOrder : null);
  void lastOrder;

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const customer: CustomerDetails = { email, name, address, city, postcode, country, shippingMethod };
    const order = placeOrder(customer);
    if (order) {
      setPlacedOrder(order);
      setRestoredOrder(null);
      window.scrollTo({ top: 0, behavior: "auto" });
    }
  };

  if (activeOrder) {
    return (
      <section className="bg-paper pt-[72px]" data-testid="order-confirmation">
        <div className="mx-auto max-w-[960px] px-6 py-16 md:px-10 md:py-24">
          <div className="card-surface p-6 md:p-12">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-carbon text-paper">
              <Check size={22} strokeWidth={1.8} aria-hidden="true" />
            </div>
            <p className="mono-label mt-6 text-graphite">Order confirmed // {activeOrder.id}</p>
            <h1 className="mt-3 font-display text-[36px] font-extrabold uppercase leading-[0.98] tracking-[-0.04em] text-ink md:text-[54px]">
              Thank you, {activeOrder.customer.name.split(" ")[0] || "cardist"}.
            </h1>
            <p className="mt-4 font-serif text-[17px] leading-[1.55] text-ink">
              Your order has been registered and will be prepared in our Milano studio. A confirmation summary is addressed to{" "}
              <span className="font-medium">{activeOrder.customer.email}</span>.
            </p>

            <div className="mt-8 grid gap-8 border-t border-stone pt-8 md:grid-cols-2">
              <div>
                <h2 className="font-ui text-[12px] font-semibold uppercase tracking-[0.08em] text-ink">Items</h2>
                <ul className="mt-4 space-y-3">
                  {activeOrder.items.map((item) => (
                    <li key={item.id} className="flex items-baseline justify-between gap-4 font-serif text-[16px] text-ink">
                      <span>
                        {item.quantity} × {item.name}
                      </span>
                      <span className="font-mono text-[14px]">
                        {formatPrice(productPrice(item, activeOrder.currency) * item.quantity, activeOrder.currency)}
                      </span>
                    </li>
                  ))}
                </ul>
                <dl className="mt-6 space-y-2 border-t border-stone pt-4 font-mono text-[13px] text-ink">
                  <div className="flex justify-between">
                    <dt>Subtotal</dt>
                    <dd>{formatPrice(activeOrder.subtotal, activeOrder.currency)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt>Shipping ({activeOrder.customer.shippingMethod})</dt>
                    <dd>{activeOrder.shipping === 0 ? "Free" : formatPrice(activeOrder.shipping, activeOrder.currency)}</dd>
                  </div>
                  <div className="flex justify-between border-t border-stone pt-3 text-[16px] font-semibold">
                    <dt>Total ({activeOrder.currency})</dt>
                    <dd data-order-total={activeOrder.total}>{formatPrice(activeOrder.total, activeOrder.currency)}</dd>
                  </div>
                </dl>
              </div>

              <div>
                <h2 className="font-ui text-[12px] font-semibold uppercase tracking-[0.08em] text-ink">Delivery address</h2>
                <address className="mt-4 font-serif text-[16px] not-italic leading-[1.6] text-ink">
                  {activeOrder.customer.name}
                  <br />
                  {activeOrder.customer.address}
                  <br />
                  {activeOrder.customer.postcode} {activeOrder.customer.city}
                  <br />
                  {activeOrder.customer.country}
                </address>
                <p className="mt-4 font-mono text-[12px] uppercase tracking-[0.06em] text-graphite">
                  Dispatched from Milano within 2 working days
                </p>
              </div>
            </div>

            <div className="mt-10 flex flex-col gap-3 border-t border-stone pt-8 sm:flex-row">
              <Link href="/shop" className="btn-primary h-12 px-6">Continue shopping</Link>
              <Link href="/moves" className="btn-outline h-12 px-6">Learn the moves</Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (items.length === 0) {
    return (
      <section className="bg-paper pt-[72px]">
        <div className="mx-auto max-w-[1440px] px-6 py-24 md:px-10">
          <h1 className="page-title">Checkout</h1>
          <p className="mt-8 font-serif text-[18px] text-graphite">Your cart is currently empty.</p>
          <Link href="/shop" className="btn-primary mt-8 h-12 px-6">Explore Edition 01</Link>
        </div>
      </section>
    );
  }

  return (
    <section className="bg-paper pt-[72px]">
      <div className="mx-auto max-w-[1440px] px-6 md:px-10">
        <div className="border-b border-stone py-10">
          <Link href="/shop" className="inline-flex items-center gap-2 font-ui text-[12px] font-medium uppercase tracking-[0.06em] text-graphite hover:text-ink">
            <ArrowLeft size={14} aria-hidden="true" /> Back to shop
          </Link>
          <h1 className="page-title mt-4">Checkout</h1>
        </div>

        <form onSubmit={onSubmit} className="grid gap-12 py-12 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="space-y-10">
            <div>
              <h2 className="font-display text-[24px] font-extrabold uppercase tracking-[-0.03em] text-ink">Contact</h2>
              <div className="mt-5">
                <label htmlFor="checkout-email" className="mb-2 block font-ui text-[12px] font-medium uppercase tracking-[0.06em] text-graphite">
                  Email address
                </label>
                <input
                  id="checkout-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <h2 className="font-display text-[24px] font-extrabold uppercase tracking-[-0.03em] text-ink">Shipping address</h2>
              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="checkout-name" className="mb-2 block font-ui text-[12px] font-medium uppercase tracking-[0.06em] text-graphite">
                    Full name
                  </label>
                  <input
                    id="checkout-name"
                    name="name"
                    type="text"
                    required
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full name"
                    className={inputClass}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="checkout-address" className="mb-2 block font-ui text-[12px] font-medium uppercase tracking-[0.06em] text-graphite">
                    Street address
                  </label>
                  <input
                    id="checkout-address"
                    name="address"
                    type="text"
                    required
                    autoComplete="street-address"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Street and number"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="checkout-city" className="mb-2 block font-ui text-[12px] font-medium uppercase tracking-[0.06em] text-graphite">
                    City
                  </label>
                  <input
                    id="checkout-city"
                    name="city"
                    type="text"
                    required
                    autoComplete="address-level2"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="City"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="checkout-postcode" className="mb-2 block font-ui text-[12px] font-medium uppercase tracking-[0.06em] text-graphite">
                    Postal code
                  </label>
                  <input
                    id="checkout-postcode"
                    name="postcode"
                    type="text"
                    required
                    autoComplete="postal-code"
                    value={postcode}
                    onChange={(e) => setPostcode(e.target.value)}
                    placeholder="20121"
                    className={inputClass}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="checkout-country" className="mb-2 block font-ui text-[12px] font-medium uppercase tracking-[0.06em] text-graphite">
                    Country / Region
                  </label>
                  <select
                    id="checkout-country"
                    name="country"
                    required
                    autoComplete="country-name"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className={inputClass}
                  >
                    {COUNTRIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <fieldset>
              <legend className="font-display text-[24px] font-extrabold uppercase tracking-[-0.03em] text-ink">Delivery method</legend>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {(
                  [
                    { id: "standard", label: "Standard shipping", note: "3–5 working days", cost: stdCost },
                    { id: "express", label: "Express courier", note: "1–2 working days", cost: expCost },
                  ] as const
                ).map((opt) => (
                  <label
                    key={opt.id}
                    className={`flex cursor-pointer items-start justify-between gap-4 rounded-xl border p-4 ${
                      shippingMethod === opt.id ? "border-ink bg-concrete/60" : "border-stone bg-paper"
                    }`}
                  >
                    <span className="flex items-start gap-3">
                      <input
                        type="radio"
                        name="shippingMethod"
                        value={opt.id}
                        checked={shippingMethod === opt.id}
                        onChange={() => setShippingMethod(opt.id)}
                        className="mt-1 accent-[#0A0A0A]"
                      />
                      <span>
                        <span className="block font-ui text-[14px] font-semibold text-ink">{opt.label}</span>
                        <span className="mt-1 block font-mono text-[12px] text-graphite">{opt.note}</span>
                      </span>
                    </span>
                    <span className="font-mono text-[14px] text-ink">
                      {opt.cost === 0 ? "Free" : formatPrice(opt.cost, currency)}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          </div>

          <div>
            <div className="card-surface sticky top-24 p-6 md:p-8">
              <h2 className="font-display text-[22px] font-extrabold uppercase tracking-[-0.03em] text-ink">Order summary</h2>
              <ul className="mt-6 divide-y divide-stone border-y border-stone">
                {items.map((item) => (
                  <li key={item.id} className="flex items-center gap-4 py-4">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={assetUrl(item.primaryImage)}
                      alt={item.name}
                      className="h-16 w-16 rounded-lg border border-stone object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="font-display text-[13px] font-extrabold uppercase leading-tight text-ink">{item.name}</p>
                      <p className="mt-1 font-mono text-[12px] text-graphite">Qty {item.quantity}</p>
                    </div>
                    <p className="font-mono text-[14px] text-ink">
                      {formatPrice(productPrice(item, currency) * item.quantity, currency)}
                    </p>
                  </li>
                ))}
              </ul>

              <dl className="mt-5 space-y-3 font-mono text-[14px] text-ink">
                <div className="flex justify-between">
                  <dt>Subtotal</dt>
                  <dd>{formatPrice(subtotal, currency)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt>Shipping</dt>
                  <dd>{shippingCost === 0 ? "Free" : formatPrice(shippingCost, currency)}</dd>
                </div>
                <div className="flex justify-between border-t border-stone pt-4 text-[20px] font-semibold">
                  <dt>Total ({currency})</dt>
                  <dd data-testid="checkout-total">{formatPrice(total, currency)}</dd>
                </div>
              </dl>

              <button type="submit" className="btn-primary mt-8 h-14 w-full px-6">
                Place order — {formatPrice(total, currency)}
              </button>
              <p className="mt-4 font-serif text-[13px] leading-[1.5] text-graphite">
                Taxes included where applicable. Returns accepted within 14 days on sealed decks.
              </p>
            </div>
          </div>
        </form>
      </div>
    </section>
  );
}
