import React, { useState } from 'react';
import { es } from '../i18n/es';
import { Button } from './Button';
import { Notice } from './Notice';

interface ConfirmActionProps {
  title: string;
  text: string;
  confirmTitle: string;
  isLoading?: boolean;
  onConfirm: () => void;
}

/** Para lo que no se puede deshacer: el primer toque explica y el segundo lo hace. */
export function ConfirmAction({
  title,
  text,
  confirmTitle,
  isLoading,
  onConfirm,
}: ConfirmActionProps) {
  const [isAsking, setIsAsking] = useState(false);
  if (!isAsking)
    return (
      <Button
        title={title}
        variant="outline"
        onPress={() => setIsAsking(true)}
      />
    );
  return (
    <>
      <Notice tone="danger" text={text} />
      <Button
        title={confirmTitle}
        variant="danger"
        isLoading={isLoading}
        onPress={onConfirm}
      />
      <Button
        title={es.engine.cancel}
        variant="outline"
        onPress={() => setIsAsking(false)}
      />
    </>
  );
}
