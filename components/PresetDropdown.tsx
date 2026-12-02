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
}


const PresetDropdown = ({ className, onSelect = () => null, selected }: PresetDropdownProps) => {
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
      />
    </div>
  )
};

export default PresetDropdown;
