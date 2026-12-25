import React from 'react';
import {
  Controller,
  type Control,
  type FieldPath,
  type FieldValues,
} from 'react-hook-form';
import { Input, type InputProps } from './Input';

type FormInputProps<T extends FieldValues> = Omit<
  InputProps,
  'value' | 'onChangeText' | 'onBlur' | 'error'
> & {
  control: Control<T>;
  name: FieldPath<T>;
  /** Limpia lo escrito antes de guardarlo: mayusculas, solo numeros... */
  format?: (text: string) => string;
};

/** Input conectado a React Hook Form: pone el valor y enseña su error. */
export function FormInput<T extends FieldValues>({
  control,
  name,
  format = (text) => text,
  ...input
}: FormInputProps<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <Input
          {...input}
          value={field.value ?? ''}
          onChangeText={(text) => field.onChange(format(text))}
          onBlur={field.onBlur}
          error={fieldState.error?.message}
        />
      )}
    />
  );
}
