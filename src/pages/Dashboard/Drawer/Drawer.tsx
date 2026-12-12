import styles from "./Drawer.module.scss";
import { useEffect, type Dispatch, type SetStateAction } from "react";
import type { Station } from "../../../types/station";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { stationLineFieldsList, type Line } from "../../../types/lines";
import { LineChip } from "../../../components/LineChip";
import { useData } from "../../../store/DataContext";
import {
  averageRidesByWeekdayForStation,
  averageWeekdayRidesForStation,
  findAlertForStation,
  getLineAlertType,
  getRidershipTrendByStation,
} from "../../../helpers/dataHelper";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { LineAlert, LineAlertType } from "../../../types/lineAlert";
import type { DayType } from "../../../types/ridership";

interface DrawerProps {
  selectedStation: Station | undefined;
  setSelectedStation: Dispatch<SetStateAction<Station | undefined>>;
  filterStation: Station | undefined;
  setFilterStation: Dispatch<SetStateAction<Station | undefined>>;
  setSelectedLines: Dispatch<SetStateAction<Line[] | undefined>>;
  setSelectedDate: Dispatch<SetStateAction<string | undefined>>;
  setSelectedDays: Dispatch<SetStateAction<DayType[] | undefined>>;
}

export const Drawer = ({
  selectedStation,
  setSelectedStation,
  filterStation,
  setFilterStation,
  setSelectedLines,
  setSelectedDate,
  setSelectedDays,
}: DrawerProps) => {
  const { ridership, stations, lineAlerts } = useData();

  const averageWeekdayRides = selectedStation ? averageWeekdayRidesForStation(ridership, selectedStation.map_id) : undefined;
  const ridershipTrend = selectedStation ? getRidershipTrendByStation(ridership, selectedStation.map_id) : undefined;
  const weekdayData = selectedStation ? averageRidesByWeekdayForStation(ridership, selectedStation.map_id) : undefined;
  let alert: LineAlert | undefined;
  let alertType: LineAlertType | undefined;
  if (selectedStation) {
    const alertStationMatch = findAlertForStation(lineAlerts, stations, selectedStation);

    if (alertStationMatch) {
      alert = alertStationMatch.alert;
      alertType = getLineAlertType(alertStationMatch.alert);
    }
  }

  const close = () => {
    setSelectedStation(undefined);
    setFilterStation(undefined);
  };

  useEffect(() => {
    if (!selectedStation) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        close();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedStation]);

  return (
    <AnimatePresence>
      {selectedStation && (
        <motion.aside
          initial={{ x: "100%", opacity: 0 }}
          animate={{ x: "0%", opacity: 1 }}
          exit={{ x: "100%", opacity: 0 }}
          transition={{ type: "tween", ease: "easeInOut", duration: 0.2 }}
          className={styles.container}
        >
          <div className={styles.content}>
            <header className={styles.header}>
              <button type="button" className={styles.closeBtn} onClick={close}>
                <X size={18} className={styles.closeIcon} />
              </button>

              <h2 className={styles.stationNameText}>{selectedStation.station_name}</h2>
              <p className={styles.stationDescriptionText}>Station ID #{selectedStation.map_id}</p>

              <ul className={styles.stationLinesContainer}>
                {stationLineFieldsList
                  .filter((curr) => selectedStation[curr[0]])
                  .map((curr) => {
                    return (
                      <li key={curr[1]}>
                        <LineChip line={curr[1]} />
                      </li>
                    );
                  })}
              </ul>

              <label className={`${styles.filterContainer} ${filterStation ? styles.selected : ""}`}>
                <input
                  type="checkbox"
                  className={styles.filterCheckbox}
                  checked={filterStation !== undefined}
                  onChange={() => {
                    setFilterStation((prev) => (prev === undefined ? selectedStation : undefined));
                    setSelectedLines(undefined);
                    setSelectedDate(undefined);
                    setSelectedDays(undefined);
                  }}
                />
                <span className={styles.filterLabel}>Filter table to station</span>
              </label>
            </header>

            <div className={styles.statsContainer}>
              <div className={styles.ridesContainer}>
                <h3 className={styles.statsHeaderText}>Avg. Weekday Rides:</h3>
                <p className={styles.statsDescriptionText}>{averageWeekdayRides?.toLocaleString("en-US")}</p>
              </div>

              <div className={styles.trendContainer}>
                <h3 className={styles.statsHeaderText}>30-Day Trend:</h3>
                <p className={styles.statsDescriptionText}>{ridershipTrend && ridershipTrend > 0 ? `+${ridershipTrend}%` : `${ridershipTrend}%`}</p>
              </div>
            </div>

            <div>
              <h2 className={styles.chartHeaderText}>Weekly Ridership Breakdown (Mon-Sun)</h2>
              <div className={styles.chart}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={weekdayData}>
                    <defs>
                      <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#67d8ff" />
                        <stop offset="100%" stopColor="#1673b8" />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: "#cbd5e1", fontSize: "1.5rem", fontFamily: "inherit" }} />
                    <YAxis hide />
                    <Tooltip
                      cursor={false}
                      formatter={(value) => [value?.toLocaleString("en-US"), ""]}
                      separator=""
                      labelFormatter={() => ""}
                      contentStyle={{
                        backgroundColor: "#29384b",
                        border: "1px solid #334155",
                        borderRadius: "8px",
                        boxShadow: "0 10px 24px rgba(0, 0, 0, 0.35)",
                      }}
                      itemStyle={{ fontSize: "1.75rem", color: "white" }}
                    />
                    <Bar dataKey="rides" fill="url(#barGradient)" barSize={40} radius={[4, 4, 0, 0]} activeBar={false} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {alert && alertType && (
              <div className={styles.alertContainer}>
                <div
                  className={styles.alertDisplayContainer}
                  style={{
                    backgroundColor: `${alertType.color}30`,
                    border: `1px solid ${alertType.color}80`,
                  }}
                >
                  <alertType.icon className={styles.alertIcon} color={alertType.color} size={40} />
                  <div className={styles.alertTextContainer}>
                    <p className={styles.alertHeaderText}>
                      {alertType.status} <span className={styles.alertDashText}>—&nbsp;</span>
                      <span className={styles.alertDescriptionText}>{alert.ShortDescription}</span>
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
};
