"use client";

import { useEffect, useMemo, useState } from "react";
import type { BlogHeading } from "@/lib/blog";

const BAR_CELLS = 28;

type PostTocProps = {
  title: string;
  headings: BlogHeading[];
  readingMinutes: number;
};

type HeadingGroup = {
  heading: BlogHeading;
  children: BlogHeading[];
};

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function groupHeadings(headings: BlogHeading[]): HeadingGroup[] {
  const groups: HeadingGroup[] = [];

  for (const heading of headings) {
    if (heading.level === 2) {
      groups.push({ heading, children: [] });
      continue;
    }
    groups.at(-1)?.children.push(heading);
  }

  return groups;
}

function formatPercent(progress: number) {
  if (progress >= 1) return "100";
  return String(Math.min(99, Math.floor(progress * 100))).padStart(2, "0");
}

function filledCells(progress: number) {
  if (progress >= 1) return BAR_CELLS;
  return Math.min(BAR_CELLS - 1, Math.floor(progress * BAR_CELLS));
}

function readingLabel(minutes: number) {
  return minutes === 1 ? "1 min de leitura" : `${minutes} min de leitura`;
}

/** 100% só no fim do texto ou quando a página não rola mais. */
function readingProgress(article: HTMLElement, offset: number) {
  const rect = article.getBoundingClientRect();
  const articleTop = rect.top + window.scrollY;
  const articleBottom = rect.bottom + window.scrollY;
  const maxScroll = Math.max(
    0,
    document.documentElement.scrollHeight - window.innerHeight,
  );
  const readPosition = window.scrollY + offset;
  const remaining =
    document.documentElement.scrollHeight -
    (window.scrollY + window.innerHeight);
  const reachedEnd =
    maxScroll <= 0 || remaining <= 8 || readPosition >= articleBottom - 2;

  if (reachedEnd) return 1;

  const range = articleBottom - articleTop;
  if (range <= 0) return 1;
  return clamp((readPosition - articleTop) / range, 0, 0.999);
}

export function PostToc({ title, headings, readingMinutes }: PostTocProps) {
  const groups = useMemo(() => groupHeadings(headings), [headings]);
  const [progress, setProgress] = useState(0);
  const [activeId, setActiveId] = useState(headings[0]?.id ?? "");
  const [titlePinned, setTitlePinned] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const article = document.querySelector<HTMLElement>("[data-post-body]");
    const titleEl = document.querySelector<HTMLElement>("[data-post-title]");
    const headingEls = headings
      .map((heading) => document.getElementById(heading.id))
      .filter((el): el is HTMLElement => Boolean(el));

    const update = () => {
      const offset = Math.round(window.innerHeight * 0.32);

      if (article) {
        setProgress(readingProgress(article, offset));
      }

      let current = headingEls[0]?.id ?? "";
      for (const el of headingEls) {
        if (el.getBoundingClientRect().top <= offset) current = el.id;
      }
      setActiveId(current);

      if (titleEl) {
        setTitlePinned(titleEl.getBoundingClientRect().bottom < 72);
      }
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [headings]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  const activeGroup =
    groups.find(
      (group) =>
        group.heading.id === activeId ||
        group.children.some((child) => child.id === activeId),
    ) ?? groups[0];
  const activeHeading =
    headings.find((heading) => heading.id === activeId) ?? activeGroup?.heading;
  const percent = formatPercent(progress);
  const filled = filledCells(progress);
  const minutesLabel = readingLabel(readingMinutes);
  const hasToc = groups.length > 0;

  const tree = hasToc ? (
    <nav aria-label="Sumário" className="post-rail-tree">
      <p className="post-rail-label">Sumário</p>
      <ol className="post-rail-list">
        {groups.map((group) => {
          const sectionActive = group.heading.id === activeGroup?.heading.id;
          const headingActive = group.heading.id === activeId;

          return (
            <li key={group.heading.id}>
              <a
                href={`#${group.heading.id}`}
                className={headingActive ? "is-active" : undefined}
                aria-current={headingActive ? "location" : undefined}
                onClick={() => setMobileOpen(false)}
              >
                <span className="post-rail-branch" aria-hidden>
                  └
                </span>
                <span>{group.heading.text}</span>
              </a>
              {group.children.length > 0 ? (
                <div
                  className={`post-rail-subs${sectionActive ? " is-open" : ""}`}
                >
                  <ol>
                    {group.children.map((child) => {
                      const childActive = child.id === activeId;
                      return (
                        <li key={child.id}>
                          <a
                            href={`#${child.id}`}
                            className={childActive ? "is-active" : undefined}
                            aria-current={childActive ? "location" : undefined}
                            onClick={() => setMobileOpen(false)}
                          >
                            <span className="post-rail-branch" aria-hidden>
                              └
                            </span>
                            <span>{child.text}</span>
                          </a>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              ) : null}
            </li>
          );
        })}
      </ol>
    </nav>
  ) : null;

  const meter = (
    <div
      className="post-rail-meter"
      role="progressbar"
      aria-label="Progresso da leitura"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Number(percent)}
    >
      <span className="post-rail-meter-fill" aria-hidden>
        {"▓".repeat(filled)}
      </span>
      <span className="post-rail-meter-empty" aria-hidden>
        {"░".repeat(BAR_CELLS - filled)}
      </span>
      <span className="post-rail-meter-pct">{percent}%</span>
    </div>
  );

  return (
    <aside className="post-rail">
      <div className="post-rail-desktop">
        <p
          className={`post-rail-title${titlePinned ? " is-visible" : ""}`}
          aria-hidden={!titlePinned}
        >
          {title}
        </p>
        {tree}
        {meter}
        <p className="post-rail-time">{minutesLabel}</p>
      </div>

      <div className="post-rail-mobile">
        {hasToc ? (
          <button
            type="button"
            className="post-rail-mobile-toggle"
            aria-expanded={mobileOpen}
            aria-controls="post-rail-mobile-tree"
            onClick={() => setMobileOpen((open) => !open)}
          >
            <span className="post-rail-mobile-now">
              <span className="post-rail-branch" aria-hidden>
                └
              </span>
              <span>{activeHeading?.text}</span>
            </span>
            <span className="post-rail-mobile-pct">{percent}%</span>
          </button>
        ) : (
          <p className="post-rail-mobile-now">
            <span>{minutesLabel}</span>
            <span className="post-rail-mobile-pct">{percent}%</span>
          </p>
        )}
        {meter}
        {hasToc && mobileOpen ? (
          <div id="post-rail-mobile-tree" className="post-rail-mobile-panel">
            {tree}
            <p className="post-rail-time">{minutesLabel}</p>
          </div>
        ) : null}
      </div>
    </aside>
  );
}
