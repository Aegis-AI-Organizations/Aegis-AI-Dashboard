import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AgentsTable, type Agent } from "../components/agents/AgentsTable";

const baseAgent: Agent = {
  id: "a1",
  workspace_id: "w1",
  name: "Production Agent",
  status: "RUNNING",
  last_seen: null,
  created_at: "2026-01-01T00:00:00Z",
};

describe("AgentsTable", () => {
  it("shows a live success badge for a running agent", () => {
    render(<AgentsTable agents={[{ ...baseAgent, status: "RUNNING" }]} />);
    expect(screen.getByText("En ligne")).toBeInTheDocument();
  });

  it("shows a neutral badge for an idle agent, not a critical one", () => {
    render(<AgentsTable agents={[{ ...baseAgent, status: "IDLE" }]} />);
    const badge = screen.getByText("Inactif");
    expect(badge).toBeInTheDocument();
    expect(badge.className).toContain("neutral");
  });

  it("shows a critical badge for an offline agent", () => {
    render(<AgentsTable agents={[{ ...baseAgent, status: "OFFLINE" }]} />);
    const badge = screen.getByText("Hors ligne");
    expect(badge.className).toContain("critical");
  });

  it("shows a translated, critical badge for an agent in error", () => {
    render(<AgentsTable agents={[{ ...baseAgent, status: "ERROR" }]} />);
    const badge = screen.getByText("Erreur");
    expect(badge.className).toContain("critical");
  });

  it("falls back to the raw status for an unrecognized value, without ever guessing it is critical", () => {
    render(
      <AgentsTable agents={[{ ...baseAgent, status: "SOMETHING_NEW" }]} />,
    );
    const badge = screen.getByText("SOMETHING_NEW");
    expect(badge.className).toContain("neutral");
  });

  it("highlights the row deep-linked from the ⌘K agent search", () => {
    render(
      <AgentsTable
        agents={[baseAgent, { ...baseAgent, id: "a2", name: "Other agent" }]}
        highlightId="a1"
      />,
    );
    const row = screen.getByText("Production Agent").closest("tr");
    expect(row?.className).toMatch(/bg_tint2/);
  });
});
