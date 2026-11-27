import { useState } from 'react';

export interface Option {
  id: number;
  name: string | number;
}

const Dropdown = ({ 
  title, 
  options,
  onOptionSelect
}: {
  title: string;
  options: Option[];
  onOptionSelect: (option: Option) => void;
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedOption, setSelectedOption] = useState<Option | null>(null);

  const toggleDropdown = () => {
    setIsOpen(!isOpen);
  };

  const handleOptionClick = (option: Option) => {
    onOptionSelect(option);
    setSelectedOption(option);
    setIsOpen(false);
  };

  return (
    <div className="dropdown">
      <div className="header" onClick={toggleDropdown}>
        <span>{title}</span>
        <span>→</span>
      </div>
      
      {isOpen && (
        <div className="optionsList">
          {options.map((option) => (
            <div 
              key={option.id}
              className={`optionItem ${selectedOption?.id === option.id ? 'selected' : ''}`}
              onClick={() => handleOptionClick(option)}
            >
              {option.name}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Dropdown;