import { LineChip } from "../../../components/LineChip";
import { Popover } from "../../../components/Popover";
import { useData } from "../../../store/DataContext";
import type { LineAlert, SearchLineAlert } from "../../../types/lineAlert";
import { stationLineFieldsList } from "../../../types/lines";
import type { Station } from "../../../types/station";
import styles from "./SearchPopover.module.scss";

interface SearchPopoverProps {
  visible: boolean;
  onDismiss: () => void;
  onItemSelect: (station: Station | undefined, alert: LineAlert | undefined) => void;
  filteredStations: Station[];
  filteredLineAlerts: SearchLineAlert[];
  ridesByStationId: Map<string, number>;
}

export const SearchPopover = ({ visible, onDismiss, onItemSelect, filteredStations, filteredLineAlerts, ridesByStationId }: SearchPopoverProps) => {
  const { stations } = useData();

  return (
    <Popover isVisible={visible} onDismiss={onDismiss} style={{ top: "100%", left: "35.25%" }}>
      <section className={styles.searchPopoverSection}>
        <h2 className={styles.searchPopoverSectionHeaderText}>Stations</h2>
        <ul className={styles.stationResultsList}>
          {filteredStations.slice(0, 5).map((station) => {
            return (
              <li key={station.map_id} className={styles.listItem}>
                <button
                  type="button"
                  className={styles.stationContainer}
                  onClick={() => {
                    onItemSelect(station, undefined);
                  }}
                >
                  <span className={styles.stationInfoContainer}>
                    <span className={styles.stationNameText}>{station.station_name}</span>
                    <span className={styles.stationLineContainer}>
                      {stationLineFieldsList
                        .filter(([field]) => station[field])
                        .map(([, line]) => (
                          <LineChip key={line} line={line} small={true} />
                        ))}
                    </span>
                  </span>
                  <span className={styles.stationRidesText}>{(ridesByStationId.get(station.map_id) ?? 0).toLocaleString("en-US")} avg rides</span>
                </button>
              </li>
            );
          })}
        </ul>
        {filteredStations.length > 5 && (
          <div className={styles.moreBanner}>
            <p>Showing top 5 of {filteredStations.length} — type more to refine</p>
          </div>
        )}
      </section>

      <section className={styles.searchPopoverSection}>
        <p className={styles.searchPopoverSectionHeaderText}>Active Alerts</p>
        <ul className={styles.alertsResultsList}>
          {filteredLineAlerts.slice(0, 4).map((curr) => {
            return (
              <li key={curr.alert.AlertId} className={styles.listItem}>
                <button
                  type="button"
                  className={styles.alertContainer}
                  onClick={() => {
                    const station = stations.find((currStation) => currStation.station_name === curr.stationText);
                    onItemSelect(station, curr.alert);
                  }}
                >
                  <curr.alertType.icon color={curr.alertType.color} size={30} />

                  <span className={styles.alertInfoContainer}>
                    <span className={styles.alertInfoHeaderContainer}>
                      <span className={styles.alertHeaderStatusText} style={{ color: curr.alertType.color }}>
                        {curr.alertType.status}
                      </span>
                      <span className={styles.alertHeaderStationText}>&nbsp;&nbsp;•&nbsp;&nbsp;{curr.stationText}</span>
                    </span>
                    <span className={styles.alertHeaderInfoText}>{curr.alert.Headline}</span>
                  </span>

                  <span className={styles.alertChipsContainer}>
                    {curr.lineColors.map((line) => (
                      <LineChip key={line} line={line} small={true} />
                    ))}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        {filteredLineAlerts.length > 4 && (
          <div className={styles.moreBanner} style={{ borderBottomLeftRadius: "11px", borderBottomRightRadius: "11px" }}>
            <p>Showing top 4 of {filteredLineAlerts.length} alerts</p>
          </div>
        )}
      </section>
    </Popover>
  );
};
