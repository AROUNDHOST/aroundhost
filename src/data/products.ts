import type { Currency } from "@/lib/utils";

export type GalleryItem = {
  type: "image" | "video";
  src: string;
  poster?: string;
  label: string;
  alt: string;
};

export type Product = {
  id: string;
  slug: string;
  name: string;
  edition: string;
  price: number; // USD canonical
  priceEur: number;
  stock: number;
  category: "Deck" | "Brick";
  decks: number;
  saveUsd?: number;
  saveEur?: number;
  includes?: string;
  description: string;
  contents: string;
  primaryImage: string;
  hoverImage: string;
  gallery: GalleryItem[];
  videoSrc?: string;
  videoPoster?: string;
};

export const SHIPPING_THRESHOLD: Record<Currency, number> = { USD: 85, EUR: 75 };
export const SHIPPING_COST: Record<Currency, { standard: number; express: number }> = {
  USD: { standard: 7, express: 14 },
  EUR: { standard: 6, express: 12 },
};

export function productPrice(product: Pick<Product, "price" | "priceEur">, currency: Currency) {
  return currency === "EUR" ? product.priceEur : product.price;
}

export function productSaveLabel(
  product: Pick<Product, "saveUsd" | "saveEur">,
  currency: Currency,
): string | null {
  if (!product.saveUsd || !product.saveEur) return null;
  return currency === "EUR" ? `Save €${product.saveEur}` : `Save $${product.saveUsd}`;
}

export const EDITION_SPECS: [string, string][] = [
  ["Stock", "Crushed premium bee stock, 0.28 mm"],
  ["Finish", "Linen air-cushion embossing"],
  ["Ink", "Vegetable-based soy ink, low migration"],
  ["Cut", "Diamond-blade precision cut, faro-ready"],
  ["Cards", "52 playing cards + 2 jokers"],
  ["Edition", "Kinetic Geometry — numbered seal 0001–2500"],
  ["Origin", "Designed and printed in Italy, Milano studio"],
];

const EDITION_VIDEO = "/videos/edition-01-fan.mp4";
const EDITION_VIDEO_POSTER = "/images/products/edition-01-motion-poster.jpg";

export const products: Product[] = [
  {
    id: "around-edition-01",
    slug: "edition-01",
    name: "Around Edition 01",
    edition: "Kinetic Geometry",
    price: 17,
    priceEur: 16,
    stock: 1200,
    category: "Deck",
    decks: 1,
    description:
      "AROUND Edition 01: crushed premium stock. Designed for packet cuts, fans & isolations. Crisp linework, a deep 128° spread and edges cut to interlace cleanly from the first shuffle.",
    contents:
      "One AROUND Edition 01 tuck box containing 52 playing cards and 2 jokers on crushed premium stock, closed with a numbered custom seal.",
    primaryImage: "/images/products/edition-01-front.png",
    hoverImage: "/images/products/edition-01-angle.png",
    videoSrc: EDITION_VIDEO,
    videoPoster: EDITION_VIDEO_POSTER,
    gallery: [
      {
        type: "image",
        src: "/images/products/edition-01-front.png",
        label: "Front",
        alt: "Around Edition 01 tuck box three-quarter front view showing black AROUND band and Kinetic Geometry frame",
      },
      {
        type: "image",
        src: "/images/products/edition-01-angle.png",
        label: "Angle",
        alt: "Around Edition 01 tuck box rotated to reveal spine and top flap",
      },
      {
        type: "image",
        src: "/images/products/edition-01-back.png",
        label: "Back",
        alt: "Around Edition 01 tuck box back with technical fan diagram and specifications",
      },
      {
        type: "image",
        src: "/images/products/edition-01-open.png",
        label: "Unboxed",
        alt: "Open tuck box with AROUND deck drawn and cards spreading",
      },
      {
        type: "image",
        src: "/images/products/edition-01-fan.png",
        label: "128° fan",
        alt: "Fifty-two cards spread into a continuous 128 degree fan showing diagonal AROUND backs",
      },
    ],
  },
  {
    id: "around-half-brick",
    slug: "half-brick",
    name: "Half-Brick // 6 decks",
    edition: "Studio bundle",
    price: 94,
    priceEur: 86,
    stock: 280,
    category: "Brick",
    decks: 6,
    saveUsd: 8,
    saveEur: 10,
    includes: "Includes custom sticker pack",
    description:
      "Six sealed decks of Edition 01 for daily practice, heavy packet cuts and table work. Priced below single-deck retail and paired with our custom AROUND sticker pack.",
    contents:
      "Six individually sealed AROUND Edition 01 tuck boxes (6 × 52 cards + 12 jokers) and one custom AROUND die-cut sticker pack.",
    primaryImage: "/images/products/half-brick-main.png",
    hoverImage: "/images/products/half-brick-angle.png",
    gallery: [
      {
        type: "image",
        src: "/images/products/half-brick-main.png",
        label: "6 decks",
        alt: "Half-Brick bundle of six Around Edition 01 tuck boxes arranged on studio surface",
      },
      {
        type: "image",
        src: "/images/products/half-brick-angle.png",
        label: "Angle",
        alt: "Angled view of the six-deck Half-Brick showing depth and side spines",
      },
      {
        type: "image",
        src: "/images/products/half-brick-open.png",
        label: "Staggered",
        alt: "Six Around Edition 01 decks staggered in depth with sticker pack",
      },
      {
        type: "image",
        src: "/images/products/half-brick-detail.png",
        label: "Sticker pack",
        alt: "Custom AROUND sticker pack alongside an Edition 01 deck",
      },
    ],
  },
  {
    id: "around-full-brick",
    slug: "full-brick",
    name: "Full Brick // 12 decks",
    edition: "Collector edition",
    price: 168,
    priceEur: 154,
    stock: 90,
    category: "Brick",
    decks: 12,
    saveUsd: 36,
    saveEur: 38,
    includes: "Includes collector brick box",
    description:
      "Twelve sealed decks of Edition 01 housed in a rigid matte-black collector brick box. Built for collectors, workshops and studios that go through stock fast.",
    contents:
      "Twelve individually sealed AROUND Edition 01 tuck boxes (12 × 52 cards + 24 jokers) inside a rigid two-piece matte-black collector brick box with embossed wordmark.",
    primaryImage: "/images/products/full-brick-main.png",
    hoverImage: "/images/products/full-brick-angle.png",
    gallery: [
      {
        type: "image",
        src: "/images/products/full-brick-main.png",
        label: "Brick box",
        alt: "Full Brick collector box open with twelve Around Edition 01 decks inside",
      },
      {
        type: "image",
        src: "/images/products/full-brick-angle.png",
        label: "Angle",
        alt: "Three-quarter angle of the collector brick box and twelve decks",
      },
      {
        type: "image",
        src: "/images/products/full-brick-open.png",
        label: "Open tray",
        alt: "Top-down angled view of twelve Edition 01 tucks arranged inside the collector tray",
      },
      {
        type: "image",
        src: "/images/products/full-brick-detail.png",
        label: "Detail",
        alt: "Close view of the matte black collector lid and Edition 01 tuck boxes",
      },
    ],
  },
];

export const EDITION_01 = products[0];

export type ArchiveItem = {
  name: string;
  year: string;
  run: string;
  status: "Available" | "Sold out" | "Upcoming";
  note: string;
  image: string;
  slug?: string;
};

export const archiveItems: ArchiveItem[] = [
  {
    name: "Prototype 00",
    year: "2023",
    run: "100 numbered copies",
    status: "Sold out",
    note: "Studio test cut on uncoated cotton stock. Never sold publicly — distributed to cardists in Milan.",
    image: "/images/archive/proto-00.png",
  },
  {
    name: "Monograph V1",
    year: "2024",
    run: "500 numbered decks",
    status: "Sold out",
    note: "Our first public edition: black on off-white, thick 0.32 mm stock and a hand-stamped band.",
    image: "/images/archive/monograph-v1.png",
  },
  {
    name: "Monochrome Study",
    year: "2025",
    run: "750 numbered decks",
    status: "Sold out",
    note: "Reversed dorsal study — solid carbon backs with a blind-debossed ring. Sold out in 48 hours.",
    image: "/images/archive/monochrome-study.png",
  },
  {
    name: "Edition 01 — Kinetic Geometry",
    year: "2026",
    run: "2,500 numbered decks",
    status: "Available",
    note: "Crushed premium stock, linen air-cushion finish and diamond-blade cut. Engineered for motion.",
    image: "/images/products/edition-01-front.png",
    slug: "edition-01",
  },
  {
    name: "Edition 02",
    year: "2027",
    run: "Run size to be announced",
    status: "Upcoming",
    note: "In prototyping at the Milano studio. Join the dispatch list for first access to the drop.",
    image: "/images/archive/edition-02.png",
  },
];
