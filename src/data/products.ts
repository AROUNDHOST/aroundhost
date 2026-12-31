export type Product = {
  id: string;
  slug: string;
  name: string;
  edition: string;
  price: number;
  stock: number | null;
  category: "Deck" | "Brick" | "Sheet" | "Apparel";
};

export const products: Product[] = [
  { id: "vtx-01", slug: "edition-01", name: "Around Edition 01", edition: "Kinetic geometry", price: 16, stock: 142, category: "Deck" },
  { id: "vtx-6", slug: "half-brick", name: "Half-brick, 6 decks", edition: "Custom sticker pack", price: 86, stock: 38, category: "Brick" },
  { id: "vtx-12", slug: "full-brick", name: "Full brick, 12 decks", edition: "Collector brick box", price: 154, stock: 12, category: "Brick" },
  { id: "vtx-sheet", slug: "uncut-sheet", name: "Uncut sheet", edition: "Archival print, 250", price: 24, stock: null, category: "Sheet" },
];

export const archive = [
  { name: "Prototype 00", year: "2022", run: "100 copies", color: "#484848" },
  { name: "Monograph V1", year: "2023", run: "750 copies", color: "#A6A6A6" },
  { name: "Cobalt test print", year: "2024", run: "300 copies", color: "#E8E8E6" },
];
