import type { Line } from "./lines";
import type { Station } from "./station";

export type DayType = "W" | "A" | "U";

export interface DayTypeDisplayMap {
  day: DayType;
  display: string;
}

export const dayTypes: DayTypeDisplayMap[] = [
  { day: "W", display: "Weekday" },
  { day: "A", display: "Saturday" },
  { day: "U", display: "Sunday/Holiday" },
];

export interface Ridership {
  station_id: string;
  stationname: string;
  date: string;
  daytype: DayType;
  rides: string;
}

export type RidershipRowStatus = "Normal" | "Delay" | "Delayed" | "Work";

export interface RidershipRow {
  id: string;
  stationId: string;
  stationName: string;
  lines: Line[];
  date: string;
  rides: number;
  dayType: DayType;
  status: RidershipRowStatus;
}

export interface RidershipSummary {
  filteredRows: RidershipRow[];
  chartData: Array<{ date: string; rides: number }>;
  totalRides: number;
  ridesByDate: Map<string, number>;
  peakStation: Station | undefined;
  peakStationByDate: Map<string, Station | undefined>;
}
