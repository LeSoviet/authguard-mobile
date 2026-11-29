import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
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
  OTHER_DAY,
} from "@/domain/demo";
import {
  DURATION_OPTIONS,
  isAllowed,
  longestAllowed,
  needsAnotherDay,
  type DurationEvaluation,
  type DurationOption,
} from "@/domain/services/durationOptions";
import { reasonCopy } from "@/domain/services/reasonCopy";
import { Alert } from "@/presentation/components/Alert";
import { Button } from "@/presentation/components/Button";
import { Card } from "@/presentation/components/Card";
import { Screen } from "@/presentation/components/Screen";
import { SegmentedControl } from "@/presentation/components/SegmentedControl";
import { Skeleton } from "@/presentation/components/Skeleton";
import { Body, Label, Meta, Title } from "@/presentation/components/Text";
import { TextField } from "@/presentation/components/TextField";
import { useApp } from "@/presentation/composition/AppProvider";
import { formatDay, formatMinutes, formatShortDay } from "@/presentation/format";
import { useTheme } from "@/presentation/theme/theme";
import { spacing } from "@/presentation/theme/tokens";

interface DurationCheckView {
  minutes: DurationOption;
  result: { ok: true; value: CheckRowResult } | { ok: false; error: Failure };
}

/**
 * The answer: one verdict for this patient and day, then close and save.
 * Every sentence on screen comes from an API result; nothing is decided here.
 */
export function AnswerScreen() {
  const theme = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ patient?: string }>();
  const { container, local, saveHistory, savePlanned, setNotice } = useApp();

  const patientRef =
    typeof params.patient === "string" && params.patient !== ""
      ? params.patient
      : DEMO_REFS.authorized;

  const base: Omit<SessionRecord, "minutes"> = {
    patientRef,
    payer: DEMO_PAYER,
    cptCode: DEMO_CPT,
    date: DEMO_DATE,
    providerRole: DEMO_PROVIDER_ROLE,
    supervisorRef: DEMO_SUPERVISOR,
    noteSigned: true,
  };

  const [checks, setChecks] = useState<DurationCheckView[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshToken, setRefreshToken] = useState(0);

  useEffect(() => {
    let cancelled = false;
    void container.checkDurations
      .execute(local.history, base, DURATION_OPTIONS)
      .then((results) => {
        if (!cancelled) {
          setChecks(results.map((entry) => ({ minutes: entry.minutes, result: entry.result })));
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
    // `base` is rebuilt every render; the fields that matter are in the deps below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [container, local.history, patientRef, refreshToken]);

  const retry = useCallback(() => {
    setLoading(true);
    setRefreshToken((token) => token + 1);
  }, []);

  const allowed: DurationEvaluation[] = (checks ?? []).flatMap((check) =>
    check.result.ok ? [{ minutes: check.minutes, row: check.result.value }] : [],
  );
  const best = loading ? null : longestAllowed(allowed);
  const blockedWithR3 = (checks ?? []).find(
    (check) => check.result.ok && needsAnotherDay(check.result.value),
  );
  const allFailed = !loading && (checks ?? []).length > 0 && (checks ?? []).every((check) => !check.result.ok);
  const shouldCheckOtherDay = !loading && best === null && !allFailed && blockedWithR3 !== undefined;

  const [other, setOther] = useState<{
    key: number;
    row: CheckRowResult | null;
    failed: boolean;
  } | null>(null);

  useEffect(() => {
    if (!shouldCheckOtherDay || blockedWithR3 === undefined) {
      return;
    }
    const key = blockedWithR3.minutes;
    if (other?.key === key) {
      return;
    }
    let cancelled = false;
    void container.checkSession
      .execute({
        history: local.history,
        candidate: { ...base, date: OTHER_DAY, minutes: blockedWithR3.minutes },
      })
      .then((result) => {
        if (cancelled) {
          return;
        }
        if (result.ok) {
          setOther({ key, row: result.value.row, failed: false });
        } else {
          setOther({ key, row: null, failed: true });
        }
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [container, local.history, patientRef, shouldCheckOtherDay, blockedWithR3?.minutes]);

  const otherForKey =
    other !== null && other.key === blockedWithR3?.minutes ? other : null;
  const otherRow = otherForKey?.row ?? null;
  const otherFailed = otherForKey?.failed ?? false;

  const [minutes, setMinutes] = useState<DurationOption | null>(null);
  const effectiveMinutes: DurationOption = minutes ?? best ?? 60;

  const [supervisor, setSupervisor] = useState(DEMO_SUPERVISOR);
  const [noteSigned, setNoteSigned] = useState(true);
  const [finalRow, setFinalRow] = useState<CheckRowResult | null>(null);
  const [finalFailure, setFinalFailure] = useState<Failure | null>(null);
  const [checking, setChecking] = useState(false);
  const [saving, setSaving] = useState(false);

  async function save(): Promise<void> {
    setChecking(true);
    setFinalFailure(null);
    setFinalRow(null);
    const checked = await container.checkSession.execute({
      history: local.history,
      candidate: {
        patientRef,
        payer: DEMO_PAYER,
        cptCode: DEMO_CPT,
        date: DEMO_DATE,
        minutes: effectiveMinutes,
        providerRole: DEMO_PROVIDER_ROLE,
        supervisorRef: supervisor.trim(),
        noteSigned,
      },
    });
    setChecking(false);
    if (!checked.ok) {
      setFinalFailure(checked.error);
      return;
    }
    if (checked.value.row.result === "BLOCK") {
      setFinalRow(checked.value.row);
      return;
    }
    setSaving(true);
    const saved = await saveHistory(checked.value.row, {
      patientRef,
      payer: DEMO_PAYER,
      cptCode: DEMO_CPT,
      date: DEMO_DATE,
      minutes: effectiveMinutes,
      providerRole: DEMO_PROVIDER_ROLE,
      supervisorRef: supervisor.trim(),
      noteSigned,
    });
    setSaving(false);
    if (!saved.ok) {
      setFinalFailure(saved.error);
      return;
    }
    setNotice(`${formatMinutes(checked.value.row.minutes)} saved.`);
    router.replace("/");
  }

  async function planOtherDay(): Promise<void> {
    if (otherRow === null) {
      return;
    }
    const planned = await savePlanned({
      patientRef,
      date: otherRow.date,
      minutes: otherRow.minutes,
    });
    if (planned.ok) {
      setNotice(`${formatMinutes(otherRow.minutes)} planned for ${formatShortDay(otherRow.date)}.`);
      router.replace("/");
    }
  }

  return (
    <Screen
      title="Today's answer"
      eyebrow={`${formatDay(DEMO_DATE)} · Patient ${patientRef}`}
      subtitle="One answer, checked with the office."
      onBack={() => router.back()}
    >
      {loading ? (
        <Card>
          <Skeleton height={22} width="80%" />
          <Skeleton height={14} width="60%" />
        </Card>
      ) : allFailed ? (
        <Alert
          tone="danger"
          title="Couldn't verify — nothing is allowed yet"
          action={<Button label="Try again" variant="secondary" size="md" onPress={retry} />}
        >
          No check went through.
        </Alert>
      ) : best !== null ? (
        <Card>
          <Title>
            Yes — up to {formatMinutes(best)} today.
          </Title>
          <Meta>Checked with the sessions you already saved.</Meta>
        </Card>
      ) : otherRow !== null && isAllowed(otherRow) ? (
        <Card>
          <Title>Not today — {formatShortDay(OTHER_DAY)} fits.</Title>
          <Meta>This week is full. Same session, fresh week.</Meta>
          <View style={styles.actions}>
            <Button label={`Plan it for ${formatShortDay(OTHER_DAY)}`} size="md" onPress={() => void planOtherDay()} />
          </View>
        </Card>
      ) : shouldCheckOtherDay && !otherFailed ? (
        <Card>
          <Title>Not today — checking {formatShortDay(OTHER_DAY)}…</Title>
        </Card>
      ) : (
        <Card>
          <Title>Not today — ask the office.</Title>
          {firstWhy(checks, otherRow) === null ? null : <Body>{firstWhy(checks, otherRow)}</Body>}
        </Card>
      )}

      {!loading && !allFailed && best !== null ? (
        <Card>
          <Label>Close and save</Label>
          <SegmentedControl<DurationOption>
            label="Session duration"
            options={DURATION_OPTIONS.map((option) => ({
              value: option,
              label: `${option} min`,
              accessibilityLabel: `${option} minutes`,
            }))}
            value={effectiveMinutes}
            onChange={setMinutes}
          />
          <TextField
            label="Supervisor on duty"
            value={supervisor}
            onChangeText={setSupervisor}
            placeholder="e.g. initials of the supervisor on duty"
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
          <Button label="Save session" loading={checking || saving} onPress={() => void save()} />
          {finalFailure === null ? null : (
            <Alert tone="danger" title="Couldn't save">
              {finalFailure.message}
            </Alert>
          )}
          {finalRow === null ? null : (
            <Alert tone="danger" title="Blocked — not saved">
              {firstWhy(null, finalRow) ?? "Fix it and try again."}
            </Alert>
          )}
        </Card>
      ) : null}
    </Screen>
  );
}

function firstWhy(checks: DurationCheckView[] | null, row: CheckRowResult | null): string | null {
  const reasons = row !== null ? row.reasons : (checks ?? []).flatMap((check) =>
    check.result.ok ? check.result.value.reasons : [],
  );
  const first = reasons[0];
  return first === undefined ? null : reasonCopy(first);
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  flex: {
    flex: 1,
    gap: 2,
  },
  switchRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 44,
  },
});
