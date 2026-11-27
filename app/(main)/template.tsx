import Navigation from '@components/Navigation';



export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <div className="w-full h-full flex flex-col">
      <Navigation />
      <div id="container" className="grow flex flex-col justify-center items-stretch overflow-hidden">
        {children}
      </div>
    </div>
  )

}
