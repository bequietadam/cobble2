import { ReactElement } from "react";

interface InputProps {
  disabled?: boolean;
  endContent?: ReactElement;
  placeholder: string;
  value: string;
  onChange: (newValue: string) => void;

}

const Input: React.FC<InputProps> = ({ disabled, endContent, placeholder, value, onChange }) => {
  return (
    <div className="input">
      <input
        disabled={disabled}
        placeholder={placeholder}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {!!endContent && (
        <div className="end-content">
          {endContent}
        </div>
      )}
    </div>
  );
};

export default Input