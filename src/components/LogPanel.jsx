const typeStyles = {
  success: "text-emerald-400",
  fail: "text-red-400",
  merge: "text-yellow-400",
  info: "text-blue-400",
};

const typePrefix = {
  success: "✓",
  fail: "✗",
  merge: "⇔",
  info: "○",
};

const LogPanel = ({ logs }) => {
  if (!logs || logs.length === 0) {
    return (
      <p className="text-xs font-mono text-slate-600 italic py-2">
        No operations run yet.
      </p>
    );
  }

  return (
    <div className="max-h-48 overflow-y-auto space-y-1">
      {logs.map((entry, i) => (
        <div key={i} className="flex gap-2 text-xs font-mono">
          <span className={`${typeStyles[entry.type]} shrink-0`}>
            {typePrefix[entry.type]}
          </span>
          <span className={typeStyles[entry.type]}>{entry.msg}</span>
        </div>
      ))}
    </div>
  );
};

export default LogPanel;
