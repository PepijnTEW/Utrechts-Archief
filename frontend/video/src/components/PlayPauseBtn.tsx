import Playicon from "../assets/icons/play-solid.svg?react";
import Pauseicon from "../assets/icons/pause-solid.svg?react";

export type PlaybackStatus = "play" | "pause";

interface PlayPauseBtnProps {
    status: PlaybackStatus,
    onToggle: () => void,
}

export default function PlayPauseBtn({status, onToggle}: PlayPauseBtnProps) {
    const isPlaying = status === "play";
    const iconPosition = isPlaying ? "translate-x-px -translate-y-px" : "-translate-y-px";
    const Icon = isPlaying ? Pauseicon : Playicon;

    return (
        <button
            className="flex h-11 w-11 touch-manipulation items-center justify-center border border-white/45 bg-white/90 text-[#18312d] shadow-sm backdrop-blur-sm transition-colors duration-200 hover:bg-white active:bg-[#dc4435] active:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:h-16 sm:w-16 lg:h-24 lg:w-24 motion-reduce:transition-none"
            onClick={onToggle}
            type="button"
            aria-label={isPlaying ? "Pause video" : "Play video"}
            aria-pressed={isPlaying}
        >
        <Icon className={`h-6 w-6 sm:h-8 sm:w-8 lg:h-12 lg:w-12 ${iconPosition}`} aria-hidden="true" />
        </button>
    );
}