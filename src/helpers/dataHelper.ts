import { lineAlertTypesList, type LineAlert, type LineAlertType } from "../types/lineAlert";
import type { Ridership } from "../types/ridership";
import { stationNames } from "../types/station";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;

export const sumRidesByStation = (ridership: Ridership[]): Map<string, number> => {
  const ridesByStationId = new Map<string, number>();

  for (const ride of ridership) {
    const currRides = Number(ride.rides);
    const currStationRideTotal = ridesByStationId.get(ride.station_id) ?? 0;

    ridesByStationId.set(ride.station_id, currStationRideTotal + currRides);
  }

  return ridesByStationId;
};

export const averageRidesByStation = (ridership: Ridership[]): Map<string, number> => {
  const ridesByStationId = new Map<string, number>();
  const countByStationId = new Map<string, number>();

  for (const ride of ridership) {
    const currRides = Number(ride.rides);
    const currRideTotal = ridesByStationId.get(ride.station_id) ?? 0;
    const currCountTotal = countByStationId.get(ride.station_id) ?? 0;

    ridesByStationId.set(ride.station_id, currRideTotal + currRides);
    countByStationId.set(ride.station_id, currCountTotal + 1);
  }

  for (const [station_id, totalRides] of ridesByStationId) {
    const rowCount = countByStationId.get(station_id) ?? 1;
    ridesByStationId.set(station_id, Math.round(totalRides / rowCount));
  }

  return ridesByStationId;
};

export const matchLineAlertToStation = (lineAlert: LineAlert): string => {
  const normalize = (text: string): string =>
    ` ${text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim()} `;

  const normalizedHeadline = normalize(lineAlert.Headline);
  const matchedStation = stationNames
    .filter((name) => normalizedHeadline.includes(normalize(name)))
    .sort((a, b) => normalize(b).length - normalize(a).length)[0];

  return matchedStation ?? "Station Not Specified";
};

export const getLineAlertType = (lineAlert: LineAlert): LineAlertType => {
  const impact = lineAlert.Impact;
  const headline = lineAlert.Headline;

  let alertType: LineAlertType;

  if (impact.includes("Major Delay")) {
    alertType = lineAlertTypesList.find((curr) => curr.status === "Major Delay")!;
  } else if (impact.includes("Minor Delay") || headline.includes("delay") || headline.includes("Delay")) {
    alertType = lineAlertTypesList.find((curr) => curr.status === "Minor Delay")!;
  } else if (impact.includes("Work") || impact.includes("Elevator")) {
    alertType = lineAlertTypesList.find((curr) => curr.status === "Planned Work")!;
  } else if (impact.includes("Special")) {
    alertType = lineAlertTypesList.find((curr) => curr.status === "Special Note")!;
  } else {
    alertType = lineAlertTypesList.find((curr) => curr.status === "Other")!;
  }

  return alertType;
};

export const getOrderedLineAlerts = (lineAlerts: LineAlert[]) => {
  return [...lineAlerts].sort(
    (a, b) => getLineAlertType(b).severity - getLineAlertType(a).severity || Date.parse(b.EventStart) - Date.parse(a.EventStart),
  );
};

export function formatDisplayDate(isoDate: string): string {
  // Expects "YYYY-MM-DD" (e.g., "2024-08-29")
  const [year, month, day] = isoDate.split("-");
  const monthLabel = MONTHS[Number(month) - 1];
  if (!year || !monthLabel || !day) return isoDate;

  return `${monthLabel} ${Number(day)}, ${year}`;
}
