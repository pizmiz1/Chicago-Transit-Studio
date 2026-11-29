import styles from "./DataCards.module.scss";
import { Card } from "../../../components/Card";
import { useEffect, useMemo, useState, type Dispatch, type SetStateAction } from "react";
import { useData } from "../../../store/DataContext";
import { stationNames, type Station } from "../../../types/station";
import { serviceIdsToLinesMap, stationLineFieldsList, type Line } from "../../../types/lines";
import { Popover } from "../../../components/Popover";
import { LineAlertDisplay } from "./LineAlertDisplay";
import { getLineAlertType, matchLineAlertToStation, sumRidesByStation } from "../../../helpers/dataHelper";
import type { LineAlert } from "../../../types/lineAlert";

interface DataCardsProps {
  selectedStation: Station | undefined;
  setSelectedStation: Dispatch<SetStateAction<Station | undefined>>;
  selectedLines: Line[] | undefined;
  setSelectedLines: Dispatch<SetStateAction<Line[] | undefined>>;
  searchPopoverVisible: boolean;
}

export const DataCards = ({ selectedStation, setSelectedStation, selectedLines, setSelectedLines, searchPopoverVisible }: DataCardsProps) => {
  const { lineAlerts, ridership, stations } = useData();

  const [alertsSelected, setAlertsSelected] = useState(false);
  const [selectedAlertIndex, setSelectedAlertIndex] = useState<number | undefined>();

  const peakStation = useMemo(() => {
    const ridesByStationId = sumRidesByStation(ridership);

    let topStationId: string | undefined;
    let maxRides = 0;

    for (const [stationId, rides] of ridesByStationId) {
      if (rides > maxRides) {
        topStationId = stationId;
        maxRides = rides;
      }
    }

    return stations.find((curr) => curr.map_id === topStationId);
  }, [ridership, stations]);

  const rides = useMemo(() => {
    let rides = 0;
    let ridershipToCheck = ridership;

    if (selectedStation) {
      ridershipToCheck = ridershipToCheck.filter((curr) => curr.station_id === selectedStation.map_id);
    }

    for (const ride of ridershipToCheck) {
      const currRides = Number(ride.rides);
      rides = rides + currRides;
    }

    return rides;
  }, [ridership, selectedStation]);

  const orderedLineAlerts = useMemo(() => {
    return [...lineAlerts].sort(
      (a, b) => getLineAlertType(b.Impact).severity - getLineAlertType(a.Impact).severity || Date.parse(b.EventStart) - Date.parse(a.EventStart),
    );
  }, [lineAlerts]);

  const peakStationSelected = selectedStation !== undefined && peakStation !== undefined && selectedStation === peakStation;

  const alertsSelect = () => {
    setAlertsSelected((prev) => !prev);
  };

  const peakStationSelect = () => {
    if (peakStationSelected) {
      setSelectedStation(undefined);
    } else {
      setSelectedLines(undefined);
      setAlertsSelected(false);
      setSelectedStation(peakStation);
    }
  };

  const lineAlertSelect = (stationName: string, index: number, alert: LineAlert) => {
    const isSelected = selectedAlertIndex === index;

    if (isSelected) {
      setSelectedAlertIndex(undefined);
      setSelectedLines(undefined);
      setSelectedStation(undefined);
    } else {
      if (stationNames.some((name) => name === stationName)) {
        setSelectedStation(stations.find((curr) => curr.station_name === stationName));
        setSelectedLines(undefined);
      } else {
        setSelectedLines(alert.ImpactedService?.Service?.map((curr) => serviceIdsToLinesMap[curr.ServiceId]));
        setSelectedStation(undefined);
      }

      setSelectedAlertIndex(index);
    }
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setAlertsSelected((prev) => !prev);
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  useEffect(() => {
    if (selectedStation && selectedLines !== undefined) {
      setSelectedLines(undefined);
    }
  }, [selectedStation, selectedLines]);

  useEffect(() => {
    if (selectedStation) {
      for (let i = 0; i < orderedLineAlerts.length; i++) {
        const alert = orderedLineAlerts[i];
        const stationText = matchLineAlertToStation(alert);
        const alertServices = alert.ImpactedService?.Service ?? [];
        const alertLines = alertServices.map((curr) => serviceIdsToLinesMap[curr.ServiceId]);

        const alertStation = stations.find((station) => {
          return (
            station.station_name === stationText &&
            alertLines.length > 0 &&
            alertLines.every((line) => stationLineFieldsList.some(([stationField, stationLine]) => station[stationField] && stationLine === line))
          );
        });

        if (alertStation?.map_id === selectedStation.map_id) {
          setSelectedAlertIndex(i);
          break;
        }
      }
    } else if (selectedAlertIndex !== undefined && selectedLines === undefined) {
      setSelectedAlertIndex(undefined);
    }
  }, [selectedStation]);

  return (
    <div className={styles.container}>
      <Card style={{ flex: 1 }}>
        <div className={styles.cardContainer}>
          <p className={styles.headerText}>Total Filtered Ridership:</p>
          <p className={styles.dataText}>{rides?.toLocaleString("en-US")}</p>
        </div>
      </Card>
      <Card
        style={{ flex: 1 }}
        selected={alertsSelected}
        onClick={alertsSelect}
        onPointerDown={(event) => {
          if (!searchPopoverVisible) {
            event.stopPropagation();
          }
        }}
      >
        <div className={styles.cardContainer}>
          <p className={styles.headerText}>Active Service Alerts:</p>
          <p className={styles.dataText}>{orderedLineAlerts.length} Alerts</p>
        </div>
      </Card>
      <Card
        style={{ flex: 1 }}
        selected={peakStationSelected}
        onClick={peakStationSelect}
        onPointerDown={(event) => {
          if (!searchPopoverVisible) {
            event.stopPropagation();
          }
        }}
      >
        <div className={styles.cardContainer}>
          <p className={styles.headerText}>Peak Station:</p>
          <p className={styles.dataText}>{peakStation?.station_name ?? "Loading..."}</p>
        </div>
      </Card>

      <Popover
        isVisible={alertsSelected}
        onDismiss={() => {
          setAlertsSelected(false);
        }}
        arrow={true}
        style={{ top: "calc(100% + 14px)", left: "33.9%", width: "55rem" }}
      >
        {orderedLineAlerts.slice(0, 4).map((curr, index) => {
          return (
            <LineAlertDisplay
              key={curr.AlertId}
              lineAlert={curr}
              selected={selectedAlertIndex === index}
              onClick={(stationName: string) => {
                lineAlertSelect(stationName, index, curr);
              }}
            />
          );
        })}
        {orderedLineAlerts.length > 4 && (
          <div className={styles.moreBanner}>
            <p>Showing top 4 of {orderedLineAlerts.length} active alerts</p>
          </div>
        )}
      </Popover>
    </div>
  );
};
