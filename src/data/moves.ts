export type MoveFamily = "Fans" | "Packet cuts" | "Isolations";
export type MoveLevel = "Foundation" | "Intermediate" | "Advanced";

export type CardistryMove = {
  id: string;
  name: string;
  family: MoveFamily;
  level: MoveLevel;
  levelNumber: string;
  duration: number;
  video: string;
  poster: string;
  description: string;
  chapters: { time: number; label: string }[];
  steps: string[];
};

export const MOVE_FAMILIES: MoveFamily[] = ["Fans", "Packet cuts", "Isolations"];

export const cardistryMoves: CardistryMove[] = [
  {
    id: "thumb-fan",
    name: "Thumb Fan 128°",
    family: "Fans",
    level: "Foundation",
    levelNumber: "01",
    duration: 6,
    video: "/videos/moves/thumb-fan.mp4",
    poster: "/images/moves/thumb-fan.jpg",
    description:
      "The signature AROUND spread. Even thumb pressure along the short edge opens all fifty-two cards into a clean, continuous 128° arc.",
    chapters: [
      { time: 0, label: "Dealer grip" },
      { time: 1.6, label: "Thumb pressure" },
      { time: 3.2, label: "128° arc" },
      { time: 4.8, label: "Close & square" },
    ],
    steps: [
      "Hold the deck in mechanic's grip with the left thumb resting along the top-left short edge.",
      "Anchor the bottom edge against the base of the left thumb and apply light downward pressure.",
      "Draw the right thumb across the upper-left corner, letting cards release one by one around a single pivot.",
      "Stop at a full 128° arc, hold for two counts, then push the top card back to close cleanly.",
    ],
  },
  {
    id: "pressure-fan",
    name: "Pressure Fan",
    family: "Fans",
    level: "Intermediate",
    levelNumber: "02",
    duration: 6,
    video: "/videos/moves/pressure-fan.mp4",
    poster: "/images/moves/pressure-fan.jpg",
    description:
      "A wider, table-free spread driven by fingertip friction. Linen air-cushion pockets keep every layer gliding without sticking.",
    chapters: [
      { time: 0, label: "Square deck" },
      { time: 1.6, label: "Build pressure" },
      { time: 3.2, label: "Full spread" },
      { time: 4.8, label: "Close fan" },
    ],
    steps: [
      "Square the deck until every cut edge flashes a single clean line.",
      "Press the pad of the right thumb into the corner and roll upward with steady friction.",
      "Let the air pockets between cards equalize so the fan opens symmetrically without clumps.",
      "Catch the outer card with the index finger and collapse the arc back into a squared block.",
    ],
  },
  {
    id: "charlier-cut",
    name: "Charlier Cut",
    family: "Packet cuts",
    level: "Foundation",
    levelNumber: "01",
    duration: 6,
    video: "/videos/moves/charlier-cut.mp4",
    poster: "/images/moves/charlier-cut.jpg",
    description:
      "The first one-handed cut every cardist learns. Two clean packets pivot around the thumb and lock back into place.",
    chapters: [
      { time: 0, label: "Straddle grip" },
      { time: 1.6, label: "Split packets" },
      { time: 3.2, label: "Pivot clear" },
      { time: 4.8, label: "Lock & square" },
    ],
    steps: [
      "Grip the deck between thumb, ring finger and pinky, leaving the index finger free on the long edge.",
      "Push the top packet forward with the index finger until it clears the lower half.",
      "Let both packets rotate around the thumb base under light, even pressure.",
      "Relax the index finger so the packets drop flush and square the deck.",
    ],
  },
  {
    id: "sybil-cut",
    name: "Sybil Cut",
    family: "Packet cuts",
    level: "Intermediate",
    levelNumber: "02",
    duration: 6,
    video: "/videos/moves/sybil-cut.mp4",
    poster: "/images/moves/sybil-cut.jpg",
    description:
      "A three-packet display cut with orbiting pairs. Crisp diamond-blade edges allow packets to pivot without binding.",
    chapters: [
      { time: 0, label: "Triple split" },
      { time: 1.6, label: "Orbit pair" },
      { time: 3.2, label: "Cross & stack" },
      { time: 4.8, label: "Close cut" },
    ],
    steps: [
      "Divide the deck into three equal packets held between thumb, middle and ring fingers.",
      "Rotate the outer packets around the center packet while keeping your wrist level.",
      "Cross the orbiting pairs cleanly in front of the body without rushing the second rotation.",
      "Collapse all three packets together in one smooth downward motion and square.",
    ],
  },
  {
    id: "card-isolation",
    name: "One-Card Isolation",
    family: "Isolations",
    level: "Advanced",
    levelNumber: "03",
    duration: 6,
    video: "/videos/moves/card-isolation.mp4",
    poster: "/images/moves/card-isolation.jpg",
    description:
      "A single card lifts out of a motionless deck, rotates on its vertical axis and returns flush to its exact position.",
    chapters: [
      { time: 0, label: "Hold block" },
      { time: 1.6, label: "Lift & isolate" },
      { time: 3.2, label: "360° rotation" },
      { time: 4.8, label: "Reinsert" },
    ],
    steps: [
      "Hold the deck rock-steady — the illusion only works if the remaining fifty-one cards do not move.",
      "Separate one card by sliding it upward along the bevelled edge with minimal pinch pressure.",
      "Spin the isolated card 360° around its long axis using a light index-to-thumb touch.",
      "Guide the bottom edge back between the exact same two cards and press flush.",
    ],
  },
  {
    id: "orbit-isolation",
    name: "Orbital Isolation",
    family: "Isolations",
    level: "Advanced",
    levelNumber: "03",
    duration: 6,
    video: "/videos/moves/orbit-isolation.mp4",
    poster: "/images/moves/orbit-isolation.jpg",
    description:
      "One card breaks free and traces a controlled orbital path above the deck before snapping back into the stack.",
    chapters: [
      { time: 0, label: "Anchor deck" },
      { time: 1.6, label: "Break orbit" },
      { time: 3.2, label: "Aerial loop" },
      { time: 4.8, label: "Land flush" },
    ],
    steps: [
      "Angle the deck twenty degrees toward the palm to create space along the top edge.",
      "Peel one card clear and trace a slow circle above the deck without tilting your wrist.",
      "Control the card's pitch so its dorsal medallion stays visible throughout the loop.",
      "Dive the leading corner into the gap and close the deck in one clean beat.",
    ],
  },
];
