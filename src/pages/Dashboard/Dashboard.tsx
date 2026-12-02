import styles from "./Dashboard.module.scss";
import { useState } from "react";
import { DataCards } from "./DataCards/DataCards";
import type { Line } from "../../types/lines";
import type { Station } from "../../types/station";
import { Header } from "./Header/Header";
import { Sidebar } from "./Sidebar/Sidebar";

export const Dashboard = () => {
  const [selectedStation, setSelectedStation] = useState<Station | undefined>();
  const [selectedLines, setSelectedLines] = useState<Line[] | undefined>();
  const [searchPopoverVisible, setSearchPopoverVisible] = useState(false);

  return (
    <div className={styles.container}>
      <Header searchPopoverVisible={searchPopoverVisible} setSearchPopoverVisible={setSearchPopoverVisible} setSelectedStation={setSelectedStation} />

      <section className={styles.content}>
        <Sidebar selectedStation={selectedStation} />

        <div className={styles.main}>
          <DataCards
            selectedStation={selectedStation}
            setSelectedStation={setSelectedStation}
            selectedLines={selectedLines}
            setSelectedLines={setSelectedLines}
            searchPopoverVisible={searchPopoverVisible}
          />
        </div>
      </section>
    </div>
  );
};
