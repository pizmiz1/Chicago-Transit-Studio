export type Line = "G" | "B" | "R" | "Br" | "Pu" | "P" | "O" | "Y";

export type ServiceIds = "Red" | "Blue" | "Brn" | "G" | "Org" | "Pink" | "P" | "Y";

export const serviceIdsList: ServiceIds[] = ["Red", "Blue", "Brn", "G", "Org", "Pink", "P", "Y"];

export const serviceIdsToLinesMapss: Record<ServiceIds, Line> = {
  Red: "R",
  Blue: "B",
  Brn: "Br",
  G: "G",
  Org: "O",
  Pink: "P",
  P: "Pu",
  Y: "Y",
};

export const lineNamesMap: Record<Line, string> = {
  R: "red",
  B: "blue",
  Br: "brown",
  G: "green",
  O: "orange",
  P: "pink",
  Pu: "purple",
  Y: "yellow",
};

export const stationLineFieldsList = [
  ["red", "R"],
  ["blue", "B"],
  ["g", "G"],
  ["brn", "Br"],
  ["p", "Pu"],
  ["y", "Y"],
  ["pnk", "P"],
  ["o", "O"],
] as const;
