import { Search } from "lucide-react";
import styles from "./Header.module.scss";
import { useData } from "../../../store/DataContext";
import { useMemo, useState, type Dispatch, type SetStateAction } from "react";
import { averageRidesByStation, getLineAlertType, getOrderedLineAlerts, matchLineAlertToStationName } from "../../../helpers/dataHelper";
import type { Station } from "../../../types/station";
import { lineNamesMap, serviceIdsToLinesMap, stationLineFieldsList, type Line } from "../../../types/lines";
import type { LineAlert, SearchLineAlert } from "../../../types/lineAlert";
import { SearchPopover } from "./SearchPopover";
import { StatusPopover } from "./StatusPopover";
import { motion } from "motion/react";

type loadingStates = "Loading" | "Error" | "Complete";

interface HeaderProps {
  searchPopoverVisible: boolean;
  setSearchPopoverVisible: Dispatch<SetStateAction<boolean>>;
  statusPopoverVisible: boolean;
  setStatusPopoverVisible: Dispatch<SetStateAction<boolean>>;
  setSelectedStation: Dispatch<SetStateAction<Station | undefined>>;
  setSelectedLines: Dispatch<SetStateAction<Line[] | undefined>>;
  setFilterStation: Dispatch<SetStateAction<Station | undefined>>;
}

export const Header = ({
  searchPopoverVisible,
  setSearchPopoverVisible,
  statusPopoverVisible,
  setStatusPopoverVisible,
  setSelectedStation,
  setSelectedLines,
  setFilterStation,
}: HeaderProps) => {
  const { ridership, stations, ridershipLoadStatus, ridershipError, lineAlertsLoading, lineAlertsError, stationsLoading, stationsError, lineAlerts } =
    useData();

  const [search, setSearch] = useState("");

  const ridesByStationId = useMemo(() => {
    return averageRidesByStation(ridership);
  }, [ridership]);

  const orderedLineAlerts = useMemo(() => {
    return getOrderedLineAlerts(lineAlerts);
  }, [lineAlerts]);

  const searchLoading = stations.length === 0 && lineAlerts.length === 0;

  let loadingState: loadingStates = "Loading";

  if (ridershipLoadStatus === "initial" || ridershipLoadStatus === "background" || stationsLoading || lineAlertsLoading) {
    loadingState = "Loading";
  } else if (ridershipError || stationsError || lineAlertsError) {
    loadingState = "Error";
  } else {
    loadingState = "Complete";
  }

  const query = search.trim().toLowerCase();

  let filteredStations: Station[] = [];
  let filteredLineAlerts: SearchLineAlert[] = [];

  if (query.length > 0) {
    filteredStations = stations
      .filter((station) => {
        const matchesName = station.station_name.toLowerCase().includes(query);

        const matchesLine = stationLineFieldsList.some(([field, line]) => {
          return station[field] && lineNamesMap[line].includes(query);
        });

        return matchesName || matchesLine;
      })
      .sort((stationA, stationB) => {
        const ridesA = ridesByStationId.get(stationA.map_id) ?? 0;
        const ridesB = ridesByStationId.get(stationB.map_id) ?? 0;

        return ridesB - ridesA;
      });

    filteredLineAlerts = orderedLineAlerts
      .map((alert) => {
        const affectedServiceIds = alert.ImpactedService?.Service?.map((service) => service.ServiceId) ?? [];
        const lineColors = affectedServiceIds.map((serviceId) => serviceIdsToLinesMap[serviceId]);
        const lineNames = lineColors.map((line) => lineNamesMap[line]);
        const alertType = getLineAlertType(alert);
        const stationText = matchLineAlertToStationName(alert);

        const matchesQuery =
          query.length === 0 ||
          lineNames.some((lineName) => lineName.includes(query)) ||
          stationText.toLowerCase().includes(query) ||
          alertType.status.toLowerCase().includes(query) ||
          alert.Headline.toLowerCase().includes(query);

        return { alert, lineColors, alertType, stationText, matchesQuery };
      })
      .filter((curr) => curr.matchesQuery === true);
  }

  const selectStation = (station: Station | undefined, alert: LineAlert | undefined) => {
    if (station) {
      setSelectedStation((prev) => (prev === station ? undefined : station));
    } else if (alert) {
      setSelectedLines(alert.ImpactedService?.Service?.map((curr) => serviceIdsToLinesMap[curr.ServiceId]));
    }
    setFilterStation(undefined);
    setSearchPopoverVisible(false);
  };

  return (
    <header className={styles.container}>
      <div className={styles.logoContainer}>
        <a href="#">
          <img className={styles.logoImg} src="/favicon.svg" alt="Chicago Transit Studio" />
        </a>
        <h1 className={styles.logoText}>Chicago Transit Studio</h1>
      </div>

      <search className={styles.searchContainer}>
        <label className={`${styles.searchBar} ${searchLoading ? "skeleton" : ""}`}>
          {!searchLoading && (
            <>
              <motion.span initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.18 }}>
                <Search className={styles.searchIcon} size={20} />
              </motion.span>
              <motion.input
                className={styles.searchInput}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.18 }}
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  if (event.target.value.trim().length > 0) {
                    setSearchPopoverVisible(true);
                  } else {
                    setSearchPopoverVisible(false);
                  }
                }}
                onFocus={() => {
                  if (!searchPopoverVisible && search.trim().length > 0) {
                    setSearchPopoverVisible(true);
                  }
                }}
                disabled={searchLoading}
                type="search"
                placeholder="Search stations, lines, or alerts..."
              />
            </>
          )}
        </label>
      </search>

      <div className={styles.statusContainer}>
        <button
          type="button"
          onPointerDown={(event) => {
            if (statusPopoverVisible) {
              event.stopPropagation();
            }
          }}
          onClick={() => {
            setStatusPopoverVisible((prev) => !prev);
          }}
          className={`${styles.statusBox} ${statusPopoverVisible ? styles.selected : ""}`}
        >
          <span
            className={`${styles.statusDot} ${loadingState === "Complete" ? styles.liveDot : loadingState === "Error" ? styles.errorDot : styles.loadingDot}`}
          />
          <p className={styles.statusText}>
            {loadingState === "Complete" ? `Live • ${ridership.length.toLocaleString()} Rows` : loadingState === "Error" ? "Error" : "Syncing..."}
          </p>
        </button>

        <StatusPopover
          isVisible={statusPopoverVisible}
          onDismiss={() => {
            setStatusPopoverVisible(false);
          }}
        />
      </div>

      <SearchPopover
        visible={searchPopoverVisible}
        onDismiss={() => {
          setSearchPopoverVisible(false);
        }}
        onItemSelect={selectStation}
        filteredStations={filteredStations}
        filteredLineAlerts={filteredLineAlerts}
        ridesByStationId={ridesByStationId}
      />
    </header>
  );
};
