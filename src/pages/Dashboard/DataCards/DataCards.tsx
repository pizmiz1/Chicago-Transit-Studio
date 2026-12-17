import styles from "./DataCards.module.scss";
import { Card } from "../../../components/Card";
import { useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { useData } from "../../../store/DataContext";
import { stationNames, type Station } from "../../../types/station";
import { serviceIdsToLinesMap, type Line } from "../../../types/lines";
import { Popover } from "../../../components/Popover";
import { LineAlertDisplay } from "./LineAlertDisplay";
import { findAlertForStation, getOrderedLineAlerts, matchLineAlertToStationName } from "../../../helpers/dataHelper";
import type { LineAlert } from "../../../types/lineAlert";
import type { RidershipSummary } from "../../../types/ridership";
import { motion } from "motion/react";

interface DataCardsProps {
  ridershipSummary: RidershipSummary;
  selectedDate: string | undefined;
  selectedStation: Station | undefined;
  setSelectedStation: Dispatch<SetStateAction<Station | undefined>>;
  selectedLines: Line[] | undefined;
  setSelectedLines: Dispatch<SetStateAction<Line[] | undefined>>;
  setFilterStation: Dispatch<SetStateAction<Station | undefined>>;
  searchPopoverVisible: boolean;
  statusPopoverVisible: boolean;
}

export const DataCards = ({
  ridershipSummary,
  selectedDate,
  selectedStation,
  setSelectedStation,
  selectedLines,
  setSelectedLines,
  setFilterStation,
  searchPopoverVisible,
  statusPopoverVisible,
}: DataCardsProps) => {
  const { ridership, lineAlerts, stations } = useData();

  const [alertsSelected, setAlertsSelected] = useState(false);
  const [selectedAlertIndex, setSelectedAlertIndex] = useState<number | undefined>();

  const userSelectedAlert = useRef(false);

  const orderedLineAlerts = useMemo(() => {
    return getOrderedLineAlerts(lineAlerts);
  }, [lineAlerts]);

  const peakStation = selectedDate === undefined ? ridershipSummary.peakStation : ridershipSummary.peakStationByDate.get(selectedDate);
  const rides = selectedDate === undefined ? ridershipSummary.totalRides : (ridershipSummary.ridesByDate.get(selectedDate) ?? 0);
  const peakStationSelected = selectedStation !== undefined && peakStation !== undefined && selectedStation === peakStation;
  const ridershipLoading = ridership.length === 0;
  const lineAlertsLoading = lineAlerts.length === 0;
  const peakStationLoading = stations.length === 0 || ridership.length === 0;

  const alertsSelect = () => {
    setAlertsSelected((prev) => !prev);
  };

  const peakStationSelect = () => {
    if (peakStationSelected) {
      setSelectedStation(undefined);
    } else {
      setAlertsSelected(false);
      setSelectedStation(peakStation);
    }

    setFilterStation(undefined);
  };

  const lineAlertSelect = (stationName: string, index: number, alert: LineAlert) => {
    const isSelected = selectedAlertIndex === index;

    if (isSelected) {
      setSelectedAlertIndex(undefined);
      setSelectedStation(undefined);
    } else {
      if (stationNames.some((name) => name === stationName)) {
        setSelectedStation(stations.find((curr) => curr.station_name === stationName));
      } else {
        setSelectedLines(alert.ImpactedService?.Service?.map((curr) => serviceIdsToLinesMap[curr.ServiceId]));
        setSelectedStation(undefined);
      }

      setSelectedAlertIndex(index);
      userSelectedAlert.current = true;
    }

    setFilterStation(undefined);
  };

  useEffect(() => {
    if (userSelectedAlert.current) {
      userSelectedAlert.current = false;
    } else if (selectedStation) {
      const alertStationMatch = findAlertForStation(lineAlerts, stations, selectedStation);

      if (alertStationMatch) {
        setSelectedAlertIndex(alertStationMatch.index);
        return;
      }

      setSelectedAlertIndex(undefined);
    } else if (selectedLines) {
      for (let i = 0; i < orderedLineAlerts.length; i++) {
        const alert = orderedLineAlerts[i];
        const stationText = matchLineAlertToStationName(alert);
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
    } else if (selectedAlertIndex !== undefined && selectedStation === undefined && selectedLines === undefined) {
      setSelectedAlertIndex(undefined);
    }
  }, [selectedStation, selectedLines]);

  return (
    <section className={styles.container}>
      <Card className={styles.card} loading={ridershipLoading}>
        {!ridershipLoading && (
          <motion.div className={styles.cardContainer} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.18 }}>
            <div className={styles.headerText}>Total Filtered Ridership:</div>
            <div className={styles.dataText}>{rides?.toLocaleString("en-US")}</div>
          </motion.div>
        )}
      </Card>

      <Card
        className={styles.card}
        loading={lineAlertsLoading}
        selected={alertsSelected}
        onClick={alertsSelect}
        onPointerDown={(event) => {
          if (!searchPopoverVisible && !statusPopoverVisible) {
            event.stopPropagation();
          }
        }}
      >
        {!lineAlertsLoading && (
          <motion.span className={styles.cardContainer} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.18 }}>
            <span className={styles.headerText}>Active Service Alerts:</span>
            <span className={styles.dataText}>{orderedLineAlerts.length} Alerts</span>
          </motion.span>
        )}
      </Card>

      <Card
        className={styles.card}
        loading={peakStationLoading}
        selected={peakStationSelected}
        onClick={peakStationSelect}
        onPointerDown={(event) => {
          if (!searchPopoverVisible && !statusPopoverVisible) {
            event.stopPropagation();
          }
        }}
      >
        {!peakStationLoading && (
          <motion.span className={styles.cardContainer} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.18 }}>
            <span className={styles.headerText}>Peak Station:</span>
            <span className={styles.dataText}>{peakStation?.station_name ?? "Loading..."}</span>
          </motion.span>
        )}
      </Card>

      <Popover
        isVisible={alertsSelected}
        onDismiss={() => {
          setAlertsSelected(false);
        }}
        middleArrow={true}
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
    </section>
  );
};
