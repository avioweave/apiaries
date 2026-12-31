// Presentation sizing only; actual hive dimensions remain in metres.
export function inspectionCameraDistance(size, aspect) {
  const radius = Math.max(size.x, size.z, size.y * 1.15, 0.75);
  return radius * (aspect < 1.2 ? 1.65 : 1.4);
}

export function sceneCountLabel(mode, plannedCount) {
  if (mode === 'inspection') return 'Open super · one hive';
  if (mode === 'topbar') return 'Top-bar hive · removable roof';
  if (mode === 'single') return 'One detailed hive';
  return `${plannedCount} hives`;
}
