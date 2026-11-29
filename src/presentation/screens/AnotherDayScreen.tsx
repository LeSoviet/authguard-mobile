import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";

import type { Failure } from "@/application/ports/errors";
import type { CheckRowResult } from "@/domain/entities/check";
import type { SessionRecord } from "@/domain/entities/session";
import {
  DEMO_CPT,
  DEMO_PAYER,
  DEMO_PROVIDER_ROLE,
  DEMO_REFS,
  DEMO_SUPERVISOR,
  OTHER_DAY,
} from "@/domain/demo";
import {
  DURATION_OPTIONS,
  isAllowed,
  type DurationOption,
} from "@/domain/services/durationOptions";
import { reasonCopy } from "@/domain/services/reasonCopy";
import { Alert } from "@/presentation/components/Alert";
import { Badge } from "@/presentation/components/Badge";
import { Button } from "@/presentation/components/Button";
import { Card } from "@/presentation/components/Card";
import { Screen } from "@/presentation/components/Screen";
import { SegmentedControl } from "@/presentation/components/SegmentedControl";
import { Skeleton } from "@/presentation/components/Skeleton";
import { Body, Label, Meta, Title } from "@/presentation/components/Text";
import { useApp } from "@/presentation/composition/AppProvider";
import { formatDay, formatMinutes, formatUnits } from "@/presentation/format";
import { outcomeColor, outcomeLabel, useTheme } from "@/presentation/theme/theme";
import { spacing } from "@/presentation/theme/tokens";

type State =
  | { phase: "loading" }
  | { phase: "done"; row: CheckRowResult }
  | { phase: "failed"; error: Failure };

/** Find another day: offered only when this week's approved time is used up. */
export function AnotherDayScreen() {
  const theme = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ patient?: string; minutes?: string }>();
  const { container, local, savePlanned, setNotice } = useApp();

  const patientRef =
    typeof params.patient === "string" && params.patient !== ""
      ? params.patient
      : DEMO_REFS.authorized;

  const requested = Number(params.minutes);
  const initialMinutes: DurationOption = DURATION_OPTIONS.find((option) => option === requested) ?? 150;

  const [minutes, setMinutes] = useState<DurationOption>(initialMinutes);
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<State>({ phase: "loading" });
  const [saving, setSaving] = useState(false);

  const base: Omit<SessionRecord, "minutes"> = {
    patientRef,
    payer: DEMO_PAYER,
    cptCode: DEMO_CPT,
    date: OTHER_DAY,
    providerRole: DEMO_PROVIDER_ROLE,
    supervisorRef: DEMO_SUPERVISOR,
    noteSigned: true,
  };

  // The effect above owns every request; changing the duration or retrying re-runs it.
  const retry = (): void => {
    setState({ phase: "loading" });
    setAttempt((value) => value + 1);
  };

  useEffect(() => {
    let cancelled = false;
    void container.checkSession
      .execute({ history: local.history, candidate: { ...base, minutes } })
      .then((result) => {
        if (cancelled) {
          return;
        }
        if (result.ok) {
          setState({ phase: "done", row: result.value.row });
        } else {
          setState({ phase: "failed", error: result.error });
        }
      });
    return () => {
      cancelled = true;
    };
    // `base` is rebuilt every render; its fields are covered by the deps below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [container, local.history, minutes, patientRef, attempt]);

  async function addToPlanned(row: CheckRowResult): Promise<void> {
    setSaving(true);
    const result = await savePlanned({ patientRef, date: row.date, minutes: row.minutes });
    setSaving(false);
    if (result.ok) {
      setNotice(`${formatMinutes(row.minutes)} added to planned.`);
      router.replace("/");
    }
  }

  return (
    <Screen
      title="Find another day"
      eyebrow={`${formatDay(OTHER_DAY)} · ${patientRef}`}
      subtitle="The same session next week."
      onBack={() => router.back()}
    >
      <Card>
        <Label>Duration</Label>
        <SegmentedControl<DurationOption>
          label="Duration to check"
          options={DURATION_OPTIONS.map((option) => ({
            value: option,
            label: `${option} min`,
            accessibilityLabel: `${option} minutes`,
          }))}
          value={minutes}
          onChange={(next) => {
            setState({ phase: "loading" });
            setMinutes(next);
          }}
        />
        <Meta>Offered because this week&apos;s units are used up.</Meta>
      </Card>

      {state.phase === "loading" ? (
        <View style={styles.section}>
          <Skeleton height={16} width="40%" />
          <Skeleton height={72} />
        </View>
      ) : null}

      {state.phase === "failed" ? (
        <Alert
          tone="danger"
          title="Could not verify this day"
          action={
            <Button label="Try again" variant="secondary" size="md" onPress={retry} />
          }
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

          {state.row.reasons.length === 0 ? null : (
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

          {isAllowed(state.row) ? (
            <View style={styles.section}>
              <Body>This day fits.</Body>
              <Button
                label="Add to planned"
                size="md"
                loading={saving}
                onPress={() => void addToPlanned(state.row)}
              />
            </View>
          ) : (
            <Alert tone="danger" title="Needs office review">
              This day is blocked too.
            </Alert>
          )}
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
});
