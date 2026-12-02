export type DayType = "W" | "A" | "U";

export interface Ridership {
  station_id: string;
  stationname: string;
  date: string;
  daytype: DayType;
  rides: string;
}
