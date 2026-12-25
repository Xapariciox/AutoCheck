import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Text } from '../../components';
import { theme } from '../../theme';

/** Escudo de AutoCheck con el nombre al lado. */
export function BrandLogo({ small = false }: { small?: boolean }) {
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel="AutoCheck"
      style={[styles.logo, small && styles.logoSmall]}
    >
      <Svg
        aria-hidden
        width={small ? 26 : 36}
        height={small ? 30 : 42}
        viewBox="0 0 24 28"
      >
        <Path
          d="M12 0 23 4v9c0 7-4.600 12-11 15C5.600 25 1 20 1 13V4z"
          fill={theme.colors.primary}
        />
        <Path
          d="m7 13 4 4 7-8"
          stroke={theme.colors.textInverse}
          strokeWidth={3}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </Svg>
      <Text variant={small ? 'h1' : 'display'}>AutoCheck</Text>
    </View>
  );
}

export function AuthHeader({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) {
  return (
    <View style={styles.header}>
      <BrandLogo />
      <Text variant="h1" accessibilityRole="header" style={styles.center}>
        {title}
      </Text>
      <Text variant="label" style={styles.center}>
        {subtitle}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  logo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.md,
  },
  logoSmall: { flex: 1, marginBottom: 0 },
  header: {
    alignItems: 'center',
    gap: theme.spacing.sm,
    paddingVertical: theme.spacing.lg,
  },
  center: { textAlign: 'center' },
});
