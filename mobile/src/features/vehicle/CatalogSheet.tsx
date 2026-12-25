import React from 'react';
import { StyleSheet, TouchableOpacity } from 'react-native';
import { useCatalog } from '../../api/hooks';
import type { CatalogModel, Powertrain } from '../../api/types';
import { AppBottomSheet, QueryGate, Text } from '../../components';
import { es } from '../../i18n/es';
import { theme } from '../../theme';

interface CatalogSheetProps {
  visible: boolean;
  powertrain: Powertrain;
  onSelect: (model: CatalogModel) => void;
  onClose: () => void;
}

export function CatalogSheet({
  visible,
  powertrain,
  onSelect,
  onClose,
}: CatalogSheetProps) {
  const catalog = useCatalog(powertrain, visible);
  return (
    <AppBottomSheet
      visible={visible}
      title={es.vehicle.catalogTitle}
      onClose={onClose}
    >
      <QueryGate queries={[catalog]}>
        {() => (
          <>
            {catalog.data?.map((item) => (
              <TouchableOpacity
                key={`${item.brand}-${item.model}`}
                accessibilityRole="button"
                onPress={() => onSelect(item)}
                style={styles.row}
              >
                <Text style={styles.name}>{`${item.brand} ${item.model}`}</Text>
                <Text variant="caption">
                  {`${item.yearFrom} – ${item.yearTo ?? es.vehicle.today}`}
                </Text>
              </TouchableOpacity>
            ))}
            <Text variant="label">{es.vehicle.catalogMissing}</Text>
          </>
        )}
      </QueryGate>
    </AppBottomSheet>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 48,
    justifyContent: 'center',
    paddingVertical: theme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  name: { fontWeight: theme.typography.fontWeight.semibold },
});
