import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../../components';
import { es } from '../../i18n/es';
import { theme } from '../../theme';

const t = es.vehicle;

/** Letra del dibujo: no crece con la del movil, porque las casillas se leen en las guias. */
function Print({ children, strong }: { children: string; strong?: boolean }) {
  return (
    <Text
      allowFontScaling={false}
      style={[styles.print, strong && styles.strong]}
    >
      {children}
    </Text>
  );
}

function RedBox({ box }: { box: (typeof t.permitBoxes)[number] }) {
  return (
    <View style={styles.redBox}>
      <Print strong>{`${box.box}  ${box.printed}`}</Print>
      <Print strong>{box.example}</Print>
    </View>
  );
}

/** Dibujo del permiso de circulacion con las tres casillas que hay que copiar. */
export function PermitHelp() {
  const [plate, vin, fuel] = t.permitBoxes;
  return (
    <View style={styles.card}>
      <Text
        variant="label"
        color={theme.colors.primaryDark}
        style={styles.title}
      >
        {t.permitTitle}
      </Text>
      <View style={styles.content}>
        <View aria-hidden style={styles.paper}>
          <View style={styles.header}>
            <View style={styles.flag}>
              <Text allowFontScaling={false} style={styles.flagText}>
                E
              </Text>
            </View>
            <Print strong>{t.permitName}</Print>
          </View>
          <View style={styles.columns}>
            <View style={styles.column}>
              <RedBox box={plate} />
              <Print>{t.permitLeft}</Print>
            </View>
            <View style={styles.column}>
              <RedBox box={vin} />
              <Print>{t.permitRight}</Print>
              <RedBox box={fuel} />
            </View>
          </View>
        </View>
        <View style={styles.guides}>
          {t.permitBoxes.map(({ box, name }) => (
            <View
              key={box}
              accessible
              accessibilityLabel={`${t.box} ${box}: ${name}`}
              style={styles.guide}
            >
              <Text style={styles.guideText}>{`${t.box} (${box})`}</Text>
              <Text style={styles.guideText}>{`→ ${name}`}</Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: theme.spacing.sm,
    padding: theme.spacing.sm + theme.spacing.xs,
    borderRadius: theme.radii.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.background,
  },
  title: {
    textAlign: 'center',
    fontWeight: theme.typography.fontWeight.semibold,
  },
  content: { flexDirection: 'row', gap: theme.spacing.sm },
  paper: {
    flex: 1,
    gap: theme.spacing.xs,
    padding: theme.spacing.xs + 2,
    borderWidth: 1,
    borderColor: `${theme.colors.primary}55`,
    borderRadius: theme.radii.sm,
    backgroundColor: theme.colors.primaryLight,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs + 2,
  },
  flag: {
    width: 24,
    height: 17,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 2,
    backgroundColor: theme.colors.euBlue,
  },
  flagText: {
    fontSize: 10,
    lineHeight: 13,
    color: theme.colors.textInverse,
    fontWeight: theme.typography.fontWeight.bold,
  },
  columns: { flexDirection: 'row', gap: theme.spacing.xs },
  column: { flex: 1, gap: theme.spacing.sm },
  redBox: {
    paddingHorizontal: 5,
    paddingVertical: theme.spacing.xs,
    borderWidth: 1.5,
    borderColor: theme.colors.trafficLight.red.main,
    borderRadius: 4,
    backgroundColor: theme.colors.surface,
  },
  print: { fontSize: 8, lineHeight: 11.5, color: theme.colors.textSecondary },
  strong: {
    color: theme.colors.textPrimary,
    fontWeight: theme.typography.fontWeight.bold,
  },
  guides: { width: 96, justifyContent: 'space-between', gap: theme.spacing.xs },
  guide: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.spacing.xs,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radii.sm,
    backgroundColor: theme.colors.surface,
  },
  guideText: {
    fontSize: 11,
    lineHeight: 15,
    textAlign: 'center',
    fontWeight: theme.typography.fontWeight.medium,
  },
});
