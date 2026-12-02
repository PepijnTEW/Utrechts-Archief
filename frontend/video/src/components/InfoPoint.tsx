import type { RefObject } from "react";

export interface InfoPointData {
    time: number;
    label: string;
    text?: string;
    image?: string;
    audio?: string;
    coordinates?: [number, number];
}

interface InfoPointProps {
    point: InfoPointData;
    number: number;
    duration: number;
    isReached: boolean;
    isOpen: boolean;
    onSelect: (point: InfoPointData) => void;
    buttonRef?: RefObject<HTMLButtonElement | null>;
}

export default function InfoPoint({ point, number, duration, isReached, isOpen, onSelect, buttonRef }: InfoPointProps) {
    const position = (point.time / duration) * 100;

    return (
        <button
            ref={buttonRef}
            type="button"
            className={`absolute left-1/2 z-10 flex h-10 w-10 -translate-x-1/2 translate-y-1/2 touch-manipulation items-center justify-center rounded-md border-2 border-[#171714] font-arial text-sm font-bold tabular-nums text-[#171714] transition-colors duration-500 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-white motion-reduce:transition-none sm:h-11 sm:w-11 sm:text-base lg:h-12 lg:w-12 lg:text-lg ${isReached || isOpen ? "bg-[#fcd34d]" : "bg-[#f4f0e5]"}`}
            style={{ bottom: `${position}%` }}
            aria-label={`Open point ${number}, ${point.label}, at ${point.time} seconds`}
            aria-expanded={isOpen}
            title={point.label}
            onClick={() => onSelect(point)}
        >
            {String(number).padStart(2, "0")}
        </button>
    );
}
