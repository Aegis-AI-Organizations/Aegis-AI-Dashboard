import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OnboardingIntro } from "../components/onboarding/OnboardingIntro";
import { useOnboardingStore } from "../store/OnboardingStore";

describe("OnboardingIntro", () => {
  beforeEach(() => {
    useOnboardingStore.setState({ introOpen: false, onIntroClose: null });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("renders nothing until opened", () => {
    render(<OnboardingIntro />);
    expect(
      screen.queryByText("Bienvenue sur Aegis AI"),
    ).not.toBeInTheDocument();
  });

  it("shows the first slide once opened, and auto-advances to the next one", () => {
    vi.useFakeTimers();
    render(<OnboardingIntro />);
    act(() => useOnboardingStore.getState().openIntro());

    expect(screen.getByText("Bienvenue sur Aegis AI")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.getByText("Déployez des agents")).toBeInTheDocument();
  });

  it("pauses auto-advance while hovered", () => {
    vi.useFakeTimers();
    render(<OnboardingIntro />);
    act(() => useOnboardingStore.getState().openIntro());

    fireEvent.mouseEnter(screen.getByRole("group", { name: "Introduction" }));
    act(() => {
      vi.advanceTimersByTime(10000);
    });
    expect(screen.getByText("Bienvenue sur Aegis AI")).toBeInTheDocument();
  });

  it("jumps to a slide via its dot", () => {
    render(<OnboardingIntro />);
    act(() => useOnboardingStore.getState().openIntro());

    fireEvent.click(
      screen.getByRole("button", { name: "Aller à l'étape 4 sur 4" }),
    );
    expect(
      screen.getByText("Travaillez par espace, comme dans Notion"),
    ).toBeInTheDocument();
  });

  it("shows a CTA on the last slide that closes the intro and runs the chained callback", () => {
    const onIntroClose = vi.fn();
    render(<OnboardingIntro />);
    act(() => useOnboardingStore.getState().openIntro(onIntroClose));

    fireEvent.click(
      screen.getByRole("button", { name: "Aller à l'étape 4 sur 4" }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Commencer la visite guidée" }),
    );

    expect(onIntroClose).toHaveBeenCalledTimes(1);
    expect(
      screen.queryByText("Travaillez par espace, comme dans Notion"),
    ).not.toBeInTheDocument();
  });

  it("can be skipped early via the floating button, still running the chained callback", () => {
    const onIntroClose = vi.fn();
    render(<OnboardingIntro />);
    act(() => useOnboardingStore.getState().openIntro(onIntroClose));

    fireEvent.click(screen.getByRole("button", { name: "Passer" }));
    expect(onIntroClose).toHaveBeenCalledTimes(1);
  });
});
