import { lineAlertTypesList, type LineAlert, type LineAlertType } from "../types/lineAlert";
import { serviceIdsToLinesMap, stationLineFieldsList } from "../types/lines";
import type { Ridership, RidershipRow } from "../types/ridership";
import { stationNames, type Station } from "../types/station";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;

export const sumRidesByStation = (ridership: RidershipRow[]): Map<string, number> => {
  const ridesByStationId = new Map<string, number>();

  for (const ride of ridership) {
    const currRides = Number(ride.rides);
    const currStationRideTotal = ridesByStationId.get(ride.stationId) ?? 0;

    ridesByStationId.set(ride.stationId, currStationRideTotal + currRides);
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

export const averageWeekdayRidesForStation = (ridership: Ridership[], stationId: string): number => {
  let totalRides = 0;
  let weekdayCount = 0;

  for (const ride of ridership) {
    if (ride.station_id !== stationId || ride.daytype !== "W") {
      continue;
    }

    totalRides += Number(ride.rides);
    weekdayCount += 1;
  }

  return Math.round(totalRides / weekdayCount);
};

export const getRidershipTrendByStation = (ridership: Ridership[], stationId: string): number => {
  const stationRecords: Array<{ dateTimestamp: number; rides: number }> = [];

  for (const ride of ridership) {
    if (ride.station_id !== stationId) {
      continue;
    }

    const date = ride.date.slice(0, 10);
    const dateTimestamp = Date.parse(`${date}T00:00:00Z`);
    const rides = Number(ride.rides);

    if (!Number.isFinite(dateTimestamp) || !Number.isFinite(rides)) {
      continue;
    }

    stationRecords.push({ dateTimestamp: dateTimestamp, rides: rides });
  }

  let latestDateTimestamp = 0;

  for (const record of stationRecords) {
    if (record.dateTimestamp > latestDateTimestamp) {
      latestDateTimestamp = record.dateTimestamp;
    }
  }

  const recentWindowStart = latestDateTimestamp - 29 * 24 * 60 * 60 * 1000;
  let recentTotal = 0;
  let recentCount = 0;
  let historicalTotal = 0;
  let historicalCount = 0;

  for (const record of stationRecords) {
    if (record.dateTimestamp >= recentWindowStart) {
      recentTotal += record.rides;
      recentCount += 1;
    } else {
      historicalTotal += record.rides;
      historicalCount += 1;
    }
  }

  const recentAverage = recentTotal / recentCount;
  const historicalAverage = historicalTotal / historicalCount;

  if (historicalAverage === 0) {
    return 0;
  }

  return Math.round((recentAverage / historicalAverage - 1) * 1000) / 10;
};

export const averageRidesByWeekdayForStation = (ridership: Ridership[], stationId: string): Array<{ day: string; rides: number }> => {
  const weekdayLabels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const totals = [0, 0, 0, 0, 0, 0, 0];
  const counts = [0, 0, 0, 0, 0, 0, 0];

  for (const ride of ridership) {
    if (ride.station_id !== stationId) {
      continue;
    }

    const date = new Date(`${ride.date.slice(0, 10)}T00:00:00Z`);
    const rides = Number(ride.rides);

    if (!Number.isFinite(date.getTime()) || !Number.isFinite(rides)) {
      continue;
    }

    const weekdayIndex = (date.getUTCDay() + 6) % 7;
    totals[weekdayIndex] += rides;
    counts[weekdayIndex] += 1;
  }

  return weekdayLabels.map((day, index) => ({
    day: day,
    rides: counts[index] === 0 ? 0 : Math.round(totals[index] / counts[index]),
  }));
};

export const matchLineAlertToStationName = (lineAlert: LineAlert): string => {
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

export const findAlertForStation = (
  lineAlerts: LineAlert[],
  stations: Station[],
  station: Station,
): { alert: LineAlert; index: number } | undefined => {
  for (let i = 0; i < lineAlerts.length; i++) {
    const alert = lineAlerts[i];
    const stationText = matchLineAlertToStationName(alert);
    const alertServices = alert.ImpactedService?.Service ?? [];
    const alertLines = alertServices.map((curr) => serviceIdsToLinesMap[curr.ServiceId]);

    const alertStation = stations.find((station) => {
      return (
        station.station_name === stationText &&
        alertLines.length > 0 &&
        alertLines.every((line) => stationLineFieldsList.some(([stationField, stationLine]) => station[stationField] && stationLine === line))
      );
    });

    if (alertStation?.map_id === station.map_id) {
      return { alert: alert, index: i };
    }
  }
};

export const findStationForAlert = (lineAlert: LineAlert, stations: Station[]): Station | undefined => {
  const stationName = matchLineAlertToStationName(lineAlert);
  const services = lineAlert.ImpactedService?.Service ?? [];

  if (stationName === "Station Not Specified" || services.length === 0) {
    return undefined;
  }

  return stations.find((station) => {
    return (
      station.station_name === stationName &&
      services.every((service) => {
        const line = serviceIdsToLinesMap[service.ServiceId];

        return stationLineFieldsList.some((entry) => station[entry[0]] && entry[1] === line);
      })
    );
  });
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

export const formatDisplayDate = (isoDate: string): string => {
  // Expects "YYYY-MM-DD" (e.g., "2024-08-29")
  const [year, month, day] = isoDate.split("-");
  const monthLabel = MONTHS[Number(month) - 1];
  if (!year || !monthLabel || !day) return isoDate;

  return `${monthLabel} ${Number(day)}, ${year}`;
};

export const formatTimeDisplay = (timestamp: number) => {
  const relativeTimeFormatter = new Intl.RelativeTimeFormat("en", {
    numeric: "always",
  });
  const seconds = (timestamp - Date.now()) / 1000;
  const absoluteSeconds = Math.abs(seconds);
  let displayTime: string;

  if (absoluteSeconds < 60) {
    displayTime = relativeTimeFormatter.format(Math.round(seconds), "second");
  } else if (absoluteSeconds < 60 * 60) {
    displayTime = relativeTimeFormatter.format(Math.round(seconds / 60), "minute");
  } else if (absoluteSeconds < 24 * 60 * 60) {
    displayTime = relativeTimeFormatter.format(Math.round(seconds / 3600), "hour");
  } else if (absoluteSeconds < 7 * 24 * 60 * 60) {
    displayTime = relativeTimeFormatter.format(Math.round(seconds / 86400), "day");
  } else if (absoluteSeconds < 30 * 24 * 60 * 60) {
    displayTime = relativeTimeFormatter.format(Math.round(seconds / 604800), "week");
  } else if (absoluteSeconds < 365 * 24 * 60 * 60) {
    displayTime = relativeTimeFormatter.format(Math.round(seconds / (30 * 86400)), "month");
  } else {
    displayTime = relativeTimeFormatter.format(Math.round(seconds / (365 * 86400)), "year");
  }

  return displayTime;
};
