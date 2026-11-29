import { render, screen, userEvent, waitFor } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { FakeAuthGuardGateway, InMemoryLocalStore } from "@/application/testing/fakes";
import { SetupScreen } from "@/presentation/screens/SetupScreen";
import { AppProvider } from "@/presentation/composition/AppProvider";
import { createContainer } from "@/presentation/composition/container";
import { evidence, makeDraft, makeLine } from "@/testing/fixtures";

const mockReplace = jest.fn();

jest.mock("expo-router", () => ({
  useRouter: () => ({ push: jest.fn(), replace: mockReplace, back: jest.fn() }),
  useLocalSearchParams: () => ({}),
}));

const METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

function renderSetup(gateway: FakeAuthGuardGateway, store: InMemoryLocalStore) {
  return render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <AppProvider container={createContainer({ gateway, store })}>
        <SetupScreen />
      </AppProvider>
    </SafeAreaProvider>,
  );
}

describe("SetupScreen", () => {
  it("extracts, shows the quotes and approves, saving the setup on the device", async () => {
    const user = userEvent.setup();
    const gateway = new FakeAuthGuardGateway();
    gateway.draft = makeDraft();
    gateway.approved = makeDraft({ status: "approved" });
    const store = new InMemoryLocalStore();

    await renderSetup(gateway, store);

    await user.press(await screen.findByRole("button", { name: "Extract the letter" }));

    expect(await screen.findByText("PT-1001")).toBeOnTheScreen();
    expect(screen.getAllByText("“a quote”").length).toBeGreaterThan(0);

    await user.press(screen.getByRole("button", { name: "Approve the authorization" }));

    await waitFor(() => {
      expect(store.state.setup?.authorizationId).toBe("draft-1");
    });
    expect(store.state.setup?.patientRef).toBe("PT-1001");
    expect(gateway.calls).toContain("approve");
    expect(mockReplace).toHaveBeenCalledWith("/");
  });

  it("cannot approve while a flag is unconfirmed and confirms it through the API", async () => {
    const user = userEvent.setup();
    const gateway = new FakeAuthGuardGateway();
    gateway.draft = makeDraft({ lines: [makeLine({ units_approved: evidence(40, true) })] });
    const store = new InMemoryLocalStore();

    await renderSetup(gateway, store);

    await user.press(await screen.findByRole("button", { name: "Extract the letter" }));

    expect(
      await screen.findByRole("button", { name: "Approve the authorization" }),
    ).toBeDisabled();

    await user.press(screen.getByRole("button", { name: "I confirmed it" }));

    await waitFor(() => {
      expect(gateway.lastConfirmPath).toBe("lines[0].units_approved");
    });
    expect(gateway.calls).not.toContain("approve");
  });
});
