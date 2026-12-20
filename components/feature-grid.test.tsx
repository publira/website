// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { FeatureGrid } from "#components/feature-grid";

const features = Array.from({ length: 10 }, (_, index) => ({
  body: `Description ${index + 1}`,
  title: `Feature ${index + 1}`,
}));

const showAllLabel = "Show all features";

describe("feature grid expansion", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("expands immediately and moves focus to the list for reduced motion", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    render(<FeatureGrid features={features} showAllLabel={showAllLabel} />);

    const list = screen.getByRole("list");
    const button = screen.getByRole("button", { name: showAllLabel });
    const lastFeature = screen.getByRole("heading", { name: "Feature 10" });

    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(
      lastFeature.closest("li")?.classList.contains("hidden")
    ).toBeTruthy();

    fireEvent.click(button);

    expect(screen.queryByRole("button", { name: showAllLabel })).toBeNull();
    expect(document.activeElement).toBe(list);
    expect(lastFeature.closest("li")?.classList.contains("hidden")).toBeFalsy();
  });
});
