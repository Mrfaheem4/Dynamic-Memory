const MemoryBlock = ({ block, totalSize, scanState }) => {
  if (!block) return null;
  const widthPercent = (block.size / totalSize) * 100;

  const baseColors = {
    free: "bg-slate-700 border-slate-500 text-slate-300",
    allocated: "bg-emerald-900 border-emerald-500 text-emerald-300",
  };

  const scanColors = {
    scanning: "bg-yellow-800 border-yellow-400 text-yellow-200",
    candidate: "bg-blue-800 border-blue-400 text-blue-200",
    selected: "bg-emerald-700 border-emerald-300 text-white",
    rejected: "bg-red-950 border-red-700 text-red-400 opacity-50",
    idle: "",
  };

  const isStress = block.pid && block.pid >= 100;

  const colorClass =
    scanState && scanState !== "idle"
      ? scanColors[scanState]
      : isStress
        ? "bg-blue-900 border-blue-500 text-blue-300"
        : baseColors[block.status];

  const labelText = {
    scanning: "checking",
    candidate: "candidate",
    selected: "✓ picked",
    rejected: "too small",
    idle: "",
  };

  return (
    <div
      className={`relative border flex flex-col items-center justify-center
        overflow-hidden transition-colors duration-200 ${colorClass}`}
      style={{
        width: `${widthPercent}%`,
        minWidth: "20px",
        height: "64px",
        flexShrink: 0,
      }}
      title={`Block ${block.id} | ${block.size}KB | ${block.status}${block.pid ? " | P" + block.pid : ""}`}
    >
      {scanState === "scanning" && (
        <div className="absolute inset-0 border-2 border-yellow-300 animate-ping opacity-30 rounded pointer-events-none" />
      )}
      {scanState === "selected" && (
        <div className="absolute inset-0 border-2 border-emerald-300 animate-pulse opacity-50 rounded pointer-events-none" />
      )}

      <div
        className="flex flex-col items-center justify-center w-full relative z-10"
        style={{ height: "48px" }}
      >
        <span className="text-xs font-mono font-bold truncate px-1 leading-4">
          B{block.id}
        </span>

        <span className="text-xs font-mono opacity-70 truncate px-1 leading-4">
          {block.size}KB
        </span>

        <span
          className="text-xs font-mono truncate px-1 leading-4 text-yellow-400"
          style={{ minHeight: "16px" }}
        >
          {scanState && scanState !== "idle"
            ? labelText[scanState]
            : block.pid
              ? `P${block.pid}`
              : "\u00A0"}
        </span>
      </div>
    </div>
  );
};

export default MemoryBlock;
