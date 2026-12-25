import React from 'react';
import { router } from 'expo-router';
import { StatusCard } from '../../components';
import { es } from '../../i18n/es';
import { useMyOutbox } from '../../store/outbox';

const t = es.outbox;

/** Nada guardado sin conexion debe quedarse escondido: mientras falte algo, se ve en Inicio. */
export function PendingBanner() {
  const items = useMyOutbox();
  if (items.length === 0) return null;
  const isRejected = items.some((item) => item.errorCode);
  return (
    <StatusCard
      status={isRejected ? 'CRITICAL' : 'WARNING'}
      title={t.banner(items.length)}
      subtitle={isRejected ? t.bannerRejected : t.bannerText}
      onPress={() => router.push('/pending')}
    />
  );
}
