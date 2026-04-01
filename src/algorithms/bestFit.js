import { deepCopy } from "./memoryPool.js";
import { splitBlock, mergeBlocks } from "./helpers.js";

export const bestFit = (initialPool, requests) => {
  const pool = deepCopy(initialPool);
  const log = [];

  for (const req of requests) {
    if (req.type === "allocate") {
      let bestIndex = -1;
      let bestSize = Infinity; // start with impossibly large

      // scan ALL blocks, track the smallest sufficient one
      for (let i = 0; i < pool.length; i++) {
        if (pool[i].status === "free" && pool[i].size >= req.size) {
          if (pool[i].size < bestSize) {
            bestSize = pool[i].size;
            bestIndex = i;
          }
        }
      }

      if (bestIndex !== -1) {
        splitBlock(pool, bestIndex, req.size);
        pool[bestIndex].status = "allocated";
        pool[bestIndex].pid = req.pid;
        log.push({
          type: "success",
          msg: `[Best-Fit] P${req.pid} (${req.size}KB) → Block ${pool[bestIndex].id} at ${pool[bestIndex].start}KB`,
        });
      } else {
        log.push({
          type: "fail",
          msg: `[Best-Fit] P${req.pid} (${req.size}KB) → FAILED: no sufficient block`,
        });
      }
    } else if (req.type === "deallocate") {
      const block = pool.find((b) => b.pid === req.pid);
      if (block) {
        block.status = "free";
        block.pid = null;
        log.push({
          type: "info",
          msg: `[Best-Fit] P${req.pid} deallocated Block ${block.id}`,
        });
        const mergeLog = mergeBlocks(pool);
        mergeLog.forEach((m) => log.push({ type: "merge", msg: m }));
      }
    }
  }

  return { pool, log };
};
