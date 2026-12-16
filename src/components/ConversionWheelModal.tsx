"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { X } from "lucide-react";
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

const SIZE = 368;
const CX = SIZE / 2;
const CY = SIZE / 2;
const INNER_R = 64;
const OUTER_R = 166;
const ACTIVE_PUSH = 4;

function polar(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeCircularSector(
  cx: number,
  cy: number,
  innerR: number,
  outerR: number,
  startDeg: number,
  endDeg: number
): string {
  const p1 = polar(cx, cy, outerR, startDeg);
  const p2 = polar(cx, cy, outerR, endDeg);
  const p3 = polar(cx, cy, innerR, endDeg);
  const p4 = polar(cx, cy, innerR, startDeg);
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
    if (dist < (INNER_R * 0.78 * rect.width) / SIZE) return;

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
          className="w-[min(88vw,368px)] h-[min(88vw,368px)] overflow-visible"
          style={{
            filter: "drop-shadow(0 16px 36px rgba(10, 10, 20, 0.24))",
          }}
        >
          {/* Perfect Outer Ring Backing */}
          <circle
            cx={CX}
            cy={CY}
            r={OUTER_R}
            fill="#FFFFFF"
            stroke="#E5E5E5"
            strokeWidth="1.5"
          />

          {/* Non-active slices first, active slice on top for clean border overlap */}
          {options.map((opt, idx) => {
            const centerAngle = idx * sliceSpan;
            const startDeg = centerAngle - sliceSpan / 2;
            const endDeg = centerAngle + sliceSpan / 2;
            const isActive = idx === activeIndex;
            if (isActive) return null;

            const pathD = describeCircularSector(
              CX,
              CY,
              INNER_R,
              OUTER_R,
              startDeg,
              endDeg
            );
            const labelPos = polar(
              CX,
              CY,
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
                className="cursor-pointer"
              >
                <path
                  d={pathD}
                  fill="#FAFAFA"
                  stroke="#E5E5E5"
                  strokeWidth="1.5"
                  strokeLinejoin="miter"
                  style={{ transition: "fill 120ms ease" }}
                />
                <text
                  x={labelPos.x}
                  y={opt.sublabel ? labelPos.y - 3 : labelPos.y + 5}
                  textAnchor="middle"
                  fill="#0A0A0A"
                  fontSize="13.5"
                  fontWeight="600"
                  letterSpacing="0.02em"
                  style={{ pointerEvents: "none" }}
                >
                  {opt.label}
                </text>
                {opt.sublabel && (
                  <text
                    x={labelPos.x}
                    y={labelPos.y + 12}
                    textAnchor="middle"
                    fill="#666666"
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

          {/* Render active slice last so its clean stroke sits crisp on top */}
          {(() => {
            const idx = activeIndex;
            const opt = options[idx];
            if (!opt) return null;
            const centerAngle = idx * sliceSpan;
            const startDeg = centerAngle - sliceSpan / 2;
            const endDeg = centerAngle + sliceSpan / 2;
            const midRad = ((centerAngle - 90) * Math.PI) / 180;
            const offsetX = Math.cos(midRad) * ACTIVE_PUSH;
            const offsetY = Math.sin(midRad) * ACTIVE_PUSH;

            const pathD = describeCircularSector(
              CX,
              CY,
              INNER_R,
              OUTER_R,
              startDeg,
              endDeg
            );
            const labelPos = polar(
              CX,
              CY,
              (INNER_R + OUTER_R) / 2,
              centerAngle
            );

            return (
              <g
                key={`active-${opt.id}`}
                role="button"
                tabIndex={0}
                aria-label={`Convert to ${opt.label}${
                  opt.sublabel ? ` (${opt.sublabel})` : ""
                }`}
                onClick={() => {
                  if (!converting) onSelectTarget(opt.id);
                }}
                style={{
                  transform: `translate(${offsetX.toFixed(2)}px, ${offsetY.toFixed(2)}px)`,
                  transition: "transform 160ms cubic-bezier(0.22, 1, 0.36, 1)",
                }}
                className="cursor-pointer"
              >
                <path
                  d={pathD}
                  fill="#3122DD"
                  stroke="#FFFFFF"
                  strokeWidth="2"
                  strokeLinejoin="miter"
                />
                <text
                  x={labelPos.x}
                  y={opt.sublabel ? labelPos.y - 3 : labelPos.y + 5}
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontSize="14"
                  fontWeight="700"
                  letterSpacing="0.02em"
                  style={{ pointerEvents: "none" }}
                >
                  {opt.label}
                </text>
                {opt.sublabel && (
                  <text
                    x={labelPos.x}
                    y={labelPos.y + 12}
                    textAnchor="middle"
                    fill="#E0DEFF"
                    fontSize="10"
                    fontWeight="500"
                    style={{ pointerEvents: "none" }}
                  >
                    {opt.sublabel}
                  </text>
                )}
              </g>
            );
          })()}

          {/* Exact Concentric Inner Hub */}
          <circle
            cx={CX}
            cy={CY}
            r={INNER_R}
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
            y={CY + 23}
            textAnchor="middle"
            fill="#737373"
            fontSize="10"
            fontWeight="500"
          >
            Esc to close
          </text>
        </svg>

        <div className="mt-4 flex items-center gap-2 px-3 py-1.5 rounded-full bg-white dark:bg-[#171717] border border-[#E5E5E5] dark:border-[#262626] shadow-sm">
          <span className="text-[12px] font-mono text-[#0A0A0A] dark:text-[#EDEDED] max-w-[260px] truncate">
            {file.name}
          </span>
          <button
            type="button"
            onClick={() => {
              if (!converting) onClose();
            }}
            aria-label="Close conversion wheel"
            className="w-5 h-5 rounded-full inline-flex items-center justify-center text-[#737373] hover:text-[#0A0A0A] dark:hover:text-[#EDEDED]"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
