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



  return (
    <div className={className}>
      {/* <Dropdown>
        <DropdownTrigger>
          <Button
            className="opacity-65"
            variant="flat"
            size="sm"
            radius="full"
          >
            {!!selected ? selected : 'Select preset'}
          </Button>
        </DropdownTrigger>
        <DropdownMenu aria-label="Select preset" items={options} onAction={onSelect}>
          {(item) => (
            <DropdownItem
              key={(item as Option).name}
            >
              {(item as Option).name}
            </DropdownItem>
          )}
        </DropdownMenu>
      </Dropdown> */}
      <Dropdown title="presets" options={options} onOptionSelect={onSelect}/>
    </div>
  )
};

export default PresetDropdown;
