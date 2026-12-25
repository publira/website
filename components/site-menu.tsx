"use client";

import { Link } from "#components/localized-link";
import { Menu } from "#components/menu";

export interface SiteMenuItem {
  /** What `aria-current` says when the page is, or falls under, this item. */
  readonly current?: "page" | "true";
  readonly href: string;
  readonly label: string;
}

interface SiteMenuProps {
  /** A link that leaves the site, listed after the pages. */
  readonly external: { readonly href: string; readonly label: string };
  readonly items: readonly SiteMenuItem[];
  readonly label: string;
}

/**
 * The header's navigation below `md`, where the row of links does not fit:
 * the same pages in a menu, behind a button of three lines that the docs'
 * own menus, which name a version or a page, do not use.
 */
export const SiteMenu = ({ external, items, label }: SiteMenuProps) => (
  <Menu
    label={label}
    marker={false}
    summary={
      <svg
        aria-hidden="true"
        className="size-5"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="1.5"
        viewBox="0 0 24 24"
      >
        <path className="group-open:hidden" d="M4 7h16M4 12h16M4 17h16" />
        <path className="hidden group-open:block" d="m6 6 12 12M18 6 6 18" />
      </svg>
    }
    summaryClassName="border-border text-foreground hover:bg-accent size-9 justify-center rounded-sm border"
  >
    {items.map(({ current, href, label: name }) => (
      <li key={href}>
        <Link
          aria-current={current}
          className="hover:bg-accent text-foreground [&[aria-current]]:text-primary block px-4 py-2 whitespace-nowrap [&[aria-current]]:font-medium"
          href={href}
        >
          {name}
        </Link>
      </li>
    ))}
    <li className="border-border mt-1 border-t pt-1">
      <a
        className="hover:bg-accent text-foreground block px-4 py-2 whitespace-nowrap"
        href={external.href}
        rel="noreferrer"
        target="_blank"
      >
        {external.label}
      </a>
    </li>
  </Menu>
);
