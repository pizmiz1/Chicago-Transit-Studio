import { AnimatePresence, motion } from "motion/react";
import styles from "./Sidebar.module.scss";
import type { Station } from "../../../types/station";
import { X } from "lucide-react";

interface SidebarProps {
  selectedStation: Station | undefined;
}

export const Sidebar = ({ selectedStation }: SidebarProps) => {
  const showFilters = selectedStation !== undefined;

  return (
    <aside className={styles.container}>
      <div className={styles.filtersContainer}>
        <AnimatePresence initial={false} mode="wait">
          {showFilters ? (
            <motion.div
              key="active-filters"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.1 }}
              className={styles.activeFiltersContainer}
            >
              <p className={styles.filtersText}>Active Filters</p>
              <button type="button" className={styles.resetFiltersBtn} onClick={() => {}}>
                <span className={styles.resetFiltersBtnText}>Reset</span>
                <X size={16} className={styles.resetFiltersBtnIcon} />
              </button>
            </motion.div>
          ) : (
            <motion.div key="default-title" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.1 }}>
              <p className={styles.filtersText}>Filters</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence initial={false}>
        {showFilters && (
          <motion.div
            className={styles.filtersPillContainer}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className={styles.filtersPillContent}>
              <p>ABC</p>
              <p>ABC</p>
              <p>ABC</p>
              <p>ABC</p>
              <p>ABC</p>
              <p>ABC</p>
              <p>ABC</p>
              <p>ABC</p>
              <p>ABC</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <h1>ABC</h1>
      <h1>ABC</h1>
      <h1>ABC</h1>
      <h1>ABC</h1>
      <h1>ABC</h1>
      <h1>ABC</h1>
    </aside>
  );
};
