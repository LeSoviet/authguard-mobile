import { useRouter } from "expo-router";
import { FileText, Flag } from "lucide-react-native";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import type { Failure } from "@/application/ports/errors";
import type { DraftPatch } from "@/application/ports/gateway";
import { Alert } from "@/presentation/components/Alert";
import { Badge } from "@/presentation/components/Badge";
import { Button } from "@/presentation/components/Button";
import { Card } from "@/presentation/components/Card";
import { Screen } from "@/presentation/components/Screen";
import { Stepper } from "@/presentation/components/Stepper";
import { Body, Label, Meta, Subtitle, Title } from "@/presentation/components/Text";
import { TextField } from "@/presentation/components/TextField";
import { useApp } from "@/presentation/composition/AppProvider";
import {
  asPeriod,
  type AuthorizationPeriod,
  type DraftAuthorization,
  type Evidence,
} from "@/domain/entities/authorization";
import { DEMO_DATE } from "@/domain/demo";
import { serviceName } from "@/domain/services/serviceNames";
import { approvalGate } from "@/domain/services/approvalGate";
import { fieldLabel, formatDay } from "@/presentation/format";
import { useTheme } from "@/presentation/theme/theme";
import { spacing } from "@/presentation/theme/tokens";

const SCALAR_PATHS = ["patient_ref", "payer", "auth_number", "start_date", "end_date"] as const;

const STEPS = ["Extract the letter", "Review the values", "Approve"];

/** Setup: extract, review every value with its quote, confirm flags, approve. */
export function SetupScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { container, local, workspace, refreshWorkspace, saveSetup, forgetSetup, setNotice } =
    useApp();

  const [draft, setDraft] = useState<DraftAuthorization | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");

  const setup = local.setup;
  const quotaExhausted = workspace !== null && workspace.usage >= workspace.limit;

  async function extract(): Promise<void> {
    setBusy("extract");
    setFailure(null);
    const result = await container.extractLetter.execute();
    setBusy(null);
    if (result.ok) {
      setDraft(result.value);
      await refreshWorkspace();
    } else {
      setFailure(result.error);
    }
  }

  async function reloadSaved(): Promise<void> {
    if (setup === null) {
      return;
    }
    setBusy("reload");
    setFailure(null);
    const result = await container.loadDraft.execute(setup.authorizationId);
    setBusy(null);
    if (result.ok) {
      setDraft(result.value);
      return;
    }
    if (result.error.kind === "not_found") {
      await forgetSetup();
      setNotice("The saved authorization expired. Approve the letter again.");
      setDraft(null);
      return;
    }
    setFailure(result.error);
  }

  async function confirm(path: string): Promise<void> {
    if (draft === null) {
      return;
    }
    setBusy(path);
    setFailure(null);
    const result = await container.confirmField.execute(draft.id, path);
    setBusy(null);
    if (result.ok) {
      setDraft(result.value);
    } else {
      setFailure(result.error);
    }
  }

  async function saveValue(path: string): Promise<void> {
    if (draft === null) {
      return;
    }
    const patch = buildPatch(draft, path, editValue);
    if (patch === null) {
      setFailure({
        kind: "rejected",
        message: "Enter a valid value for this field.",
        status: null,
        missingFields: [],
        csvErrors: [],
        quota: null,
      });
      return;
    }
    setBusy(path);
    setFailure(null);
    const result = await container.patchDraft.execute(draft.id, patch);
    setBusy(null);
    if (result.ok) {
      setDraft(result.value);
      setEditing(null);
      setEditValue("");
    } else {
      setFailure(result.error);
    }
  }

  async function savePeriod(index: number, period: AuthorizationPeriod): Promise<void> {
    if (draft === null) {
      return;
    }
    const patch = buildPeriodPatch(draft, index, period);
    if (patch === null) {
      return;
    }
    setBusy(`lines[${index}].period`);
    setFailure(null);
    const result = await container.patchDraft.execute(draft.id, patch);
    setBusy(null);
    if (result.ok) {
      setDraft(result.value);
    } else {
      setFailure(result.error);
    }
  }

  async function approve(): Promise<void> {
    if (draft === null) {
      return;
    }
    setBusy("approve");
    setFailure(null);
    const approved = await container.approveAuthorization.execute(draft.id);
    if (!approved.ok) {
      setBusy(null);
      setFailure(approved.error);
      return;
    }
    const value = approved.value;
    const saved = await saveSetup({
      authorizationId: value.id,
      approvedAt: new Date().toISOString(),
      patientRef: value.patient_ref.value ?? "",
      payer: value.payer.value ?? "",
    });
    setBusy(null);
    if (!saved.ok) {
      setFailure(saved.error);
      return;
    }
    setDraft(value);
    setNotice("Authorization approved.");
    router.replace("/");
  }

  const gate = draft === null ? null : approvalGate(draft);
  const step =
    draft === null
      ? setup === null
        ? 0
        : STEPS.length
      : gate?.canApprove === true
        ? 2
        : 1;

  return (
    <Screen
      title="Set up the authorization"
      eyebrow={formatDay(DEMO_DATE)}
      subtitle="Review the letter, then approve it."
      onBack={() => router.back()}
    >
      <Stepper steps={STEPS} current={step} />

      {failure === null ? null : (
        <FailureAlert
          failure={failure}
          onRetry={() => {
            if (failure.kind === "quota_exceeded") {
              setFailure(null);
              return;
            }
            void (draft === null ? extract() : approve());
          }}
        />
      )}

      {draft === null && setup !== null ? (
        <Card>
          <Title>Saved authorization</Title>
          <Body>
            {setup.patientRef} · {setup.payer}
          </Body>
          <Meta>Using it does not spend an extraction.</Meta>
          <View style={styles.actions}>
            <Button
              label="Use saved"
              size="md"
              onPress={() => router.replace("/")}
            />
            <Button
              label="Check again"
              variant="secondary"
              size="md"
              loading={busy === "reload"}
              onPress={() => void reloadSaved()}
            />
            <Button
              label="Extract again"
              variant="ghost"
              size="md"
              loading={busy === "extract"}
              onPress={() => void extract()}
            />
          </View>
        </Card>
      ) : null}

      {draft === null && setup === null ? (
        <Card>
          <FileText size={22} color={theme.colors.accent} strokeWidth={1.8} />
          <Title>Extract the demo letter</Title>
          <Body>Reads the Sunrise Health letter. Uses one extraction.</Body>
          {quotaExhausted ? (
            <Alert tone="warning" title="No extractions left">
              Reuse the saved authorization or reset the demo.
            </Alert>
          ) : (
            <Button
              label="Extract the letter"
              loading={busy === "extract"}
              onPress={() => void extract()}
            />
          )}
        </Card>
      ) : null}

      {draft === null ? null : (
        <DraftReview
          draft={draft}
          busy={busy}
          editing={editing}
          editValue={editValue}
          approving={busy === "approve"}
          onEdit={(path, value) => {
            setEditing(path);
            setEditValue(value);
          }}
          onChangeValue={setEditValue}
          onCancelEdit={() => {
            setEditing(null);
            setEditValue("");
          }}
          onSaveValue={(path) => void saveValue(path)}
          onConfirm={(path) => void confirm(path)}
          onSavePeriod={(index, period) => void savePeriod(index, period)}
          onApprove={() => void approve()}
        />
      )}
    </Screen>
  );
}

interface DraftReviewProps {
  draft: DraftAuthorization;
  busy: string | null;
  editing: string | null;
  editValue: string;
  approving: boolean;
  onEdit: (path: string, value: string) => void;
  onChangeValue: (value: string) => void;
  onCancelEdit: () => void;
  onSaveValue: (path: string) => void;
  onConfirm: (path: string) => void;
  onSavePeriod: (index: number, period: AuthorizationPeriod) => void;
  onApprove: () => void;
}

function DraftReview({ draft, ...props }: DraftReviewProps) {
  const gate = approvalGate(draft);

  return (
    <View style={styles.section}>
      <Card>
        <View style={styles.rowBetween}>
          <Title>Draft</Title>
          <Badge
            label={draft.status === "approved" ? "Approved" : "Draft"}
            tone={draft.status === "approved" ? "success" : "neutral"}
            dot
          />
        </View>
        <Meta>Each value includes its quote. Time is counted in 15-min blocks.</Meta>
      </Card>

      {SCALAR_PATHS.map((path) => (
        <EvidenceRow
          key={path}
          path={path}
          evidence={draft[path]}
          busy={props.busy === path}
          editing={props.editing === path}
          editValue={props.editValue}
          onEdit={props.onEdit}
          onChangeValue={props.onChangeValue}
          onCancelEdit={props.onCancelEdit}
          onSaveValue={props.onSaveValue}
          onConfirm={props.onConfirm}
        />
      ))}

      {draft.lines.map((line, index) => (
        <View key={`line-${index}`} style={styles.section}>
          <Title>
            Service {index + 1}
            {typeof line.cpt_code.value === "string" && line.cpt_code.value !== ""
              ? ` · ${serviceName(line.cpt_code.value)}`
              : null}
          </Title>
          <EvidenceRow
            path={`lines[${index}].cpt_code`}
            evidence={line.cpt_code}
            busy={props.busy === `lines[${index}].cpt_code`}
            editing={props.editing === `lines[${index}].cpt_code`}
            editValue={props.editValue}
            onEdit={props.onEdit}
            onChangeValue={props.onChangeValue}
            onCancelEdit={props.onCancelEdit}
            onSaveValue={props.onSaveValue}
            onConfirm={props.onConfirm}
          />
          <EvidenceRow
            path={`lines[${index}].units_approved`}
            evidence={line.units_approved}
            busy={props.busy === `lines[${index}].units_approved`}
            editing={props.editing === `lines[${index}].units_approved`}
            editValue={props.editValue}
            onEdit={props.onEdit}
            onChangeValue={props.onChangeValue}
            onCancelEdit={props.onCancelEdit}
            onSaveValue={props.onSaveValue}
            onConfirm={props.onConfirm}
          />
          <Card style={styles.evidenceCard}>
            <View style={styles.rowBetween}>
              <Label>{fieldLabel(`lines[${index}].period`)}</Label>
              {line.period.value === null ? (
                <Badge label="Not found" tone="warning" />
              ) : line.period.flagged ? (
                <Badge label="Needs confirmation" tone="danger" dot />
              ) : (
                <Badge label="Verified" tone="success" dot />
              )}
            </View>
            {line.period.value === null ? (
              <View style={styles.actions}>
                <Button
                  label="Per week (resets Monday)"
                  variant="secondary"
                  size="md"
                  loading={props.busy === `lines[${index}].period`}
                  onPress={() => props.onSavePeriod(index, "per_week")}
                />
                <Button
                  label="Whole approval"
                  variant="secondary"
                  size="md"
                  loading={props.busy === `lines[${index}].period`}
                  onPress={() => props.onSavePeriod(index, "per_auth")}
                />
              </View>
            ) : (
              <Subtitle>
                {asPeriod(line.period.value) === "per_auth"
                  ? "Whole approval (one shared bucket)"
                  : "Per week (resets Monday)"}
              </Subtitle>
            )}
            {line.period.quote === null ? null : (
              <Meta style={{ fontStyle: "italic" }}>“{line.period.quote}”</Meta>
            )}
            {line.period.flagged ? (
              <Button
                label="I confirmed it"
                variant="secondary"
                size="md"
                loading={props.busy === `lines[${index}].period`}
                onPress={() => props.onConfirm(`lines[${index}].period`)}
              />
            ) : null}
          </Card>
        </View>
      ))}

      <Card>
        <Title>Approve</Title>
        {gate.canApprove ? (
          <Body>Ready to approve.</Body>
        ) : (
          <View style={styles.section}>
            {gate.missing.length > 0 ? (
              <Alert tone="warning" title="Missing values">
                <View style={styles.section}>
                  {gate.missing.map((path) => (
                    <Body key={path}>• {fieldLabel(path)}</Body>
                  ))}
                </View>
              </Alert>
            ) : null}
            {gate.unconfirmed.length > 0 ? (
              <Alert tone="warning" title="Needs your confirmation">
                Press “I confirmed it” on the values marked above.
              </Alert>
            ) : null}
          </View>
        )}
        <Button
          label="Approve the authorization"
          loading={props.approving}
          disabled={!gate.canApprove}
          onPress={props.onApprove}
        />
      </Card>
    </View>
  );
}

interface EvidenceRowProps {
  path: string;
  evidence: Evidence<string | number>;
  busy: boolean;
  editing: boolean;
  editValue: string;
  onEdit: (path: string, value: string) => void;
  onChangeValue: (value: string) => void;
  onCancelEdit: () => void;
  onSaveValue: (path: string) => void;
  onConfirm: (path: string) => void;
}

function EvidenceRow({ path, evidence, ...props }: EvidenceRowProps) {
  const theme = useTheme();
  const isMissing = evidence.value === null;

  return (
    <Card style={styles.evidenceCard}>
      <View style={styles.rowBetween}>
        <Label>{fieldLabel(path)}</Label>
        {isMissing ? (
          <Badge label="Not found" tone="warning" />
        ) : evidence.flagged ? (
          <Badge label="Needs confirmation" tone="danger" dot />
        ) : evidence.verified ? (
          <Badge label="Verified" tone="success" dot />
        ) : (
          <Badge label="Set by you" tone="neutral" dot />
        )}
      </View>

      {props.editing ? (
        <View style={styles.section}>
          <TextField
            label={fieldLabel(path)}
            value={props.editValue}
            onChangeText={props.onChangeValue}
            keyboardType={path.endsWith("units_approved") ? "number-pad" : "default"}
          />
          <View style={styles.actions}>
            <Button
              label="Save value"
              size="md"
              loading={props.busy}
              onPress={() => props.onSaveValue(path)}
            />
            <Button label="Cancel" variant="ghost" size="md" onPress={props.onCancelEdit} />
          </View>
        </View>
      ) : (
        <ValueLine evidence={evidence} />
      )}

      {evidence.flagged ? (
        <View style={styles.section}>
          <View style={styles.flagRow}>
            <Flag size={16} color={theme.colors.danger} strokeWidth={1.8} />
            <Body style={{ color: theme.colors.danger }}>
              The quote does not prove this value. Check it, then confirm.
            </Body>
          </View>
          <Button
            label="I confirmed it"
            variant="secondary"
            size="md"
            loading={props.busy}
            onPress={() => props.onConfirm(path)}
          />
        </View>
      ) : null}

      {isMissing && !props.editing ? (
        <Button
          label="Enter value"
          variant="secondary"
          size="md"
          onPress={() => props.onEdit(path, "")}
        />
      ) : null}
    </Card>
  );
}

function ValueLine({ evidence }: { evidence: Evidence<string | number> }) {
  const theme = useTheme();
  if (evidence.value === null) {
    return (
      <Body style={{ color: theme.colors.warning }}>
        Not in the letter. Add it to continue.
      </Body>
    );
  }
  const value = typeof evidence.value === "number" ? String(evidence.value) : evidence.value;
  return (
    <View style={styles.section}>
      <Subtitle>{value}</Subtitle>
      {evidence.quote === null ? null : (
        <Meta style={{ fontStyle: "italic" }}>“{evidence.quote}”</Meta>
      )}
    </View>
  );
}

function FailureAlert({ failure, onRetry }: { failure: Failure; onRetry: () => void }) {
  if (failure.kind === "quota_exceeded") {
    return (
      <Alert tone="warning" title="No extractions left">
        {failure.quota?.usage ?? 0} of {failure.quota?.limit ?? 0} used. Reuse the saved
        authorization.
      </Alert>
    );
  }
  return (
    <Alert
      tone="danger"
      title="Could not finish"
      action={<Button label="Try again" variant="secondary" size="md" onPress={onRetry} />}
    >
      {failure.message}
    </Alert>
  );
}

function linePatches(draft: DraftAuthorization) {
  // Quotes must travel with the values: the API replaces the whole lines array,
  // so a patch without quotes would leave every line unverified and flagged.
  return draft.lines.map((line) => ({
    cpt_code: { value: line.cpt_code.value, quote: line.cpt_code.quote },
    units_approved: { value: line.units_approved.value, quote: line.units_approved.quote },
    period: { value: line.period.value, quote: line.period.quote },
  }));
}

function buildPeriodPatch(
  draft: DraftAuthorization,
  index: number,
  period: AuthorizationPeriod,
): DraftPatch | null {
  if (draft.lines[index] === undefined) {
    return null;
  }
  const lines = linePatches(draft);
  const target = lines[index];
  if (target === undefined) {
    return null;
  }
  lines[index] = { ...target, period: { value: period, quote: target.period.quote } };
  return { lines };
}

function buildPatch(
  draft: DraftAuthorization,
  path: string,
  rawValue: string,
): DraftPatch | null {
  const value = rawValue.trim();
  if (value === "") {
    return null;
  }
  const lineMatch = /^lines\[(\d+)\]\.(cpt_code|units_approved)$/.exec(path);
  if (lineMatch !== null) {
    const index = Number(lineMatch[1]);
    const key = lineMatch[2];
    const lines = linePatches(draft);
    const target = lines[index];
    if (target === undefined) {
      return null;
    }
    if (key === "cpt_code") {
      lines[index] = { ...target, cpt_code: { value, quote: target.cpt_code.quote } };
      return { lines };
    }
    const units = Number(value);
    if (!Number.isInteger(units) || units < 0) {
      return null;
    }
    lines[index] = {
      ...target,
      units_approved: { value: units, quote: target.units_approved.quote },
    };
    return { lines };
  }

  switch (path) {
    case "patient_ref":
      return { patient_ref: { value } };
    case "payer":
      return { payer: { value } };
    case "auth_number":
      return { auth_number: { value } };
    case "start_date":
    case "end_date": {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return null;
      }
      return path === "start_date" ? { start_date: { value } } : { end_date: { value } };
    }
    default:
      return null;
  }
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  evidenceCard: {
    gap: spacing.sm,
    padding: spacing.md,
  },
  flagRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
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
