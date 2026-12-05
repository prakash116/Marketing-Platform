"use client";

import {
  PORTFOLIO_LOCKED_SECTIONS,
  type PortfolioSection,
  type PortfolioSectionKey,
} from "@aurevia/shared";
import { ChevronDown, ChevronUp, GripVertical } from "lucide-react";
import { useState } from "react";

import { editorCopy } from "@/app/creator/portfolio/copy";
import { SECTION_LABELS } from "@/components/portfolio/sections";
import { cn } from "@/lib/utils";

export interface SectionListProps {
  sections: PortfolioSection[];
  selected: PortfolioSectionKey | null;
  onSelect: (key: PortfolioSectionKey) => void;
  /** Called with the complete new list after a reorder or a visibility change. */
  onChange: (sections: PortfolioSection[]) => void;
}

/**
 * The editor's left rail: one row per section with a visibility switch and reordering by
 * drag or by the arrow buttons (the keyboard path). Rates cannot be hidden.
 */
export function SectionList({ sections, selected, onSelect, onChange }: SectionListProps) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const move = (from: number, to: number) => {
    if (to < 0 || to >= sections.length) return;
    const next = [...sections];
    const [item] = next.splice(from, 1);
    if (!item) return;
    next.splice(to, 0, item);
    onChange(next);
  };

  const toggle = (index: number) => {
    const next = sections.map((section, i) =>
      i === index ? { ...section, visible: !section.visible } : section,
    );
    onChange(next);
  };

  return (
    <div>
      <h2 className="text-[14px] font-semibold text-foreground">{editorCopy.sectionsTitle}</h2>
      <p className="mt-0.5 text-[12px] text-muted-foreground">{editorCopy.sectionsHint}</p>
      <ul className="mt-3 flex flex-col gap-1">
        {sections.map((section, index) => {
          const label = SECTION_LABELS[section.key];
          const locked = PORTFOLIO_LOCKED_SECTIONS.includes(section.key);
          const isSelected = section.key === selected;
          return (
            <li
              key={section.key}
              draggable
              onDragStart={() => setDragIndex(index)}
              onDragEnd={() => setDragIndex(null)}
              onDragOver={(event) => {
                event.preventDefault();
                if (dragIndex !== null && dragIndex !== index) {
                  move(dragIndex, index);
                  setDragIndex(index);
                }
              }}
              className={cn(
                "flex items-center gap-1.5 rounded-xl border p-2 transition-colors",
                isSelected ? "border-primary bg-primary-soft" : "border-transparent hover:bg-muted",
                dragIndex === index && "opacity-60",
              )}
            >
              <GripVertical
                className="size-4 shrink-0 cursor-grab text-muted-foreground"
                aria-hidden="true"
              />
              <button
                type="button"
                onClick={() => onSelect(section.key)}
                className="min-w-0 flex-1 truncate text-left text-[14px] font-medium text-foreground"
              >
                {label}
              </button>
              <span className="flex shrink-0 items-center">
                <button
                  type="button"
                  aria-label={editorCopy.moveUp(label)}
                  disabled={index === 0}
                  onClick={() => move(index, index - 1)}
                  className="flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-card hover:text-foreground disabled:opacity-30"
                >
                  <ChevronUp className="size-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label={editorCopy.moveDown(label)}
                  disabled={index === sections.length - 1}
                  onClick={() => move(index, index + 1)}
                  className="flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-card hover:text-foreground disabled:opacity-30"
                >
                  <ChevronDown className="size-4" aria-hidden="true" />
                </button>
              </span>
              {locked ? (
                <span className="w-9 text-center text-[10px] font-semibold text-muted-foreground uppercase">
                  {editorCopy.lockedHint}
                </span>
              ) : (
                <Switch
                  checked={section.visible}
                  onChange={() => toggle(index)}
                  label={editorCopy.toggle(label)}
                />
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Small switch; the UI kit has no Switch primitive yet. */
export function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={cn(
        "relative h-5 w-9 shrink-0 rounded-full transition-colors",
        checked ? "bg-primary" : "bg-border-strong",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "absolute top-0.5 left-0.5 size-4 rounded-full bg-card shadow transition-transform",
          checked && "translate-x-4",
        )}
      />
    </button>
  );
}
