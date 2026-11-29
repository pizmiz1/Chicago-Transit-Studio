import { Search } from "lucide-react";
import styles from "./Header.module.scss";
import { useData } from "../../../store/DataContext";
import { Popover } from "../../../components/Popover";
import { useMemo, useState, type Dispatch, type SetStateAction } from "react";
import { averageRidesByStation } from "../../../helpers/dataHelper";
import type { Station } from "../../../types/station";
import { LineChip } from "../../../components/LineChip";
import { stationLineFieldsList } from "../../../types/lines";

interface HeaderProps {
  searchPopoverVisible: boolean;
  setSearchPopoverVisible: Dispatch<SetStateAction<boolean>>;
  setSelectedStation: Dispatch<SetStateAction<Station | undefined>>;
}

export const Header = ({ searchPopoverVisible, setSearchPopoverVisible, setSelectedStation }: HeaderProps) => {
  const { ridership, stations, ridershipLoadStatus } = useData();

  const [search, setSearch] = useState("");

  const ridesByStationId = useMemo(() => {
    return averageRidesByStation(ridership);
  }, [ridership]);

  const query = search.trim().toLowerCase();

  let filteredStations: Station[] = [];

  if (query.length > 0) {
    filteredStations = stations
      .filter((station) => station.station_name.toLowerCase().includes(query))
      .sort((stationA, stationB) => {
        const ridesA = ridesByStationId.get(stationA.map_id) ?? 0;
        const ridesB = ridesByStationId.get(stationB.map_id) ?? 0;

        return ridesB - ridesA;
      });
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
        </div>
      </Popover>
    </div>
  );
};
