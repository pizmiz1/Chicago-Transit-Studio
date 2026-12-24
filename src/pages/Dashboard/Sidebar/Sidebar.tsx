import { AnimatePresence, motion } from "motion/react";
import styles from "./Sidebar.module.scss";
import type { Station } from "../../../types/station";
import { X } from "lucide-react";
import { stationLineFieldsList, type Line } from "../../../types/lines";
import { useLayoutEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { LineChip } from "../../../components/LineChip";
import { formatDisplayDate } from "../../../helpers/dataHelper";
import { dayTypes, type DayType } from "../../../types/ridership";

interface SidebarProps {
  selectedStation: Station | undefined;
  setSelectedStation: Dispatch<SetStateAction<Station | undefined>>;
  selectedLines: Line[] | undefined;
  setSelectedLines: Dispatch<SetStateAction<Line[] | undefined>>;
  selectedDate: string | undefined;
  setSelectedDate: Dispatch<SetStateAction<string | undefined>>;
  selectedDays: DayType[] | undefined;
  setSelectedDays: Dispatch<SetStateAction<DayType[] | undefined>>;
  filterStation: Station | undefined;
  setFilterStation: Dispatch<SetStateAction<Station | undefined>>;
  sidebarVisible: boolean;
  setSidebarVisible: Dispatch<SetStateAction<boolean>>;
}

export const Sidebar = ({
  selectedStation,
  setSelectedStation,
  selectedLines,
  setSelectedLines,
  selectedDate,
  setSelectedDate,
  selectedDays,
  setSelectedDays,
  filterStation,
  setFilterStation,
  sidebarVisible,
  setSidebarVisible,
}: SidebarProps) => {
  const [filtersHeight, setFiltersHeight] = useState(0);

  const containeRef = useRef<HTMLDivElement>(null);
  const filtersContentRef = useRef<HTMLDivElement>(null);

  const showFilters =
    selectedStation !== undefined ||
    selectedLines !== undefined ||
    selectedDate !== undefined ||
    selectedDays !== undefined ||
    filterStation !== undefined;

  const reset = () => {
    setSelectedStation(undefined);
    setSelectedLines(undefined);
    setSelectedDate(undefined);
    setSelectedDays(undefined);
    setFilterStation(undefined);
  };

  const selectLine = (line: Line) => {
    setSelectedLines((prev) => {
      if (!prev) {
        return [line];
      }

      const next = prev.some((curr) => curr === line) ? prev.filter((curr) => curr !== line) : [...prev, line];

      return next.length > 0 ? next : undefined;
    });
    setFilterStation(undefined);
    setSelectedDate(undefined);
    setSelectedDays(undefined);
  };

  const selectDay = (day: DayType) => {
    setSelectedDays((prev) => {
      if (!prev) {
        return [day];
      }

      const next = prev.some((curr) => curr === day) ? prev.filter((curr) => curr !== day) : [...prev, day];

      return next.length > 0 ? next : undefined;
    });
    setSelectedDate(undefined);
  };

  useLayoutEffect(() => {
    const content = filtersContentRef.current;

    if (content !== null) {
      const updateHeight = () => {
        setFiltersHeight(content.scrollHeight + 1);
      };

      updateHeight();

      const observer = new ResizeObserver(updateHeight);
      observer.observe(content);

      return () => {
        observer.disconnect();
      };
    }
  }, [showFilters]);

  return (
    <aside ref={containeRef} className={`${styles.container} ${sidebarVisible ? styles.active : ""}`}>
      <button
        type="button"
        className={styles.closeBtn}
        onClick={() => {
          setSidebarVisible(false);
        }}
      >
        <X size={18} className={styles.closeIcon} />
      </button>

      <section className={styles.filtersContainer}>
        <header className={styles.activeFiltersContainer}>
          <h2 className={styles.filtersText}>{showFilters ? "Active Filters" : "Filters"}</h2>

          <AnimatePresence initial={false}>
            {showFilters && (
              <motion.button
                type="button"
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 8 }}
                transition={{ duration: 0.16, ease: "easeOut" }}
                className={styles.resetFiltersBtn}
                onClick={reset}
              >
                <span className={styles.resetFiltersBtnText}>Reset</span>
                <X size={18} className={styles.resetFiltersBtnIcon} />
              </motion.button>
            )}
          </AnimatePresence>
        </header>
      </section>

      <AnimatePresence initial={false}>
        {showFilters && (
          <motion.div
            className={styles.filtersPillContainer}
            initial={{
              height: 0,
              borderBottomColor: "rgba(51, 65, 85, 0)",
            }}
            animate={{
              height: showFilters ? filtersHeight : 0,
              borderBottomColor: "#334155",
            }}
            exit={{
              height: 0,
              borderBottomColor: "rgba(51, 65, 85, 0)",
            }}
            transition={{
              height: { duration: 0.25, ease: [0.16, 1, 0.3, 1] },
              borderBottomColor: { duration: 0.18, ease: "linear" },
            }}
          >
            <div ref={filtersContentRef} className={styles.filtersPillContent}>
              {selectedStation && !filterStation && (
                <div className={styles.filtersPill}>
                  <p className={styles.filtersPillText}>Station: {selectedStation.station_name}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedStation(undefined);
                    }}
                    className={styles.filtersPillBtn}
                  >
                    <X size={18} />
                  </button>
                </div>
              )}
              {filterStation && (
                <div className={styles.filtersPill}>
                  <p className={styles.filtersPillText}>Filter Station: {filterStation.station_name}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setFilterStation(undefined);
                    }}
                    className={styles.filtersPillBtn}
                  >
                    <X size={18} />
                  </button>
                </div>
              )}
              {selectedLines && (
                <div className={styles.filtersPill}>
                  <p className={styles.filtersPillText}>Lines:&nbsp;</p>
                  <div className={styles.filtersPillChipContainer}>
                    {selectedLines.slice(0, 3).map((curr) => {
                      return <LineChip key={curr} line={curr} small={true} />;
                    })}
                    {selectedLines.length > 3 && (
                      <span className={styles.extraLinesChip}>
                        <span className={styles.extraLinesChipText}>+{selectedLines.length - 3}</span>
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedLines(undefined);
                    }}
                    className={styles.filtersPillBtn}
                  >
                    <X size={18} />
                  </button>
                </div>
              )}
              {selectedDate && (
                <div className={styles.filtersPill}>
                  <p className={styles.filtersPillText}>Date: {formatDisplayDate(selectedDate)}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDate(undefined);
                    }}
                    className={styles.filtersPillBtn}
                  >
                    <X size={18} />
                  </button>
                </div>
              )}
              {selectedDays &&
                selectedDays.map((curr) => {
                  return (
                    <div key={curr} className={styles.filtersPill}>
                      <p className={styles.filtersPillText}>{dayTypes.find((dayType) => dayType.day === curr)?.display}</p>
                      <button
                        type="button"
                        onClick={() => {
                          selectDay(curr);
                        }}
                        className={styles.filtersPillBtn}
                      >
                        <X size={18} />
                      </button>
                    </div>
                  );
                })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <section className={styles.additionalFiltersContainer}>
        <h2 className={styles.linesText}>Lines</h2>
        <ul className={styles.linesContainer}>
          {stationLineFieldsList.map((curr) => {
            return (
              <li key={curr[1]}>
                <button
                  type="button"
                  onClick={() => {
                    selectLine(curr[1]);
                  }}
                  className={`${styles.lineChip} ${selectedLines?.includes(curr[1]) ? styles.selected : ""}`}
                >
                  <LineChip line={curr[1]} />
                </button>
              </li>
            );
          })}
        </ul>

        <h2 className={styles.daysText}>Day</h2>
        <fieldset className={styles.daysContainer}>
          {dayTypes.map((curr) => {
            return (
              <label key={curr.day} className={styles.dayOption}>
                <input
                  type="checkbox"
                  className={styles.dayCheckbox}
                  checked={selectedDays !== undefined && selectedDays.includes(curr.day)}
                  onChange={() => {
                    selectDay(curr.day);
                  }}
                />
                <span className={styles.dayLabel}>{curr.display}</span>
              </label>
            );
          })}
        </fieldset>
      </section>
    </aside>
  );
};
