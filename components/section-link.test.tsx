// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { SectionLink } from "#components/section-link";

const label = "Link to the section “返金”";
const copiedNotice = "The link to the section is on the clipboard";

describe("section link", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    window.history.replaceState(null, "", "/");
  });

  it("names the section and leads to its heading on the page it is on", () => {
    window.history.replaceState(null, "", "/ja/docs/v0.10/console/selling");
    render(<SectionLink copiedNotice={copiedNotice} id="返金" label={label} />);

    const link = screen.getByRole<HTMLAnchorElement>("link", { name: label });

    expect(link.getAttribute("href")).toBe(`#${encodeURIComponent("返金")}`);

    expect(decodeURIComponent(link.href)).toBe(
      `${window.location.origin}/ja/docs/v0.10/console/selling#返金`
    );
  });

  it("puts the section's URL on the clipboard and says so", async () => {
    const writeText = vi.fn<(text: string) => Promise<void>>(() =>
      Promise.resolve()
    );

    vi.stubGlobal("navigator", { clipboard: { writeText } });
    window.history.replaceState(null, "", "/docs/console/selling-episodes");
    render(
      <SectionLink copiedNotice={copiedNotice} id="refunds" label={label} />
    );

    fireEvent.click(screen.getByRole("link", { name: label }));

    await expect(screen.findByText(copiedNotice)).resolves.toBeInstanceOf(
      HTMLElement
    );

    expect(writeText).toHaveBeenCalledWith(
      `${window.location.origin}/docs/console/selling-episodes#refunds`
    );
  });

  it("stays a link where the clipboard is withheld", async () => {
    const writeText = vi.fn<(text: string) => Promise<void>>(() =>
      Promise.reject(new Error("denied"))
    );

    vi.stubGlobal("navigator", { clipboard: { writeText } });
    render(
      <SectionLink copiedNotice={copiedNotice} id="refunds" label={label} />
    );

    fireEvent.click(screen.getByRole("link", { name: label }));
    await vi.waitFor(() => expect(writeText).toHaveBeenCalledOnce());

    expect(screen.queryByText(copiedNotice)).toBeNull();
  });
});
