import { useLocalSearchParams, useRouter } from "expo-router";
import { ArrowRight, CalendarPlus } from "lucide-react-native";
import { useCallback, useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";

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
  longestAllowed,
  needsAnotherDay,
  type DurationEvaluation,
  type DurationOption,
} from "@/domain/services/durationOptions";
import { reasonCopy } from "@/domain/services/reasonCopy";
import { Alert } from "@/presentation/components/Alert";
import { Badge } from "@/presentation/components/Badge";
import { Button } from "@/presentation/components/Button";
import { Card } from "@/presentation/components/Card";
import { EmptyState } from "@/presentation/components/EmptyState";
import { Screen } from "@/presentation/components/Screen";
import { Skeleton } from "@/presentation/components/Skeleton";
import { Body, Label, Meta, Subtitle, Title } from "@/presentation/components/Text";
import { useApp } from "@/presentation/composition/AppProvider";
import { formatDay, formatMinutes, formatUnits } from "@/presentation/format";
import { outcomeColor, outcomeLabel, useTheme } from "@/presentation/theme/theme";
import { blend, radius, spacing } from "@/presentation/theme/tokens";

/**
 * "Before the session": one API request per duration, history included. The
 * screen only reads what the API returned; nothing is computed locally.
 */
export function SessionCheckScreen() {
  const theme = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ patient?: string }>();
  const { container, local } = useApp();

  const patientRef =
    typeof params.patient === "string" && params.patient !== ""
      ? params.patient
      : DEMO_REFS.authorized;

  const [checks, setChecks] = useState<DurationCheckView[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshToken, setRefreshToken] = useState(0);

  const base: Omit<SessionRecord, "minutes"> = {
    patientRef,
    payer: DEMO_PAYER,
    cptCode: DEMO_CPT,
    date: DEMO_DATE,
    providerRole: DEMO_PROVIDER_ROLE,
    supervisorRef: DEMO_SUPERVISOR,
    noteSigned: true,
  };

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
  const best = longestAllowed(allowed);
  const blockedWithR3 = (checks ?? []).find(
    (check) => check.result.ok && needsAnotherDay(check.result.value),
  );
  const allFailed = (checks ?? []).length > 0 && (checks ?? []).every((check) => !check.result.ok);

  return (
    <Screen
      title="Before the session"
      eyebrow={`${formatDay(DEMO_DATE)} · ${patientRef}`}
      subtitle={`${DEMO_PAYER} · ${DEMO_CPT} · with ${DEMO_SUPERVISOR} and a signed note.`}
      onBack={() => router.back()}
    >
      {loading ? (
        <View style={styles.section}>
          <Skeleton height={16} width="50%" />
          <Skeleton height={88} />
          <Skeleton height={88} />
        </View>
      ) : null}

      {!loading && allFailed ? (
        <Alert
          tone="danger"
          title="Could not verify any duration"
          action={<Button label="Try again" variant="secondary" size="md" onPress={retry} />}
        >
          No request went through. Nothing is allowed until a check succeeds.
        </Alert>
      ) : null}

      {!loading && checks !== null && allowed.length > 0 ? (
        <Alert tone={best === null ? "warning" : "info"} title={summaryTitle(best)}>
          {best === null
            ? "Every duration is blocked for this patient, payer and date."
            : "Checked with the sessions you already saved."}
        </Alert>
      ) : null}

      {!loading && checks !== null && allowed.length === 0 && !allFailed ? (
        <EmptyState
          title="No duration fits today"
          message="The API blocked every option. Read the reasons below and pick the next step."
        />
      ) : null}

      {loading ? null : (
        <View style={styles.section}>
          {(checks ?? []).map((check) => (
            <DurationCard
              key={check.minutes}
              check={check}
              isBest={check.minutes === best}
              onRetry={retry}
            />
          ))}
        </View>
      )}

      <Card>
        <Label>Next step</Label>
        <View style={styles.actions}>
          <Button
            label="Close the session"
            size="md"
            disabled={best === null}
            onPress={() =>
              router.push({
                pathname: "/close-session",
                params: { patient: patientRef, minutes: String(best ?? 60) },
              })
            }
          />
          {blockedWithR3 === undefined ? null : (
            <Button
              label="Find another day"
              variant="secondary"
              size="md"
              onPress={() =>
                router.push({
                  pathname: "/another-day",
                  params: {
                    patient: patientRef,
                    minutes: String(blockedWithR3.minutes),
                  },
                })
              }
            />
          )}
        </View>
        {blockedWithR3 === undefined ? null : (
          <View style={styles.inline}>
            <CalendarPlus size={16} color={theme.colors.textSecondary} strokeWidth={1.8} />
            <Meta>
              This week&apos;s units are used up. Check the same session next week.
            </Meta>
          </View>
        )}
      </Card>
    </Screen>
  );
}

interface DurationCheckView {
  minutes: DurationOption;
  result: { ok: true; value: CheckRowResult } | { ok: false; error: Failure };
}

function summaryTitle(best: number | null): string {
  return best === null ? "No duration fits" : `${formatMinutes(best)} is the longest that fits`;
}

function DurationCard({
  check,
  isBest,
  onRetry,
}: {
  check: DurationCheckView;
  isBest: boolean;
  onRetry: () => void;
}) {
  const theme = useTheme();

  if (!check.result.ok) {
    return (
      <Alert
        tone="danger"
        title={`${formatMinutes(check.minutes)} could not be verified`}
        action={<Button label="Retry" variant="secondary" size="sm" onPress={onRetry} />}
      >
        {check.result.error.message}
      </Alert>
    );
  }

  const row = check.result.value;
  const color = outcomeColor(theme.colors, row.result);

  const bestStyle = isBest
    ? {
        borderColor: theme.colors.accent,
        backgroundColor: blend(theme.colors.accent, theme.colors.surface, 0.1),
        borderWidth: 2,
      }
    : null;

  return (
    <Card raised={!isBest} {...(bestStyle === null ? {} : { style: bestStyle })}>
      <View style={styles.rowBetween}>
        <View style={styles.flex}>
          <Title>{formatMinutes(row.minutes)}</Title>
          <Meta>{formatUnits(row.units)}</Meta>
        </View>
        <Badge
          label={outcomeLabel(row.result)}
          tone={row.result === "PASS" ? "success" : row.result === "WARN" ? "warning" : "danger"}
          dot
        />
      </View>

      {isBest ? (
        <View style={styles.inline}>
          <ArrowRight size={16} color={theme.colors.accent} strokeWidth={1.8} />
          <Meta style={{ color: theme.colors.accent, fontFamily: theme.fonts.bodySemibold }}>
            Longest that fits today
          </Meta>
        </View>
      ) : null}

      {row.reasons.length === 0 ? (
        <Body style={{ color: theme.colors.textSecondary }}>
          {row.result === "PASS" ? "Nothing to flag." : "Warning."}
        </Body>
      ) : (
        <View style={styles.section}>
          {row.reasons.map((reason) => (
            <View key={`${reason.rule}-${reason.message}`} style={styles.reason}>
              <Body style={{ color }}>{reasonCopy(reason)}</Body>
              <Subtitle style={{ color: theme.colors.foreground }}>{reason.rule}</Subtitle>
              <Meta>{reason.message}</Meta>
            </View>
          ))}
        </View>
      )}
    </Card>
  );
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
  inline: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.xs,
  },
  reason: {
    borderRadius: radius.control,
    gap: spacing.xs,
    paddingLeft: spacing.md,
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
