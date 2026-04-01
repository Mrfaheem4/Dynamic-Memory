import MemoryBlock from "./MemoryBlock";

const MemoryBar = ({ pool, algorithmName, currentOp, scanStates }) => {
  if (!pool || pool.length === 0) return null;

  const totalSize = pool.reduce((sum, b) => sum + b.size, 0);
  const freeBlocks = pool.filter((b) => b.status === "free");
  const totalFree = freeBlocks.reduce((sum, b) => sum + b.size, 0);
  const totalAllocated = totalSize - totalFree;

  return (
    <div className="mb-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-mono font-bold text-white tracking-widest uppercase">
          {algorithmName}
        </span>
        <div className="flex gap-4 text-xs font-mono">
          <span className="text-emerald-400">Used: {totalAllocated}KB</span>
          <span className="text-slate-400">Free: {totalFree}KB</span>
          <span className="text-slate-500">Blocks: {pool.length}</span>
        </div>
      </div>

      {/* Legend — fixed height so layout never jumps */}
      <div className="h-6 flex items-center gap-3 mb-2">
        {scanStates && Object.keys(scanStates).length > 0 ? (
          <>
            <span className="flex items-center gap-1">
              <span className="w-3 h-3 rounded bg-yellow-700 border border-yellow-400 inline-block" />
              <span className="text-xs font-mono text-slate-400">scanning</span>
            </span>
            <span className="flex items-center gap-1">
              <span className="w-3 h-3 rounded bg-blue-800 border border-blue-400 inline-block" />
              <span className="text-xs font-mono text-slate-400">
                candidate
              </span>
            </span>
            <span className="flex items-center gap-1">
              <span className="w-3 h-3 rounded bg-emerald-700 border border-emerald-300 inline-block" />
              <span className="text-xs font-mono text-slate-400">selected</span>
            </span>
            <span className="flex items-center gap-1">
              <span className="w-3 h-3 rounded bg-red-950 border border-red-700 inline-block" />
              <span className="text-xs font-mono text-slate-400">
                too small
              </span>
            </span>
          </>
        ) : (
          <span className="text-transparent select-none text-xs">
            placeholder
          </span>
        )}
      </div>

      {/* Current op banner — fixed height */}
      <div className="h-8 flex items-center mb-2">
        {currentOp ? (
          <div
            className={`w-full px-3 py-1 rounded text-xs font-mono border truncate
            ${
              currentOp.type === "success"
                ? "bg-emerald-950 border-emerald-700 text-emerald-300"
                : currentOp.type === "fail"
                  ? "bg-red-950 border-red-800 text-red-300"
                  : currentOp.type === "merge"
                    ? "bg-yellow-950 border-yellow-700 text-yellow-300"
                    : "bg-blue-950 border-blue-800 text-blue-300"
            }`}
          >
            {currentOp.type === "success"
              ? "✓"
              : currentOp.type === "fail"
                ? "✗"
                : currentOp.type === "merge"
                  ? "⇔"
                  : "○"}{" "}
            {currentOp.msg}
          </div>
        ) : (
          <div className="w-full px-3 py-1 border border-transparent rounded text-xs font-mono text-transparent select-none">
            placeholder
          </div>
        )}
      </div>

      {/* Memory bar — fixed height */}
      <div
        className="flex w-full rounded overflow-hidden border border-slate-600"
        style={{ height: "64px" }}
      >
        {pool.filter(Boolean).map((block) => (
          <MemoryBlock
            key={block.id}
            block={block}
            totalSize={totalSize}
            scanState={scanStates?.[block.id] ?? "idle"}
          />
        ))}
      </div>

      {/* Address markers */}
      <div className="flex justify-between mt-1">
        <span className="text-xs font-mono text-slate-500">0 KB</span>
        <span className="text-xs font-mono text-slate-500">{totalSize} KB</span>
      </div>
    </div>
  );
};

export default MemoryBar;
