export type CardistryMove = {
  id: string;
  name: string;
  category: string;
  difficulty: string;
  description: string;
  steps: string[];
};

export const cardistryMoves: CardistryMove[] = [
  {
    id: "pressure-fan",
    name: "Pressure fan",
    category: "FAN",
    difficulty: "FOUNDATION",
    description: "A clean circular spread made by applying even pressure through the deck.",
    steps: ["Square the deck in the dealer grip.", "Build steady thumb pressure along the short edge.", "Let the cards open into an even arc."],
  },
  {
    id: "sybil-cut",
    name: "Sybil cut",
    category: "CUT",
    difficulty: "INTERMEDIATE",
    description: "A multi-packet cut that separates, pivots and recombines in one continuous sequence.",
    steps: ["Split the deck into three balanced packets.", "Pivot the outer packets around the center.", "Close the cut by bringing each packet back in sequence."],
  },
  {
    id: "spring",
    name: "Card spring",
    category: "AERIAL",
    difficulty: "INTERMEDIATE",
    description: "A controlled cascade that sends the cards from one hand to the other.",
    steps: ["Grip the deck firmly at opposite corners.", "Curve the cards with even pressure.", "Release one card at a time into the receiving hand."],
  },
  {
    id: "revolution",
    name: "Revolution",
    category: "ISOLATION",
    difficulty: "ADVANCED",
    description: "An isolated card rotates in space while the rest of the deck stays composed.",
    steps: ["Hold the deck steady and isolate one card.", "Guide the card through a smooth full rotation.", "Catch and square the card without breaking the flow."],
  },
];
