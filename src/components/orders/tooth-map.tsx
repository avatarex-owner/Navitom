"use client";

import { cn } from "@/lib/utils";

type ToothSelection = {
  toothId: number;
  templateType?: string | null;
};

function fillColor(selection?: ToothSelection) {
  if (!selection) {
    return "#d9d9d9";
  }

  return selection.templateType ? "#4d8f67" : "#c43d2e";
}

export function ToothMap({
  selections,
  onToggleTooth,
  className,
  density = "default"
}: {
  selections: ToothSelection[];
  onToggleTooth?: (toothId: number) => void;
  className?: string;
  density?: "default" | "compact";
}) {
  const selectionMap = new Map(selections.map((item) => [item.toothId, item]));
  const topRow = Array.from({ length: 16 }, (_, index) => index + 1);
  const bottomRow = Array.from({ length: 16 }, (_, index) => index + 17);
  const interactive = typeof onToggleTooth === "function";
  const compact = density === "compact";
  const viewBoxHeight = compact ? 180 : 220;
  const tileWidth = compact ? 36 : 40;
  const tileHeight = compact ? 56 : 64;
  const tileRadius = compact ? 13 : 14;
  const stepX = compact ? 48 : 50;
  const startX = 20;
  const topY = compact ? 24 : 28;
  const bottomY = compact ? 104 : 126;
  const textOffsetY = compact ? 34 : 37;
  const fontSize = compact ? 14 : 16;
  const paddingClass = compact ? "p-2.5 sm:p-3" : "p-4";

  return (
    <svg
      viewBox={`0 0 860 ${viewBoxHeight}`}
      className={cn("w-full rounded-[28px] bg-white", paddingClass, className)}
    >
      {topRow.map((tooth, index) => {
        const x = startX + index * stepX;
        return (
          <g
            key={tooth}
            data-tooth-id={tooth}
            className={interactive ? "cursor-pointer" : undefined}
            onClick={interactive ? () => onToggleTooth(tooth) : undefined}
          >
            <rect
              x={x}
              y={topY}
              rx={tileRadius}
              ry={tileRadius}
              width={tileWidth}
              height={tileHeight}
              fill={fillColor(selectionMap.get(tooth))}
              stroke="#86c7d8"
              strokeWidth={2}
            />
            <text
              x={x + tileWidth / 2}
              y={topY + textOffsetY}
              fontSize={fontSize}
              textAnchor="middle"
              fill="#ffffff"
            >
              {tooth}
            </text>
          </g>
        );
      })}

      {bottomRow.map((tooth, index) => {
        const x = startX + index * stepX;
        return (
          <g
            key={tooth}
            data-tooth-id={tooth}
            className={interactive ? "cursor-pointer" : undefined}
            onClick={interactive ? () => onToggleTooth(tooth) : undefined}
          >
            <rect
              x={x}
              y={bottomY}
              rx={tileRadius}
              ry={tileRadius}
              width={tileWidth}
              height={tileHeight}
              fill={fillColor(selectionMap.get(tooth))}
              stroke="#86c7d8"
              strokeWidth={2}
            />
            <text
              x={x + tileWidth / 2}
              y={bottomY + textOffsetY}
              fontSize={fontSize}
              textAnchor="middle"
              fill="#ffffff"
            >
              {tooth}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
