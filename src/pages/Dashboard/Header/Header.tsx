import { Search } from "lucide-react";
import styles from "./Header.module.scss";
import { useData } from "../../../store/DataContext";
import { Popover } from "../../../components/Popover";
import { useMemo, useState, type Dispatch, type SetStateAction } from "react";
import { averageRidesByStation, getLineAlertType, getOrderedLineAlerts, matchLineAlertToStation } from "../../../helpers/dataHelper";
import type { Station } from "../../../types/station";
import { LineChip } from "../../../components/LineChip";
import { lineNamesMap, serviceIdsToLinesMap, stationLineFieldsList } from "../../../types/lines";
import type { SearchLineAlert } from "../../../types/lineAlert";

interface HeaderProps {
  searchPopoverVisible: boolean;
  setSearchPopoverVisible: Dispatch<SetStateAction<boolean>>;
  setSelectedStation: Dispatch<SetStateAction<Station | undefined>>;
}

export const Header = ({ searchPopoverVisible, setSearchPopoverVisible, setSelectedStation }: HeaderProps) => {
  const { ridership, stations, ridershipLoadStatus, lineAlerts } = useData();

  const [search, setSearch] = useState("");

  const ridesByStationId = useMemo(() => {
    return averageRidesByStation(ridership);
  }, [ridership]);
  const orderedLineAlerts = useMemo(() => {
    return getOrderedLineAlerts(lineAlerts);
  }, [lineAlerts]);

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
        const stationText = matchLineAlertToStation(alert);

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

  const selectStation = (station: Station) => {
    setSelectedStation((prev) => (prev === station ? undefined : station));
    setSearchPopoverVisible(false);
  };

  return (
    <div className={styles.container}>
      <div className={styles.logoContainer}>
        <img className={styles.logoImg} src="/favicon.svg" alt="Chicago Transit Studio" />
        <h1 className={styles.logoText}>Chicago Transit Studio</h1>
      </div>

      <div className={styles.searchContainer}>
        <label className={styles.searchBar}>
          <Search className={styles.searchIcon} size={20} aria-hidden="true" />
          <input
            className={styles.searchInput}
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
            type="search"
            aria-label="Search stations, lines, or alerts"
            placeholder="Search stations, lines, or alerts..."
          />
        </label>
      </div>

      <div className={styles.statusContainer}>
        <div className={styles.statusBox}>
          <div
            className={`${styles.statusDot} ${ridershipLoadStatus === "complete" ? styles.liveDot : ridershipLoadStatus === "error" ? styles.errorDot : styles.loadingDot}`}
          />
          <p className={styles.statusText}>
            {ridershipLoadStatus === "complete"
              ? `Live • ${ridership.length.toLocaleString()} Rows`
              : ridershipLoadStatus === "error"
                ? "Error"
                : "Syncing..."}
          </p>
        </div>
      </div>

      <Popover
        isVisible={searchPopoverVisible}
        onDismiss={() => {
          setSearchPopoverVisible(false);
        }}
        style={{ top: "90%", left: "35.25%" }}
      >
        <div className={styles.searchPopoverSection}>
          <p className={styles.searchPopoverSectionHeaderText}>Stations</p>
          <div className={styles.stationResultsList}>
            {filteredStations.slice(0, 5).map((station) => {
              return (
                <button
                  type="button"
                  key={station.map_id}
                  className={styles.stationContainer}
                  onClick={() => {
                    selectStation(station);
                  }}
                >
                  <div className={styles.stationInfoContainer}>
                    <p className={styles.stationNameText}>{station.station_name}</p>
                    <div className={styles.stationLineContainer}>
                      {stationLineFieldsList
                        .filter(([field]) => station[field])
                        .map(([, line]) => (
                          <LineChip key={line} line={line} small={true} />
                        ))}
                    </div>
                  </div>
                  <p className={styles.stationRidesText}>{(ridesByStationId.get(station.map_id) ?? 0).toLocaleString("en-US")} avg rides</p>
                </button>
              );
            })}
          </div>
          {filteredStations.length > 5 && (
            <div className={styles.moreBanner}>
              <p>Showing top 5 of {filteredStations.length} — type more to refine</p>
            </div>
          )}
        </div>

        <div className={styles.searchPopoverSection}>
          <p className={styles.searchPopoverSectionHeaderText}>Active Alerts</p>
          <div className={styles.alertsResultsList}>
            {filteredLineAlerts.slice(0, 4).map((curr) => {
              return (
                <button
                  type="button"
                  key={curr.alert.AlertId}
                  className={styles.alertContainer}
                  onClick={() => {
                    const station = stations.find((currStation) => currStation.station_name === curr.stationText);
                    if (station) {
                      selectStation(station);
                    }
                  }}
                >
                  <curr.alertType.icon color={curr.alertType.color} size={30} />

                  <div className={styles.alertInfoContainer}>
                    <div className={styles.alertInfoHeaderContainer}>
                      <p className={styles.alertHeaderStatusText} style={{ color: curr.alertType.color }}>
                        {curr.alertType.status}
                      </p>
                      <p className={styles.alertHeaderStationText}>&nbsp;&nbsp;•&nbsp;&nbsp;{curr.stationText}</p>
                    </div>
                    <p className={styles.alertHeaderInfoText}>{curr.alert.Headline}</p>
                  </div>

                  <div className={styles.alertChipsContainer}>
                    {curr.lineColors.map((line) => (
                      <LineChip key={line} line={line} small={true} />
                    ))}
                  </div>
                </button>
              );
            })}
          </div>

          {filteredLineAlerts.length > 4 && (
            <div className={styles.moreBanner} style={{ borderBottomLeftRadius: "11px", borderBottomRightRadius: "11px" }}>
              <p>Showing top 4 of {filteredLineAlerts.length} alerts</p>
            </div>
          )}
        </div>
      </Popover>
    </div>
  );
};
