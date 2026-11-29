import { render, screen, waitFor } from "@testing-library/react-native";
import type { ReactElement } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { FakeAuthGuardGateway, InMemoryLocalStore } from "@/application/testing/fakes";
import { AnswerScreen } from "@/presentation/screens/AnswerScreen";
import { MyDayScreen } from "@/presentation/screens/MyDayScreen";
import { ResetScreen } from "@/presentation/screens/ResetScreen";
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
  it("renders Today with both patients", async () => {
    await renderWithApp(<MyDayScreen />, gatewayWithRun());

    expect(await screen.findByText("Today")).toBeOnTheScreen();
    await waitFor(() => {
      expect(screen.getByText("Patient PT-1001")).toBeOnTheScreen();
    });
    expect(screen.getByText("Patient PT-3001")).toBeOnTheScreen();
  });

  it("renders one verdict instead of one card per duration", async () => {
    await renderWithApp(<AnswerScreen />, gatewayWithRun());

    expect(await screen.findByText("Today's answer")).toBeOnTheScreen();
    await waitFor(() => {
      expect(screen.getByText("Yes — up to 150 min today.")).toBeOnTheScreen();
    });
    expect(screen.queryByText("150 min is the longest that fits")).toBeNull();
  });

  it("renders Reset demo", async () => {
    await renderWithApp(<ResetScreen />, gatewayWithRun());

    expect(await screen.findByText("Reset demo")).toBeOnTheScreen();
    expect(screen.getByText("Reset demo data")).toBeOnTheScreen();
  });
});
