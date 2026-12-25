import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { es } from '../i18n/es';
import { theme } from '../theme';
import { Text } from './Text';

interface AppBottomSheetProps {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}

/**
 * Hoja que sube desde abajo: selector de vehiculos, recordatorio de km y
 * confirmaciones. Usa el Modal de React Native en vez de @gorhom/bottom-sheet:
 * estas hojas no se arrastran y asi no hacen falta tres librerias nativas mas.
 */
export function AppBottomSheet({
  visible,
  title,
  onClose,
  children,
}: AppBottomSheetProps) {
  const insets = useSafeAreaInsets();
  return (
    <Modal
      transparent
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={es.common.close}
          onPress={onClose}
          style={styles.backdrop}
        />
        <View
          accessibilityViewIsModal
          style={[
            styles.sheet,
            { paddingBottom: insets.bottom + theme.spacing.lg },
          ]}
        >
          <View aria-hidden style={styles.handle} />
          <Text variant="h2" accessibilityRole="header">
            {title}
          </Text>
          <ScrollView contentContainerStyle={styles.content}>
            {children}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'flex-end' },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: theme.colors.overlay,
  },
  sheet: {
    maxHeight: '85%',
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.sm,
    borderTopLeftRadius: theme.radii.xl,
    borderTopRightRadius: theme.radii.xl,
    backgroundColor: theme.colors.surface,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    marginBottom: theme.spacing.md,
    borderRadius: theme.radii.full,
    backgroundColor: theme.colors.border,
  },
  content: { gap: theme.spacing.md, paddingTop: theme.spacing.md },
});
