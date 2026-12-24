'use client';

import type { ComponentProps } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';

type Props = Omit<ComponentProps<typeof SelectTrigger>, 'value' | 'defaultValue' | 'onChange' | 'children' | 'disabled' | 'name'> & {
  options: readonly { value: string; label: string }[];
  value: string;
  onValueChange: (value: string) => void;
  disabled?: boolean;
  name?: string;
};

/** O `Select` do shadcn/ui montado a partir de uma lista de opções; o gatilho recebe `id`, `aria-*` e `className`. */
export function SelectField({ options, value, onValueChange, disabled, name, ...trigger }: Props) {
  return (
    <Select items={options} value={value} disabled={disabled} name={name} onValueChange={(next) => { if (next !== null) onValueChange(next as string); }}>
      <SelectTrigger {...trigger}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false} align="start">
        {options.map((option) => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}
