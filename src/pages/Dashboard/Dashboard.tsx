import styles from "./Dashboard.module.scss";
import { useMemo, useState } from "react";
import { DataCards } from "./DataCards/DataCards";
import { stationLineFieldsList, type Line } from "../../types/lines";
import type { Station } from "../../types/station";
import { Header } from "./Header/Header";
import { Sidebar } from "./Sidebar/Sidebar";
import { type DayType, type RidershipRow, type RidershipRowStatus, type RidershipSummary } from "../../types/ridership";
import { Table } from "./Table/Table";
import { Drawer } from "./Drawer/Drawer";
import { Chart } from "./Chart/Chart";
import { useData } from "../../store/DataContext";
import { findStationForAlert, getLineAlertType } from "../../helpers/dataHelper";
import { Menu } from "lucide-react";

export const Dashboard = () => {
  const { ridership, stations, lineAlerts } = useData();

  const [selectedStation, setSelectedStation] = useState<Station | undefined>();
  const [selectedLines, setSelectedLines] = useState<Line[] | undefined>();
  const [selectedDate, setSelectedDate] = useState<string | undefined>();
  const [selectedDays, setSelectedDays] = useState<DayType[] | undefined>();
  const [searchPopoverVisible, setSearchPopoverVisible] = useState(false);
  const [statusPopoverVisible, setStatusPopoverVisible] = useState(false);
  const [filterStation, setFilterStation] = useState<Station | undefined>();
  const [sidebarVisible, setSidebarVisible] = useState(false);

  const ridershipRows = useMemo(() => {
    const statusByStationId = new Map<string, RidershipRowStatus>();

    for (const alert of lineAlerts) {
      const station = findStationForAlert(alert, stations);

      if (!station || statusByStationId.has(station.map_id)) {
        continue;
      }

      const alertType = getLineAlertType(alert);
      let status: RidershipRowStatus = "Normal";

      switch (alertType.status) {
        case "Major Delay": {
          status = "Delayed";
          break;
        }
        case "Minor Delay": {
          status = "Delay";
          break;
        }
        case "Planned Work":
        case "Special Note": {
          status = "Work";
          break;
        }
      }

      statusByStationId.set(station.map_id, status);
    }

    return ridership.map((curr) => {
      const station = stations.find((currStation) => currStation.map_id === curr.station_id);
      let lines: Line[] = [];
      let status: RidershipRowStatus = "Normal";

      if (station) {
        lines = stationLineFieldsList.filter((currLine) => station[currLine[0]]).map((currLine) => currLine[1]);
        status = statusByStationId.get(station.map_id) ?? "Normal";
      }

      const mappedData: RidershipRow = {
        id: `${curr.station_id}-${curr.date}-${curr.daytype}`,
        stationId: curr.station_id,
        stationName: curr.stationname,
        lines: lines,
        date: curr.date,
        rides: Number(curr.rides),
        dayType: curr.daytype,
        status: status,
      };

      return mappedData;
    });
  }, [ridership, stations, lineAlerts]);

  const ridershipSummary = useMemo<RidershipSummary>(() => {
    const filteredRows: RidershipRow[] = [];
    const stationsById = new Map<string, Station>();

    for (const station of stations) {
      stationsById.set(station.map_id, station);
    }

    const ridesByDate = new Map<string, number>();
    const ridesByStationId = new Map<string, number>();
    const stationTotalsByDate = new Map<string, Map<string, number>>();
    const peakRidesByDate = new Map<string, number>();
    const peakStationByDate = new Map<string, Station | undefined>();

    let totalRides = 0;
    let peakRides = 0;
    let peakStation: Station | undefined;

    for (const row of ridershipRows) {
      if (selectedLines && !selectedLines.every((line) => row.lines.includes(line))) {
        continue;
      }

      if (selectedDays && !selectedDays.includes(row.dayType)) {
        continue;
      }

      if (filterStation && row.stationId !== filterStation.map_id) {
        continue;
      }

      filteredRows.push(row);

      const date = row.date.slice(0, 10);
      const rides = row.rides;

      if (!date || !Number.isFinite(rides)) {
        continue;
      }

      totalRides += rides;
      ridesByDate.set(date, (ridesByDate.get(date) ?? 0) + rides);

      const stationTotal = (ridesByStationId.get(row.stationId) ?? 0) + rides;
      ridesByStationId.set(row.stationId, stationTotal);

      if (stationTotal > peakRides) {
        peakRides = stationTotal;
        peakStation = stationsById.get(row.stationId);
      }

      let stationTotalsForDate = stationTotalsByDate.get(date);

      if (!stationTotalsForDate) {
        stationTotalsForDate = new Map<string, number>();
        stationTotalsByDate.set(date, stationTotalsForDate);
      }

      const dateStationTotal = (stationTotalsForDate.get(row.stationId) ?? 0) + rides;

      stationTotalsForDate.set(row.stationId, dateStationTotal);

      if (dateStationTotal > (peakRidesByDate.get(date) ?? 0)) {
        peakRidesByDate.set(date, dateStationTotal);
        peakStationByDate.set(date, stationsById.get(row.stationId));
      }
    }

    const chartData = Array.from(ridesByDate.entries())
      .map((entry) => ({ date: entry[0], rides: entry[1] }))
      .sort((a, b) => a.date.localeCompare(b.date));

    const summary: RidershipSummary = {
      filteredRows: filteredRows,
      chartData: chartData,
      totalRides: totalRides,
      ridesByDate: ridesByDate,
      peakStation: peakStation,
      peakStationByDate: peakStationByDate,
    };

    return summary;
  }, [stations, ridershipRows, selectedLines, selectedDays, filterStation]);

  return (
    <div className={styles.container}>
      <Header
        searchPopoverVisible={searchPopoverVisible}
        setSearchPopoverVisible={setSearchPopoverVisible}
        setSelectedStation={setSelectedStation}
        setSelectedLines={setSelectedLines}
        setFilterStation={setFilterStation}
        statusPopoverVisible={statusPopoverVisible}
        setStatusPopoverVisible={setStatusPopoverVisible}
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
          sidebarVisible={sidebarVisible}
          setSidebarVisible={setSidebarVisible}
        />

        <section className={styles.main}>
          <button
            type="button"
            onClick={() => {
              setSidebarVisible(true);
            }}
            className={styles.sidebarBtn}
          >
            <Menu size={30} color="white" />
          </button>

          <DataCards
            ridershipSummary={ridershipSummary}
            selectedDate={selectedDate}
            selectedStation={selectedStation}
            setSelectedStation={setSelectedStation}
            selectedLines={selectedLines}
            setSelectedLines={setSelectedLines}
            setFilterStation={setFilterStation}
            searchPopoverVisible={searchPopoverVisible}
            statusPopoverVisible={statusPopoverVisible}
          />

          <Chart ridershipSummary={ridershipSummary} selectedDate={selectedDate} setSelectedDate={setSelectedDate} />

          <Table
            ridershipSummary={ridershipSummary}
            selectedStation={selectedStation}
            setSelectedStation={setSelectedStation}
            filterStation={filterStation}
            selectedDate={selectedDate}
            setSelectedDate={setSelectedDate}
          />
        </section>
      </section>

      <Drawer
        selectedStation={selectedStation}
        setSelectedStation={setSelectedStation}
        filterStation={filterStation}
        setFilterStation={setFilterStation}
        setSelectedLines={setSelectedLines}
        setSelectedDate={setSelectedDate}
        setSelectedDays={setSelectedDays}
      />
    </div>
  );
};
