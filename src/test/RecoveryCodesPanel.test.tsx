import { fireEvent, render, screen } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { RecoveryCodesPanel } from "../components/security/RecoveryCodesPanel";

const codes = Array.from({ length: 10 }, (_, i) => `ABCDE-FGH${i}J`);

describe("RecoveryCodesPanel", () => {
  beforeEach(() => {
    Object.assign(navigator, { clipboard: { writeText: vi.fn() } });
  });

  it("lists the 10 codes and keeps the close button disabled until acknowledged", () => {
    const onDone = vi.fn();
    render(<RecoveryCodesPanel codes={codes} onDone={onDone} />);
    expect(screen.getAllByText(/^ABCDE-FGH\dJ$/)).toHaveLength(10);
    const close = screen.getByRole("button", { name: "Terminer" });
    expect(close).toBeDisabled();
    fireEvent.click(screen.getByLabelText("J'ai enregistré mes codes"));
    expect(close).toBeEnabled();
    fireEvent.click(close);
    expect(onDone).toHaveBeenCalled();
  });

  it("copies all codes", () => {
    render(<RecoveryCodesPanel codes={codes} onDone={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: /Copier/ }));
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
      codes.join("\n"),
    );
  });

  it("offers a .txt download", () => {
    URL.createObjectURL = vi.fn(() => "blob:x");
    URL.revokeObjectURL = vi.fn();
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});
    render(<RecoveryCodesPanel codes={codes} onDone={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: /Télécharger .txt/ }));
    expect(URL.createObjectURL).toHaveBeenCalled();
    expect(click).toHaveBeenCalled();
    click.mockRestore();
  });
});
