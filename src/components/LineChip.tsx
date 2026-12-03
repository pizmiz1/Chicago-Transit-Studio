import type { Line } from "../types/lines";
import styles from "./LineChip.module.scss";

interface LineChipProps {
  line: Line;
  small?: boolean;
}

export const LineChip = ({ line, small }: LineChipProps) => {
  return (
    <div className={`${styles.container} ${small ? styles.small : styles.regular} ${styles[line]}`}>
      <p className={`${styles.text} ${small ? styles.smallText : styles.regularText}`} style={{ color: line === "Y" ? "black" : "" }}>
        {line}
      </p>
    </div>
  );
};
