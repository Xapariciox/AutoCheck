import React from 'react';
import { useMutation } from '@tanstack/react-query';
import type { Vehicle } from '../../api/types';
import { Button, Notice } from '../../components';
import { es } from '../../i18n/es';
import { exportData } from './exportData';

const t = es.profile;

export function ExportButton({
  vehicles,
}: {
  vehicles: Vehicle[] | undefined;
}) {
  const download = useMutation({
    mutationFn: () => exportData(vehicles ?? []),
  });
  return (
    <>
      <Button
        title={t.export}
        variant="outline"
        disabled={!vehicles}
        isLoading={download.isPending}
        onPress={() => download.mutate()}
      />
      {download.isSuccess && <Notice tone="success" text={t.exportDone} />}
      {download.isError && <Notice tone="danger" text={t.exportError} />}
    </>
  );
}
