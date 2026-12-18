import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LaunchpadForm } from "../components/LaunchpadForm";

const createScan = vi.fn();

let mockIsLoading = false;
let mockError: string | null = null;
const mockTopologyLoading = false;
const mockTopologyError: string | null = null;

vi.mock("../hooks/useCreateScan", () => ({
  useCreateScan: () => ({
    createScan,
    isLoading: mockIsLoading,
    error: mockError,
  }),
}));

vi.mock("../hooks/useTopology", () => ({
  useTopology: () => ({
    nodes: [
      {
        id: "host-1",
        kind: "host",
        label: "server-1",
        ipAddresses: ["10.0.0.1"],
        ports: [],
        exposedPorts: [],
        processes: [],
        vulnerable: false,
        highlighted: false,
        vulnerabilityCount: 0,
      },
      {
        id: "container-1",
        kind: "container",
        label: "api",
        subtitle: "nginx:latest",
        image: "nginx:latest",
        hostId: "host-1",
        ipAddresses: [],
        ports: [{ number: 80, protocol: "tcp" }],
        exposedPorts: [],
        processes: [],
        vulnerable: false,
        highlighted: false,
        vulnerabilityCount: 0,
      },
    ],
    edges: [],
    isLoading: mockTopologyLoading,
    error: mockTopologyError,
  }),
  formatTopologyPort: (port: { protocol?: string; number?: number }) =>
    `${port.protocol || "tcp"}/${port.number}`,
}));

vi.mock("../components/ScanProgressTracker", () => ({
  ScanProgressTracker: ({
    scanId,
    onReset,
  }: {
    scanId: string;
    onReset: () => void;
  }) => (
    <div>
      tracker-{scanId}
      <button onClick={onReset}>reset-btn</button>
    </div>
  ),
}));

describe("LaunchpadForm", () => {
  it("submits a scan and swaps to the progress tracker", async () => {
    const onScanUpdate = vi.fn();
    createScan.mockResolvedValueOnce({
      scan_id: "scan-99",
      temporal_workflow_id: "wf-99",
      status: "PENDING",
    });

    render(<LaunchpadForm onScanUpdate={onScanUpdate} />);

    fireEvent.click(screen.getByRole("button", { name: /api/i }));
    fireEvent.click(screen.getByRole("button", { name: "Lancer le scan" }));

    await waitFor(() =>
      expect(screen.getByText("tracker-scan-99")).toBeInTheDocument(),
    );
    expect(createScan).toHaveBeenCalledWith({
      targetNodeIds: ["container-1"],
      targetLabel: "api",
    });
    expect(onScanUpdate).toHaveBeenCalledTimes(1);
  });

  it("handles reset", async () => {
    createScan.mockResolvedValueOnce({
      scan_id: "scan-123",
      status: "PENDING",
    });
    render(<LaunchpadForm />);

    fireEvent.click(screen.getByRole("button", { name: /Lancer le scan/i }));

    await waitFor(() =>
      expect(screen.getByText("tracker-scan-123")).toBeInTheDocument(),
    );

    const resetButton = screen.getByText("reset-btn");
    fireEvent.click(resetButton);

    expect(screen.getByText("Topologie détectée")).toBeInTheDocument();
  });

  it("shows an image input and no port input in custom-image mode", () => {
    render(<LaunchpadForm />);
    fireEvent.click(
      screen.getByRole("button", { name: /image personnalisée/i }),
    );
    expect(
      screen.getByRole("textbox", { name: /référence de l'image/i }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/port/i)).not.toBeInTheDocument();
    expect(screen.queryByText("Topologie détectée")).not.toBeInTheDocument();
  });

  it("submits the custom image without registry by default", async () => {
    createScan.mockClear();
    createScan.mockResolvedValueOnce({ scan_id: "abc", status: "PENDING" });
    render(<LaunchpadForm />);
    fireEvent.click(
      screen.getByRole("button", { name: /image personnalisée/i }),
    );
    fireEvent.change(
      screen.getByRole("textbox", { name: /référence de l'image/i }),
      { target: { value: "gitea/gitea:1.22" } },
    );
    fireEvent.click(screen.getByRole("button", { name: "Lancer le scan" }));
    await waitFor(() =>
      expect(createScan).toHaveBeenCalledWith({
        customImage: { image: "gitea/gitea:1.22" },
      }),
    );
  });

  it("submits optional private registry credentials", async () => {
    createScan.mockClear();
    createScan.mockResolvedValueOnce({ scan_id: "abc", status: "PENDING" });
    render(<LaunchpadForm />);
    fireEvent.click(
      screen.getByRole("button", { name: /image personnalisée/i }),
    );
    fireEvent.change(
      screen.getByRole("textbox", { name: /référence de l'image/i }),
      { target: { value: "reg.example.com/team/app:1" } },
    );
    fireEvent.click(screen.getByRole("button", { name: /registre privé/i }));
    fireEvent.change(
      screen.getByRole("textbox", { name: /hôte du registre/i }),
      {
        target: { value: "reg.example.com" },
      },
    );
    fireEvent.change(
      screen.getByRole("textbox", { name: /utilisateur du registre/i }),
      { target: { value: "bob" } },
    );
    fireEvent.change(screen.getByLabelText(/mot de passe du registre/i), {
      target: { value: "s3cret" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Lancer le scan" }));
    await waitFor(() =>
      expect(createScan).toHaveBeenCalledWith({
        customImage: {
          image: "reg.example.com/team/app:1",
          registry: {
            host: "reg.example.com",
            username: "bob",
            password: "s3cret",
          },
        },
      }),
    );
  });

  it("disables submit in custom mode until an image is entered", () => {
    render(<LaunchpadForm />);
    fireEvent.click(
      screen.getByRole("button", { name: /image personnalisée/i }),
    );
    expect(
      screen.getByRole("button", { name: "Lancer le scan" }),
    ).toBeDisabled();
  });

  it("displays error message", () => {
    mockError = "Validation failed";
    render(<LaunchpadForm />);
    expect(screen.getByText("Validation failed")).toBeInTheDocument();
    mockError = null; // reset for other tests
  });

  it("shows loading state when submitting", () => {
    mockIsLoading = true;
    render(<LaunchpadForm />);
    expect(screen.getByText("Lancement...")).toBeInTheDocument();
    expect(screen.getByTestId("loading-spinner")).toBeInTheDocument();
    mockIsLoading = false; // reset
  });
});
