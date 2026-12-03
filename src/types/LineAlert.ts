import { Bell, ClockAlert, Construction, Info, Split, type LucideIcon } from "lucide-react";
import type { Line, ServiceIds } from "./lines";

export interface LineAlert {
  AlertId: string;
  Headline: string;
  ShortDescription: string;
  Impact: string;
  EventStart: string;
  EventEnd: string | null;
  ImpactedService?: {
    Service?: ImpactedLine[];
  };
}

export interface ImpactedLine {
  ServiceType: string;
  ServiceId: ServiceIds;
}

export interface LineAlertType {
  status: "Planned Work" | "Major Delay" | "Minor Delay" | "Special Note" | "Other";
  icon: LucideIcon;
  color: string;
  severity: number;
}

export const lineAlertTypesListss: LineAlertType[] = [
  {
    status: "Other",
    icon: Bell,
    color: "#50ca6d",
    severity: 1,
  },
  {
    status: "Special Note",
    icon: Info,
    color: "#50ca6d",
    severity: 2,
  },
  {
    status: "Planned Work",
    icon: Construction,
    color: "#3B82F6",
    severity: 3,
  },
  {
    status: "Minor Delay",
    icon: ClockAlert,
    color: "#F59E0B",
    severity: 4,
  },
  {
    status: "Major Delay",
    icon: Split,
    color: "#EF4444",
    severity: 5,
  },
];

export interface SearchLineAlert {
  alert: LineAlert;
  lineColors: Line[];
  alertType: LineAlertType;
  stationText: string;
  matchesQuery: boolean;
}
