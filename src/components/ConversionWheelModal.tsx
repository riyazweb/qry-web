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

const SIZE = 380;
const CX = SIZE / 2;
const CY = SIZE / 2;
const INNER_R = 68;
const OUTER_R = 172;
const CORNER_R = 10;
const ACTIVE_PUSH = 10;

function polar(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeRoundedSector(
  cx: number,
  cy: number,
  innerR: number,
  outerR: number,
  startDeg: number,
  endDeg: number,
  cr: number
): string {
  const outerCornerDeg = Math.min(
    (cr / outerR) * (180 / Math.PI),
    (endDeg - startDeg) / 3
  );
  const innerCornerDeg = Math.min(
    (cr / innerR) * (180 / Math.PI),
    (endDeg - startDeg) / 3
  );

  const outerStart = polar(cx, cy, outerR, startDeg + outerCornerDeg);
  const outerEnd = polar(cx, cy, outerR, endDeg - outerCornerDeg);
  const sharpOuterEnd = polar(cx, cy, outerR, endDeg);
  const sideEndOuter = polar(cx, cy, outerR - cr, endDeg);

  const sideEndInner = polar(cx, cy, innerR + cr, endDeg);
  const sharpInnerEnd = polar(cx, cy, innerR, endDeg);
  const innerEnd = polar(cx, cy, innerR, endDeg - innerCornerDeg);

  const innerStart = polar(cx, cy, innerR, startDeg + innerCornerDeg);
  const sharpInnerStart = polar(cx, cy, innerR, startDeg);
  const sideStartInner = polar(cx, cy, innerR + cr, startDeg);

  const sideStartOuter = polar(cx, cy, outerR - cr, startDeg);
  const sharpOuterStart = polar(cx, cy, outerR, startDeg);

  const outerLargeArc = endDeg - startDeg - outerCornerDeg * 2 > 180 ? 1 : 0;
  const innerLargeArc = endDeg - startDeg - innerCornerDeg * 2 > 180 ? 1 : 0;

  return [
    `M ${outerStart.x.toFixed(2)} ${outerStart.y.toFixed(2)}`,
    `A ${outerR} ${outerR} 0 ${outerLargeArc} 1 ${outerEnd.x.toFixed(2)} ${outerEnd.y.toFixed(2)}`,
    `Q ${sharpOuterEnd.x.toFixed(2)} ${sharpOuterEnd.y.toFixed(2)} ${sideEndOuter.x.toFixed(2)} ${sideEndOuter.y.toFixed(2)}`,
    `L ${sideEndInner.x.toFixed(2)} ${sideEndInner.y.toFixed(2)}`,
    `Q ${sharpInnerEnd.x.toFixed(2)} ${sharpInnerEnd.y.toFixed(2)} ${innerEnd.x.toFixed(2)} ${innerEnd.y.toFixed(2)}`,
    `A ${innerR} ${innerR} 0 ${innerLargeArc} 0 ${innerStart.x.toFixed(2)} ${innerStart.y.toFixed(2)}`,
    `Q ${sharpInnerStart.x.toFixed(2)} ${sharpInnerStart.y.toFixed(2)} ${sideStartInner.x.toFixed(2)} ${sideStartInner.y.toFixed(2)}`,
    `L ${sideStartOuter.x.toFixed(2)} ${sideStartOuter.y.toFixed(2)}`,
    `Q ${sharpOuterStart.x.toFixed(2)} ${sharpOuterStart.y.toFixed(2)} ${outerStart.x.toFixed(2)} ${outerStart.y.toFixed(2)}`,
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
  const gapDeg = options.length >= 6 ? 2.6 : 3.4;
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
      className="fixed inset-0 z-[110] bg-black/40 backdrop-blur-sm flex flex-col items-center justify-center p-4 select-none"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-fade-slide relative flex flex-col items-center"
      >
        <svg
          ref={wheelRef}
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          onPointerMove={handlePointerMove}
          className="w-[min(90vw,380px)] h-[min(90vw,380px)] overflow-visible"
          style={{
            filter: "drop-shadow(0 18px 38px rgba(10, 10, 20, 0.22))",
          }}
        >
          {options.map((opt, idx) => {
            const centerAngle = idx * sliceSpan;
            const startDeg = centerAngle - sliceSpan / 2 + gapDeg / 2;
            const endDeg = centerAngle + sliceSpan / 2 - gapDeg / 2;
            const isActive = idx === activeIndex;

            const midRad = ((centerAngle - 90) * Math.PI) / 180;
            const offsetX = isActive ? Math.cos(midRad) * ACTIVE_PUSH : 0;
            const offsetY = isActive ? Math.sin(midRad) * ACTIVE_PUSH : 0;

            const pathD = describeRoundedSector(
              CX,
              CY,
              INNER_R,
              OUTER_R,
              startDeg,
              endDeg,
              CORNER_R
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
                style={{
                  transform: `translate(${offsetX.toFixed(2)}px, ${offsetY.toFixed(2)}px)`,
                  transition: "transform 180ms cubic-bezier(0.22, 1, 0.36, 1)",
                }}
                className="cursor-pointer"
              >
                <path
                  d={pathD}
                  fill={isActive ? "#3122DD" : "#F8F8FA"}
                  stroke={isActive ? "#FFFFFF" : "#E5E5EA"}
                  strokeWidth={isActive ? 2 : 1.25}
                  style={{ transition: "fill 140ms ease, stroke 140ms ease" }}
                />
                <text
                  x={labelPos.x}
                  y={opt.sublabel ? labelPos.y - 3 : labelPos.y + 5}
                  textAnchor="middle"
                  fill={isActive ? "#FFFFFF" : "#14122B"}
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
                    y={labelPos.y + 13}
                    textAnchor="middle"
                    fill={isActive ? "#E0DEFF" : "#666677"}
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

          {/* Crisp Round Center Hub */}
          <circle
            cx={CX}
            cy={CY}
            r={INNER_R - 6}
            fill="#FFFFFF"
            stroke="#E5E5EA"
            strokeWidth="1.5"
          />
          <circle
            cx={CX}
            cy={CY}
            r={INNER_R - 10}
            fill="none"
            stroke="#F2F2F7"
            strokeWidth="1"
          />

          <text
            x={CX}
            y={CY - 12}
            textAnchor="middle"
            fill="#0A0A0A"
            fontSize="15"
            fontWeight="700"
          >
            {converting ? "Converting…" : `1 ${shortBadge}`}
          </text>
          <text
            x={CX}
            y={CY + 7}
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
            fontWeight="500"
          >
            Esc to close
          </text>
        </svg>

        <div className="mt-3 flex items-center gap-2 px-3 py-1.5 rounded-full bg-white dark:bg-[#171717] border border-[#E5E5E5] dark:border-[#262626] shadow-sm">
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
