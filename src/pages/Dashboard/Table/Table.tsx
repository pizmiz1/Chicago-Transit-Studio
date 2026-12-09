import styles from "./Table.module.scss";
import type { Station } from "../../../types/station";
import { useData } from "../../../store/DataContext";
import type { DayType, RidershipRow, RidershipRowStatus } from "../../../types/ridership";
import { stationLineFieldsList, type Line } from "../../../types/lines";
import { useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { createSortedRowModel, rowSortingFeature, tableFeatures, useTable, type ColumnDef, type SortingState } from "@tanstack/react-table";
import { LineChip } from "../../../components/LineChip";
import { useVirtualizer } from "@tanstack/react-virtual";
import { ArrowDown, ArrowUp } from "lucide-react";
import { findStationForAlert, getLineAlertType } from "../../../helpers/dataHelper";

const features = tableFeatures({
  rowSortingFeature: rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
});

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
        case "Delayed": {
          statusClass = styles.delayed;
          break;
        }
        case "Delay": {
          statusClass = styles.delay;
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
  filterStation: Station | undefined;
}

export const Table = ({ selectedLines, selectedDays, selectedStation, setSelectedStation, filterStation }: TableProps) => {
  const { ridership, stations, lineAlerts } = useData();

  const [sorting, setSorting] = useState<SortingState>([]);
  const [selectedRowId, setSelectedRowId] = useState<string | undefined>();

  const scrollRef = useRef<HTMLDivElement>(null);
  const userSelected = useRef(false);

  const mappedData = useMemo(() => {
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
  const data = useMemo(() => {
    let data = mappedData;

    if (selectedLines) {
      data = data.filter((curr) => selectedLines.every((line) => curr.lines.includes(line)));
    }

    if (selectedDays) {
      data = data.filter((curr) => selectedDays.some((day) => day === curr.dayType));
    }

    if (filterStation) {
      data = data.filter((curr) => curr.stationId === filterStation.map_id);
    }

    return data;
  }, [mappedData, selectedLines, selectedDays, filterStation]);

  const table = useTable({
    features: features,
    columns: columns,
    data: data,
    state: { sorting: sorting },
    onSortingChange: setSorting,
    enableMultiSort: true,
    sortDescFirst: false,
  });

  const rows = table.getRowModel().rows;
  const rowVirtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => 50,
    getItemKey: (index) => rows[index].id,
    overscan: 8,
  });

  const rowSelect = (row: RidershipRow) => {
    if (filterStation) {
      setSelectedRowId(row.id);
    } else {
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
    }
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
                const sortDirection = header.column.getIsSorted();

                return (
                  <div className={styles.headerCell} key={header.id}>
                    <button className={styles.headerCellContent} onClick={header.column.getToggleSortingHandler()}>
                      <table.FlexRender header={header} />
                      <span className={`${styles.sortButton} ${sortDirection ? styles.selected : ""}`}>
                        {sortDirection === "desc" ? <ArrowDown size={20} /> : <ArrowUp size={20} />}
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>

      <div ref={scrollRef} className={styles.rowsViewport}>
        <div className={styles.spacer} style={{ height: `${rowVirtualizer.getTotalSize()}px` }}>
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
