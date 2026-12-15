import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { Ridership } from "../types/ridership";
import type { Station } from "../types/station";
import type { LineAlert } from "../types/lineAlert";
import { serviceIdsList } from "../types/lines";

type LoadStatus = "initial" | "background" | "complete" | "error";

interface Data {
  ridership: Ridership[];
  ridershipLoadStatus: LoadStatus;
  ridershipProgress: number;
  ridershipError: string | undefined;
  ridershipFetch: () => Promise<void>;
  stations: Station[];
  stationsLoading: boolean;
  stationsError: string | undefined;
  stationsFetch: () => Promise<void>;
  lineAlerts: LineAlert[];
  lineAlertsLoading: boolean;
  lineAlertsError: string | undefined;
  lineAlertsFetch: () => Promise<void>;
}

interface LineAlertResponse {
  CTAAlerts?: {
    ErrorCode: string;
    Alert?: LineAlert | LineAlert[];
  };
}

interface DataProviderProps {
  children: ReactNode;
}

const DataContext = createContext<Data | null>(null);

const ridershipEndpoint = "https://data.cityofchicago.org/resource/5neh-572f.json";
const stationsEndpoint = "https://data.cityofchicago.org/resource/8pix-ypme.json";
const lineAlertsEndpoint = "/api/cta/alerts?activeonly=true";
const ridershipPageSize = 5000;
const ridershipMaxRows = 50000;
const lineAlertsPollInterval = 60000;
const fetchAttemps = 3;

const fetchWithRetry = async (input: RequestInfo | URL, init: RequestInit): Promise<Response> => {
  let lastError: unknown;

  for (let attempt = 0; attempt < fetchAttemps; attempt++) {
    try {
      const response = await fetch(input, init);

      if (response.ok) {
        return response;
      }

      if (init.signal?.aborted) {
        return response;
      }

      lastError = new Error(`Request failed with status ${response.status}`);
    } catch (error) {
      if (init.signal?.aborted) {
        throw error;
      }

      lastError = error;
    }

    if (attempt < fetchAttemps - 1) {
      const baseDelay = 500 * 2 ** attempt;
      const jitter = Math.floor(Math.random() * 250);
      await new Promise((resolve) => setTimeout(resolve, baseDelay + jitter));
    }
  }

  throw lastError instanceof Error ? lastError : new Error("Request failed after multiple attempts.");
};

const fetchRidershipPage = async (offset: number, signal: AbortSignal): Promise<Ridership[]> => {
  const params = new URLSearchParams({
    $limit: String(ridershipPageSize),
    $offset: String(offset),
    $order: "date DESC, station_id ASC",
  });

  const response = await fetchWithRetry(`${ridershipEndpoint}?${params}`, { signal: signal, cache: "no-cache" });
  if (!response.ok) {
    throw new Error("CTA Ridership request failed");
  }

  const data = (await response.json()) as Ridership[];

  return data;
};

export const DataProvider = ({ children }: DataProviderProps) => {
  const [ridership, setRidership] = useState<Ridership[]>([]);
  const [ridershipLoadStatus, setRidershipLoadStatus] = useState<LoadStatus>("initial");
  const [ridershipProgress, setRidershipProgress] = useState<number>(0);
  const [ridershipError, setRidershipError] = useState<string>();

  const [stations, setStations] = useState<Station[]>([]);
  const [stationsLoading, setStationsLoading] = useState(true);
  const [stationsError, setStationsError] = useState<string>();

  const [lineAlerts, setLineAlerts] = useState<LineAlert[]>([]);
  const [lineAlertsLoading, setLineAlertsLoading] = useState(true);
  const [lineAlertsError, setLineAlertsError] = useState<string>();

  const ridershipControllerRef = useRef<AbortController | undefined>(undefined);
  const stationsControllerRef = useRef<AbortController | undefined>(undefined);
  const lineAlertsControllerRef = useRef<AbortController | undefined>(undefined);
  const lineAlertsInterval = useRef<number | undefined>(undefined);

  const ridershipFetch = async () => {
    ridershipControllerRef.current?.abort();

    const controller = new AbortController();
    ridershipControllerRef.current = controller;

    try {
      setRidership([]);
      setRidershipLoadStatus("initial");
      setRidershipProgress(0);
      setRidershipError(undefined);

      const firstPage = await fetchRidershipPage(0, controller.signal);
      if (controller.signal.aborted) {
        return;
      }

      let loadedRows = firstPage.length;

      setRidership(firstPage);
      setRidershipProgress((loadedRows / ridershipMaxRows) * 100);
      if (loadedRows < ridershipPageSize) {
        setRidershipLoadStatus("complete");
        return;
      }

      setRidershipLoadStatus("background");

      for (let offset = ridershipPageSize; offset < ridershipMaxRows; offset = offset + ridershipPageSize) {
        const page = await fetchRidershipPage(offset, controller.signal);
        if (controller.signal.aborted) {
          return;
        }

        loadedRows = loadedRows + page.length;

        setRidership((previous) => [...previous, ...page]);
        setRidershipProgress((loadedRows / ridershipMaxRows) * 100);
        if (page.length < ridershipPageSize) {
          break;
        }
      }

      setRidershipLoadStatus("complete");
    } catch (err) {
      if (controller.signal.aborted) {
        return;
      }

      setRidershipError(err instanceof Error ? err.message : "Could not load CTA ridership data.");
      setRidershipLoadStatus("error");
    }
  };

  const stationsFetch = async () => {
    stationsControllerRef.current?.abort();

    const controller = new AbortController();
    stationsControllerRef.current = controller;

    try {
      setStations([]);
      setStationsLoading(true);
      setStationsError(undefined);

      const params = new URLSearchParams({
        $select: "map_id,station_name,red,blue,g,brn,p,y,pnk,o",
      });

      const response = await fetchWithRetry(`${stationsEndpoint}?${params}`, {
        signal: controller.signal,
        cache: "no-cache",
      });
      if (!response.ok) {
        throw new Error("CTA Stations request failed");
      }

      const data = (await response.json()) as Station[];
      if (controller.signal.aborted) {
        return;
      }

      const stationsByMapId = new Map<string, Station>();

      for (const station of data) {
        const existing = stationsByMapId.get(station.map_id);

        if (!existing) {
          stationsByMapId.set(station.map_id, { ...station });
          continue;
        }

        existing.red = existing.red || station.red;
        existing.blue = existing.blue || station.blue;
        existing.g = existing.g || station.g;
        existing.brn = existing.brn || station.brn;
        existing.p = existing.p || station.p;
        existing.y = existing.y || station.y;
        existing.pnk = existing.pnk || station.pnk;
        existing.o = existing.o || station.o;
      }

      const combinedStations = [...stationsByMapId.values()];

      setStations(combinedStations);
    } catch (err) {
      setStationsError(err instanceof Error ? err.message : "Could not load CTA station data.");
    } finally {
      if (controller.signal.aborted) {
        return;
      }

      setStationsLoading(false);
    }
  };

  const lineAlertsFetch = async () => {
    lineAlertsControllerRef.current?.abort();

    const controller = new AbortController();
    lineAlertsControllerRef.current = controller;

    try {
      setLineAlerts([]);
      setLineAlertsLoading(true);
      setLineAlertsError(undefined);
      if (lineAlertsInterval) {
        clearTimeout(lineAlertsInterval.current);
      }
      lineAlertsInterval.current = undefined;

      const response = await fetchWithRetry(lineAlertsEndpoint, { signal: controller.signal, cache: "no-cache" });
      if (!response.ok) {
        throw new Error("CTA Line Alerts request failed");
      }

      const data = (await response.json()) as LineAlertResponse;
      const result = data.CTAAlerts;
      if (!result) {
        throw new Error("Unexpected CTA alerts response");
      }

      if (controller.signal.aborted) {
        return;
      }

      if (result.ErrorCode === "50") {
        setLineAlerts([]);
      } else if (result.ErrorCode !== "0") {
        throw new Error(`CTA alerts request failed: ${result.ErrorCode}`);
      } else {
        const alerts = result.Alert ? (Array.isArray(result.Alert) ? result.Alert : [result.Alert]) : [];

        const lineData: LineAlert[] = alerts.flatMap((alert) => {
          const services = alert.ImpactedService?.Service;
          const allServices = services ? (Array.isArray(services) ? services : [services]) : [];

          const trainServices = allServices
            .filter((service) => service.ServiceType === "R" && serviceIdsList.includes(service.ServiceId))
            .map(({ ServiceType, ServiceId }) => ({
              ServiceType: ServiceType,
              ServiceId: ServiceId,
            }));

          return trainServices.length
            ? [
                {
                  AlertId: alert.AlertId,
                  Headline: alert.Headline,
                  ShortDescription: alert.ShortDescription,
                  Impact: alert.Impact,
                  EventStart: alert.EventStart,
                  EventEnd: alert.EventEnd,
                  ImpactedService: { Service: trainServices },
                },
              ]
            : [];
        });

        lineData.sort((a, b) => Date.parse(b.EventStart) - Date.parse(a.EventStart));

        setLineAlerts(lineData);
      }
    } catch (err) {
      setLineAlertsError(err instanceof Error ? err.message : "Could not load CTA line alert data.");
    } finally {
      if (controller.signal.aborted) {
        return;
      }

      setLineAlertsLoading(false);
      lineAlertsInterval.current = setTimeout(() => lineAlertsFetch(), lineAlertsPollInterval);
    }
  };

  // Ridership
  useEffect(() => {
    ridershipFetch();

    return () => {
      ridershipControllerRef.current?.abort();
    };
  }, []);

  // Stations
  useEffect(() => {
    stationsFetch();

    return () => {
      stationsControllerRef.current?.abort();
    };
  }, []);

  // Line Alerts
  useEffect(() => {
    lineAlertsFetch();

    return () => {
      lineAlertsControllerRef.current?.abort();
      clearTimeout(lineAlertsInterval.current);
    };
  }, []);

  const value: Data = {
    ridership: ridership,
    ridershipLoadStatus: ridershipLoadStatus,
    ridershipProgress: ridershipProgress,
    ridershipError: ridershipError,
    ridershipFetch: ridershipFetch,
    stations: stations,
    stationsLoading: stationsLoading,
    stationsError: stationsError,
    stationsFetch: stationsFetch,
    lineAlerts: lineAlerts,
    lineAlertsLoading: lineAlertsLoading,
    lineAlertsError: lineAlertsError,
    lineAlertsFetch: lineAlertsFetch,
  };

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
};

export const useData = () => {
  const context = useContext(DataContext);

  if (!context) {
    throw new Error("useData must be used within DataProvider");
  }

  return context;
};
