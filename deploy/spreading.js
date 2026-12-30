export async function hasSpread({ missing, pause, quietRounds, mostRounds }) {
  let quiet = 0;
  for (let round = 1; round <= mostRounds; round++) {
    quiet = (await missing()).length === 0 ? quiet + 1 : 0;
    if (quiet === quietRounds) return true;
    await pause();
  }
  return false;
}
