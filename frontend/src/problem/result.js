// What both canvas views draw for a run's overlay (FRONTEND.md 5.5).

// Why a helper: both canvases draw one overlay, and with Traffic on they must swap the same thing (the parts' load colours for the verdict's failure colours), so the
// choice lives here once. Traffic is only possible when the overlay carries load figures; without them the overlay is returned as it is.
export const drawnOverlay = (overlay, traffic) => (traffic && overlay && overlay.traffic ? { ...overlay, nodes: overlay.traffic.nodes } : overlay)
