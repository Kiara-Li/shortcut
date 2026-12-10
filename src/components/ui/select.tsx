import type { ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'
import { Select } from 'radix-ui'
import { cn } from '@/lib/utils'

export interface SelectOption { value: string; label: string; icon?: ReactNode }

/** Shared dropdown: Radix supplies typeahead, arrow keys, dismissal and focus return. */
export function SelectField({ id, name, label, value, options, onChange, className, menuClassName }: {
  id: string; name: string; label: string; value: string; options: SelectOption[]
  onChange: (value: string) => void; className?: string; menuClassName?: string
}) {
  const current = options.find(option => option.value === value)
  return <Select.Root name={name} value={value} onValueChange={onChange}>
    <Select.Trigger id={id} aria-label={label} className={cn('select-trigger', className)}>
      {current?.icon && <span className="select-current-icon" aria-hidden="true">{current.icon}</span>}
      <Select.Value className="select-value" />
      <Select.Icon className="select-chevron"><ChevronDown size={18} aria-hidden="true" /></Select.Icon>
    </Select.Trigger>
    <Select.Portal>
      <Select.Content className={cn('select-menu', menuClassName)} position="popper" sideOffset={6} collisionPadding={12}>
        <Select.Viewport className="select-options">
          {options.map(option => <Select.Item key={option.value} value={option.value} textValue={option.label} className="select-option">
            {option.icon && <span className="select-option-icon" aria-hidden="true">{option.icon}</span>}
            <Select.ItemText>{option.label}</Select.ItemText>
          </Select.Item>)}
        </Select.Viewport>
      </Select.Content>
    </Select.Portal>
  </Select.Root>
}
