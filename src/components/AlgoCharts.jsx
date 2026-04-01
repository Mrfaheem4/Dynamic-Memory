import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  Legend,
} from "recharts";
import { initialMemoryPool } from "../algorithms/memoryPool";

const ALGO_COLORS = {
  "First-Fit": "#10b981",
  "Next-Fit": "#3b82f6",
  "Best-Fit": "#a855f7",
  "Worst-Fit": "#f59e0b",
};

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-slate-800 border border-slate-600 rounded px-3 py-2 text-xs font-mono">
        <p className="text-white font-bold mb-1">{label}</p>
        {payload.map((p, i) => (
          <p key={i} style={{ color: p.fill }}>
            {p.name}: {p.value}
            {p.unit ?? ""}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

const AlgoCharts = ({ results, requests }) => {
  if (!results || Object.keys(results).length === 0) return null;

  const totalMemory = initialMemoryPool.reduce((s, b) => s + b.size, 0);

  // Build chart data from results
  const data = Object.entries(results).map(([key, result]) => {
    const label = {
      firstFit: "First-Fit",
      nextFit: "Next-Fit",
      bestFit: "Best-Fit",
      worstFit: "Worst-Fit",
    }[key];

    const freeBlocks = result.pool.filter((b) => b.status === "free");
    const totalFree = freeBlocks.reduce((s, b) => s + b.size, 0);
    const totalUsed = totalMemory - totalFree;
    const utilization = Math.round((totalUsed / totalMemory) * 100);
    const failed = result.log.filter((l) => l.type === "fail").length;
    const fragCount = freeBlocks.length;
    const largestFree = freeBlocks.length
      ? Math.max(...freeBlocks.map((b) => b.size))
      : 0;

    return {
      name: label,
      utilization,
      totalUsed,
      totalFree,
      fragCount,
      largestFree,
      failed,
    };
  });

  return (
    <div className="space-y-6">
      <h2 className="text-xs font-mono text-slate-400 uppercase tracking-widest">
        Algorithm Comparison Charts
      </h2>

      {/* ── Row of 3 charts ─────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Chart 1 — Memory Utilization % */}
        <div className="bg-slate-900 rounded-lg border border-slate-800 p-4">
          <p className="text-xs font-mono text-slate-400 mb-1 uppercase tracking-wider">
            Memory Utilization
          </p>
          <p className="text-xs font-mono text-slate-600 mb-4">
            % of total memory allocated
          </p>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={data} barCategoryGap="30%">
              <XAxis
                dataKey="name"
                tick={{
                  fill: "#94a3b8",
                  fontSize: 10,
                  fontFamily: "monospace",
                }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                domain={[0, 100]}
                tick={{
                  fill: "#94a3b8",
                  fontSize: 10,
                  fontFamily: "monospace",
                }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => `${v}%`}
              />
              <Tooltip
                content={<CustomTooltip />}
                cursor={{ fill: "rgba(255,255,255,0.05)" }}
              />
              <Bar
                dataKey="utilization"
                name="Utilization"
                unit="%"
                radius={[4, 4, 0, 0]}
              >
                {data.map((entry) => (
                  <Cell key={entry.name} fill={ALGO_COLORS[entry.name]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          {/* Mini stat cards */}
          <div className="grid grid-cols-2 gap-2 mt-3">
            {data.map((d) => (
              <div key={d.name} className="bg-slate-800 rounded p-2">
                <p
                  className="text-xs font-mono truncate"
                  style={{ color: ALGO_COLORS[d.name] }}
                >
                  {d.name}
                </p>
                <p className="text-sm font-mono font-bold text-white">
                  {d.utilization}%
                </p>
                <p className="text-xs font-mono text-slate-500">
                  {d.totalUsed}KB used
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Chart 2 — Fragmentation (free block count) */}
        <div className="bg-slate-900 rounded-lg border border-slate-800 p-4">
          <p className="text-xs font-mono text-slate-400 mb-1 uppercase tracking-wider">
            External Fragmentation
          </p>
          <p className="text-xs font-mono text-slate-600 mb-4">
            number of scattered free blocks
          </p>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={data} barCategoryGap="30%">
              <XAxis
                dataKey="name"
                tick={{
                  fill: "#94a3b8",
                  fontSize: 10,
                  fontFamily: "monospace",
                }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{
                  fill: "#94a3b8",
                  fontSize: 10,
                  fontFamily: "monospace",
                }}
                axisLine={false}
                tickLine={false}
                allowDecimals={false}
              />
              <Tooltip
                content={<CustomTooltip />}
                cursor={{ fill: "rgba(255,255,255,0.05)" }}
              />
              <Bar dataKey="fragCount" name="Free blocks" radius={[4, 4, 0, 0]}>
                {data.map((entry) => (
                  <Cell key={entry.name} fill={ALGO_COLORS[entry.name]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          <div className="grid grid-cols-2 gap-2 mt-3">
            {data.map((d) => (
              <div key={d.name} className="bg-slate-800 rounded p-2">
                <p
                  className="text-xs font-mono truncate"
                  style={{ color: ALGO_COLORS[d.name] }}
                >
                  {d.name}
                </p>
                <p className="text-sm font-mono font-bold text-white">
                  {d.fragCount} blocks
                </p>
                <p className="text-xs font-mono text-slate-500">
                  largest: {d.largestFree}KB
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Chart 3 — Failed Allocations */}
        <div className="bg-slate-900 rounded-lg border border-slate-800 p-4">
          <p className="text-xs font-mono text-slate-400 mb-1 uppercase tracking-wider">
            Failed Allocations
          </p>
          <p className="text-xs font-mono text-slate-600 mb-4">
            requests that couldn't be fulfilled
          </p>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={data} barCategoryGap="30%">
              <XAxis
                dataKey="name"
                tick={{
                  fill: "#94a3b8",
                  fontSize: 10,
                  fontFamily: "monospace",
                }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{
                  fill: "#94a3b8",
                  fontSize: 10,
                  fontFamily: "monospace",
                }}
                axisLine={false}
                tickLine={false}
                allowDecimals={false}
              />
              <Tooltip
                content={<CustomTooltip />}
                cursor={{ fill: "rgba(255,255,255,0.05)" }}
              />
              <Bar dataKey="failed" name="Failed" radius={[4, 4, 0, 0]}>
                {data.map((entry) => (
                  <Cell
                    key={entry.name}
                    fill={
                      entry.failed > 0 ? "#ef4444" : ALGO_COLORS[entry.name]
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          <div className="grid grid-cols-2 gap-2 mt-3">
            {data.map((d) => (
              <div key={d.name} className="bg-slate-800 rounded p-2">
                <p
                  className="text-xs font-mono truncate"
                  style={{ color: ALGO_COLORS[d.name] }}
                >
                  {d.name}
                </p>
                <p
                  className={`text-sm font-mono font-bold ${d.failed > 0 ? "text-red-400" : "text-emerald-400"}`}
                >
                  {d.failed} failed
                </p>
                <p className="text-xs font-mono text-slate-500">
                  {requests.filter((r) => r.type === "allocate").length -
                    d.failed}{" "}
                  ok
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Stacked free vs used bar ─────────────────────────────────────── */}
      <div className="bg-slate-900 rounded-lg border border-slate-800 p-4">
        <p className="text-xs font-mono text-slate-400 mb-1 uppercase tracking-wider">
          Memory Layout Breakdown
        </p>
        <p className="text-xs font-mono text-slate-600 mb-4">
          used vs free memory per algorithm (KB)
        </p>
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={data} barCategoryGap="30%">
            <XAxis
              dataKey="name"
              tick={{ fill: "#94a3b8", fontSize: 11, fontFamily: "monospace" }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: "#94a3b8", fontSize: 11, fontFamily: "monospace" }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => `${v}KB`}
            />
            <Tooltip
              content={<CustomTooltip />}
              cursor={{ fill: "rgba(255,255,255,0.05)" }}
            />
            <Legend
              wrapperStyle={{
                fontSize: "11px",
                fontFamily: "monospace",
                color: "#94a3b8",
              }}
            />
            <Bar
              dataKey="totalUsed"
              name="Used (KB)"
              stackId="a"
              fill="#10b981"
              radius={[0, 0, 0, 0]}
            />
            <Bar
              dataKey="totalFree"
              name="Free (KB)"
              stackId="a"
              fill="#334155"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default AlgoCharts;
