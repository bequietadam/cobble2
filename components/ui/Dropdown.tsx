import { useEffect, useRef, useState } from 'react';

export interface Option {
  id: number;
  name: string | number;
}

export interface DropdownProps {
  title: string;
  options: Option[];
  selected?: Option | null;
  onSelect?: (option: Option) => void;
  className?: string;
}

const Dropdown = ({
  title,
  options,
  selected = null,
  onSelect,
  className = '',
}: DropdownProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const handleSelect = (option: Option) => {
    onSelect?.(option);
    setIsOpen(false);
  };

  return (
    <div
      className={`dropdown ${className}`.trim()}
      ref={containerRef}
    >
      <button
        type="button"
        className="dropdown-trigger"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((prev) => !prev)}
      >
        <span className="dropdown-title">{title}</span>
        <span className="dropdown-value">
          {selected != null ? selected.name : 'Select an option…'}
        </span>
        <span className="dropdown-arrow" aria-hidden="true">▾</span>
      </button>

      {isOpen && (
        <ul className="dropdown-list" role="listbox" aria-label={title}>
          {options.map((option) => (
            <li
              key={option.id}
              role="option"
              aria-selected={selected?.id === option.id}
              className={`dropdown-option ${selected?.id === option.id ? 'selected' : ''}`}
              onClick={() => handleSelect(option)}
            >
              {option.name}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default Dropdown;
