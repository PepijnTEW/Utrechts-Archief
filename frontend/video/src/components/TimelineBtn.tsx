import FrwdIcon from "../assets/icons/forward-solid.svg?react";
import BackIcon from "../assets/icons/rewind-solid.svg?react";

export type Direction = "back" | "forward" ;

interface TimelineBtnProps {
    direction: Direction,
    onClick: () => void,
}

// Function to make the media forward or backwards 
export default function TimelineBtn({direction, onClick}: TimelineBtnProps) {
    const isBack = direction === "back";
    const iconPosition = isBack ? "-translate-x-px" : "translate-x-px";
    const Icon = isBack ? BackIcon : FrwdIcon;

    return (
        <button
            className="flex h-11 w-11 touch-manipulation items-center justify-center border border-white/45 bg-[#26736a]/55 text-white shadow-sm backdrop-blur-sm transition-colors duration-200 hover:bg-[#1e5d56]/70 active:bg-[#174c46]/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:h-16 sm:w-16 lg:h-24 lg:w-24 motion-reduce:transition-none"
            type="button"
            onClick={onClick}
            aria-label={isBack ? "Skip back 5 seconds" : "Skip forward 5 seconds"}
        >
            <Icon className={`h-6 w-6 sm:h-8 sm:w-8 lg:h-12 lg:w-12 ${iconPosition}`} aria-hidden="true"/>
        </button>
    );
}
