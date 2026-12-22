/** Pipe ports are clockwise from north. */
const size = 4;
const offset = [-size, 1, size, -1];
export function adjacent(index:number, direction:number) {
  const next = index + offset[direction];
  if (next < 0 || next >= size*size) return -1;
  if (direction % 2 && Math.floor(index/size) !== Math.floor(next/size)) return -1;
  return next;
}
export function ports(tile:number, turns:number) {
  return ((tile << (turns % 4)) | (tile >> (4 - turns % 4))) & 15;
}
export function water(tiles:number[], turns:number[]) {
  const wet = new Set<number>();
  const queue = (ports(tiles[0],turns[0]) & 8) ? [0] : [];
  while (queue.length) {
    const index = queue.pop()!;
    if (wet.has(index)) continue;
    wet.add(index);
    for (let d=0;d<4;d++) {
      const next = adjacent(index,d);
      if (next >= 0 && !wet.has(next) && (ports(tiles[index],turns[index]) & (1<<d)) &&
        (ports(tiles[next],turns[next]) & (1<<((d+2)%4)))) queue.push(next);
    }
  }
  return {wet, won:wet.has(15) && Boolean(ports(tiles[15],turns[15]) & 2)};
}
export function newField() {
  // A randomized depth-first path guarantees every puzzle has a solution.
  const path = [0], visited = new Set(path);
  while (path[path.length-1] !== 15) {
    const current = path[path.length-1];
    const choices = [0,1,2,3].map(d=>adjacent(current,d)).filter(n=>n>=0 && !visited.has(n));
    if (!choices.length) { path.pop(); continue; }
    const next = choices[Math.floor(Math.random()*choices.length)];
    path.push(next); visited.add(next);
  }
  const tiles = Array<number>(16).fill(0);
  path.forEach((index,i) => {
    const incoming = i ? offset.indexOf(path[i-1]-index) : 3;
    const outgoing = i+1<path.length ? offset.indexOf(path[i+1]-index) : 1;
    tiles[index] = (1<<incoming) | (1<<outgoing);
  });
  const turns = tiles.map(()=>Math.floor(Math.random()*4));
  while (ports(tiles[0],turns[0]) & 8) turns[0]++;
  return {tiles,turns,moves:0};
}
