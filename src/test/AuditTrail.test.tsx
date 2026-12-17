import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  AuditTrail,
  getActionTone,
  parseDetails,
} from "../components/AuditTrail";
import { api } from "../api/Axios";
import { MemoryRouter } from "react-router-dom";

vi.mock("../api/Axios", () => ({
  api: {
    get: vi.fn(),
  },
}));

describe("AuditTrail Helpers", () => {
  it("getActionTone returns correct colors", () => {
    expect(getActionTone("START_SCAN")).toBe("neutral");
    expect(getActionTone("CREATE_COMPANY")).toBe("success");
    expect(getActionTone("DELETE_USER")).toBe("critical");
  });

  it("parseDetails parses various input types", () => {
    expect(parseDetails('{"foo":"bar"}')).toEqual({ foo: "bar" });
    expect(parseDetails(null as any)).toBe(null);
    expect(parseDetails("invalid json")).toBe("invalid json");
  });
});

const mockLogs = {
  logs: [
    {
      id: "1",
      user_id: "u-1",
      workspace_id: "c-1",
      action: "START_SCAN",
      target_type: "SCAN",
      target_id: "s-1",
      details: '{"scan_id": "s-1"}',
      ip_address: "127.0.0.1",
      timestamp: new Date().toISOString(),
    },
    {
      id: "2",
      user_id: "u-1",
      workspace_id: "c-1",
      action: "CREATE_COMPANY",
      target_type: "COMPANY",
      target_id: "c-2",
      details: '{"name": "New Co"}',
      ip_address: "127.0.0.1",
      timestamp: new Date().toISOString(),
    },
  ],
  total: 2,
};

describe("AuditTrail Component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(api.get).mockResolvedValue({ data: mockLogs });
  });

  it("renders the journal d'audit section", async () => {
    render(
      <MemoryRouter>
        <AuditTrail />
      </MemoryRouter>,
    );

    expect(screen.getByText("Activité")).toBeInTheDocument();

    await waitFor(
      () => {
        expect(screen.getByText("Scan lancé")).toBeInTheDocument();
      },
      { timeout: 5000 },
    );
  }, 15000);

  it("handles fetch errors gracefully", async () => {
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(api.get).mockRejectedValueOnce(new Error("API Error"));

    render(
      <MemoryRouter>
        <AuditTrail />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining("Failed to fetch"),
        expect.any(Error),
      );
    });
  }, 15000);

  it("opens a dialog with the parsed details when clicking info button", async () => {
    render(
      <MemoryRouter>
        <AuditTrail />
      </MemoryRouter>,
    );

    await waitFor(
      () => {
        expect(screen.getByText("Scan lancé")).toBeInTheDocument();
      },
      { timeout: 5000 },
    );

    const infoButtons = screen.getAllByTitle("Voir les détails");

    fireEvent.click(infoButtons[0]);
    expect(screen.getByRole("dialog")).toHaveTextContent("scan_id");
  }, 15000);

  it("handles empty logs gracefully", async () => {
    vi.mocked(api.get).mockResolvedValueOnce({ data: { logs: [], total: 0 } });

    render(
      <MemoryRouter>
        <AuditTrail />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(
        screen.getByText(/Aucune activité enregistrée/i),
      ).toBeInTheDocument();
    });
  }, 15000);
});
