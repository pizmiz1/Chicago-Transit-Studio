import styles from "./Dashboard.module.scss";
import { useState } from "react";
import { DataCards } from "./DataCards/DataCards";
import type { Line } from "../../types/lines";
import type { Station } from "../../types/station";
import { Header } from "./Header/Header";
import { Sidebar } from "./Sidebar/Sidebar";
import { type DayType } from "../../types/ridership";
import { Table } from "./Table/Table";
import { Drawer } from "./Drawer/Drawer";

export const Dashboard = () => {
  const [selectedStation, setSelectedStation] = useState<Station | undefined>();
  const [selectedLines, setSelectedLines] = useState<Line[] | undefined>();
  const [selectedDate, setSelectedDate] = useState<string | undefined>();
  const [selectedDays, setSelectedDays] = useState<DayType[] | undefined>();
  const [searchPopoverVisible, setSearchPopoverVisible] = useState(false);
  const [filterStation, setFilterStation] = useState<Station | undefined>();

  return (
    <div className={styles.container}>
      <Header
        searchPopoverVisible={searchPopoverVisible}
        setSearchPopoverVisible={setSearchPopoverVisible}
        setSelectedStation={setSelectedStation}
        setFilterStation={setFilterStation}
      />

      <section className={styles.content}>
        <Sidebar
          selectedStation={selectedStation}
          setSelectedStation={setSelectedStation}
          selectedLines={selectedLines}
          setSelectedLines={setSelectedLines}
          selectedDate={selectedDate}
          setSelectedDate={setSelectedDate}
          selectedDays={selectedDays}
          setSelectedDays={setSelectedDays}
          filterStation={filterStation}
          setFilterStation={setFilterStation}
        />

        <div className={styles.main}>
          <DataCards
            selectedStation={selectedStation}
            setSelectedStation={setSelectedStation}
            selectedLines={selectedLines}
            setSelectedLines={setSelectedLines}
            setFilterStation={setFilterStation}
            searchPopoverVisible={searchPopoverVisible}
          />

          <Table
            selectedLines={selectedLines}
            selectedDays={selectedDays}
            selectedStation={selectedStation}
            setSelectedStation={setSelectedStation}
            filterStation={filterStation}
          />
        </div>

        <Drawer
          selectedStation={selectedStation}
          setSelectedStation={setSelectedStation}
          filterStation={filterStation}
          setFilterStation={setFilterStation}
          setSelectedLines={setSelectedLines}
          setSelectedDate={setSelectedDate}
          setSelectedDays={setSelectedDays}
        />
      </section>
    </div>
  );
};
