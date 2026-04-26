import React from 'react';
import { StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { colors, fontSize, radius, spacing } from '../theme';

type Props = TextInputProps & {
  label: string;
  error?: string;
  hint?: string;
  rightSlot?: React.ReactNode;
};

export function Field({ label, error, hint, rightSlot, style, ...rest }: Props) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.row}>
        <TextInput
          {...rest}
          placeholderTextColor={colors.textMuted}
          style={[styles.input, !!rightSlot && styles.inputWithSlot, error && styles.inputError, style]}
        />
        {rightSlot ? <View style={styles.slot}>{rightSlot}</View> : null}
      </View>
      {error ? <Text style={styles.errorText}>{error}</Text> : hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: spacing.md },
  label: { fontSize: fontSize.sm, color: colors.textMuted, marginBottom: spacing.xs, fontWeight: '500' },
  row: { flexDirection: 'row', alignItems: 'stretch' },
  input: {
    flex: 1,
    minHeight: 48,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    fontSize: fontSize.md,
    color: colors.text,
  },
  inputWithSlot: {
    borderTopRightRadius: 0,
    borderBottomRightRadius: 0,
    borderRightWidth: 0,
  },
  inputError: { borderColor: colors.danger },
  slot: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    backgroundColor: colors.primaryLight,
    borderTopRightRadius: radius.md,
    borderBottomRightRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  errorText: { fontSize: fontSize.xs, color: colors.danger, marginTop: spacing.xs },
  hint: { fontSize: fontSize.xs, color: colors.textMuted, marginTop: spacing.xs },
});
