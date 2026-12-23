import { useEffect, useRef, type ReactNode } from "react";
import styles from "./Popover.module.scss";
import { AnimatePresence, motion } from "motion/react";

interface PopoverProps {
  children: ReactNode;
  isVisible: boolean;
  onDismiss: () => void;
  className?: string;
  headerArrow?: boolean;
  middleArrow?: boolean;
  rightArrow?: boolean;
}

export const Popover = ({ children, isVisible, onDismiss, className, headerArrow, middleArrow, rightArrow }: PopoverProps) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isVisible) {
      return;
    }

    const handlePointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !ref.current?.contains(event.target)) {
        onDismiss();
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onDismiss();
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isVisible]);

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          ref={ref}
          initial={{ opacity: 0, y: -6, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -6, scale: 0.96 }}
          transition={{ duration: 0.15, ease: "easeOut" }}
          className={`${styles.container} ${className ?? ""} ${middleArrow || rightArrow ? styles.arrow : ""} ${middleArrow ? styles.middleArrow : ""} ${rightArrow ? styles.rightArrow : ""} ${headerArrow ? styles.headerArrow : ""}`}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
};
