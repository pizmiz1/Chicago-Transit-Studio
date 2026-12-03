export type DayType = "W" | "A" | "U";

export interface DayTypeDisplayMap {
  day: DayType;
  display: string;
}

export const dayTypess: DayTypeDisplayMap[] = [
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
