import { LineChip } from "../../../components/LineChip";
import { type LineAlert } from "../../../types/lineAlert";
import { serviceIdsToLinesMap } from "../../../types/lines";
import styles from "./LineAlertDisplay.module.scss";
import { getLineAlertType, matchLineAlertToStation } from "../../../helpers/dataHelper";

interface LineAlertDisplayProps {
  lineAlert: LineAlert;
  selected: boolean;
  onClick: (stationName: string) => void;
}

export const LineAlertDisplay = ({ lineAlert, selected, onClick }: LineAlertDisplayProps) => {
  const affectedServiceIds = lineAlert.ImpactedService?.Service?.map((curr) => curr.ServiceId) ?? [];
  const lineColors = affectedServiceIds.map((curr) => serviceIdsToLinesMap[curr]);
  const impact = lineAlert.Impact;

  const alertType = getLineAlertType(impact);

  const stationText = matchLineAlertToStation(lineAlert);

  const relativeTimeFormatter = new Intl.RelativeTimeFormat("en", {
    numeric: "always",
  });

  const timestamp = new Date(lineAlert.EventStart).getTime();

  if (Number.isNaN(timestamp)) {
    return "Unknown start time";
  }

  const seconds = (timestamp - Date.now()) / 1000;
  const absoluteSeconds = Math.abs(seconds);
  let displayTime: string;

  if (absoluteSeconds < 60) {
    displayTime = relativeTimeFormatter.format(Math.round(seconds), "second");
  } else if (absoluteSeconds < 60 * 60) {
    displayTime = relativeTimeFormatter.format(Math.round(seconds / 60), "minute");
  } else if (absoluteSeconds < 24 * 60 * 60) {
    displayTime = relativeTimeFormatter.format(Math.round(seconds / 3600), "hour");
  } else if (absoluteSeconds < 7 * 24 * 60 * 60) {
    displayTime = relativeTimeFormatter.format(Math.round(seconds / 86400), "day");
  } else if (absoluteSeconds < 30 * 24 * 60 * 60) {
    displayTime = relativeTimeFormatter.format(Math.round(seconds / 604800), "week");
  } else if (absoluteSeconds < 365 * 24 * 60 * 60) {
    displayTime = relativeTimeFormatter.format(Math.round(seconds / (30 * 86400)), "month");
  } else {
    displayTime = relativeTimeFormatter.format(Math.round(seconds / (365 * 86400)), "year");
  }

  return (
    <button
      type="button"
      className={`${styles.container} ${selected ? styles.selected : ""}`}
      aria-pressed={selected}
      onClick={() => {
        onClick(stationText);
      }}
    >
      <div className={lineColors.length > 2 ? styles.multiChipContainer : styles.chipContainer}>
        {lineColors.map((curr, index) => {
          switch (index) {
            case 0: {
              return (
                <div key={curr} className={`${styles.chip1} ${lineColors.length === 1 ? styles.soloChip : ""}`}>
                  <LineChip line={curr} />
                </div>
              );
            }
            case 1: {
              return (
                <div key={curr} className={styles.chip2}>
                  <LineChip line={curr} />
                </div>
              );
            }
            case 2: {
              return (
                <div key={curr} className={styles.chip3}>
                  <div className={styles.chip3Chip}>
                    <p className={styles.chip3Text}>+{lineColors.length - 2}</p>
                  </div>
                </div>
              );
            }
          }
        })}
      </div>

      <div className={styles.textContainer}>
        <p className={styles.headerText} style={{ color: alertType.color }}>
          {alertType.status}
        </p>
        <p className={styles.stationText}>{stationText}</p>
        <p className={styles.timeText}>Approx. {displayTime}</p>
      </div>

      <div className={styles.iconContainer}>
        <alertType.icon color={alertType.color} size={40} />
      </div>
    </button>
  );
};
