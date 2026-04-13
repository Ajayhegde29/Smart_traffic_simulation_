export function matchLane(prev, curr, forward) {
  const prevPos = [];
  const currPos = [];
  for (let k = 0; k < curr.length; k++) {
    if (prev && prev[k]) prevPos.push(k);
    if (curr[k]) currPos.push(k);
  }
  const pairs = [];
  const n = Math.min(prevPos.length, currPos.length);
  if (forward) {
    for (let i = 0; i < n; i++) {
      const pk = prevPos[prevPos.length - 1 - i];
      const ck = currPos[currPos.length - 1 - i];
      pairs.push([ck < pk ? null : pk, ck]);
    }
    const spawnedCount = currPos.length - n;
    for (let i = 0; i < spawnedCount; i++) pairs.push([null, currPos[i]]);
  } else {
    for (let i = 0; i < n; i++) {
      const pk = prevPos[i];
      const ck = currPos[i];
      pairs.push([ck > pk ? null : pk, ck]);
    }
    const spawnedCount = currPos.length - n;
    for (let i = 0; i < spawnedCount; i++) pairs.push([null, currPos[currPos.length - 1 - i]]);
  }
  return pairs;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}
