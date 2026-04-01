import { deepCopy } from "./memoryPool.js";
import { splitBlock, mergeBlocks } from "./helpers.js";

export const nextFit = (initialPool, requests) => {
  const pool = deepCopy(initialPool);
  const log = [];
  let lastIndex = 0;

  for (const req of requests) {
    if (req.type === "allocate") {
      let allocated = false;
      const n = pool.length;

      // scan from lastIndex, wrap around using modulo
      for (let count = 0; count < n; count++) {
        const i = (lastIndex + count) % n;
        if (pool[i].status === "free" && pool[i].size >= req.size) {
          splitBlock(pool, i, req.size);
          pool[i].status = "allocated";
          pool[i].pid = req.pid;
          lastIndex = i + 1; // next search starts AFTER this block
          log.push({
            type: "success",
            msg: `[Next-Fit] P${req.pid} (${req.size}KB) → Block ${pool[i].id} at ${pool[i].start}KB`,
          });
          allocated = true;
          break;
        }
      }

      if (!allocated) {
        log.push({
          type: "fail",
          msg: `[Next-Fit] P${req.pid} (${req.size}KB) → FAILED: no sufficient block`,
        });
      }
    } else if (req.type === "deallocate") {
      const block = pool.find((b) => b.pid === req.pid);
      if (block) {
        block.status = "free";
        block.pid = null;
        log.push({
          type: "info",
          msg: `[Next-Fit] P${req.pid} deallocated Block ${block.id}`,
        });
        const mergeLog = mergeBlocks(pool);
        mergeLog.forEach((m) => log.push({ type: "merge", msg: m }));
      }
    }
  }

  return { pool, log };
};
