import React, { useMemo, useRef, useState, useEffect } from "react";

import { centerOffset, clampOffset, coverSize } from "./geometry.mjs";

const KEY_STEP = 20;

const KEY_DELTAS = new Map([
  ["ArrowUp", { x: 0, y: -KEY_STEP }],
  ["ArrowDown", { x: 0, y: KEY_STEP }],
  ["ArrowLeft", { x: -KEY_STEP, y: 0 }],
  ["ArrowRight", { x: KEY_STEP, y: 0 }]
]);

const CONTAINER_BASE_STYLE = {
  overflow: "hidden",
  position: "relative",
  backgroundColor: "#f0f0f0"
};

const IMAGE_BASE_STYLE = {
  position: "absolute",
  left: 0,
  top: 0,
  userSelect: "none",
  objectFit: "fill",
  touchAction: "none"
};

const ImageCropView = ({
  src,
  alt = "Croppable image",
  containerWidth = 800,
  containerHeight = 400,
  isEditing = false,
  zoom = 1,
  onOffsetChange,
  onLoad,
  onError
}) => {
  const [natural, setNatural] = useState(null);
  // null until the viewer pans, so the image starts centred at any size or zoom.
  const [offset, setOffset] = useState(null);
  const [grab, setGrab] = useState(null);
  const containerRef = useRef(null);

  // The latest callbacks, so a new function identity never re-fires an effect.
  const callbacks = useRef({ onOffsetChange, onLoad, onError });

  useEffect(() => {
    callbacks.current = { onOffsetChange, onLoad, onError };
  });

  useEffect(() => {
    let cancelled = false;
    const image = new Image();

    image.onload = () => {
      if (cancelled) return;
      const size = { width: image.naturalWidth, height: image.naturalHeight };
      setNatural(size);
      setOffset(null);
      callbacks.current.onLoad?.(size);
    };

    image.onerror = (err) => {
      if (cancelled) return;
      if (callbacks.current.onError) {
        callbacks.current.onError(err);
      } else {
        console.error("ImageCropView: Failed to load image", src, err);
      }
    };

    image.src = src;

    return () => {
      cancelled = true;
    };
  }, [src]);

  const size = useMemo(
    () => coverSize(natural, containerWidth, containerHeight, zoom),
    [natural, containerWidth, containerHeight, zoom]
  );

  const clampToContainer = (nextOffset) =>
    clampOffset(nextOffset, size, containerWidth, containerHeight);

  const view = clampToContainer(offset ?? centerOffset(size, containerWidth, containerHeight));

  const moveTo = (x, y) => setOffset(clampToContainer({ x, y }));

  // Report the effective offset, which is the clamped one, on every change
  // including the initial centred position.
  useEffect(() => {
    callbacks.current.onOffsetChange?.(view);
  }, [view.x, view.y]);

  const handlePointerDown = (e) => {
    if (!isEditing) return;

    e.preventDefault();
    containerRef.current?.focus();
    // jsdom, where consumers run their tests, has no pointer capture.
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setGrab({ pointerId: e.pointerId, originX: e.clientX - view.x, originY: e.clientY - view.y });
  };

  const handlePointerMove = (e) => {
    if (!grab || e.pointerId !== grab.pointerId) return;

    moveTo(e.clientX - grab.originX, e.clientY - grab.originY);
  };

  const handlePointerEnd = (e) => {
    if (!grab || e.pointerId !== grab.pointerId) return;

    setGrab(null);
  };

  const handleKeyDown = (e) => {
    const delta = isEditing ? KEY_DELTAS.get(e.key) : undefined;
    if (!delta) return;

    e.preventDefault();
    moveTo(view.x + delta.x, view.y + delta.y);
  };

  return (
    <div
      ref={containerRef}
      role={isEditing ? "application" : undefined}
      aria-label={isEditing ? "Image cropper" : undefined}
      aria-keyshortcuts={isEditing ? "ArrowUp ArrowDown ArrowLeft ArrowRight" : undefined}
      tabIndex={isEditing ? 0 : undefined}
      onKeyDown={handleKeyDown}
      style={{
        ...CONTAINER_BASE_STYLE,
        width: containerWidth,
        height: containerHeight,
        cursor: isEditing ? (grab ? "grabbing" : "grab") : "default"
      }}
    >
      <img
        src={src}
        alt={alt}
        style={{
          ...IMAGE_BASE_STYLE,
          width: size.width,
          height: size.height,
          transform: `translate3d(${view.x}px, ${view.y}px, 0)`,
          transition: grab ? "none" : "transform 0.1s ease",
          pointerEvents: isEditing ? "auto" : "none"
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        draggable={false}
      />
    </div>
  );
};

export default ImageCropView;
