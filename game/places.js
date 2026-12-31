// The order in which the cases are suggested.
export const ORDER = [
  "archive",
  "chart",
  "churn",
  "social-data",
  "bertopic",
  "electricity",
  "insurance-rag",
  "agents",
];

// Stretches of the boulevard, from and to, in metres. Their names are in copy.js, in this order.
export const ZONES = [
  [6, -27],
  [-27, -33],
  [-33, -46],
  [-46, -79],
  [-79, -99],
  [-99, -126],
  [-126, -152],
  [-152, -190],
];

// Real names from the centre of Casablanca, as on the plates at the corners. An Arabic name is given where a source has one.
export const STREETS = {
  nations: ["Place des Nations Unies", "ساحة الأمم المتحدة"],
  boulevard: ["Boulevard Mohammed V", "شارع محمد الخامس"],
  allal: ["Rue Allal Ben Abdellah", "زنقة علال بن عبد الله"],
  chaouia: ["Rue Chaouia", "زنقة الشاوية"],
  tazi: ["Passage Tazi"],
  quorri: ["Rue Mohammed El Quorri"],
  habous: ["Quartier des Habous", "حي الأحباس"],
  gate: ["Bab Marrakech", "باب مراكش"],
  sea: ["Boulevard Sidi Mohammed Ben Abdallah", "شارع سيدي محمد بن عبد الله"],
};
// the street each stretch of the walk is on: the zones in their order, the passage, the souk, the square
export const ZONE_STREETS = ["nations", ...Array(5).fill("boulevard"), "gate", "sea", "tazi", "habous", "nations"];
