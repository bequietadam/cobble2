import React from 'react';
import presets from '@constants/presets';
import { Dropdown } from './ui';
import { Option } from './ui/Dropdown';


export type Presets = typeof presets;

export type Preset = keyof Presets;


type PresetDropdownProps = {
  className?: string;
  onSelect?: (option: Option) => void;
  selected?: Preset
  disabled?: boolean
}


const PresetDropdown = ({ className, onSelect = () => null, selected, disabled = false }: PresetDropdownProps) => {
  const presetList = Object.keys(presets) as Preset[];

  const options = presetList.map((presetName, id) => {
    const newOption = { id: id, name: presetName };

    return newOption
  })

  const selectedOption = options.find((option) => option.name === selected) ?? null;

  return (
    <div className={className}>
      <Dropdown
        title="presets"
        options={options}
        selected={selectedOption}
        onSelect={onSelect}
        disabled={disabled}
      />
    </div>
  )
};

export default PresetDropdown;
