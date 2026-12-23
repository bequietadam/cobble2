"use client"

import Link, { LinkProps } from "next/link";

type Props = {
  children: React.ReactNode;
  href: string;
} & LinkProps;

const TransitionLink = ({ href, children, ...props }: Props) => (
  <Link href={href} {...props}>{children}</Link>
)

export default TransitionLink;