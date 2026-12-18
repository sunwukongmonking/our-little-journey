export function wrapIndex(index, length) {
  if (!Number.isFinite(length) || length <= 0) return 0;
  return ((index % length) + length) % length;
}

export function stepIndex(index, delta, length) {
  if (!Number.isFinite(length) || length <= 0) return 0;
  return wrapIndex(index + delta, length);
}
