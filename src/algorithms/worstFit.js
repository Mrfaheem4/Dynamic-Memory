import { deepCopy } from "./memoryPool.js";
import { splitBlock, mergeBlocks } from "./helpers.js";

export const worstFit = (initialPool, requests) => {
  const pool = deepCopy(initialPool);
  const log = [];

  for (const req of requests) {
    if (req.type === "allocate") {
      let worstIndex = -1;
      let worstSize = -1; // start with impossibly small

      // scan ALL blocks, track the LARGEST one
      for (let i = 0; i < pool.length; i++) {
        if (pool[i].status === "free" && pool[i].size >= req.size) {
          if (pool[i].size > worstSize) {
            worstSize = pool[i].size;
            worstIndex = i;
          }
        }
      }

      if (worstIndex !== -1) {
        splitBlock(pool, worstIndex, req.size);
        pool[worstIndex].status = "allocated";
        pool[worstIndex].pid = req.pid;
        log.push({
          type: "success",
          msg: `[Worst-Fit] P${req.pid} (${req.size}KB) → Block ${pool[worstIndex].id} at ${pool[worstIndex].start}KB`,
        });
      } else {
        log.push({
          type: "fail",
          msg: `[Worst-Fit] P${req.pid} (${req.size}KB) → FAILED: no sufficient block`,
        });
      }
    } else if (req.type === "deallocate") {
      const block = pool.find((b) => b.pid === req.pid);
      if (block) {
        block.status = "free";
        block.pid = null;
        log.push({
          type: "info",
          msg: `[Worst-Fit] P${req.pid} deallocated Block ${block.id}`,
        });
        const mergeLog = mergeBlocks(pool);
        mergeLog.forEach((m) => log.push({ type: "merge", msg: m }));
      }
    }
  }

  return { pool, log };
};
