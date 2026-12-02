type Props = {
  children?: React.ReactNode;
  className?: string;
}

const Chip = ({ children, className = '' }: Props) => {

  return (
    <div className={'chip ' + className}>
      {children}
    </div>
  )
}

export default Chip;
