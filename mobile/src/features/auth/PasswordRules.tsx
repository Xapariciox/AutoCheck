import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Check, Circle } from 'lucide-react-native';
import {
  useWatch,
  type Control,
  type FieldPath,
  type FieldValues,
} from 'react-hook-form';
import { Text } from '../../components';
import { es } from '../../i18n/es';
import { theme } from '../../theme';
import { passwordRules } from './schemas';

interface PasswordRulesProps<T extends FieldValues> {
  control: Control<T>;
  name: FieldPath<T>;
}

/** Las reglas se marcan segun se escribe, con icono ademas del color. */
export function PasswordRules<T extends FieldValues>({
  control,
  name,
}: PasswordRulesProps<T>) {
  const value: string = useWatch({ control, name }) ?? '';
  return (
    <View style={styles.row}>
      {passwordRules.map((rule) => {
        const met = rule.test(value);
        const Icon = met ? Check : Circle;
        const color = met
          ? theme.colors.primaryDark
          : theme.colors.textSecondary;
        return (
          <View
            key={rule.label}
            accessible
            accessibilityLabel={`${rule.label}: ${met ? es.auth.ruleMet : es.auth.ruleMissing}`}
            style={styles.rule}
          >
            <Icon aria-hidden size={14} color={color} />
            <Text variant="caption" color={color}>
              {rule.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.md },
  rule: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs },
});
