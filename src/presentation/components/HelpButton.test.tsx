import { render, screen, userEvent } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { HelpButton } from "@/presentation/components/HelpButton";

const METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

describe("HelpButton", () => {
  it("opens the guide and closes it again", async () => {
    const user = userEvent.setup();

    await render(
      <SafeAreaProvider initialMetrics={METRICS}>
        <HelpButton />
      </SafeAreaProvider>,
    );

    expect(screen.queryByText("How this works")).toBeNull();

    await user.press(screen.getByLabelText("Help"));

    expect(await screen.findByText("How this works")).toBeOnTheScreen();
    expect(screen.getByText("The three answers")).toBeOnTheScreen();
    expect(screen.getByText("Close the session")).toBeOnTheScreen();

    await user.press(screen.getByLabelText("Close help"));

    expect(screen.queryByText("How this works")).toBeNull();
  });
});
