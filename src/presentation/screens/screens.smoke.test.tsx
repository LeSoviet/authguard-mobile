import { render, screen, waitFor } from "@testing-library/react-native";
import type { ReactElement } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { FakeAuthGuardGateway, InMemoryLocalStore } from "@/application/testing/fakes";
import { AnotherDayScreen } from "@/presentation/screens/AnotherDayScreen";
import { CloseSessionScreen } from "@/presentation/screens/CloseSessionScreen";
import { ResetScreen } from "@/presentation/screens/ResetScreen";
import { SessionCheckScreen } from "@/presentation/screens/SessionCheckScreen";
import { AppProvider } from "@/presentation/composition/AppProvider";
import { createContainer } from "@/presentation/composition/container";
import { makeRow, makeRun } from "@/testing/fixtures";

jest.mock("expo-router", () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn() }),
  useLocalSearchParams: () => ({ patient: "PT-1001", minutes: "120" }),
}));

const METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

function renderWithApp(node: ReactElement, gateway: FakeAuthGuardGateway) {
  return render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <AppProvider container={createContainer({ gateway, store: new InMemoryLocalStore() })}>
        {node}
      </AppProvider>
    </SafeAreaProvider>,
  );
}

function gatewayWithRun(): FakeAuthGuardGateway {
  const gateway = new FakeAuthGuardGateway();
  // Echo the requested duration, the way the API returns the row it evaluated.
  gateway.runCheck = async (csv: string) => {
    const lines = csv.split("\r\n");
    const cells = (lines[lines.length - 1] ?? "").split(",");
    const minutes = Number(cells[4]);
    return makeRun([
      makeRow({
        row_number: lines.length - 1,
        minutes,
        units: Math.floor(minutes / 15),
        result: "PASS",
      }),
    ]);
  };
  return gateway;
}

describe("screen smoke tests", () => {
  it("renders Before the session with every duration checked", async () => {
    await renderWithApp(<SessionCheckScreen />, gatewayWithRun());

    expect(await screen.findByText("Before the session")).toBeOnTheScreen();
    await waitFor(() => {
      expect(screen.getByText("150 min")).toBeOnTheScreen();
    });
    expect(screen.getAllByText("Fits").length).toBe(4);
    expect(screen.getByText("150 min is the longest that fits")).toBeOnTheScreen();
  });

  it("renders Find another day and offers the planned list", async () => {
    await renderWithApp(<AnotherDayScreen />, gatewayWithRun());

    expect(await screen.findByText("Find another day")).toBeOnTheScreen();
    await waitFor(() => {
      expect(screen.getByText("Add to planned")).toBeOnTheScreen();
    });
  });

  it("renders Close the session with its inputs", async () => {
    await renderWithApp(<CloseSessionScreen />, gatewayWithRun());

    expect(await screen.findByText("Close the session")).toBeOnTheScreen();
    expect(screen.getByLabelText("Supervisor reference")).toBeOnTheScreen();
    expect(screen.getByLabelText("Session note signed")).toBeOnTheScreen();
    expect(screen.getByText("Run the final check")).toBeOnTheScreen();
  });

  it("renders Reset demo", async () => {
    await renderWithApp(<ResetScreen />, gatewayWithRun());

    expect(await screen.findByText("Reset demo")).toBeOnTheScreen();
    expect(screen.getByText("Reset demo data")).toBeOnTheScreen();
  });
});
