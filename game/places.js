// Where everything stands along the street, in street pixels from its left end.
// Case windows get their height from the building they are painted on (see street.js).
export const STOPS = [
  { id: "inpt", x: 212, y: 58, kind: "study" },
  { id: "3W Media", x: 344, y: 44, kind: "job" },
  { id: "archive", x: 480, kind: "case" },
  { id: "BlackStone Eit", x: 547, y: 40, kind: "job" },
  { id: "chart", x: 662, kind: "case", shop: true },
  { id: "churn", x: 699, kind: "case", shop: true },
  { id: "social-data", x: 736, kind: "case", shop: true },
  { id: "bertopic", x: 773, kind: "case", shop: true },
  { id: "electricity", x: 810, kind: "case", shop: true },
  { id: "insurance-rag", x: 902, kind: "case" },
  { id: "DXC Technology", x: 956, y: 40, kind: "job" },
  { id: "agents", x: 1072, kind: "case" },
  { id: "Exakis Nelite", x: 1107, y: 40, kind: "job" },
  { id: "lab", x: 1253, y: 42, kind: "study" },
  { id: "phone", x: 1461, y: 54, kind: "phone" },
];

// Where each caption hangs in the sky, and how wide it may be. The words are in copy.js, in this order.
export const CAPTIONS = [
  { x: 14, w: 250 },
  { x: 300, w: 150 },
  { x: 462, w: 166 },
  { x: 640, w: 214 },
  { x: 876, w: 160 },
  { x: 1050, w: 160 },
  { x: 1224, w: 150 },
  { x: 1392, w: 190 },
];

// The parts of the little map, and the stop each one walks to. The words are in copy.js, in this order.
export const DISTRICTS = [
  { x: 150, w: 124, to: "inpt" },
  { x: 330, w: 86, to: "3W Media" },
  { x: 462, w: 134, to: "archive" },
  { x: 640, w: 190, to: "chart" },
  { x: 876, w: 130, to: "insurance-rag" },
  { x: 1050, w: 130, to: "agents" },
  { x: 1224, w: 116, to: "lab" },
  { x: 1430, w: 110, to: "phone" },
];
