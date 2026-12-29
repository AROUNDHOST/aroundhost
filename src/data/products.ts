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
  { id: "vtx-01", slug: "edition-01", name: "VORTEX EDITION 01", edition: "KINETIC GEOMETRY", price: 16, stock: 142, category: "Deck" },
  { id: "vtx-6", slug: "half-brick", name: "HALF-BRICK // 6 DECKS", edition: "CUSTOM STICKER PACK", price: 86, stock: 38, category: "Brick" },
  { id: "vtx-12", slug: "full-brick", name: "FULL BRICK // 12 DECKS", edition: "COLLECTOR BRICK BOX", price: 154, stock: 12, category: "Brick" },
  { id: "vtx-sheet", slug: "uncut-sheet", name: "UNCUT SHEET", edition: "ARCHIVAL PRINT // 250", price: 24, stock: null, category: "Sheet" },
];

export const archive = [
  { name: "PROTOTYPE 00", year: "2022", run: "100 COPIES", color: "#8A8174" },
  { name: "MONOGRAPH V1", year: "2023", run: "750 COPIES", color: "#E9E4DA" },
  { name: "COBALT TEST PRINT", year: "2024", run: "300 COPIES", color: "#254D73" },
];
