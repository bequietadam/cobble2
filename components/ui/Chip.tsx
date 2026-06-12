
type Props = {
  children: React.ReactNode;
}

const Chip = ({children}: Props) => {

  return (
    <div className="chip">
      {children}
    </div>
  )
}

export default Chip;