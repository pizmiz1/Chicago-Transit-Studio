import styles from "./StatusPopover.module.scss";
import { Popover } from "../../../components/Popover";
import { useData } from "../../../store/DataContext";
import { RefreshCw } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

interface StatusPopoverProps {
  isVisible: boolean;
  onDismiss: () => void;
}

export const StatusPopover = ({ isVisible, onDismiss }: StatusPopoverProps) => {
  const { ridershipLoadStatus, ridershipProgress } = useData();

  const progress = Math.min(100, Math.max(0, ridershipProgress));
  const radius = 9.5;

  return (
    <Popover isVisible={isVisible} onDismiss={onDismiss} style={{ top: "135%", width: "40rem" }} rightArrow={true} headerArrow={true}>
      <header className={styles.headerContainer}>
        <h2 className={styles.headerText}>Data Status</h2>
        {ridershipLoadStatus === "initial" || ridershipLoadStatus === "background" ? (
          <div className={styles.headerRefreshingContainer}>
            <div className={styles.headerRefreshingSpinner} />
            <p className={styles.headerRefreshingText}>Refreshing...</p>
          </div>
        ) : (
          <button type="button" className={styles.headerRefreshContainer}>
            <RefreshCw size={17} color="#cbd5e1" />
            <p className={styles.headerRefreshText}>Refresh</p>
          </button>
        )}
      </header>

      <section className={styles.content}>
        <div className={styles.fetchContainer}>
          <div className={styles.fetchIndicator}>
            <AnimatePresence mode="wait">
              {ridershipLoadStatus === "initial" || ridershipLoadStatus === "background" ? (
                <motion.div
                  key="fetching"
                  initial={{ opacity: 0, scale: 0.75 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.75 }}
                  transition={{ duration: 0.25 }}
                >
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    role="progressbar"
                    aria-label="Fetching CTA records"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={progress}
                  >
                    <circle cx="12" cy="12" r={radius} fill="none" stroke="#5f8bb8" strokeOpacity="0.18" strokeWidth="3.5" />

                    <motion.circle
                      cx="12"
                      cy="12"
                      r={radius}
                      fill="none"
                      stroke="#5f8bb8"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      pathLength={1}
                      initial={false}
                      animate={{ pathLength: progress / 100 }}
                      transition={{
                        duration: 0.5,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      transform="rotate(-90 12 12)"
                    />
                  </svg>
                </motion.div>
              ) : (
                <motion.div
                  key="live"
                  className={styles.liveDot}
                  initial={{ opacity: 0, scale: 0.5 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.5 }}
                  transition={{
                    type: "spring",
                    stiffness: 260,
                    damping: 18,
                  }}
                />
              )}
            </AnimatePresence>
          </div>
          <div className={styles.fetchInfoContainer}>
            <p className={styles.fetchHeaderText}>Fetching data from CTA API...</p>
            <p className={styles.fetchHeaderText}>Loaded x out of x resources</p>
            <p className={styles.fetchHeaderText}>Loading bar here</p>
          </div>
        </div>
      </section>
    </Popover>
  );
};
