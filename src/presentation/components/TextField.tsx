import { StyleSheet, TextInput, View, type KeyboardTypeOptions } from "react-native";

import { Body, Label, Meta } from "@/presentation/components/Text";
import { useTheme } from "@/presentation/theme/theme";
import { radius, spacing, touchTarget } from "@/presentation/theme/tokens";

interface TextFieldProps {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  description?: string;
  error?: string | null;
  keyboardType?: KeyboardTypeOptions;
  autoCapitalize?: "none" | "sentences" | "words" | "characters";
  multiline?: boolean;
  editable?: boolean;
}

/** Labelled input with description and error, both announced to screen readers. */
export function TextField({
  label,
  value,
  onChangeText,
  placeholder,
  description,
  error = null,
  keyboardType = "default",
  autoCapitalize = "none",
  multiline = false,
  editable = true,
}: TextFieldProps) {
  const theme = useTheme();
  return (
    <View style={styles.base}>
      <Label style={{ color: theme.colors.textSecondary }}>{label}</Label>
      <TextInput
        accessibilityLabel={label}
        accessibilityHint={description ?? error ?? undefined}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.colors.textMuted}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        autoCorrect={false}
        multiline={multiline}
        editable={editable}
        style={[
          styles.input,
          {
            backgroundColor: theme.colors.surface,
            borderColor: error === null ? theme.colors.border : theme.colors.danger,
            color: theme.colors.foreground,
            fontFamily: theme.fonts.body,
            minHeight: multiline ? 96 : touchTarget,
          },
        ]}
      />
      {error === null ? null : (
        <Body accessibilityRole="alert" style={{ color: theme.colors.danger }}>
          {error}
        </Body>
      )}
      {description === undefined ? null : <Meta>{description}</Meta>}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    gap: spacing.xs,
  },
  input: {
    borderWidth: 1,
    borderRadius: radius.control,
    // 16px keeps the keyboard from zooming on phones.
    fontSize: 16,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    textAlignVertical: "top",
  },
});
