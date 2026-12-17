import styles from "./Table.module.scss";
import type { Station } from "../../../types/station";
import { useData } from "../../../store/DataContext";
import type { RidershipRow, RidershipSummary } from "../../../types/ridership";
import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { createSortedRowModel, rowSortingFeature, tableFeatures, useTable, type ColumnDef, type SortingState } from "@tanstack/react-table";
import { LineChip } from "../../../components/LineChip";
import { useVirtualizer } from "@tanstack/react-virtual";
import { ArrowDown, ArrowUp } from "lucide-react";
import { motion } from "motion/react";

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
  ridershipSummary: RidershipSummary;
  selectedStation: Station | undefined;
  setSelectedStation: Dispatch<SetStateAction<Station | undefined>>;
  filterStation: Station | undefined;
  selectedDate: string | undefined;
  setSelectedDate: Dispatch<SetStateAction<string | undefined>>;
}

export const Table = ({ ridershipSummary, selectedStation, setSelectedStation, filterStation, selectedDate, setSelectedDate }: TableProps) => {
  const { stations } = useData();

  const [sorting, setSorting] = useState<SortingState>([]);
  const [selectedRowId, setSelectedRowId] = useState<string | undefined>();

  const scrollRef = useRef<HTMLDivElement>(null);
  const userSelected = useRef(false);

  const data = ridershipSummary.filteredRows;
  const tableLoading = data.length === 0;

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
      setSelectedRowId((prev) => (prev === row.id ? undefined : row.id));
      setSelectedDate((prev) => (prev === row.date.slice(0, 10) ? undefined : row.date.slice(0, 10)));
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

    if (filterStation) {
      if (selectedDate) {
        const row = data.find((curr) => curr.date.slice(0, 10) === selectedDate);

        setSelectedRowId(row?.id);
      } else if (selectedRowId) {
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
  }, [data, selectedStation, selectedDate, filterStation]);

  return (
    <section className={`${styles.viewport} ${tableLoading ? "skeleton" : ""}`}>
      {!tableLoading && (
        <motion.div className={styles.header} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.18 }}>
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
        </motion.div>
      )}

      {!tableLoading && (
        <motion.div
          ref={scrollRef}
          className={styles.rowsViewport}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18 }}
        >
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
        </motion.div>
      )}
    </section>
  );
};
