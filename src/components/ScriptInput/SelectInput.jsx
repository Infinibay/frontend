'use client';

import { FormField } from '@infinibay/harbor';
import { StudioSelect } from '@/components/common/StudioSelect';
import { validateScriptInput } from '@/utils/validateScriptInput';

export function SelectInput({ input, value, onChange, error }) {
  const validationError = validateScriptInput(input, value);
  const displayError = error || validationError || undefined;

  const options = (input.options || []).map((o) => ({
    value: String(o.value),
    label: o.label,
  }));

  return (
    <FormField error={displayError}>
      <StudioSelect
        size="sm"
        options={options}
        value={value}
        onChange={onChange}
        ariaLabel={input.label}
        placeholder={`Select ${input.label}`}
      />
    </FormField>
  );
}

export default SelectInput;
