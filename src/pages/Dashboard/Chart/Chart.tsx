import { type Dispatch, type SetStateAction } from "react";
import styles from "./Chart.module.scss";
import { Area, AreaChart, CartesianGrid, ReferenceDot, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { RidershipSummary } from "../../../types/ridership";
import { motion } from "motion/react";

const formatDateMonth = (value: string | number) => {
  return new Date(`${String(value)}T00:00:00`).toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
  });
};

const formatDate = (value: string | number) => {
  return new Date(`${String(value)}T00:00:00`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

interface ChartProps {
  ridershipSummary: RidershipSummary;
  selectedDate: string | undefined;
  setSelectedDate: Dispatch<SetStateAction<string | undefined>>;
}

export const Chart = ({ ridershipSummary, selectedDate, setSelectedDate }: ChartProps) => {
  const data = ridershipSummary.chartData;
  const selectedPoint = data.find((point) => point.date === selectedDate);
  const chartLoading = data.length === 0;

  return (
    <section className={`${styles.container} ${chartLoading ? "skeleton" : ""}`}>
      {!chartLoading && (
        <motion.h2 className={styles.headerText} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.18 }}>
          Daily Ridership Trends
        </motion.h2>
      )}

      {!chartLoading && (
        <motion.div className={styles.chart} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.18 }}>
          <ResponsiveContainer width="100%" height="100%" debounce={175}>
            <AreaChart
              data={data}
              margin={{ top: 8, right: 8, bottom: 0, left: 8 }}
              onClick={(event) => {
                const date = event?.activeLabel;

                if (typeof date === "string") {
                  setSelectedDate((prev) => (prev === date ? undefined : date));
                }
              }}
            >
              <defs>
                <linearGradient id="ridershipFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#39c6e8" stopOpacity={0.5} />
                  <stop offset="95%" stopColor="#39c6e8" stopOpacity={0.02} />
                </linearGradient>
              </defs>

              <CartesianGrid vertical={false} stroke="#2b3545" />
              <XAxis
                dataKey="date"
                tickFormatter={formatDateMonth}
                tick={{ fill: "#94a3b8", fontSize: "1.5rem" }}
                axisLine={false}
                tickLine={false}
                minTickGap={100}
              />
              <YAxis hide />
              <Tooltip
                content={(tooltipProps) => {
                  const rides = tooltipProps.payload?.[0]?.value;

                  if (!tooltipProps.active || rides === undefined || tooltipProps.label === undefined || tooltipProps.label === null) {
                    return null;
                  }

                  return (
                    <div className={styles.tooltip}>
                      <span>{formatDate(String(tooltipProps.label))}</span>
                      <span className={styles.tooltipSeparator}>•</span>
                      <span>
                        Total Rides: <strong>{Number(rides).toLocaleString("en-US")}</strong>
                      </span>
                    </div>
                  );
                }}
                cursor={{ stroke: "#94a3b8", strokeWidth: 1 }}
              />
              <Area
                type="monotone"
                dataKey="rides"
                stroke="#39c6e8"
                strokeWidth={2}
                fill="url(#ridershipFill)"
                activeDot={{ r: 5, fill: "#b9f1ff" }}
              />
              {selectedPoint && (
                <>
                  <ReferenceLine
                    x={selectedPoint.date}
                    stroke="#8beaff"
                    strokeWidth={2}
                    style={{
                      filter: "drop-shadow(0 0 4px #29baff) drop-shadow(0 0 9px rgba(41, 186, 255, 0.75))",
                    }}
                  />
                  <ReferenceDot x={selectedPoint.date} y={selectedPoint.rides} r={6} fill="#29baff" stroke="#e8faff" strokeWidth={2.5} />
                </>
              )}
            </AreaChart>
          </ResponsiveContainer>
        </motion.div>
      )}
    </section>
  );
};
