"use client";

import { useEffect, useMemo, useState } from "react";

import type { DocsTocItem } from "#lib/docs-toc";

interface DocsTocListProps {
  readonly items: readonly DocsTocItem[];
}

const getIds = (items: readonly DocsTocItem[]): string[] =>
  items.flatMap(({ children, id }) => [id, ...getIds(children)]);

/**
 * The id of the section being read: the last heading that has passed under
 * the sticky header, or the first while none has.
 */
const useCurrentSection = (ids: readonly string[]) => {
  const [current, setCurrent] = useState<string | null>(null);

  useEffect(() => {
    const headings = ids.flatMap((id) => {
      const heading = document.querySelector(`[id="${CSS.escape(id)}"]`);

      return heading ? [heading] : [];
    });

    if (headings.length === 0) {
      return;
    }

    // The header covers the top of the page, and the root's scroll padding
    // stops a heading just below it.
    // The computed value is in pixels, or `auto`.
    const offset = Number(
      getComputedStyle(document.documentElement).scrollPaddingTop.replace(
        "px",
        ""
      )
    );

    const top = Number.isNaN(offset) ? 0 : offset;

    const update = () => {
      const passed = headings.findLast(
        (heading) => heading.getBoundingClientRect().top <= top + 1
      );

      setCurrent((passed ?? headings[0])?.id ?? null);
    };

    const observer = new IntersectionObserver(update, {
      rootMargin: `-${top}px 0px 0px 0px`,
      threshold: [0, 1],
    });

    for (const heading of headings) {
      observer.observe(heading);
    }

    update();

    return () => observer.disconnect();
  }, [ids]);

  return current;
};

interface ItemsProps extends DocsTocListProps {
  readonly current: string | null;
  readonly nested?: boolean;
}

const Items = ({ current, items, nested = false }: ItemsProps) => (
  <ul className={nested ? "mt-2 space-y-2 pl-3" : "space-y-2"}>
    {items.map(({ children, id, text }) => (
      <li key={id}>
        <a
          aria-current={id === current ? "location" : undefined}
          className="text-muted-foreground hover:text-primary aria-[current]:text-primary block leading-snug wrap-anywhere"
          href={`#${encodeURIComponent(id)}`}
        >
          {text}
        </a>
        {children.length > 0 ? (
          <Items current={current} items={children} nested />
        ) : null}
      </li>
    ))}
  </ul>
);

/**
 * The sections of the article as links to their headings, with the one being
 * read marked as the current location.
 */
export const DocsTocList = ({ items }: DocsTocListProps) => {
  const ids = useMemo(() => getIds(items), [items]);
  const current = useCurrentSection(ids);

  return <Items current={current} items={items} />;
};
