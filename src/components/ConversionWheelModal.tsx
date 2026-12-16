"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ConversionOption,
  getConversionOptionsForFile,
  getShortTypeBadge,
} from "@/lib/file-converter";

interface ConversionWheelModalProps {
  file: File | null;
  converting: boolean;
  onSelectTarget: (targetId: string) => void;
  onClose: () => void;
}

const SIZE = 360;
const CX = SIZE / 2;
const CY = SIZE / 2;
const INNER_R = 62;
const OUTER_R = 166;
const ACTIVE_PUSH = 8;

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeAnnularSector(
  cx: number,
  cy: number,
  innerR: number,
  outerR: number,
  startDeg: number,
  endDeg: number
): string {
  const p1 = polarToCartesian(cx, cy, outerR, startDeg);
  const p2 = polarToCartesian(cx, cy, outerR, endDeg);
  const p3 = polarToCartesian(cx, cy, innerR, endDeg);
  const p4 = polarToCartesian(cx, cy, innerR, startDeg);
  const largeArc = endDeg - startDeg > 180 ? 1 : 0;

  return [
    `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
    `A ${outerR} ${outerR} 0 ${largeArc} 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
    `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
    `A ${innerR} ${innerR} 0 ${largeArc} 0 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
    "Z",
  ].join(" ");
}

export function ConversionWheelModal({
  file,
  converting,
  onSelectTarget,
  onClose,
}: ConversionWheelModalProps) {
  const wheelRef = useRef<SVGSVGElement | null>(null);
  const [activeIndex, setActiveIndex] = useState<number>(0);

  const options: ConversionOption[] = useMemo(() => {
    if (!file) return [];
    return getConversionOptionsForFile(file);
  }, [file]);

  useEffect(() => {
    setActiveIndex(0);
  }, [file]);

  useEffect(() => {
    if (!file) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (converting) return;
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((prev) => (prev + 1) % options.length);
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((prev) => (prev - 1 + options.length) % options.length);
      } else if (e.key === "Enter" && options[activeIndex]) {
        e.preventDefault();
        onSelectTarget(options[activeIndex].id);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [file, converting, options, activeIndex, onSelectTarget, onClose]);

  if (!file || options.length === 0) return null;

  const sliceSpan = 360 / options.length;
  const gapDeg = options.length > 2 ? 2.4 : 4;
  const activeOption = options[activeIndex] ?? options[0];
  const shortBadge = getShortTypeBadge(file);

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (converting || !wheelRef.current) return;
    const rect = wheelRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const dx = e.clientX - centerX;
    const dy = e.clientY - centerY;
    const dist = Math.hypot(dx, dy);
    // Ignore when pointer rests inside the inner hub
    if (dist < (INNER_R * rect.width) / SIZE) return;

    // Angle starting at 12 o'clock (-90deg), clockwise [0, 360)
    let deg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
    if (deg < 0) deg += 360;
    const adjusted = (deg + sliceSpan / 2) % 360;
    const idx = Math.floor(adjusted / sliceSpan) % options.length;
    setActiveIndex(idx);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Convert ${file.name}`}
      onClick={() => {
        if (!converting) onClose();
      }}
      className="fixed inset-0 z-[110] bg-black/45 backdrop-blur-xs flex flex-col items-center justify-center p-4 select-none"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-fade-slide relative flex flex-col items-center"
      >
        <svg
          ref={wheelRef}
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          onPointerMove={handlePointerMove}
          className="w-[min(88vw,360px)] h-[min(88vw,360px)] overflow-visible drop-shadow-xl"
        >
          {options.map((opt, idx) => {
            const centerAngle = idx * sliceSpan;
            const startDeg = centerAngle - sliceSpan / 2 + gapDeg / 2;
            const endDeg = centerAngle + sliceSpan / 2 - gapDeg / 2;
            const isActive = idx === activeIndex;

            const midRad = ((centerAngle - 90) * Math.PI) / 180;
            const offsetX = isActive ? Math.cos(midRad) * ACTIVE_PUSH : 0;
            const offsetY = isActive ? Math.sin(midRad) * ACTIVE_PUSH : 0;

            const pathD = describeAnnularSector(
              CX + offsetX,
              CY + offsetY,
              INNER_R,
              OUTER_R,
              startDeg,
              endDeg
            );

            const labelPos = polarToCartesian(
              CX + offsetX,
              CY + offsetY,
              (INNER_R + OUTER_R) / 2,
              centerAngle
            );

            return (
              <g
                key={opt.id}
                role="button"
                tabIndex={0}
                aria-label={`Convert to ${opt.label}${
                  opt.sublabel ? ` (${opt.sublabel})` : ""
                }`}
                onClick={() => {
                  if (!converting) onSelectTarget(opt.id);
                }}
                onMouseEnter={() => {
                  if (!converting) setActiveIndex(idx);
                }}
                className="cursor-pointer focus:outline-none"
              >
                <path
                  d={pathD}
                  fill={isActive ? "#3122DD" : "#F8F8FA"}
                  stroke={isActive ? "#FFFFFF" : "#E5E5E5"}
                  strokeWidth={isActive ? 2 : 1.2}
                  className="transition-colors duration-100"
                />
                <text
                  x={labelPos.x}
                  y={opt.sublabel ? labelPos.y - 4 : labelPos.y + 4}
                  textAnchor="middle"
                  fill={isActive ? "#FFFFFF" : "#14122B"}
                  fontSize="14"
                  fontWeight="700"
                  style={{ pointerEvents: "none" }}
                >
                  {opt.label}
                </text>
                {opt.sublabel && (
                  <text
                    x={labelPos.x}
                    y={labelPos.y + 12}
                    textAnchor="middle"
                    fill={isActive ? "#E0DEFF" : "#525252"}
                    fontSize="10"
                    fontWeight="500"
                    style={{ pointerEvents: "none" }}
                  >
                    {opt.sublabel}
                  </text>
                )}
              </g>
            );
          })}

          {/* Center Hub */}
          <circle
            cx={CX}
            cy={CY}
            r={INNER_R - 4}
            fill="#FFFFFF"
            stroke="#E5E5E5"
            strokeWidth="1.5"
          />
          <text
            x={CX}
            y={CY - 12}
            textAnchor="middle"
            fill="#0A0A0A"
            fontSize="14"
            fontWeight="700"
          >
            {converting ? "Converting…" : `1 ${shortBadge}`}
          </text>
          <text
            x={CX}
            y={CY + 6}
            textAnchor="middle"
            fill="#3122DD"
            fontSize="12"
            fontWeight="600"
          >
            → {activeOption.label}
          </text>
          <text
            x={CX}
            y={CY + 24}
            textAnchor="middle"
            fill="#737373"
            fontSize="10"
          >
            Enter or click · Esc close
          </text>
        </svg>

        <p className="mt-3 px-3 py-1 rounded-md bg-white/95 dark:bg-[#171717]/95 border border-[#E5E5E5] dark:border-[#262626] text-[12px] font-mono text-[#0A0A0A] dark:text-[#EDEDED] max-w-[320px] truncate">
          {file.name}
        </p>
      </div>
    </div>
  );
}
