import { render, screen, waitFor } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { FakeAuthGuardGateway, InMemoryLocalStore } from "@/application/testing/fakes";
import { MyDayScreen } from "@/presentation/screens/MyDayScreen";
import { AppProvider } from "@/presentation/composition/AppProvider";
import { createContainer } from "@/presentation/composition/container";
import { createSeedState } from "@/domain/entities/state";
import { makeDraft } from "@/testing/fixtures";
import { failure } from "@/application/ports/errors";

jest.mock("expo-router", () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn() }),
  useLocalSearchParams: () => ({}),
}));

const METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

function renderScreen(gateway: FakeAuthGuardGateway, store: InMemoryLocalStore) {
  return render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <AppProvider container={createContainer({ gateway, store })}>
        <MyDayScreen />
      </AppProvider>
    </SafeAreaProvider>,
  );
}

describe("MyDayScreen", () => {
  it("shows the demo date, the plan quota and both patients", async () => {
    const gateway = new FakeAuthGuardGateway();
    gateway.workspace = { workspaceId: "ws-1", plan: "free", usage: 2, limit: 20 };

    await renderScreen(gateway, new InMemoryLocalStore());

    await waitFor(() => {
      expect(screen.getByText("Tuesday 10 November 2026")).toBeOnTheScreen();
    });
    expect(screen.getByText("2 of 20 letter extractions used")).toBeOnTheScreen();
    expect(screen.getByText("Patient PT-1001")).toBeOnTheScreen();
    expect(screen.getByText("Patient PT-3001")).toBeOnTheScreen();
    expect(screen.getByText("Approve the letter")).toBeOnTheScreen();
  });

  it("shows the saved authorization instead of the setup prompt", async () => {
    const gateway = new FakeAuthGuardGateway();
    gateway.draft = makeDraft();
    const store = new InMemoryLocalStore();
    store.state = {
      ...createSeedState(),
      setup: {
        authorizationId: "draft-1",
        approvedAt: "2026-11-29T12:00:00.000Z",
        patientRef: "PT-1001",
        payer: "Sunrise Health",
      },
    };

    await renderScreen(gateway, store);

    await waitFor(() => {
      expect(screen.getByText("Signed approval")).toBeOnTheScreen();
    });
    expect(screen.queryByText("Approve the letter")).toBeNull();
  });

  it("drops a saved authorization the workspace no longer knows", async () => {
    const gateway = new FakeAuthGuardGateway();
    gateway.failures.getDraft = failure("not_found", "authorization_not_found", 404);
    const store = new InMemoryLocalStore();
    store.state = {
      ...createSeedState(),
      setup: {
        authorizationId: "draft-1",
        approvedAt: "2026-11-29T12:00:00.000Z",
        patientRef: "PT-1001",
        payer: "Sunrise Health",
      },
    };

    await renderScreen(gateway, store);

    await waitFor(() => {
      expect(
        screen.getByText("The saved authorization is gone. Run the setup again to approve it."),
      ).toBeOnTheScreen();
    });
    expect(screen.getByText("Approve the letter")).toBeOnTheScreen();
    expect(store.state.setup).toBeNull();
  });

  it("fails closed and offers a retry when the API is unreachable", async () => {
    const gateway = new FakeAuthGuardGateway();
    gateway.failures.me = failure("network", "Cannot reach the API.");

    await renderScreen(gateway, new InMemoryLocalStore());

    await waitFor(() => {
      expect(screen.getByText("Cannot reach the AuthGuard API")).toBeOnTheScreen();
    });
    expect(screen.getByText("Try again")).toBeOnTheScreen();
    expect(screen.queryByText("2 of 20 letter extractions used")).toBeNull();
  });
});
