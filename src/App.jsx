import { useState, useEffect, useRef, useCallback } from "react";
import { initialMemoryPool } from "./algorithms/memoryPool";
import { firstFit } from "./algorithms/firstFit";
import { nextFit } from "./algorithms/nextFit";
import { bestFit } from "./algorithms/bestFit";
import { worstFit } from "./algorithms/worstFit";
import { getScanFrames } from "./algorithms/scanSteps";
import MemoryBar from "./components/MemoryBar";
import BlockTable from "./components/BlockTable";
import FragReport from "./components/FragReport";
import LogPanel from "./components/LogPanel";
import AlgoCharts from "./components/AlgoCharts";

const DEFAULT_REQUESTS = [
  { type: "allocate", pid: 1, size: 80 },
  { type: "allocate", pid: 2, size: 200 },
  { type: "allocate", pid: 3, size: 45 },
  { type: "allocate", pid: 4, size: 290 },
  { type: "deallocate", pid: 2 },
  { type: "allocate", pid: 5, size: 110 },
  { type: "deallocate", pid: 3 },
  { type: "allocate", pid: 6, size: 600 },
];

const ALGORITHMS = [
  { key: "firstFit", label: "First-Fit", fn: firstFit },
  { key: "nextFit", label: "Next-Fit", fn: nextFit },
  { key: "bestFit", label: "Best-Fit", fn: bestFit },
  { key: "worstFit", label: "Worst-Fit", fn: worstFit },
];

const generateStressRequests = () =>
  Array.from({ length: 10 }, (_, i) => ({
    type: "allocate",
    pid: 100 + i,
    size: Math.floor(Math.random() * 141) + 10,
  }));

const runUpTo = (fn, pool, requests, n) => fn(pool, requests.slice(0, n));

export default function App() {
  const [requests, setRequests] = useState(DEFAULT_REQUESTS);
  const [newReq, setNewReq] = useState({ type: "allocate", pid: "", size: "" });
  const [activeAlgo, setActiveAlgo] = useState("firstFit");
  const [activeTab, setActiveTab] = useState("visual");
  const [mode, setMode] = useState("stepping");
  const [step, setStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playSpeed, setPlaySpeed] = useState(800);
  const [stressResults, setStressResults] = useState(null);
  const [completedResults, setCompletedResults] = useState({});

  // ── Scan animation state ──────────────────────────────────────────────────
  const [scanFrames, setScanFrames] = useState([]); // frames for current request
  const [scanFrame, setScanFrame] = useState(-1); // which frame we're on (-1 = none)
  const [isScanning, setIsScanning] = useState(false);
  const scanIntervalRef = useRef(null);
  const playIntervalRef = useRef(null);

  // ── Derived: pool state up to current step ────────────────────────────────
  const currentAlgoFn = ALGORITHMS.find((a) => a.key === activeAlgo)?.fn;
  const stepData =
    (mode === "stepping" || mode === "done") && step > 0
      ? runUpTo(currentAlgoFn, initialMemoryPool, requests, step)
      : null;

  const currentPool = stepData?.pool ?? initialMemoryPool;
  const currentLog = stepData?.log ?? [];
  const lastLogEntry = currentLog[currentLog.length - 1] ?? null;

  // Current scan states to pass to MemoryBar
  const activeScanStates =
    scanFrame >= 0 && scanFrames[scanFrame]
      ? scanFrames[scanFrame].blockStates
      : {};
  const activeScanLabel =
    scanFrame >= 0 && scanFrames[scanFrame]
      ? scanFrames[scanFrame].label
      : null;

  // ── Build scan frames for the NEXT step ───────────────────────────────────
  const buildScanFrames = useCallback(
    (stepIndex) => {
      if (stepIndex >= requests.length) return [];
      const req = requests[stepIndex];
      // pool state just before this request
      const poolBefore =
        stepIndex > 0
          ? runUpTo(currentAlgoFn, initialMemoryPool, requests, stepIndex).pool
          : initialMemoryPool;
      return getScanFrames(activeAlgo, poolBefore, req);
    },
    [requests, activeAlgo, currentAlgoFn],
  );

  // ── Play through scan frames then advance step ────────────────────────────
  const runScanThenStep = useCallback(
    (stepIndex) => {
      const frames = buildScanFrames(stepIndex);
      setScanFrames(frames);
      setScanFrame(0);
      setIsScanning(true);

      let frameIdx = 0;
      clearInterval(scanIntervalRef.current);

      scanIntervalRef.current = setInterval(
        () => {
          frameIdx++;
          if (frameIdx >= frames.length) {
            clearInterval(scanIntervalRef.current);
            setScanFrame(-1);
            setIsScanning(false);
            setScanFrames([]);
            // now actually advance the step
            const nextStep = stepIndex + 1;
            setStep(nextStep);
            if (nextStep >= requests.length) {
              setMode("done");
              setIsPlaying(false);
              // save completed result for this algo
              const result = runUpTo(
                currentAlgoFn,
                initialMemoryPool,
                requests,
                requests.length,
              );
              setCompletedResults((prev) => ({
                ...prev,
                [activeAlgo]: result,
              }));
            }
          } else {
            setScanFrame(frameIdx);
          }
        },
        Math.max(150, playSpeed / (frames.length + 1)),
      );
    },
    [buildScanFrames, playSpeed, requests.length, activeAlgo],
  );

  // ── Auto play ─────────────────────────────────────────────────────────────
  useEffect(() => {
    if (isPlaying && !isScanning) {
      if (step >= requests.length) {
        setIsPlaying(false);
        setMode("done");
        return;
      }
      // small delay between steps
      playIntervalRef.current = setTimeout(() => {
        runScanThenStep(step);
      }, 300);
    }
    return () => clearTimeout(playIntervalRef.current);
  }, [isPlaying, isScanning, step, requests.length, runScanThenStep]);

  // ── Controls ──────────────────────────────────────────────────────────────
  const startStepping = () => {
    clearInterval(scanIntervalRef.current);
    clearTimeout(playIntervalRef.current);
    setMode("stepping");
    setStep(0);
    setScanFrame(-1);
    setScanFrames([]);
    setIsScanning(false);
    setIsPlaying(false);
    setStressResults(null);
  };

  const stepForward = () => {
    if (isScanning) return;
    if (step < requests.length) {
      runScanThenStep(step);
      setMode("stepping");
    }
  };

  const stepBackward = () => {
    if (isScanning) return;
    if (step > 0) {
      clearInterval(scanIntervalRef.current);
      setScanFrame(-1);
      setIsScanning(false);
      setStep((s) => s - 1);
      setMode("stepping");
    }
  };

  const togglePlay = () => {
    if (isScanning) return;
    if (step >= requests.length) {
      setStep(0);
      setMode("stepping");
    }
    setIsPlaying((p) => !p);
  };

  const runAll = () => {
    clearInterval(scanIntervalRef.current);
    clearTimeout(playIntervalRef.current);
    setIsPlaying(false);
    setIsScanning(false);
    setScanFrame(-1);
    setStep(requests.length);
    setMode("done");

    const result = runUpTo(
      currentAlgoFn,
      initialMemoryPool,
      requests,
      requests.length,
    );
    setCompletedResults((prev) => ({ ...prev, [activeAlgo]: result }));
  };

  const runStressTest = () => {
    const stressReqs = generateStressRequests();
    const output = {};
    for (const algo of ALGORITHMS) {
      output[algo.key] = algo.fn(initialMemoryPool, stressReqs);
    }
    setStressResults(output);
    setMode("stress");
    setIsPlaying(false);
    setIsScanning(false);
  };

  const resetStepper = () => {
    clearInterval(scanIntervalRef.current);
    clearTimeout(playIntervalRef.current);
    setMode("idle");
    setStep(0);
    setScanFrame(-1);
    setScanFrames([]);
    setIsScanning(false);
    setIsPlaying(false);
    setStressResults(null);
    setCompletedResults({});
  };

  // ── Request builder ───────────────────────────────────────────────────────
  const addRequest = () => {
    if (!newReq.pid) return;
    if (newReq.type === "allocate" && !newReq.size) return;
    setRequests((prev) => [
      ...prev,
      {
        type: newReq.type,
        pid: parseInt(newReq.pid),
        ...(newReq.type === "allocate" && { size: parseInt(newReq.size) }),
      },
    ]);
    setNewReq({ type: "allocate", pid: "", size: "" });
    resetStepper();
  };

  const removeRequest = (i) => {
    setRequests((prev) => prev.filter((_, idx) => idx !== i));
    resetStepper();
  };

  const resetRequests = () => {
    setRequests(DEFAULT_REQUESTS);
    resetStepper();
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div className="border-b border-slate-800 px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-mono font-bold tracking-widest uppercase text-white">
            Dynamic Memory Allocator
          </h1>
          <p className="text-xs font-mono text-slate-500 mt-1">
            CS 330 · First-Fit · Next-Fit · Best-Fit · Worst-Fit
          </p>
        </div>
        {(mode === "stepping" || mode === "done") && (
          <div className="text-right">
            <p className="text-xs font-mono text-slate-500">
              {isScanning ? "scanning..." : "step"}
            </p>
            <p className="text-2xl font-mono font-bold text-white">
              {step}
              <span className="text-slate-600 text-lg">/{requests.length}</span>
            </p>
          </div>
        )}
      </div>

      <div className="p-6 space-y-6">
        {/* ── Request Queue ───────────────────────────────────────────────── */}
        <div className="bg-slate-900 rounded-lg border border-slate-700 p-4">
          <h2 className="text-xs font-mono text-slate-400 uppercase tracking-widest mb-3">
            Request Queue
          </h2>
          <div className="flex flex-wrap gap-2 mb-4 min-h-8">
            {requests.map((r, i) => (
              <div
                key={i}
                onClick={() => removeRequest(i)}
                className={`relative flex items-center gap-1 px-2 py-1 rounded text-xs font-mono
                  cursor-pointer border transition-all duration-300
                  ${i < step ? "opacity-40" : i === step && mode === "stepping" ? "ring-2 ring-white scale-110" : ""}
                  ${
                    r.type === "allocate"
                      ? "bg-emerald-950 border-emerald-700 text-emerald-300"
                      : "bg-red-950 border-red-800 text-red-300"
                  }`}
              >
                {i === step && (mode === "stepping" || isScanning) && (
                  <span
                    className={`${isScanning ? "animate-pulse text-yellow-400" : "text-white"}`}
                  >
                    {isScanning ? "◉" : "▶"}
                  </span>
                )}
                {r.type === "allocate" ? "+" : "-"} P{r.pid}
                {r.size ? ` ${r.size}KB` : ""}
                <span className="ml-1 text-slate-500 hover:text-white">×</span>
              </div>
            ))}
          </div>

          <div className="flex gap-2 flex-wrap">
            <select
              value={newReq.type}
              onChange={(e) =>
                setNewReq((p) => ({ ...p, type: e.target.value }))
              }
              className="bg-slate-800 border border-slate-600 rounded px-2 py-1 text-xs font-mono text-white"
            >
              <option value="allocate">Allocate</option>
              <option value="deallocate">Deallocate</option>
            </select>
            <input
              type="number"
              placeholder="PID"
              value={newReq.pid}
              onChange={(e) =>
                setNewReq((p) => ({ ...p, pid: e.target.value }))
              }
              className="bg-slate-800 border border-slate-600 rounded px-2 py-1 text-xs font-mono text-white w-20"
            />
            {newReq.type === "allocate" && (
              <input
                type="number"
                placeholder="Size KB"
                value={newReq.size}
                onChange={(e) =>
                  setNewReq((p) => ({ ...p, size: e.target.value }))
                }
                className="bg-slate-800 border border-slate-600 rounded px-2 py-1 text-xs font-mono text-white w-24"
              />
            )}
            <button
              onClick={addRequest}
              className="bg-slate-700 hover:bg-slate-600 border border-slate-500 rounded px-3 py-1 text-xs font-mono text-white transition-colors"
            >
              + Add
            </button>
            <button
              onClick={resetRequests}
              className="border border-slate-700 hover:bg-slate-800 rounded px-3 py-1 text-xs font-mono text-slate-400 transition-colors"
            >
              Reset
            </button>
          </div>
        </div>

        {/* ── Playback Controls ────────────────────────────────────────────── */}
        <div className="bg-slate-900 rounded-lg border border-slate-700 p-4 space-y-3">
          <h2 className="text-xs font-mono text-slate-400 uppercase tracking-widest">
            Playback Controls
          </h2>
          <div className="flex gap-2 flex-wrap items-center">
            <button
              onClick={startStepping}
              className="bg-slate-700 hover:bg-slate-600 border border-slate-500 rounded px-3 py-2 text-xs font-mono text-white transition-colors"
            >
              ↺ Reset
            </button>
            <button
              onClick={stepBackward}
              disabled={step === 0 || isScanning}
              className="bg-slate-700 hover:bg-slate-600 disabled:opacity-30 border border-slate-500 rounded px-3 py-2 text-xs font-mono text-white transition-colors"
            >
              ◀ Back
            </button>
            <button
              onClick={togglePlay}
              disabled={isScanning}
              className={`px-4 py-2 rounded text-xs font-mono font-bold border transition-colors disabled:opacity-50
                ${
                  isPlaying
                    ? "bg-yellow-700 hover:bg-yellow-600 border-yellow-500 text-white"
                    : "bg-emerald-700 hover:bg-emerald-600 border-emerald-500 text-white"
                }`}
            >
              {isPlaying ? "⏸ Pause" : "▶ Play"}
            </button>
            <button
              onClick={stepForward}
              disabled={step >= requests.length || isScanning}
              className="bg-slate-700 hover:bg-slate-600 disabled:opacity-30 border border-slate-500 rounded px-3 py-2 text-xs font-mono text-white transition-colors"
            >
              Next ▶
            </button>
            <button
              onClick={runAll}
              className="bg-blue-800 hover:bg-blue-700 border border-blue-600 rounded px-3 py-2 text-xs font-mono text-white transition-colors"
            >
              ⏭ Run All
            </button>
            <button
              onClick={runStressTest}
              className="bg-purple-900 hover:bg-purple-800 border border-purple-700 rounded px-3 py-2 text-xs font-mono text-white transition-colors"
            >
              ⚡ Stress Test
            </button>
          </div>

          {/* Scan label — fixed height so layout never jumps */}
          <div className="h-8 flex items-center">
            {isScanning && activeScanLabel ? (
              <div className="w-full px-3 py-1 bg-yellow-950 border border-yellow-700 rounded text-xs font-mono text-yellow-300 animate-pulse truncate">
                ◉ {activeScanLabel}
              </div>
            ) : (
              <div className="w-full px-3 py-1 border border-transparent rounded text-xs font-mono text-transparent select-none">
                placeholder
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-mono text-slate-500">Speed</span>
            <input
              type="range"
              min="300"
              max="2000"
              step="100"
              value={playSpeed}
              onChange={(e) => setPlaySpeed(Number(e.target.value))}
              className="w-32"
            />
            <span className="text-xs font-mono text-slate-400">
              {playSpeed >= 1000 ? `${playSpeed / 1000}s` : `${playSpeed}ms`} /
              step
            </span>
          </div>
        </div>

        {/* ── Algorithm Selector + View ────────────────────────────────────── */}
        {(mode === "stepping" || mode === "done" || mode === "idle") && (
          <div className="space-y-4">
            <div className="flex gap-2 flex-wrap">
              {ALGORITHMS.map((algo) => (
                <button
                  key={algo.key}
                  onClick={() => setActiveAlgo(algo.key)}
                  className={`px-4 py-2 rounded font-mono text-xs uppercase tracking-wider border transition-all
            ${
              activeAlgo === algo.key
                ? "bg-white text-slate-900 border-white font-bold"
                : "bg-transparent text-slate-400 border-slate-700 hover:border-slate-500"
            }`}
                >
                  {algo.label}
                </button>
              ))}
            </div>

            <div className="flex gap-1 border-b border-slate-800">
              {["visual", "table", "log", "report", "charts"].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-4 py-2 text-xs font-mono uppercase tracking-wider transition-colors
                    ${
                      activeTab === tab
                        ? "text-white border-b-2 border-emerald-400"
                        : "text-slate-500 hover:text-slate-300"
                    }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            <div className="bg-slate-900 rounded-lg border border-slate-800 p-4">
              {activeTab === "visual" && (
                <MemoryBar
                  pool={currentPool}
                  algorithmName={
                    ALGORITHMS.find((a) => a.key === activeAlgo)?.label
                  }
                  currentOp={isScanning ? null : lastLogEntry}
                  scanStates={activeScanStates}
                />
              )}
              {activeTab === "table" && <BlockTable pool={currentPool} />}
              {activeTab === "log" && <LogPanel logs={currentLog} />}
              {activeTab === "report" && <FragReport pool={currentPool} />}
              {activeTab === "charts" &&
                (Object.keys(completedResults).length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16 gap-3">
                    <p className="text-slate-500 font-mono text-sm">
                      No data yet.
                    </p>
                    <p className="text-slate-600 font-mono text-xs">
                      Run each algorithm to completion to see its chart appear
                      here.
                    </p>
                    <div className="flex gap-2 mt-2">
                      {ALGORITHMS.map((algo) => (
                        <div
                          key={algo.key}
                          className={`px-3 py-1 rounded text-xs font-mono border
              ${
                completedResults[algo.key]
                  ? "bg-emerald-950 border-emerald-700 text-emerald-400"
                  : "bg-slate-800 border-slate-700 text-slate-500"
              }`}
                        >
                          {completedResults[algo.key] ? "✓" : "○"} {algo.label}
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {/* Progress indicators */}
                    <div className="flex gap-2 flex-wrap">
                      {ALGORITHMS.map((algo) => (
                        <div
                          key={algo.key}
                          className={`px-3 py-1 rounded text-xs font-mono border transition-all
              ${
                completedResults[algo.key]
                  ? "bg-emerald-950 border-emerald-700 text-emerald-400"
                  : "bg-slate-800 border-slate-700 text-slate-500"
              }`}
                        >
                          {completedResults[algo.key] ? "✓" : "○"} {algo.label}
                        </div>
                      ))}
                    </div>
                    <AlgoCharts
                      results={completedResults}
                      requests={requests}
                    />
                  </div>
                ))}
            </div>

            {/* Comparison table when done */}
            {mode === "done" && (
              <div className="bg-slate-900 rounded-lg border border-slate-800 p-4">
                <h2 className="text-xs font-mono text-slate-400 uppercase tracking-widest mb-3">
                  Comparative Summary
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs font-mono border-collapse">
                    <thead>
                      <tr className="border-b border-slate-700">
                        {[
                          "Algorithm",
                          "Free Blocks",
                          "Total Free",
                          "Largest Free",
                          "Ext. Frag",
                          "Failed",
                        ].map((h) => (
                          <th
                            key={h}
                            className="text-left py-2 px-3 text-slate-500 font-normal"
                          >
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {ALGORITHMS.map((algo) => {
                        const data = runUpTo(
                          algo.fn,
                          initialMemoryPool,
                          requests,
                          requests.length,
                        );
                        const free = data.pool.filter(
                          (b) => b.status === "free",
                        );
                        const totalFree = free.reduce((s, b) => s + b.size, 0);
                        const largestFree = free.length
                          ? Math.max(...free.map((b) => b.size))
                          : 0;
                        const failed = data.log.filter(
                          (l) => l.type === "fail",
                        ).length;
                        const hasFrag = free.length > 1;
                        return (
                          <tr
                            key={algo.key}
                            className={`border-b border-slate-800 cursor-pointer transition-colors
                              ${activeAlgo === algo.key ? "bg-slate-800" : "hover:bg-slate-800"}`}
                            onClick={() => setActiveAlgo(algo.key)}
                          >
                            <td className="py-2 px-3 font-bold text-white">
                              {algo.label}
                            </td>
                            <td className="py-2 px-3 text-slate-300">
                              {free.length}
                            </td>
                            <td className="py-2 px-3 text-slate-300">
                              {totalFree} KB
                            </td>
                            <td className="py-2 px-3 text-slate-300">
                              {largestFree} KB
                            </td>
                            <td
                              className={`py-2 px-3 font-bold ${hasFrag ? "text-red-400" : "text-emerald-400"}`}
                            >
                              {hasFrag ? "YES" : "NO"}
                            </td>
                            <td
                              className={`py-2 px-3 font-bold ${failed > 0 ? "text-red-400" : "text-emerald-400"}`}
                            >
                              {failed}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── Stress Test Results ──────────────────────────────────────────── */}
        {mode === "stress" && stressResults && (
          <div className="bg-slate-900 rounded-lg border border-slate-800 p-4 space-y-4">
            <h2 className="text-xs font-mono text-slate-400 uppercase tracking-widest">
              ⚡ Stress Test — 10 Random Allocations (10–150 KB)
            </h2>
            {ALGORITHMS.map((algo) => {
              const data = stressResults[algo.key];
              const failed = data.log.filter((l) => l.type === "fail").length;
              const success = data.log.filter(
                (l) => l.type === "success",
              ).length;
              return (
                <div
                  key={algo.key}
                  className="border-b border-slate-800 pb-4 last:border-0 last:pb-0"
                >
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-xs font-mono font-bold text-white">
                      {algo.label}
                    </span>
                    <div className="flex gap-3 text-xs font-mono">
                      <span className="text-emerald-400">
                        ✓ {success} allocated
                      </span>
                      <span className="text-red-400">✗ {failed} failed</span>
                    </div>
                  </div>
                  <MemoryBar
                    pool={data.pool}
                    algorithmName=""
                    currentOp={null}
                    scanStates={{}}
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
