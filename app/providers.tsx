'use client'

import { HeroUIProvider } from "@heroui/react";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <HeroUIProvider className="h-full w-full flex">
        {children}
    </HeroUIProvider>
  )
}
