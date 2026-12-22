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
    expect(screen.queryByText("Bienvenue sur Aegis AI")).not.toBeInTheDocument();
  });

  it("shows the first slide once opened, and auto-advances to the next one", () => {
    vi.useFakeTimers();
    render(<OnboardingIntro />);
    act(() => useOnboardingStore.getState().openIntro());

    expect(screen.getByText("Bienvenue sur Aegis AI")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.getByText("Vos agents")).toBeInTheDocument();
  });

  it("pauses auto-advance via the manual Pause button, and resumes via Lecture", () => {
    vi.useFakeTimers();
    render(<OnboardingIntro />);
    act(() => useOnboardingStore.getState().openIntro());

    fireEvent.click(screen.getByRole("button", { name: "Pause" }));
    expect(screen.getByRole("button", { name: "Lecture" })).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(10000);
    });
    expect(screen.getByText("Bienvenue sur Aegis AI")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Lecture" }));
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.getByText("Vos agents")).toBeInTheDocument();
  });

  it("keeps auto-advancing while the mouse rests anywhere on the full-screen intro", () => {
    // Regression test: a full-bleed overlay covers the whole viewport, so a
    // hover-to-pause behavior bound to its root would pause permanently as
    // soon as the cursor lands anywhere on the page, and never resume.
    vi.useFakeTimers();
    render(<OnboardingIntro />);
    act(() => useOnboardingStore.getState().openIntro());

    fireEvent.mouseEnter(screen.getByRole("group", { name: "Introduction" }));
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.getByText("Vos agents")).toBeInTheDocument();
  });

  it("jumps to a slide via its dot", () => {
    render(<OnboardingIntro />);
    act(() => useOnboardingStore.getState().openIntro());

    fireEvent.click(
      screen.getByRole("button", { name: "Aller à l'étape 4 sur 4" }),
    );
    expect(screen.getByText("Votre équipe")).toBeInTheDocument();
  });

  it("jumps to a slide via its nav list entry", () => {
    render(<OnboardingIntro />);
    act(() => useOnboardingStore.getState().openIntro());

    fireEvent.click(screen.getByRole("button", { name: /Vulnérabilités/ }));
    expect(screen.getAllByText("Vulnérabilités").length).toBeGreaterThan(0);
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
    expect(screen.queryByText("Votre équipe")).not.toBeInTheDocument();
  });

  it("can be skipped early via the floating button, still running the chained callback", () => {
    const onIntroClose = vi.fn();
    render(<OnboardingIntro />);
    act(() => useOnboardingStore.getState().openIntro(onIntroClose));

    fireEvent.click(screen.getByRole("button", { name: "Passer" }));
    expect(onIntroClose).toHaveBeenCalledTimes(1);
  });
});
