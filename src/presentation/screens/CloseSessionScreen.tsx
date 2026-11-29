import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, Switch, View } from "react-native";

import type { Failure } from "@/application/ports/errors";
import type { CheckRowResult } from "@/domain/entities/check";
import type { SessionRecord } from "@/domain/entities/session";
import {
  DEMO_CPT,
  DEMO_DATE,
  DEMO_PAYER,
  DEMO_PROVIDER_ROLE,
  DEMO_REFS,
  DEMO_SUPERVISOR,
} from "@/domain/demo";
import {
  DURATION_OPTIONS,
  type DurationOption,
} from "@/domain/services/durationOptions";
import { reasonCopy } from "@/domain/services/reasonCopy";
import { Alert } from "@/presentation/components/Alert";
import { Badge } from "@/presentation/components/Badge";
import { Button } from "@/presentation/components/Button";
import { Card } from "@/presentation/components/Card";
import { Screen } from "@/presentation/components/Screen";
import { SegmentedControl } from "@/presentation/components/SegmentedControl";
import { Body, Label, Meta, Title } from "@/presentation/components/Text";
import { TextField } from "@/presentation/components/TextField";
import { useApp } from "@/presentation/composition/AppProvider";
import { formatDay, formatMinutes, formatUnits } from "@/presentation/format";
import { outcomeColor, outcomeLabel, useTheme } from "@/presentation/theme/theme";
import { spacing } from "@/presentation/theme/tokens";

type State =
  | { phase: "idle" }
  | { phase: "checking" }
  | { phase: "done"; row: CheckRowResult }
  | { phase: "failed"; error: Failure };

/**
 * Close the session: real supervisor and signed-note values, a final check, and a
 * save only when the API did not block the row.
 */
export function CloseSessionScreen() {
  const theme = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ patient?: string; minutes?: string }>();
  const { container, local, saveHistory, setNotice } = useApp();

  const patientRef =
    typeof params.patient === "string" && params.patient !== ""
      ? params.patient
      : DEMO_REFS.authorized;

  const requested = Number(params.minutes);
  const initialMinutes: DurationOption =
    DURATION_OPTIONS.find((option) => option === requested) ?? 60;

  const [minutes, setMinutes] = useState<DurationOption>(initialMinutes);
  const [supervisor, setSupervisor] = useState(DEMO_SUPERVISOR);
  const [noteSigned, setNoteSigned] = useState(true);
  const [state, setState] = useState<State>({ phase: "idle" });
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [scrollToken, setScrollToken] = useState(0);

  function record(): SessionRecord {
    return {
      patientRef,
      payer: DEMO_PAYER,
      cptCode: DEMO_CPT,
      date: DEMO_DATE,
      minutes,
      providerRole: DEMO_PROVIDER_ROLE,
      supervisorRef: supervisor.trim(),
      noteSigned,
    };
  }

  async function runCheck(): Promise<void> {
    setSaveError(null);
    setState({ phase: "checking" });
    const result = await container.checkSession.execute({
      history: local.history,
      candidate: record(),
    });
    if (result.ok) {
      setState({ phase: "done", row: result.value.row });
    } else {
      setState({ phase: "failed", error: result.error });
    }
    setScrollToken((token) => token + 1);
  }

  async function save(row: CheckRowResult): Promise<void> {
    setSaving(true);
    const result = await saveHistory(row, record());
    setSaving(false);
    if (!result.ok) {
      setSaveError(result.error.message);
      return;
    }
    setNotice(`${formatMinutes(row.minutes)} saved to the history.`);
    router.replace("/");
  }

  return (
    <Screen
      title="Close the session"
      eyebrow={`${formatDay(DEMO_DATE)} · ${patientRef}`}
      subtitle="Record what happened, then run the final check."
      onBack={() => router.back()}
      scrollToEndToken={scrollToken}
    >
      <Card>
        <Label>Duration</Label>
        <SegmentedControl<DurationOption>
          label="Session duration"
          options={DURATION_OPTIONS.map((option) => ({
            value: option,
            label: `${option} min`,
            accessibilityLabel: `${option} minutes`,
          }))}
          value={minutes}
          onChange={setMinutes}
        />

        <TextField
          label="Supervisor reference"
          value={supervisor}
          onChangeText={setSupervisor}
          placeholder="e.g. initials of the supervisor on duty"
          description="Required by the insurer for this service."
        />

        <View style={styles.switchRow}>
          <View style={styles.flex}>
            <Label>Session note signed</Label>
            <Meta>Required by the insurer.</Meta>
          </View>
          <Switch
            accessibilityLabel="Session note signed"
            value={noteSigned}
            onValueChange={setNoteSigned}
            trackColor={{ false: theme.colors.borderStrong, true: theme.colors.success }}
            thumbColor={theme.colors.surface}
          />
        </View>

        <Button
          label="Run the final check"
          loading={state.phase === "checking"}
          onPress={() => void runCheck()}
        />
      </Card>

      {state.phase === "failed" ? (
        <Alert
          tone="danger"
          title="The final check did not run"
          action={<Button label="Try again" variant="secondary" size="md" onPress={() => void runCheck()} />}
        >
          {state.error.message}
        </Alert>
      ) : null}

      {state.phase === "done" ? (
        <Card>
          <View style={styles.rowBetween}>
            <View style={styles.flex}>
              <Title>{formatMinutes(state.row.minutes)}</Title>
              <Meta>{formatUnits(state.row.units)}, counted in 15-min blocks</Meta>
            </View>
            <Badge
              label={outcomeLabel(state.row.result)}
              tone={
                state.row.result === "PASS"
                  ? "success"
                  : state.row.result === "WARN"
                    ? "warning"
                    : "danger"
              }
              dot
            />
          </View>

          {state.row.reasons.length === 0 ? (
            <Body>Nothing to fix.</Body>
          ) : (
            <View style={styles.section}>
              {state.row.reasons.map((reason) => (
                <View key={`${reason.rule}-${reason.message}`}>
                  <Body style={{ color: outcomeColor(theme.colors, state.row.result) }}>
                    {reasonCopy(reason)}
                  </Body>
                  <Meta>
                    Office detail: {reason.rule} · {reason.message}
                  </Meta>
                </View>
              ))}
            </View>
          )}

          {state.row.result === "BLOCK" ? (
            <Alert tone="danger" title="Blocked, not saved">
              Fix the item above and check again.
            </Alert>
          ) : (
            <View style={styles.section}>
              <Button
                label="Save to the session history"
                loading={saving}
                onPress={() => void save(state.row)}
              />
              {saveError === null ? null : (
                <Alert tone="danger" title="Could not save">
                  {saveError}
                </Alert>
              )}
            </View>
          )}

          <Meta>Saved sessions count towards future checks.</Meta>
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    gap: 2,
  },
  rowBetween: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: spacing.md,
    justifyContent: "space-between",
  },
  section: {
    gap: spacing.md,
  },
  switchRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 44,
  },
});
