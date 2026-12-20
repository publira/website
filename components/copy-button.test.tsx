// @vitest-environment jsdom

import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CopyButton } from "#components/copy-button";

const code = "pnpm test";
const label = "Copy command";
const copiedNotice = "Command copied";

const renderCopyButton = (writeText: (text: string) => Promise<void>) => {
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText },
  });
  render(<CopyButton code={code} copiedNotice={copiedNotice} label={label} />);
};

describe("code block clipboard action", () => {
  afterEach(() => {
    cleanup();
    Reflect.deleteProperty(navigator, "clipboard");
    vi.useRealTimers();
  });

  it("copies the command and clears the announcement after two seconds", async () => {
    vi.useFakeTimers();

    const writeText = vi
      .fn<typeof navigator.clipboard.writeText>()
      .mockResolvedValue(undefined);

    renderCopyButton(writeText);
    const button = screen.getByRole("button", { name: label });

    await act(() => {
      fireEvent.click(button);
    });

    expect(writeText).toHaveBeenCalledExactlyOnceWith(code);
    expect(screen.getByText(copiedNotice)).toHaveProperty("ariaLive", "polite");
    expect(screen.getByRole("button", { name: label })).toBe(button);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });

    expect(screen.queryByText(copiedNotice)).toBeNull();
  });

  it("keeps the copy action available when clipboard permission is denied", async () => {
    const writeText = vi
      .fn<typeof navigator.clipboard.writeText>()
      .mockRejectedValueOnce(
        new DOMException("Permission denied", "NotAllowedError")
      )
      .mockResolvedValue(undefined);

    renderCopyButton(writeText);
    const button = screen.getByRole("button", { name: label });

    await act(() => {
      fireEvent.click(button);
    });

    expect(screen.queryByText(copiedNotice)).toBeNull();

    fireEvent.click(button);

    await expect(screen.findByText(copiedNotice)).resolves.toBeDefined();
  });
});
