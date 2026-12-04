import styles from "./Table.module.scss";
import type { Station } from "../../../types/station";
import { useData } from "../../../store/DataContext";
import type { DayType, RidershipRow } from "../../../types/ridership";
import { stationLineFieldsList, type Line } from "../../../types/lines";
import { useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { tableFeatures, useTable, type ColumnDef } from "@tanstack/react-table";
import { LineChip } from "../../../components/LineChip";
import { useVirtualizer } from "@tanstack/react-virtual";

const features = tableFeatures({});

const columns: Array<ColumnDef<typeof features, RidershipRow>> = [
  {
    accessorKey: "stationName",
    header: "Station",
    cell: (info) => info.row.original.stationName,
  },
  {
    accessorKey: "lines",
    header: "Line",
    cell: (info) => (
      <div className={styles.lineList}>
        {info.row.original.lines.map((line) => {
          return <LineChip key={line} line={line} small={true} />;
        })}
      </div>
    ),
  },
  {
    accessorKey: "date",
    header: "Date",
    cell: (info) => info.row.original.date.slice(0, 10),
  },
  {
    accessorKey: "rides",
    header: "Ridership",
    cell: (info) => info.row.original.rides.toLocaleString("en-US"),
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: (info) => {
      const status = info.row.original.status;
      let statusClass;

      switch (status) {
        case "Reroute": {
          statusClass = styles.reroute;
          break;
        }
        case "Delayed": {
          statusClass = styles.delayed;
          break;
        }
        case "Work": {
          statusClass = styles.plannedWork;
          break;
        }
        default: {
          statusClass = styles.normal;
          break;
        }
      }

      return <span className={`${styles.status} ${statusClass}`}>{status}</span>;
    },
  },
];

interface TableProps {
  selectedLines: Line[] | undefined;
  selectedDays: DayType[] | undefined;
  selectedStation: Station | undefined;
  setSelectedStation: Dispatch<SetStateAction<Station | undefined>>;
}

export const Table = ({ selectedLines, selectedDays, selectedStation, setSelectedStation }: TableProps) => {
  const { ridership, stations } = useData();

  const [selectedRowId, setSelectedRowId] = useState<string | undefined>();

  const scrollRef = useRef<HTMLDivElement>(null);
  const userSelected = useRef(false);

  const mappedData = useMemo(() => {
    return ridership.map((curr) => {
      const station = stations.find((currStation) => currStation.map_id === curr.station_id);
      let lines: Line[];

      if (station) {
        lines = stationLineFieldsList.filter((currLine) => station[currLine[0]]).map((currLine) => currLine[1]);
      } else {
        lines = [];
      }

      const mappedData: RidershipRow = {
        id: `${curr.station_id}-${curr.date}-${curr.daytype}`,
        stationId: curr.station_id,
        stationName: curr.stationname,
        lines: lines,
        date: curr.date,
        rides: Number(curr.rides),
        dayType: curr.daytype,
        status: "Normal",
      };

      return mappedData;
    });
  }, [ridership, stations]);
  const data = useMemo(() => {
    // TODO Filter on line/dayType
    // if (selectedStation && !selectedDate) {
    //   return mappedData.filter((row) => row.stationId === selectedStation.map_id);
    // }

    return mappedData;
  }, [mappedData, selectedLines, selectedDays]);

  const table = useTable({
    features: features,
    columns: columns,
    data: data,
  });

  const rows = table.getRowModel().rows;
  const rowVirtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => 44,
    getItemKey: (index) => rows[index].id,
    overscan: 8,
  });

  const rowSelect = (row: RidershipRow) => {
    setSelectedRowId((prev) => {
      const sameRow = prev === row.id;
      if (sameRow) {
        userSelected.current = false;
        return undefined;
      } else {
        userSelected.current = true;
        return row.id;
      }
    });
    const station = stations.find((curr) => curr.map_id === row.stationId);
    setSelectedStation((prev) => (prev?.map_id === station?.map_id ? undefined : station));
  };

  useEffect(() => {
    if (userSelected.current) {
      userSelected.current = false;
      return;
    }

    if (!selectedStation) {
      if (selectedRowId) {
        setSelectedRowId(undefined);
      }

      return;
    }

    const latestRow = data
      .filter((row) => row.stationId === selectedStation.map_id)
      .reduce<RidershipRow | undefined>((latest, row) => {
        if (!latest || Date.parse(row.date) > Date.parse(latest.date)) {
          return row;
        }

        return latest;
      }, undefined);

    setSelectedRowId(latestRow ? latestRow.id : undefined);
  }, [data, selectedStation]);

  return (
    <div className={styles.viewport}>
      <div className={styles.header}>
        {table.getHeaderGroups().map((headerGroup) => {
          return (
            <div className={styles.gridRow} key={headerGroup.id}>
              {headerGroup.headers.map((header) => {
                return (
                  <div className={styles.headerCell} key={header.id}>
                    <table.FlexRender header={header} />
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>

      <div ref={scrollRef} className={styles.rowsViewport}>
        <div className={styles.body} style={{ height: `${rowVirtualizer.getTotalSize()}px` }}>
          {rowVirtualizer.getVirtualItems().map((virtualRow) => {
            const row = rows[virtualRow.index];

            return (
              <button
                className={`${styles.gridRow} ${styles.dataRow} ${row.original.id === selectedRowId ? styles.selected : ""}`}
                type="button"
                key={virtualRow.key}
                style={{
                  height: `${virtualRow.size}px`,
                  transform: `translateY(${virtualRow.start}px)`,
                }}
                onClick={() => {
                  rowSelect(row.original);
                }}
              >
                {row.getAllCells().map((cell) => {
                  return (
                    <span className={styles.cell} key={cell.id}>
                      <table.FlexRender cell={cell} />
                    </span>
                  );
                })}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
