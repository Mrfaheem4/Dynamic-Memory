// SPLIT: if leftover space after allocation is > 20KB,
// split it into a new free block
export const splitBlock = (pool, blockId, requestedSize) => {
  const block = pool[blockId];
  const leftover = block.size - requestedSize;

  if (leftover > 20) {
    // shrink the allocated block to exactly what was requested
    block.size = requestedSize;

    // create a brand new free block with the leftover
    const newBlock = {
      id: pool.length,
      start: block.start + requestedSize,
      size: leftover,
      status: "free",
      pid: null,
    };
    pool.splice(blockId + 1, 0, newBlock);

    // re-assign IDs so they stay sequential
    pool.forEach((b, i) => (b.id = i));
  }
};

// MERGE (Coalesce): after a deallocation, scan for
// adjacent free blocks and merge them
export const mergeBlocks = (pool) => {
  const log = [];
  let i = 0;

  while (i < pool.length - 1) {
    const current = pool[i];
    const next = pool[i + 1];

    if (current.status === "free" && next.status === "free") {
      log.push(
        `Merged Block ${current.id} (${current.size}KB) + Block ${next.id} (${next.size}KB) → ${current.size + next.size}KB`,
      );
      current.size += next.size; // absorb next block's size
      pool.splice(i + 1, 1); // remove the next block
      pool.forEach((b, idx) => (b.id = idx)); // re-index
      // don't increment i — check the new neighbor too
    } else {
      i++;
    }
  }

  return log; // we'll display these merge messages in the UI
};
