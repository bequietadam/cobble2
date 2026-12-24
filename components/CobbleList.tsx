"use client"
import { Card, Chip } from "@components/ui";
import SandPreview from './SandPreview';
import { CobbleServer } from './SandEditorLoaded';
import { motion, Variants } from 'motion/react';
import Link from 'next/link';

type CobbleListProps = {
  cobbles?: CobbleServer[];
}


export default function CobbleList({ cobbles }: CobbleListProps) {
  const containerVariants: Variants = {
    init: {
      opacity: 0,
    },
    anim: {
      opacity: 1,
      transition: {
        ease: 'easeOut',
        duration: 0.6,
      }
    }
  }


  return (
    <>
      {!!cobbles && (
        <motion.div
          variants={containerVariants}
          initial="init"
          animate="anim"
          className="p-4 flex-1 min-h-0 w-full overflow-auto grid gap-6 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4"
        >
          {cobbles.map((cobble, id) => {

            return (
              <motion.div
                custom={id}
                key={id + cobble.title}
                className="relative w-full"
              >
                <Card className="relative rounded-[24px] overflow-hidden">

                  <Link
                    href={'/editor/' + cobble._id}
                    aria-label={`Open ${cobble.title} in the editor`}
                    className="badge-link block relative cursor-pointer"
                  >

                    <SandPreview
                      cobble={cobble}
                    />

                    <div
                      className="absolute bottom-1.5 left-1.5 right-1.5 z-10 flex items-center justify-between gap-2 rounded-[24px] border border-white/10 bg-linear-to-r from-blue-700/50 to-blue-950/20 px-3 py-2 backdrop-blur-md transition-all duration-200 hover:from-blue-700 hover:to-blue-950"
                    >

                      <h4 className="text-white/50 drop-shadow-xs mr-1 truncate min-w-0">{cobble.title}</h4>
                      <span className="shrink-0">
                        <Chip>
                          {cobble.preset}
                        </Chip>
                      </span>
                    </div>

                  </Link>

                </Card>
              </motion.div>
            )
          })}
        </motion.div>
      )}
    </>
  )
}
