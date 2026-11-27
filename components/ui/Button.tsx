
type Props = {
  children: React.ReactNode;
  className: string;
  color: 'primary' | 'secondary' | 'danger' | 'default',
  disabled?: boolean;
  onClick?: () => void;
}

const Button = ({ children, className, color = 'default', disabled, onClick }: Props) => {

  return (
    <button
      className={color + ' ' + className}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </button>
  )
}


export default Button;