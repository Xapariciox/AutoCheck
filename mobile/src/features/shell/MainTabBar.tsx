import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import {
  Clock,
  House,
  Plus,
  ShieldCheck,
  User,
  type LucideIcon,
} from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text } from '../../components/Text';
import { es } from '../../i18n/es';
import { theme } from '../../theme';

export const TABS = [
  { name: 'index', label: es.tabs.home, Icon: House },
  { name: 'history', label: es.tabs.history, Icon: Clock },
  { name: 'passport', label: es.tabs.passport, Icon: ShieldCheck },
  { name: 'profile', label: es.tabs.profile, Icon: User },
] as const satisfies readonly {
  name: string;
  label: string;
  Icon: LucideIcon;
}[];

export type TabName = (typeof TABS)[number]['name'];

interface MainTabBarProps {
  current: string;
  onSelect: (name: TabName) => void;
  onAdd: () => void;
}

/** Barra unica: Inicio | Historial | (+) añadir vehiculo | Pasaporte | Perfil (guia, 2.1). */
export function MainTabBar({ current, onSelect, onAdd }: MainTabBarProps) {
  const renderTab = ({ name, label, Icon }: (typeof TABS)[number]) => {
    const selected = name === current;
    const color = selected
      ? theme.colors.primaryDark
      : theme.colors.textSecondary;
    return (
      <TouchableOpacity
        key={name}
        accessibilityRole="tab"
        accessibilityLabel={label}
        aria-selected={selected}
        onPress={() => onSelect(name)}
        style={styles.tab}
      >
        {selected && <View aria-hidden style={styles.indicator} />}
        <Icon aria-hidden size={22} color={color} />
        <Text
          variant="caption"
          color={color}
          style={selected && styles.labelSelected}
        >
          {label}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView edges={['bottom']} style={styles.bar}>
      <View accessibilityRole="tablist" style={styles.tabs}>
        {TABS.slice(0, 2).map(renderTab)}
        <View style={styles.fabSlot} />
        {TABS.slice(2).map(renderTab)}
      </View>
      {/* Fuera del grupo de pestañas: el (+) abre una pantalla, no es una pestaña mas */}
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={es.tabs.add}
        onPress={onAdd}
        style={styles.fab}
      >
        <Plus aria-hidden size={26} color={theme.colors.textInverse} />
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const FAB_SIZE = 56;

const styles = StyleSheet.create({
  bar: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  tabs: { flexDirection: 'row' },
  tab: {
    flex: 1,
    minHeight: 60,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.xxs,
  },
  indicator: {
    position: 'absolute',
    top: 0,
    width: 40,
    height: 3,
    backgroundColor: theme.colors.primary,
  },
  labelSelected: { fontWeight: theme.typography.fontWeight.bold },
  fabSlot: { width: FAB_SIZE + theme.spacing.md },
  fab: {
    position: 'absolute',
    top: -FAB_SIZE / 3, // Sobresale de la barra, como en el mockup
    alignSelf: 'center',
    width: FAB_SIZE,
    height: FAB_SIZE,
    borderRadius: theme.radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.primaryDark,
  },
});
