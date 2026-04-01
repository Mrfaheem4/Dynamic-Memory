const statusColors = {
  free: "text-slate-400",
  allocated: "text-emerald-400",
};

const BlockTable = ({ pool }) => {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-xs font-mono border-collapse">
        <thead>
          <tr className="border-b border-slate-700">
            <th className="text-left py-2 px-3 text-slate-500 font-normal">
              Block ID
            </th>
            <th className="text-left py-2 px-3 text-slate-500 font-normal">
              Start (KB)
            </th>
            <th className="text-left py-2 px-3 text-slate-500 font-normal">
              Size (KB)
            </th>
            <th className="text-left py-2 px-3 text-slate-500 font-normal">
              End (KB)
            </th>
            <th className="text-left py-2 px-3 text-slate-500 font-normal">
              Status
            </th>
            <th className="text-left py-2 px-3 text-slate-500 font-normal">
              PID
            </th>
          </tr>
        </thead>
        <tbody>
          {pool.map((block) => (
            <tr
              key={block.id}
              className="border-b border-slate-800 hover:bg-slate-800 transition-colors"
            >
              <td className="py-2 px-3 text-slate-300">BLK {block.id}</td>
              <td className="py-2 px-3 text-slate-300">{block.start}</td>
              <td className="py-2 px-3 text-slate-300">{block.size}</td>
              <td className="py-2 px-3 text-slate-300">
                {block.start + block.size}
              </td>
              <td
                className={`py-2 px-3 font-bold ${statusColors[block.status]}`}
              >
                {block.status.toUpperCase()}
              </td>
              <td className="py-2 px-3 text-yellow-400">
                {block.pid ? `P${block.pid}` : "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default BlockTable;
