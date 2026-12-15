import styles from "./Card.module.scss";
import type { CSSProperties, MouseEventHandler, PointerEventHandler, ReactNode } from "react";

interface CardProps {
  children: ReactNode;
  style?: CSSProperties;
  className?: string;
  selected?: boolean;
  onClick?: MouseEventHandler<HTMLButtonElement>;
  disabled?: boolean;
  onPointerDown?: PointerEventHandler<HTMLButtonElement>;
  loading?: boolean;
}

export const Card = ({ children, style, className, selected, onClick, disabled, onPointerDown, loading }: CardProps) => {
  if (selected !== undefined && onClick !== undefined) {
    return (
      <button
        type="button"
        className={`${styles.btn} ${loading ? styles.skeleton : ""} ${selected ? styles.selected : ""} ${disabled ? styles.disabled : ""} ${className ?? ""}`}
        style={style}
        aria-pressed={selected}
        onClick={onClick}
        disabled={disabled || loading}
        onPointerDown={onPointerDown}
      >
        {children}
      </button>
    );
  }

  return (
    <div className={`${styles.container} ${loading ? styles.skeleton : ""} ${className ?? ""}`} style={style}>
      {children}
    </div>
  );
};
