export const initialMemoryPool = [
  { id: 0, start: 0, size: 100, status: "free", pid: null },
  { id: 1, start: 100, size: 200, status: "free", pid: null },
  { id: 2, start: 300, size: 50, status: "free", pid: null },
  { id: 3, start: 350, size: 300, status: "free", pid: null },
  { id: 4, start: 650, size: 74, status: "free", pid: null },
  { id: 5, start: 724, size: 150, status: "free", pid: null },
  { id: 6, start: 874, size: 60, status: "free", pid: null },
  { id: 7, start: 934, size: 40, status: "free", pid: null },
  { id: 8, start: 974, size: 30, status: "free", pid: null },
  { id: 9, start: 1004, size: 20, status: "free", pid: null },
];

// Total = 1024 KB

export const deepCopy = (pool) => JSON.parse(JSON.stringify(pool));
