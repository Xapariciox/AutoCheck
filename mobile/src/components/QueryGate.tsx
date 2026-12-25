import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { errorText } from '../api/errorText';
import { es } from '../i18n/es';
import { theme } from '../theme';
import { formatDateTime } from '../utils/date';
import { Button } from './Button';
import { Notice } from './Notice';

interface QueryLike {
  data: unknown;
  error: unknown;
  isError: boolean;
  dataUpdatedAt: number;
  refetch: () => unknown;
}

interface QueryGateProps {
  /** Lo que la pantalla necesita antes de poder pintarse. */
  queries: QueryLike[];
  children: () => React.ReactNode;
}

/**
 * Carga y error iguales en toda la app. Si ya habia datos y lo que falla es refrescarlos,
 * se siguen enseñando con un aviso: mejor lo ultimo guardado que una pantalla vacia.
 */
export function QueryGate({ queries, children }: QueryGateProps) {
  const retry = () =>
    queries
      .filter((query) => query.isError)
      .forEach((query) => query.refetch());
  const failed = queries.find((query) => query.isError);
  const isMissing = queries.some((query) => query.data === undefined);

  if (failed && isMissing) {
    return (
      <View style={styles.block}>
        <Notice
          tone="danger"
          title={es.common.loadError}
          text={errorText(failed.error)}
        />
        <Button title={es.common.retry} variant="outline" onPress={retry} />
      </View>
    );
  }
  if (isMissing) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator
          accessibilityLabel={es.common.loading}
          size="large"
          color={theme.colors.primaryDark}
        />
      </View>
    );
  }
  return (
    <>
      {failed && (
        <Notice
          tone="warning"
          title={es.common.staleTitle}
          text={es.common.stale(
            formatDateTime(new Date(failed.dataUpdatedAt).toISOString())
          )}
        />
      )}
      {children()}
    </>
  );
}

const styles = StyleSheet.create({
  block: { gap: theme.spacing.md },
  loading: { paddingVertical: theme.spacing.xxl, alignItems: 'center' },
});
