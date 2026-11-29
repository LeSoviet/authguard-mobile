import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { Alert } from "@/presentation/components/Alert";
import { Button } from "@/presentation/components/Button";
import { Card } from "@/presentation/components/Card";
import { Screen } from "@/presentation/components/Screen";
import { Body, Meta, Title } from "@/presentation/components/Text";
import { useApp } from "@/presentation/composition/AppProvider";
import { spacing } from "@/presentation/theme/tokens";

/** Reset demo: seed the history again and clear the planned list. The API is untouched. */
export function ResetScreen() {
  const router = useRouter();
  const { resetDemo, setNotice } = useApp();
  const [working, setWorking] = useState(false);
  const [failed, setFailed] = useState(false);

  async function reset(): Promise<void> {
    setWorking(true);
    setFailed(false);
    const done = await resetDemo();
    setWorking(false);
    if (!done) {
      setFailed(true);
      return;
    }
    setNotice("Demo reset.");
    router.replace("/");
  }

  return (
    <Screen
      title="Reset demo"
      subtitle="Clears this device only."
      onBack={() => router.back()}
    >
      <Card>
        <Title>What resets</Title>
        <Body>· The approved authorization</Body>
        <Body>· Saved sessions, back to the demo session</Body>
        <Body>· Planned sessions</Body>
        <Meta>Your extraction quota is not affected.</Meta>
        <View style={styles.actions}>
          <Button
            label="Reset demo data"
            variant="danger"
            loading={working}
            onPress={() => void reset()}
          />
        </View>
      </Card>

      {failed ? (
        <Alert tone="danger" title="Could not reset">
          The device storage refused the write. Close the app and try again.
        </Alert>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: "row",
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
});
