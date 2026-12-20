import React, { useState, useRef, useEffect, useCallback } from "react";
import { useLanguage } from "../utils/i18n";

const ZOOM_LEVELS = [1, 1.5, 2, 3];
const REGION_COLORS = [
  { border: "#F59E0B", bg: "rgba(245, 158, 11, 0.22)", badgeText: "#0F172A" },
  { border: "#22D3EE", bg: "rgba(34, 211, 238, 0.20)", badgeText: "#0F172A" },
  { border: "#FB7185", bg: "rgba(251, 113, 133, 0.20)", badgeText: "#0F172A" },
];

function getRegionLabel(reg) {
  if (reg?.label) return reg.label;
  const cx = Number(reg?.x || 0) + Number(reg?.w || 0) / 2;
  const cy = Number(reg?.y || 0) + Number(reg?.h || 0) / 2;
  const vert = cy < 0.36 ? "upper" : cy > 0.64 ? "lower" : "mid";
  const horiz = cx < 0.36 ? "left" : cx > 0.64 ? "right" : "center";
  if (vert === "mid" && horiz === "center") return "center";
  if (horiz === "center") return `${vert}-center`;
  if (vert === "mid") return `mid-${horiz}`;
  return `${vert}-${horiz}`;
}

export default function GradCamViewer({
  src,
  alt = "Grad-CAM Activation Heatmap",
  filename = "gradcam-heatmap.png",
  compact = false,
  focusRegions = [],
  regionUnit = "RBC cluster",
}) {
  const { t } = useLanguage();
  const [viewMode, setViewMode] = useState("panel");
  const [opacity, setOpacity] = useState(55);
  const [showBoxes, setShowBoxes] = useState(true);
  const [activeRegionIdx, setActiveRegionIdx] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [imgMeta, setImgMeta] = useState({ width: 0, height: 0, isThreePanel: true });
  const [downloading, setDownloading] = useState(false);

  const viewportRef = useRef(null);
  const dragStartRef = useRef({ x: 0, y: 0, panX: 0, panY: 0 });

  const resetView = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  useEffect(() => {
    if (zoom <= 1) setPan({ x: 0, y: 0 });
  }, [zoom]);

  useEffect(() => {
    resetView();
    setActiveRegionIdx(null);
    setShowBoxes(true);
  }, [src, resetView]);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const handleWheel = (e) => {
      if (!e.ctrlKey && zoom === 1 && e.deltaY > 0) return;
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.25 : -0.25;
      setZoom((prev) => Math.min(3, Math.max(1, Number((prev + delta).toFixed(2)))));
    };
    el.addEventListener("wheel", handleWheel, { passive: false });
    return () => el.removeEventListener("wheel", handleWheel);
  }, [zoom]);

  const handleImageLoad = (e) => {
    const { naturalWidth, naturalHeight } = e.currentTarget;
    if (naturalWidth && naturalHeight) {
      setImgMeta({
        width: naturalWidth,
        height: naturalHeight,
        isThreePanel: naturalWidth / naturalHeight >= 2.2,
      });
    }
  };

  const handlePointerDown = (e) => {
    if (zoom <= 1) return;
    e.preventDefault();
    setIsDragging(true);
    dragStartRef.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e) => {
    if (!isDragging) return;
    setPan({
      x: dragStartRef.current.panX + (e.clientX - dragStartRef.current.x),
      y: dragStartRef.current.panY + (e.clientY - dragStartRef.current.y),
    });
  };

  const handlePointerUp = (e) => {
    if (!isDragging) return;
    setIsDragging(false);
    e.currentTarget.releasePointerCapture?.(e.pointerId);
  };

  const handleDownload = async () => {
    if (!src || downloading) return;
    setDownloading(true);
    try {
      const response = await fetch(src);
      if (!response.ok) throw new Error("Fetch failed");
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      window.open(src, "_blank", "noopener,noreferrer");
    } finally {
      setDownloading(false);
    }
  };

  if (!src) return null;

  const panelAspect =
    imgMeta.isThreePanel && imgMeta.width && imgMeta.height
      ? `${imgMeta.width / 3} / ${imgMeta.height}`
      : imgMeta.width && imgMeta.height
      ? `${imgMeta.width} / ${imgMeta.height}`
      : "1 / 1";

  return (
    <div className="gradcam-viewer">
      {/* Toolbar */}
      <div className="gradcam-toolbar">
        <div
          role="tablist"
          aria-label={t("gradcam_view_mode", "Grad-CAM view mode")}
          className="gradcam-segmented"
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === "panel"}
            className={`gradcam-seg-btn ${viewMode === "panel" ? "active" : ""}`}
            onClick={() => {
              setViewMode("panel");
              resetView();
            }}
          >
            {imgMeta.isThreePanel
              ? t("gradcam_3panel", "3-Panel View")
              : t("gradcam_full_view", "Full View")}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === "overlay"}
            className={`gradcam-seg-btn ${viewMode === "overlay" ? "active" : ""}`}
            onClick={() => {
              setViewMode("overlay");
              resetView();
            }}
          >
            {t("gradcam_interactive_overlay", "Interactive Overlay")}
          </button>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
          <div className="gradcam-segmented" role="group" aria-label="Zoom level">
            {ZOOM_LEVELS.map((lvl) => (
              <button
                key={lvl}
                type="button"
                aria-pressed={zoom === lvl}
                aria-label={`Zoom ${lvl}x`}
                className={`gradcam-seg-btn tabular-nums ${zoom === lvl ? "active" : ""}`}
                style={{ padding: "5px 9px" }}
                onClick={() => setZoom(lvl)}
              >
                {lvl}x
              </button>
            ))}
            {(zoom !== 1 || pan.x !== 0 || pan.y !== 0) && (
              <button
                type="button"
                className="gradcam-seg-btn"
                onClick={resetView}
                title={t("gradcam_reset_zoom", "Reset zoom and pan")}
              >
                {t("common.reset", "Reset")}
              </button>
            )}
          </div>

          <button
            type="button"
            className="secondary-btn secondary-btn--sm"
            onClick={handleDownload}
            disabled={downloading}
            aria-label={t("gradcam_download", "Download heatmap")}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
            </svg>
            <span>{downloading ? t("common.loading", "Saving...") : "Save"}</span>
          </button>
        </div>
      </div>

      {/* Opacity Slider Bar */}
      {viewMode === "overlay" && imgMeta.isThreePanel && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
            padding: "9px 14px",
            borderBottom: "1px solid var(--border)",
            background: "var(--surface-subtle)",
            fontSize: "0.82rem",
          }}
        >
          <label htmlFor="gradcam-opacity-slider" style={{ color: "var(--label-color)", fontWeight: 600, whiteSpace: "nowrap" }}>
            {t("gradcam_overlay_opacity", "Activation opacity")}
          </label>
          <input
            id="gradcam-opacity-slider"
            type="range"
            min="0"
            max="100"
            value={opacity}
            onChange={(e) => setOpacity(Number(e.target.value))}
            style={{ flex: 1 }}
          />
          <span className="tabular-nums" style={{ minWidth: "42px", textAlign: "right", fontWeight: 700, color: "var(--primary)" }}>
            {opacity}%
          </span>
        </div>
      )}

      {/* Stage */}
      <div
        ref={viewportRef}
        className="gradcam-stage"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={{
          cursor: zoom > 1 ? (isDragging ? "grabbing" : "grab") : "default",
          touchAction: zoom > 1 ? "none" : "pan-y",
          userSelect: "none",
          minHeight: compact ? "180px" : "240px",
        }}
      >
        <div
          style={{
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
            transformOrigin: "center center",
            transition: isDragging ? "none" : "transform 0.15s ease-out",
            width: viewMode === "overlay" && imgMeta.isThreePanel ? "min(100%, 380px)" : "100%",
          }}
        >
          {viewMode === "panel" || !imgMeta.isThreePanel ? (
            <img
              src={src}
              alt={alt}
              onLoad={handleImageLoad}
              draggable={false}
              style={{ width: "100%", height: "auto", display: "block", objectFit: "contain" }}
            />
          ) : (
            <div style={{ position: "relative", width: "100%", aspectRatio: panelAspect, overflow: "hidden", margin: "0 auto" }}>
              <img
                src={src}
                alt={`${alt} - Input`}
                onLoad={handleImageLoad}
                draggable={false}
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  width: "300%",
                  maxWidth: "none",
                  height: "100%",
                  objectFit: "cover",
                  objectPosition: "left center",
                  pointerEvents: "none",
                }}
              />
              <img
                src={src}
                alt={`${alt} - Activation`}
                draggable={false}
                style={{
                  position: "absolute",
                  top: 0,
                  left: "-100%",
                  width: "300%",
                  maxWidth: "none",
                  height: "100%",
                  objectFit: "cover",
                  objectPosition: "left center",
                  opacity: opacity / 100,
                  pointerEvents: "none",
                  transition: "opacity 0.08s linear",
                }}
              />

              {showBoxes && focusRegions && focusRegions.length > 0 && viewMode === "overlay" && (
                <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
                  {focusRegions.map((reg, idx) => {
                    const palette = REGION_COLORS[idx % REGION_COLORS.length];
                    const isFocused = activeRegionIdx === idx;
                    const isDimmed = activeRegionIdx !== null && activeRegionIdx !== idx;
                    const labelTop = reg.y < 0.08 ? "2px" : "-22px";
                    return (
                      <div
                        key={idx}
                        title={`Focus ${idx + 1}: ${getRegionLabel(reg)} ${regionUnit} (${(reg.score * 100).toFixed(0)}%)`}
                        style={{
                          position: "absolute",
                          left: `${reg.x * 100}%`,
                          top: `${reg.y * 100}%`,
                          width: `${reg.w * 100}%`,
                          height: `${reg.h * 100}%`,
                          border: `${isFocused ? 3 : 2}px ${isFocused ? "solid" : "dashed"} ${palette.border}`,
                          background: palette.bg,
                          borderRadius: "4px",
                          opacity: isDimmed ? 0.3 : 1,
                        }}
                      >
                        <span
                          className="tabular-nums"
                          style={{
                            position: "absolute",
                            top: labelTop,
                            left: 0,
                            background: palette.border,
                            color: palette.badgeText,
                            fontSize: "0.75rem",
                            fontWeight: 700,
                            padding: "1px 6px",
                            borderRadius: "4px",
                            whiteSpace: "nowrap",
                            lineHeight: 1.3,
                          }}
                        >
                          #{idx + 1} {(reg.score * 100).toFixed(0)}%
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {zoom > 1 && (
          <div
            className="tabular-nums"
            style={{
              position: "absolute",
              bottom: "10px",
              right: "10px",
              padding: "4px 10px",
              borderRadius: "6px",
              background: "rgba(9, 14, 23, 0.85)",
              color: "#F8FAFC",
              fontSize: "0.75rem",
              fontWeight: 600,
              pointerEvents: "none",
              border: "1px solid rgba(255,255,255,0.16)",
            }}
          >
            {zoom}x — {t("gradcam_drag_pan", "Drag to pan")}
          </div>
        )}
      </div>

      {/* Focus Region Chips */}
      {focusRegions && focusRegions.length > 0 && (
        <div
          style={{
            padding: "10px 12px",
            borderTop: "1px solid var(--border)",
            display: "flex",
            flexDirection: "column",
            gap: "8px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", flexWrap: "wrap" }}>
            <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--muted)" }}>
              {t("gradcam_focus_regions", "Top focus areas")}
            </span>
            <button
              type="button"
              aria-pressed={showBoxes}
              onClick={() => {
                setShowBoxes((v) => !v);
                if (!showBoxes && imgMeta.isThreePanel) setViewMode("overlay");
              }}
              className="secondary-btn secondary-btn--sm"
              style={{
                minHeight: "34px",
                padding: "3px 10px",
                fontSize: "0.75rem",
                background: showBoxes ? "var(--warning-soft)" : "var(--card)",
                borderColor: showBoxes ? "var(--warning-border)" : "var(--border)",
                color: showBoxes ? "var(--warning)" : "var(--muted)",
              }}
            >
              {showBoxes ? "Boxes on" : "Boxes off"}
            </button>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
            {focusRegions.map((reg, idx) => {
              const palette = REGION_COLORS[idx % REGION_COLORS.length];
              const isSelected = activeRegionIdx === idx && viewMode === "overlay";
              const pct = Math.round((Number(reg.score) || 0) * 100);
              const loc = getRegionLabel(reg);
              return (
                <button
                  key={idx}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => {
                    if (isSelected) {
                      setActiveRegionIdx(null);
                    } else {
                      setActiveRegionIdx(idx);
                      setShowBoxes(true);
                      if (imgMeta.isThreePanel) setViewMode("overlay");
                    }
                  }}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "7px",
                    minHeight: "34px",
                    padding: "5px 11px",
                    borderRadius: "var(--radius-pill)",
                    border: `1px solid ${palette.border}`,
                    background: isSelected ? palette.border : palette.bg,
                    color: isSelected ? palette.badgeText : "var(--heading)",
                    fontFamily: "inherit",
                    fontSize: "0.76rem",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      width: "8px",
                      height: "8px",
                      borderRadius: "50%",
                      background: isSelected ? palette.badgeText : palette.border,
                      flexShrink: 0,
                    }}
                  />
                  <span className="tabular-nums">
                    #{idx + 1}: {loc} {regionUnit} ({pct}%)
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Footer Caption */}
      <div
        style={{
          padding: "8px 12px",
          fontSize: "0.78rem",
          color: "var(--muted)",
          textAlign: "center",
          borderTop: "1px solid var(--border)",
          background: "var(--card)",
        }}
      >
        {viewMode === "panel" && imgMeta.isThreePanel
          ? t("gradcam_caption_3panel", "Input Image | Activation Map | Grad-CAM Overlay")
          : viewMode === "overlay" && imgMeta.isThreePanel
          ? t("gradcam_caption_overlay", "Interactive Input + Activation Overlay")
          : t("gradcam_caption_single", "Grad-CAM Explainability Map")}
      </div>
    </div>
  );
}
