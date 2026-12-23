"use client"
import useDocumentClientSize from "@hooks/useDocumentClientSize";
import { PanInfo, motion, useDragControls, useMotionValue } from "motion/react";
import React, { useEffect, useState } from 'react';



type ResizableProps = {
    children?: React.ReactNode,
    initWidth?: number,
    minWidth?: number,
    maxWidth?: number,
    setResizeValue?: (value: number) => void;
}

export default function ResizablePanel({
    children,
    initWidth = 400,
    minWidth = 180,
    maxWidth = 800,
    setResizeValue = () => {},
}: ResizableProps) {
    const { width } = useDocumentClientSize();
    const [isDragging, setIsDragging] = useState(false);
    const [dragBounds, setDragBounds] = useState<{ top: number; bottom: number; left: number; right: number } | undefined>(undefined);
    const mWidth = useMotionValue(
        initWidth > maxWidth ? maxWidth : initWidth < minWidth ? minWidth : initWidth
    );
    const handleDrag = React.useCallback((event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
        const newWidth = mWidth.get() + info.delta.x;
        if (newWidth > maxWidth) {
            mWidth.set(maxWidth),
            setResizeValue(maxWidth)
        } else if (newWidth < minWidth) {
            mWidth.set(minWidth);
            setResizeValue(minWidth);
        } else {
            mWidth.set(newWidth);
            setResizeValue(newWidth);
        }
    }, [minWidth, maxWidth, mWidth, setResizeValue]);

    useEffect(() => {
        const newWidth = mWidth.get();
        if (newWidth > maxWidth) {
            mWidth.set(maxWidth),
            setResizeValue(maxWidth)
        } 
    }, [maxWidth, mWidth, setResizeValue])
    

    return (
        <div className={'flex  flex-col relative overflow-hidden min-h-0'}>
            <motion.div
                className="flex h-full min-w-0"
                style={{
                    width: mWidth,
                    cursor: isDragging ? "col-resize" : "", //put on body tag instead
                }}
                onDoubleClick={() => {
                    mWidth.set(initWidth);
                }}
            >{children}</motion.div>
            <motion.div
                className="w-1 h-full absolute top-0 right-0 box-border z-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500" // add "border-r-2 border-black" if needed
                style={{
                    cursor: "col-resize",
                    touchAction: "none"
                }}
                tabIndex={0}
                role="separator"
                aria-label="Resize editor panel"
                aria-orientation="vertical"
                drag="x"
                dragConstraints={dragBounds}
                dragElastic={0}
                dragMomentum={false}
                onDrag={handleDrag}
                onDragEnd={() => {
                    setIsDragging(false);
                }}
                onDragStart={() => {
                    setIsDragging(true);
                    const current = mWidth.get();
                    setDragBounds({ top: 0, bottom: 0, left: minWidth - current, right: maxWidth - current });
                }}
            >
            </motion.div>
        </div>
    );
}
