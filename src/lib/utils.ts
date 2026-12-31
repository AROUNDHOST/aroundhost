import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export type Currency = "USD" | "EUR";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPrice(amount: number, currency: Currency = "USD") {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Prefixes public/ asset URLs with Next basePath (required for static export on GitHub Pages). */
export function assetUrl(path: string) {
  if (!path.startsWith("/")) return path;
  if (basePath && path.startsWith(`${basePath}/`)) return path;
  return `${basePath}${path}`;
}
