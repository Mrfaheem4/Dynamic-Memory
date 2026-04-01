// Given a pool and a request, generate a list of scan frames
// Each frame = { blockStates: { blockId: 'scanning'|'candidate'|'selected'|'rejected'|'idle' }, label: string }

export const getScanFrames = (algoKey, pool, request) => {
  const frames = [];

  if (request.type === "deallocate") {
    const block = pool.find((b) => b.pid === request.pid);
    if (block) {
      frames.push({
        blockStates: { [block.id]: "selected" },
        label: `Deallocating P${request.pid} from Block ${block.id}`,
      });
    }
    return frames;
  }

  // For allocation — build scan frames per algorithm
  if (algoKey === "firstFit") {
    // Scan from start, stop at first fit
    for (let i = 0; i < pool.length; i++) {
      const b = pool[i];
      if (b.status !== "free") continue;

      // scanning frame
      frames.push({
        blockStates: { [b.id]: "scanning" },
        label: `First-Fit: checking Block ${b.id} (${b.size}KB)...`,
      });

      if (b.size >= request.size) {
        // found it — selected frame
        frames.push({
          blockStates: { [b.id]: "selected" },
          label: `First-Fit: Block ${b.id} fits! Allocating P${request.pid} here.`,
        });
        return frames;
      } else {
        // too small — rejected frame
        frames.push({
          blockStates: { [b.id]: "rejected" },
          label: `First-Fit: Block ${b.id} too small (${b.size}KB < ${request.size}KB)`,
        });
      }
    }
    // no block found
    frames.push({
      blockStates: {},
      label: `First-Fit: No block found for P${request.pid} (${request.size}KB) — FAILED`,
    });
    return frames;
  }

  if (algoKey === "nextFit") {
    // Same as first fit visually — just label says Next-Fit
    for (let i = 0; i < pool.length; i++) {
      const b = pool[i];
      if (b.status !== "free") continue;
      frames.push({
        blockStates: { [b.id]: "scanning" },
        label: `Next-Fit: checking Block ${b.id} (${b.size}KB) from last position...`,
      });
      if (b.size >= request.size) {
        frames.push({
          blockStates: { [b.id]: "selected" },
          label: `Next-Fit: Block ${b.id} fits! Allocating P${request.pid} here.`,
        });
        return frames;
      } else {
        frames.push({
          blockStates: { [b.id]: "rejected" },
          label: `Next-Fit: Block ${b.id} too small`,
        });
      }
    }
    frames.push({
      blockStates: {},
      label: `Next-Fit: No block found — FAILED`,
    });
    return frames;
  }

  if (algoKey === "bestFit") {
    // Scan ALL blocks, mark candidates, then select the smallest candidate
    let bestId = -1;
    let bestSize = Infinity;

    for (let i = 0; i < pool.length; i++) {
      const b = pool[i];
      if (b.status !== "free") continue;
      frames.push({
        blockStates: { [b.id]: "scanning" },
        label: `Best-Fit: checking Block ${b.id} (${b.size}KB)...`,
      });
      if (b.size >= request.size) {
        if (b.size < bestSize) {
          bestSize = b.size;
          bestId = b.id;
        }
        frames.push({
          blockStates: { [b.id]: "candidate" },
          label: `Best-Fit: Block ${b.id} is a candidate (${b.size}KB)`,
        });
      } else {
        frames.push({
          blockStates: { [b.id]: "rejected" },
          label: `Best-Fit: Block ${b.id} too small`,
        });
      }
    }

    if (bestId !== -1) {
      frames.push({
        blockStates: { [bestId]: "selected" },
        label: `Best-Fit: Block ${bestId} is the best fit (smallest sufficient). Allocating P${request.pid}.`,
      });
    } else {
      frames.push({
        blockStates: {},
        label: `Best-Fit: No block found — FAILED`,
      });
    }
    return frames;
  }

  if (algoKey === "worstFit") {
    // Scan ALL blocks, mark candidates, then select the largest
    let worstId = -1;
    let worstSize = -1;

    for (let i = 0; i < pool.length; i++) {
      const b = pool[i];
      if (b.status !== "free") continue;
      frames.push({
        blockStates: { [b.id]: "scanning" },
        label: `Worst-Fit: checking Block ${b.id} (${b.size}KB)...`,
      });
      if (b.size >= request.size) {
        if (b.size > worstSize) {
          worstSize = b.size;
          worstId = b.id;
        }
        frames.push({
          blockStates: { [b.id]: "candidate" },
          label: `Worst-Fit: Block ${b.id} is a candidate (${b.size}KB)`,
        });
      } else {
        frames.push({
          blockStates: { [b.id]: "rejected" },
          label: `Worst-Fit: Block ${b.id} too small`,
        });
      }
    }

    if (worstId !== -1) {
      frames.push({
        blockStates: { [worstId]: "selected" },
        label: `Worst-Fit: Block ${worstId} is the worst fit (largest block). Allocating P${request.pid}.`,
      });
    } else {
      frames.push({
        blockStates: {},
        label: `Worst-Fit: No block found — FAILED`,
      });
    }
    return frames;
  }

  return frames;
};
