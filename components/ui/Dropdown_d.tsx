
import React, { useState, useRef, useEffect } from 'react';

export interface DropdownProps<T> {
  title: string;
  options: T[];
  selected: T | null;
  onChange: (option: T) => void;
  placeholder?: string;
}

const Dropdown = <T,>({
  title,
  options,
  selected,
  onChange,
  placeholder = 'Select an option...',
}: DropdownProps<T>) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isOpen) setIsOpen(false);
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const handleToggle = () => setIsOpen((prev) => !prev);

  const handleSelect = (option: T) => {
    onChange(option);
    setIsOpen(false);
  };

  // Extract display text for selected value
  const getDisplayText = (): string => {
    if (!selected) return placeholder;
    if (typeof selected === 'string' || typeof selected === 'number') return String(selected);
    // Fallback for objects: check common properties or stringify
    return (selected as Record<string, unknown>).label || (selected as Record<string, unknown>).id || JSON.stringify(selected);
  };

  const displayText = getDisplayText();

  return (
    <div className="custom-dropdown" ref={dropdownRef}>
      <button
        type="button"
        onClick={handleToggle}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        className="dropdown-trigger"
      >
        <span className="dropdown-title">{title}</span>
        <span className="dropdown-value">{displayText}</span>
        <span className={`dropdown-arrow ${isOpen ? 'open' : ''}`}>▼</span>
      </button>

      {isOpen && (
        <ul className="dropdown-list" role="listbox">
          {options.map((option, index) => (
            <li
              key={`${String(typeof option)}-${index}`} // Use unique IDs in production for objects
              role="option"
              aria-selected={selected === option}
              onClick={() => handleSelect(option)}
              className={`dropdown-item ${selected === option ? 'selected' : ''}`}
            >
              {displayText}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default Dropdown;