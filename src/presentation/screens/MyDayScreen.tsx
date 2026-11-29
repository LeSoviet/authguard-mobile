import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";

import { Alert } from "@/presentation/components/Alert";
import { Button } from "@/presentation/components/Button";
import { Card } from "@/presentation/components/Card";
import { Screen } from "@/presentation/components/Screen";
import { Skeleton } from "@/presentation/components/Skeleton";
import { Body, Meta, Title } from "@/presentation/components/Text";
import { UsageMeter } from "@/presentation/components/UsageMeter";
import { useApp } from "@/presentation/composition/AppProvider";
import { DEMO_DATE, DEMO_PAYER, DEMO_REFS } from "@/domain/demo";
import { serviceName } from "@/domain/services/serviceNames";
import { formatDay } from "@/presentation/format";
import { spacing } from "@/presentation/theme/tokens";

const PATIENTS = [
  { ref: DEMO_REFS.authorized },
  { ref: DEMO_REFS.unauthorized },
] as const;

/** Today: who is the session for? Everything else follows the answer. */
export function MyDayScreen() {
  const router = useRouter();
  const { ready, workspace, workspaceFailure, local, notice, setNotice, refreshWorkspace } =
    useApp();

  const setup = local.setup;

  return (
    <Screen
      title="Today"
      eyebrow={formatDay(DEMO_DATE)}
      subtitle="Who is the session for?"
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

      {setup === null ? (
        <Card>
          <Title>First, approve the letter</Title>
          <Body>One tap. Then this phone can check sessions.</Body>
          <View style={styles.actions}>
            <Button label="Approve the letter" size="md" onPress={() => router.push("/setup")} />
          </View>
        </Card>
      ) : null}

      <View style={styles.section}>
        {PATIENTS.map((patient) => (
          <Button
            key={patient.ref}
            label={`Patient ${patient.ref}`}
            size="lg"
            onPress={() => router.push({ pathname: "/session", params: { patient: patient.ref } })}
          />
        ))}
        <Meta>
          {DEMO_PAYER} · {serviceName("97153")} · supervisor present, note signed.
        </Meta>
      </View>

      {workspace === null ? null : (
        <UsageMeter used={workspace.usage} total={workspace.limit} />
      )}

      {local.planned.length === 0 ? null : (
        <Card>
          <Title>Planned</Title>
          {local.planned.map((entry) => (
            <Body key={`${entry.patientRef}-${entry.date}`}>
              Patient {entry.patientRef} · {entry.minutes} min · {entry.date}
            </Body>
          ))}
        </Card>
      )}

      <View style={styles.footer}>
        {setup === null ? null : (
          <Button
            label="Change authorization"
            variant="ghost"
            size="md"
            onPress={() => router.push("/setup")}
          />
        )}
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
  footer: {
    alignItems: "center",
    gap: spacing.sm,
  },
  section: {
    gap: spacing.md,
  },
});
