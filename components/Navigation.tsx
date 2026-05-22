"use client"
import { UserButton, useUser } from '@clerk/nextjs';
// import { Link, Navbar, NavbarContent, NavbarItem } from "@heroui/react";
import TransitionLink from './TransitionLink';


export default function Navigation() {

  const { user, isLoaded } = useUser();


  return (
    <div className="h-12 w-full static p-4 backdrop-blur-lg bg-linear-to-r from-primary-100 flex items-center">
      <ul className="flex justify-start grow gap-4">
        <li className='inline-block'>
          <TransitionLink href="/">Home</TransitionLink>
        </li>
        <li className='inline-block ml-2'>
          <TransitionLink href="/editor">Editor</TransitionLink>
        </li>
        <li className='inline-block ml-2'>
          <TransitionLink href="/cairn">Collection</TransitionLink>
        </li>
      </ul>
      <div className="w-auto">
        {!!isLoaded && !!user && <UserButton />}
        <p className="ml-12  font-bold text-slate-300">COBBLES</p>
      </div>
    </div>
  )
}
