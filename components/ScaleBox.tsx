"use client";

import { useEffect, useRef, useState } from "react";

/** Renders fixed-size children (e.g. a 1080px card) scaled to the container width. */
export default function ScaleBox({ w, h, children, className }: { w: number; h: number; children: React.ReactNode; className?: string }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setScale(entry.contentRect.width / w));
    ro.observe(el);
    return () => ro.disconnect();
  }, [w]);

  return (
    <div
      ref={wrap}
      className={className}
      style={{ width: "100%", height: scale ? h * scale : undefined, aspectRatio: scale ? undefined : `${w} / ${h}`, position: "relative" }}
    >
      <div
        style={{
          width: w,
          height: h,
          transform: `scale(${scale})`,
          transformOrigin: "top left",
          position: "absolute",
          top: 0,
          left: 0,
          visibility: scale ? "visible" : "hidden",
        }}
      >
        {children}
      </div>
    </div>
  );
}
