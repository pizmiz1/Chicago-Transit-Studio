import styles from "./Drawer.module.scss";
import { useEffect, type Dispatch, type SetStateAction } from "react";
import type { Station } from "../../../types/station";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { stationLineFieldsList } from "../../../types/lines";
import { LineChip } from "../../../components/LineChip";

interface DrawerProps {
  selectedStation: Station | undefined;
  setSelectedStation: Dispatch<SetStateAction<Station | undefined>>;
}

export const Drawer = ({ selectedStation, setSelectedStation }: DrawerProps) => {
  const close = () => {
    setSelectedStation(undefined);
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
        <motion.div
          initial={{ opacity: 0, x: "100%" }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: "100%" }}
          transition={{ duration: 0.18, ease: "easeOut" }}
          className={styles.container}
        >
          <div className={styles.header}>
            <button type="button" className={styles.closeBtn} onClick={close}>
              <X size={18} className={styles.closeIcon} />
            </button>

            <p className={styles.stationNameText}>{selectedStation.station_name}</p>
            <p className={styles.stationDescriptionText}>Station ID #{selectedStation.map_id}</p>

            <div className={styles.stationLinesContainer}>
              {stationLineFieldsList
                .filter((curr) => selectedStation[curr[0]])
                .map((curr) => (
                  <LineChip key={curr[1]} line={curr[1]} />
                ))}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
