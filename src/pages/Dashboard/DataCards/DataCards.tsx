import styles from "./DataCards.module.scss";
import { Card } from "../../../components/Card";
import { useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { useData } from "../../../store/DataContext";
import { stationNames, type Station } from "../../../types/station";
import { serviceIdsToLinesMap, stationLineFieldsList, type Line } from "../../../types/lines";
import { Popover } from "../../../components/Popover";
import { LineAlertDisplay } from "./LineAlertDisplay";
import { getOrderedLineAlerts, matchLineAlertToStation, sumRidesByStation } from "../../../helpers/dataHelper";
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

  const userSelectedAlert = useRef(false);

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
    return getOrderedLineAlerts(lineAlerts);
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
      userSelectedAlert.current = true;
    }
  };

  useEffect(() => {
    if (userSelectedAlert.current) {
      userSelectedAlert.current = false;
    } else if (selectedStation) {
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
          return;
        }
      }

      setSelectedAlertIndex(undefined);
    } else if (selectedAlertIndex !== undefined && selectedStation === undefined) {
      setSelectedAlertIndex(undefined);
    }
  }, [selectedStation]);

  useEffect(() => {
    if (userSelectedAlert.current) {
      userSelectedAlert.current = false;
    } else if (selectedLines) {
      for (let i = 0; i < orderedLineAlerts.length; i++) {
        const alert = orderedLineAlerts[i];
        const stationText = matchLineAlertToStation(alert);
        if (stationText === "Station Not Specified") {
          const alertServices = alert.ImpactedService?.Service ?? [];
          const alertLines = alertServices.map((curr) => serviceIdsToLinesMap[curr.ServiceId]);
          const uniqueAlertLines = new Set(alertLines);

          const linesMatchExactly =
            alertLines.length > 0 && uniqueAlertLines.size === selectedLines.length && selectedLines.every((line) => uniqueAlertLines.has(line));

          if (linesMatchExactly) {
            setSelectedAlertIndex(i);
            return;
          }
        }
      }

      setSelectedAlertIndex(undefined);
    } else if (selectedAlertIndex !== undefined && selectedLines === undefined) {
      setSelectedAlertIndex(undefined);
    }
  }, [selectedLines]);

  return (
    <div className={styles.container}>
      <Card style={{ flex: 1 }}>
        <span className={styles.cardContainer}>
          <span className={styles.headerText}>Total Filtered Ridership:</span>
          <span className={styles.dataText}>{rides?.toLocaleString("en-US")}</span>
        </span>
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
        <span className={styles.cardContainer}>
          <span className={styles.headerText}>Active Service Alerts:</span>
          <span className={styles.dataText}>{orderedLineAlerts.length} Alerts</span>
        </span>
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
        <span className={styles.cardContainer}>
          <span className={styles.headerText}>Peak Station:</span>
          <span className={styles.dataText}>{peakStation?.station_name ?? "Loading..."}</span>
        </span>
      </Card>

      <Popover
        isVisible={alertsSelected}
        onDismiss={() => {
          setAlertsSelected(false);
        }}
        arrow={true}
        style={{ top: "calc(100% + 14px)", left: "33.9%" }}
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
