const FragReport = ({ pool }) => {
  const freeBlocks = pool.filter((b) => b.status === "free");
  const totalFree = freeBlocks.reduce((sum, b) => sum + b.size, 0);
  const largestFree =
    freeBlocks.length > 0 ? Math.max(...freeBlocks.map((b) => b.size)) : 0;
  const hasExternalFrag = freeBlocks.length > 1;

  return (
    <div className="grid grid-cols-2 gap-2 mt-3">
      <div className="bg-slate-800 rounded p-3 border border-slate-700">
        <p className="text-xs text-slate-500 font-mono">Total Free Memory</p>
        <p className="text-lg font-mono font-bold text-slate-200">
          {totalFree} KB
        </p>
      </div>

      <div className="bg-slate-800 rounded p-3 border border-slate-700">
        <p className="text-xs text-slate-500 font-mono">Free Block Count</p>
        <p className="text-lg font-mono font-bold text-slate-200">
          {freeBlocks.length}
        </p>
      </div>

      <div className="bg-slate-800 rounded p-3 border border-slate-700">
        <p className="text-xs text-slate-500 font-mono">Largest Free Block</p>
        <p className="text-lg font-mono font-bold text-slate-200">
          {largestFree} KB
        </p>
      </div>

      <div
        className={`rounded p-3 border ${hasExternalFrag ? "bg-red-950 border-red-800" : "bg-emerald-950 border-emerald-800"}`}
      >
        <p className="text-xs text-slate-500 font-mono">
          External Fragmentation
        </p>
        <p
          className={`text-lg font-mono font-bold ${hasExternalFrag ? "text-red-400" : "text-emerald-400"}`}
        >
          {hasExternalFrag ? "YES" : "NO"}
        </p>
      </div>
    </div>
  );
};

export default FragReport;
