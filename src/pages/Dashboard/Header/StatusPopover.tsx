import styles from "./StatusPopover.module.scss";
import { Popover } from "../../../components/Popover";
import { useData } from "../../../store/DataContext";
import { RefreshCw } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";

interface StatusPopoverProps {
  isVisible: boolean;
  onDismiss: () => void;
}

export const StatusPopover = ({ isVisible, onDismiss }: StatusPopoverProps) => {
  const { ridershipLoadStatus, ridershipProgress } = useData();

  const [loadTime, setLoadTime] = useState<number | undefined>();

  const startTime = useRef<number | undefined>(performance.now());

  const progress = Math.min(100, Math.max(0, ridershipProgress));
  const radius = 9.5;

  const loading = ridershipLoadStatus === "initial" || ridershipLoadStatus === "background";

  useEffect(() => {
    if (loading || !startTime.current) {
      return;
    }

    const endTime = performance.now();
    setLoadTime(Math.round(endTime - startTime.current));
    startTime.current = undefined;
  }, [loading]);

  return (
    <Popover isVisible={isVisible} onDismiss={onDismiss} style={{ top: "135%", width: "48rem" }} rightArrow={true} headerArrow={true}>
      <header className={styles.headerContainer}>
        <h2 className={styles.headerText}>Data Status</h2>
        {loading ? (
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
        <AnimatePresence mode="wait" initial={false}>
          {loading ? (
            <motion.div
              key="loading"
              className={styles.fetchContainer}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{
                opacity: 0,
                y: -4,
                transition: {
                  duration: 0.25,
                  ease: "easeIn",
                },
              }}
              transition={{
                duration: 0.25,
                ease: "easeOut",
              }}
            >
              <div className={styles.fetchIndicator}>
                <motion.div initial={{ opacity: 0, scale: 0.75 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.25 }}>
                  <svg width="24" height="24" viewBox="0 0 24 24">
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
              </div>

              <div className={styles.fetchInfoContainer}>
                <h2 className={styles.fetchHeaderText}>Fetching data from CTA API...</h2>
                <p className={styles.fetchDescriptionText}>
                  Loaded {Math.round((progress / 100) * 50_000).toLocaleString("en-US")} / 50,000 records ({Math.round(progress)}%)
                </p>
                <motion.div
                  className={styles.fetchTrack}
                  initial={{ opacity: 0, height: 0, marginTop: 0 }}
                  animate={{
                    opacity: 1,
                    height: "0.8rem",
                    marginTop: "0.5rem",
                  }}
                  exit={{
                    opacity: 0,
                    height: 0,
                    marginTop: 0,
                  }}
                  transition={{
                    duration: 0.25,
                    ease: "easeInOut",
                  }}
                >
                  <motion.div
                    className={styles.fetchFill}
                    initial={false}
                    animate={{ width: `${progress}%` }}
                    transition={{
                      duration: 0.55,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  >
                    {progress < 100 && <span className={styles.fetchPulse} />}
                  </motion.div>
                </motion.div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="complete"
              className={styles.fetchContainer}
              initial={{ opacity: 0, y: 4 }}
              animate={{
                opacity: 1,
                y: 0,
              }}
              exit={{
                opacity: 0,
                y: -4,
              }}
              transition={{
                duration: 0.25,
                ease: "easeOut",
              }}
            >
              <div className={styles.fetchIndicator}>
                <motion.div
                  key="live"
                  className={styles.liveDot}
                  initial={{ opacity: 0, scale: 0.5 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{
                    type: "spring",
                    stiffness: 260,
                    damping: 18,
                  }}
                />
              </div>
              <div className={styles.fetchInfoContainer}>
                <h2 className={styles.fetchHeaderText}>Connected&nbsp;•&nbsp;50,000 records loaded</h2>
                <p className={styles.fetchDescriptionText}>Last synced: Just now ({loadTime}ms)</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className={styles.endpointsContainer}>
          <h2 className={styles.endpointsHeaderText}>Endpoints Log</h2>
        </div>
      </section>
    </Popover>
  );
};
