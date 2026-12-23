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
                <Card>

                  <motion.div
                    className="flex wrap flex-col justify-between items-start rounded-2xl py-2 px-4 m-1.5 w-full min-h-0 absolute bottom-0 z-10 bg-linear-to-r to-black backdrop-blur-sm"
                    style={{
                      width: 'calc(100% - 12px)',
                    }}
                    // whileHover={{
                    //   height: '270px',
                    //   // transition: { type: 'tween', duration: 0.25, }
                    // }}
                    layout
                  >


                    <Link href={'/editor/' + cobble._id} className='flex w-full justify-between items-start'>
                      <h4 className="text-white/50 drop-shadow-xs mr-1 truncate min-w-0">{cobble.title}</h4>
                      <span className="shrink-0">
                        <Chip>
                          {cobble.preset}
                        </Chip>
                      </span>
                    </Link>
                  </motion.div>


                  <SandPreview
                    cobble={cobble}
                  />

                </Card>
              </motion.div>
            )
          })}
        </motion.div>
      )}
    </>
  )
}
