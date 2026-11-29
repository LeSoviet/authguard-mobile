import { useRouter } from "expo-router";
import { CalendarClock, ShieldCheck } from "lucide-react-native";
import { StyleSheet, View } from "react-native";

import { Alert } from "@/presentation/components/Alert";
import { Badge } from "@/presentation/components/Badge";
import { Button } from "@/presentation/components/Button";
import { Card } from "@/presentation/components/Card";
import { EmptyState } from "@/presentation/components/EmptyState";
import { Screen } from "@/presentation/components/Screen";
import { Skeleton } from "@/presentation/components/Skeleton";
import { Body, Label, Meta, Subtitle, Title } from "@/presentation/components/Text";
import { UsageMeter } from "@/presentation/components/UsageMeter";
import { useApp } from "@/presentation/composition/AppProvider";
import { DEMO_DATE, DEMO_PAYER, DEMO_REFS } from "@/domain/demo";
import { serviceName } from "@/domain/services/serviceNames";
import { formatDay, formatMinutes, formatShortDay } from "@/presentation/format";
import { useTheme } from "@/presentation/theme/theme";
import { radius, spacing } from "@/presentation/theme/tokens";

const PATIENTS = [
  { ref: DEMO_REFS.authorized },
  { ref: DEMO_REFS.unauthorized },
] as const;

/** "My day": the two demo patients, the demo date and the plan quota. */
export function MyDayScreen() {
  const theme = useTheme();
  const router = useRouter();
  const {
    ready,
    workspace,
    workspaceFailure,
    local,
    notice,
    setNotice,
    refreshWorkspace,
  } = useApp();

  const setup = local.setup;

  return (
    <Screen
      title="My day"
      eyebrow={formatDay(DEMO_DATE)}
      subtitle="Check a session before you run it."
    >
      {notice === null ? null : (
        <Alert
          tone="info"
          title="Done"
          action={<Button label="Dismiss" variant="ghost" size="sm" onPress={() => setNotice(null)} />}
        >
          {notice}
        </Alert>
      )}

      {!ready ? (
        <Card>
          <Skeleton height={14} width="40%" />
          <Skeleton height={22} width="70%" />
          <Skeleton height={14} width="90%" />
        </Card>
      ) : workspaceFailure === null ? null : (
        <Alert
          tone="danger"
          title="Cannot reach the AuthGuard API"
          action={<Button label="Try again" variant="secondary" size="md" onPress={() => void refreshWorkspace()} />}
        >
          {workspaceFailure.message}
        </Alert>
      )}

      {workspace === null ? null : (
        <Card>
          <View style={styles.rowBetween}>
            <View style={styles.flex}>
              <Label>Plan</Label>
              <Subtitle>{workspace.plan === "pro" ? "Pro plan" : "Free plan"}</Subtitle>
            </View>
            <Badge
              label={workspace.plan === "pro" ? "Pro" : "Free"}
              tone={workspace.plan === "pro" ? "success" : "neutral"}
              dot
            />
          </View>
          <UsageMeter used={workspace.usage} total={workspace.limit} />
        </Card>
      )}

      {setup === null ? (
        <Alert
          tone="info"
          title="No authorization yet"
          action={
            <Button label="Approve the letter" size="md" onPress={() => router.push("/setup")} />
          }
        >
          Approve the synthetic letter once and this device can check sessions.
        </Alert>
      ) : (
        <Card>
          <View style={styles.rowBetween}>
            <View style={styles.flex}>
              <Label>Signed approval</Label>
              <Subtitle>
                {setup.patientRef} · {setup.payer}
              </Subtitle>
            </View>
            <ShieldCheck size={20} color={theme.colors.success} strokeWidth={1.8} />
          </View>
          <Meta>Saved on this device.</Meta>
          <View style={styles.actions}>
            <Button
              label="Open setup"
              variant="ghost"
              size="md"
              onPress={() => router.push("/setup")}
            />
          </View>
        </Card>
      )}

      <View style={styles.section}>
        <Title>Patients</Title>
        {PATIENTS.map((patient) => {
          const hasAuthorization = setup !== null && setup.patientRef === patient.ref;
          return (
            <Card key={patient.ref}>
              <View style={styles.rowBetween}>
                <Subtitle>Patient {patient.ref}</Subtitle>
                <Badge
                  label={hasAuthorization ? "Covered" : "No approval yet"}
                  tone={hasAuthorization ? "success" : "neutral"}
                  dot
                />
              </View>
              <Meta>
                {DEMO_PAYER} · {serviceName("97153")}
              </Meta>
              <View style={styles.actions}>
                <Button
                  label="Before the session"
                  size="md"
                  onPress={() =>
                    router.push({ pathname: "/session", params: { patient: patient.ref } })
                  }
                />
              </View>
            </Card>
          );
        })}
      </View>

      <View style={styles.section}>
        <Title>Planned</Title>
        {local.planned.length === 0 ? (
          <EmptyState
            icon={<CalendarClock size={22} color={theme.colors.textMuted} strokeWidth={1.6} />}
            title="Nothing planned"
            message="Sessions that fit another day show up here."
          />
        ) : (
          <Card>
            {local.planned.map((entry) => (
              <View key={`${entry.patientRef}-${entry.date}`} style={styles.rowBetween}>
                <View style={styles.flex}>
                  <Body style={{ color: theme.colors.foreground }}>{entry.patientRef}</Body>
                  <Meta>{formatShortDay(entry.date)}</Meta>
                </View>
                <Badge label={formatMinutes(entry.minutes)} tone="info" />
              </View>
            ))}
          </Card>
        )}
      </View>

      <View style={styles.footer}>
        <Button
          label="Reset demo"
          variant="ghost"
          size="md"
          onPress={() => router.push("/reset")}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  flex: {
    flex: 1,
    gap: 2,
  },
  footer: {
    alignItems: "center",
    borderRadius: radius.panel,
    gap: spacing.sm,
    paddingTop: spacing.sm,
  },
  rowBetween: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    justifyContent: "space-between",
  },
  section: {
    gap: spacing.md,
  },
});
