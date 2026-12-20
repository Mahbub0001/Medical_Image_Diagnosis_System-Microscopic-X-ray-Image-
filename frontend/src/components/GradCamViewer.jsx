import React, { useState, useRef, useEffect, useCallback } from "react";
import { useLanguage } from "../utils/i18n";

const ZOOM_LEVELS = [1, 1.5, 2, 3];

export default function GradCamViewer({
  src,
  alt = "Grad-CAM Activation Heatmap",
  filename = "gradcam-heatmap.png",
  compact = false,
  focusRegions = [],
}) {
  const { t } = useLanguage();
  const [viewMode, setViewMode] = useState("panel"); // "panel" | "overlay"
  const [opacity, setOpacity] = useState(55); // 0 - 100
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

  // Reset pan when returning to 1x
  useEffect(() => {
    if (zoom <= 1) {
      setPan({ x: 0, y: 0 });
    }
  }, [zoom]);

  // Reset view when image source changes
  useEffect(() => {
    resetView();
  }, [src, resetView]);

  // Non-passive wheel listener for smooth zoom without scrolling the page when zooming
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const handleWheel = (e) => {
      if (!e.ctrlKey && zoom === 1 && e.deltaY > 0) return;
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.25 : -0.25;
      setZoom((prev) => {
        const next = Math.min(3, Math.max(1, Number((prev + delta).toFixed(2))));
        return next;
      });
    };
    el.addEventListener("wheel", handleWheel, { passive: false });
    return () => el.removeEventListener("wheel", handleWheel);
  }, [zoom]);

  const handleImageLoad = (e) => {
    const { naturalWidth, naturalHeight } = e.currentTarget;
    if (naturalWidth && naturalHeight) {
      const ratio = naturalWidth / naturalHeight;
      setImgMeta({
        width: naturalWidth,
        height: naturalHeight,
        isThreePanel: ratio >= 2.2,
      });
    }
  };

  const handlePointerDown = (e) => {
    if (zoom <= 1) return;
    e.preventDefault();
    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y,
    };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e) => {
    if (!isDragging) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setPan({
      x: dragStartRef.current.panX + dx,
      y: dragStartRef.current.panY + dy,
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
    <div
      className="gradcam-viewer"
      style={{
        border: "1px solid var(--border)",
        borderRadius: "12px",
        background: "var(--card-solid, #0f172a)",
        overflow: "hidden",
      }}
    >
      {/* Top Toolbar: View Mode Tabs + Zoom + Download */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "8px",
          padding: compact ? "8px 10px" : "10px 12px",
          borderBottom: "1px solid var(--border)",
          background: "var(--hover-bg, rgba(255,255,255,0.03))",
        }}
      >
        {/* View Mode Tabs */}
        <div
          role="tablist"
          aria-label={t("gradcam_view_mode", "Grad-CAM view mode")}
          style={{
            display: "inline-flex",
            padding: "3px",
            borderRadius: "8px",
            background: "var(--input-bg, rgba(15, 23, 42, 0.5))",
            border: "1px solid var(--border)",
            gap: "2px",
          }}
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === "panel"}
            onClick={() => {
              setViewMode("panel");
              resetView();
            }}
            style={{
              padding: "5px 10px",
              fontSize: "0.78rem",
              fontWeight: 600,
              borderRadius: "6px",
              border: "none",
              cursor: "pointer",
              background: viewMode === "panel" ? "var(--primary, #0891b2)" : "transparent",
              color: viewMode === "panel" ? "#ffffff" : "var(--muted)",
              transition: "background 0.15s ease, color 0.15s ease",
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
            onClick={() => {
              setViewMode("overlay");
              resetView();
            }}
            style={{
              padding: "5px 10px",
              fontSize: "0.78rem",
              fontWeight: 600,
              borderRadius: "6px",
              border: "none",
              cursor: "pointer",
              background: viewMode === "overlay" ? "var(--primary, #0891b2)" : "transparent",
              color: viewMode === "overlay" ? "#ffffff" : "var(--muted)",
              transition: "background 0.15s ease, color 0.15s ease",
            }}
          >
            {t("gradcam_interactive_overlay", "Interactive Overlay")}
          </button>
        </div>

        {/* Zoom Controls + Download */}
        <div style={{ display: "flex", alignItems: "center", gap: "4px", flexWrap: "wrap" }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              borderRadius: "8px",
              border: "1px solid var(--border)",
              background: "var(--input-bg, rgba(15, 23, 42, 0.5))",
              padding: "2px",
              gap: "2px",
            }}
          >
            {ZOOM_LEVELS.map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setZoom(lvl)}
                aria-label={`Zoom ${lvl}x`}
                style={{
                  padding: "4px 7px",
                  fontSize: "0.74rem",
                  fontWeight: 600,
                  borderRadius: "6px",
                  border: "none",
                  cursor: "pointer",
                  background: zoom === lvl ? "var(--primary, #0891b2)" : "transparent",
                  color: zoom === lvl ? "#ffffff" : "var(--muted)",
                }}
              >
                {lvl}x
              </button>
            ))}
            {(zoom !== 1 || pan.x !== 0 || pan.y !== 0) && (
              <button
                type="button"
                onClick={resetView}
                title={t("gradcam_reset_zoom", "Reset zoom & pan")}
                aria-label={t("gradcam_reset_zoom", "Reset zoom & pan")}
                style={{
                  padding: "4px 7px",
                  fontSize: "0.74rem",
                  fontWeight: 600,
                  borderRadius: "6px",
                  border: "none",
                  cursor: "pointer",
                  background: "transparent",
                  color: "var(--heading)",
                }}
              >
                {t("reset", "Reset")}
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={handleDownload}
            disabled={downloading}
            title={t("gradcam_download", "Download Heatmap")}
            aria-label={t("gradcam_download", "Download Heatmap")}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "5px",
              padding: "5px 10px",
              fontSize: "0.76rem",
              fontWeight: 600,
              borderRadius: "8px",
              border: "1px solid var(--border)",
              background: "var(--card, transparent)",
              color: "var(--heading)",
              cursor: downloading ? "wait" : "pointer",
            }}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
            </svg>
            <span>{downloading ? t("downloading", "Saving...") : t("download", "Save")}</span>
          </button>
        </div>
      </div>

      {/* Opacity Slider Bar (Interactive Overlay mode) */}
      {viewMode === "overlay" && imgMeta.isThreePanel && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
            padding: "8px 14px",
            borderBottom: "1px solid var(--border)",
            background: "var(--hover-bg, rgba(255,255,255,0.02))",
            fontSize: "0.8rem",
          }}
        >
          <span style={{ color: "var(--label-color, var(--text))", fontWeight: 600, whiteSpace: "nowrap" }}>
            {t("gradcam_overlay_opacity", "Activation Opacity")}:
          </span>
          <input
            type="range"
            min="0"
            max="100"
            value={opacity}
            onChange={(e) => setOpacity(Number(e.target.value))}
            aria-label={t("gradcam_overlay_opacity", "Activation Opacity")}
            style={{
              flex: 1,
              accentColor: "var(--primary, #0891b2)",
              cursor: "pointer",
            }}
          />
          <span
            style={{
              minWidth: "38px",
              textAlign: "right",
              fontWeight: 700,
              color: "var(--primary, #0891b2)",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {opacity}%
          </span>
        </div>
      )}

      {/* Image Viewport with Zoom & Pan */}
      <div
        ref={viewportRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={{
          position: "relative",
          overflow: "hidden",
          background: "#090e17",
          cursor: zoom > 1 ? (isDragging ? "grabbing" : "grab") : "default",
          touchAction: zoom > 1 ? "none" : "pan-y",
          userSelect: "none",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          minHeight: compact ? "160px" : "200px",
        }}
      >
        <div
          style={{
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
            transformOrigin: "center center",
            transition: isDragging ? "none" : "transform 0.15s ease-out",
            width: viewMode === "overlay" && imgMeta.isThreePanel ? "min(100%, 340px)" : "100%",
          }}
        >
          {viewMode === "panel" || !imgMeta.isThreePanel ? (
            <img
              src={src}
              alt={alt}
              onLoad={handleImageLoad}
              draggable={false}
              style={{
                width: "100%",
                height: "auto",
                display: "block",
                objectFit: "contain",
              }}
            />
          ) : (
            <div
              style={{
                position: "relative",
                width: "100%",
                aspectRatio: panelAspect,
                overflow: "hidden",
                margin: "0 auto",
              }}
            >
              {/* Left Panel: Original Input */}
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
              {/* Middle Panel: Activation Map overlaid */}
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

              {/* Focus Regions Bounding Boxes Overlay (Tier A) */}
              {focusRegions && focusRegions.length > 0 && viewMode === "overlay" && (
                <div
                  style={{
                    position: "absolute",
                    top: 0,
                    left: "-100%",
                    width: "300%",
                    height: "100%",
                    pointerEvents: "none",
                  }}
                >
                  {focusRegions.map((reg, idx) => (
                    <div
                      key={idx}
                      title={`Focus Region #${idx + 1} (Score: ${(reg.score * 100).toFixed(1)}%)`}
                      style={{
                        position: "absolute",
                        left: `${(reg.x / 3) * 100}%`,
                        top: `${reg.y * 100}%`,
                        width: `${(reg.w / 3) * 100}%`,
                        height: `${reg.h * 100}%`,
                        border: "2px dashed #f59e0b",
                        background: "rgba(245, 158, 11, 0.18)",
                        borderRadius: "4px",
                        boxSizing: "border-box",
                      }}
                    >
                      <span
                        style={{
                          position: "absolute",
                          top: "-18px",
                          left: "0",
                          background: "#f59e0b",
                          color: "#0f172a",
                          fontSize: "0.6rem",
                          fontWeight: 700,
                          padding: "1px 4px",
                          borderRadius: "3px",
                          whiteSpace: "nowrap",
                        }}
                      >
                        #{idx + 1} {(reg.score * 100).toFixed(0)}%
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Zoom Hint Badge */}
        {zoom > 1 && (
          <div
            style={{
              position: "absolute",
              bottom: "8px",
              right: "8px",
              padding: "3px 8px",
              borderRadius: "6px",
              background: "rgba(9, 14, 23, 0.78)",
              color: "#e2e8f0",
              fontSize: "0.72rem",
              fontWeight: 600,
              pointerEvents: "none",
              border: "1px solid rgba(255,255,255,0.12)",
            }}
          >
            {zoom}x · {t("gradcam_drag_pan", "Drag to pan")}
          </div>
        )}
      </div>

      {/* Footer Caption */}
      <div
        style={{
          padding: "7px 12px",
          fontSize: "0.76rem",
          color: "var(--muted)",
          textAlign: "center",
          borderTop: "1px solid var(--border)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: "8px",
          flexWrap: "wrap",
        }}
      >
        {viewMode === "panel" && imgMeta.isThreePanel ? (
          <span>{t("gradcam_caption_3panel", "Input Image | Activation Map | Grad-CAM Overlay")}</span>
        ) : viewMode === "overlay" && imgMeta.isThreePanel ? (
          <span>{t("gradcam_caption_overlay", "Interactive Input + Activation Overlay (drag slider to inspect)")}</span>
        ) : (
          <span>{t("gradcam_caption_single", "Grad-CAM Explainability Map")}</span>
        )}
      </div>
    </div>
  );
}
