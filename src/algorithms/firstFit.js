import { deepCopy } from "./memoryPool.js";
import { splitBlock, mergeBlocks } from "./helpers.js";

export const firstFit = (initialPool, requests) => {
  const pool = deepCopy(initialPool);
  const log = [];

  for (const req of requests) {
    if (req.type === "allocate") {
      // scan from the START every single time — that's what makes it First-Fit
      let allocated = false;

      for (let i = 0; i < pool.length; i++) {
        if (pool[i].status === "free" && pool[i].size >= req.size) {
          splitBlock(pool, i, req.size);
          pool[i].status = "allocated";
          pool[i].pid = req.pid;
          log.push({
            type: "success",
            msg: `[First-Fit] P${req.pid} (${req.size}KB) → Block ${pool[i].id} at ${pool[i].start}KB`,
          });
          allocated = true;
          break; // stop at FIRST fit — don't look further
        }
      }

      if (!allocated) {
        log.push({
          type: "fail",
          msg: `[First-Fit] P${req.pid} (${req.size}KB) → FAILED: no sufficient block`,
        });
      }
    } else if (req.type === "deallocate") {
      const block = pool.find((b) => b.pid === req.pid);
      if (block) {
        block.status = "free";
        block.pid = null;
        log.push({
          type: "info",
          msg: `[First-Fit] P${req.pid} deallocated Block ${block.id}`,
        });
        const mergeLog = mergeBlocks(pool);
        mergeLog.forEach((m) => log.push({ type: "merge", msg: m }));
      }
    }
  }

  return { pool, log };
};
