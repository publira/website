// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { SiteMenu } from "#components/site-menu";
import { ClientMessagesProvider } from "#i18n/client";
import type { Locale } from "#i18n/routing";
import { getNavigation } from "#lib/navigation";

const labels = {
  docs: "Docs",
  libraries: "Libraries",
  screenshots: "Screenshots",
};

const renderMenu = (locale: Locale, section?: keyof typeof labels) =>
  render(
    <ClientMessagesProvider locale={locale}>
      <SiteMenu
        external={{
          href: "https://github.com/publira/publira",
          label: "GitHub",
        }}
        // The docs' landing page depends on the release, as the header's does.
        items={getNavigation("/docs/getting-started").map(
          ({ current, href, key }) => ({
            current: key === section ? current : undefined,
            label: labels[key],
            href,
          })
        )}
        label="Site menu"
      />
    </ClientMessagesProvider>
  );

const getTrigger = () => {
  const trigger = screen.getByLabelText("Site menu");

  if (!(trigger instanceof HTMLElement)) {
    throw new TypeError("The menu has no trigger");
  }

  return trigger;
};

const getDetails = () => {
  const details = getTrigger().closest("details");

  if (!details) {
    throw new Error("The menu is not a disclosure");
  }

  return details;
};

const getLink = (name: string) =>
  screen.getByRole("link", { hidden: true, name });

describe(SiteMenu, () => {
  afterEach(cleanup);

  it("is a named disclosure that starts closed and opens from its trigger", () => {
    renderMenu("en");

    expect(getTrigger().tagName).toBe("SUMMARY");
    expect(getDetails().open).toBeFalsy();

    fireEvent.click(getTrigger());

    expect(getDetails().open).toBeTruthy();
  });

  it("lists the header's destinations in the reader's locale, the docs' landing page included", () => {
    renderMenu("ja");

    expect(
      screen
        .getAllByRole("link", { hidden: true })
        .map((link) => [link.textContent, link.getAttribute("href")])
    ).toStrictEqual([
      ["Docs", "/ja/docs/getting-started"],
      ["Libraries", "/ja/libraries"],
      ["Screenshots", "/ja/screenshots"],
      ["GitHub", "https://github.com/publira/publira"],
    ]);
  });

  it("serves the source locale without a prefix", () => {
    renderMenu("en");

    expect(getLink("Libraries").getAttribute("href")).toBe("/libraries");
  });

  it("marks the section the page falls under, and only that one", () => {
    renderMenu("en", "docs");

    expect(getLink("Docs").getAttribute("aria-current")).toBe("true");
    expect(getLink("Libraries").hasAttribute("aria-current")).toBeFalsy();

    cleanup();
    renderMenu("en", "libraries");

    expect(getLink("Libraries").getAttribute("aria-current")).toBe("page");
  });

  it("closes on Escape and returns focus to its trigger", () => {
    renderMenu("en");
    getDetails().open = true;
    getLink("Libraries").focus();

    fireEvent.keyDown(document.activeElement ?? document.body, {
      key: "Escape",
    });

    expect(getDetails().open).toBeFalsy();
    expect(document.activeElement).toBe(getTrigger());
  });

  it("closes when one of its links is chosen", () => {
    renderMenu("en");
    getDetails().open = true;

    // The link leaves the site, so following it changes no route here.
    fireEvent.click(getLink("GitHub"));

    expect(getDetails().open).toBeFalsy();
  });

  it("closes on a click outside it, and stays open on one inside it", () => {
    renderMenu("en");
    getDetails().open = true;

    fireEvent.click(getDetails().querySelector("ul") ?? document.body);

    expect(getDetails().open).toBeTruthy();

    fireEvent.click(document.body);

    expect(getDetails().open).toBeFalsy();
  });
});
