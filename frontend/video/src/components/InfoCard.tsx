import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties, RefObject } from "react";
import XMarkIcon from "../assets/icons/xmark.svg?react";
import type { InfoPointData } from "./InfoPoint";

interface InfoCardProps {
    point: InfoPointData;
    onClose: () => void;
    anchorRef: RefObject<HTMLButtonElement | null>;
}

export default function InfoCard({ point, onClose, anchorRef }: InfoCardProps) {
    const cardRef = useRef<HTMLElement>(null);
    const isClosingRef = useRef(false);
    const [isClosing, setIsClosing] = useState(false);
    const [position, setPosition] = useState<CSSProperties>({ visibility: "hidden" });
    const images = point.images ?? (point.image ? [point.image] : []);

    const closeCard = () => {
        if (isClosingRef.current) return;
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            onClose();
            return;
        }

        isClosingRef.current = true;
        setIsClosing(true);
    };

    useLayoutEffect(() => {
        const card = cardRef.current;
        const anchor = anchorRef.current;
        if (!card || !anchor) return;

        const updatePosition = () => {
            const cardWidth = card.offsetWidth;
            const cardHeight = card.offsetHeight;
            const anchorBounds = anchor.getBoundingClientRect();
            const margin = 16;
            const gap = 40;
            const anchorX = anchorBounds.left;
            const anchorY = anchorBounds.top + anchorBounds.height / 2;
            const preferredLeft = anchorX - cardWidth - gap;
            const top = Math.max(
                margin,
                Math.min(
                    anchorY - cardHeight / 2,
                    window.innerHeight - cardHeight - margin,
                ),
            );

            const left = Math.max(
                margin,
                Math.min(preferredLeft, window.innerWidth - cardWidth - margin),
            );
            const originX = anchorBounds.left + anchorBounds.width / 2 - left;
            const originY = anchorY - top;
            setPosition({
                position: "fixed",
                left,
                top,
                visibility: "visible",
                transformOrigin: `${originX}px ${originY}px`,
            });
        };

        updatePosition();
        window.addEventListener("resize", updatePosition);
        const observer = new ResizeObserver(updatePosition);
        observer.observe(card);

        return () => {
            window.removeEventListener("resize", updatePosition);
            observer.disconnect();
        };
    }, [anchorRef, point]);

    useEffect(() => {
        const handleOutsidePointerDown = (event: PointerEvent) => {
            const target = event.target;
            if (
                !(target instanceof Node) ||
                cardRef.current?.contains(target) ||
                anchorRef.current?.contains(target)
            ) {
                return;
            }

            closeCard();
        };

        document.addEventListener("pointerdown", handleOutsidePointerDown);
        return () => document.removeEventListener("pointerdown", handleOutsidePointerDown);
    }, [anchorRef, onClose]);

    return (
        <section
            ref={cardRef}
            className={`${isClosing ? "info-card-exit" : "info-card-enter"} fixed left-0 top-0 z-20 max-h-[calc(100dvh_-_2rem)] w-[min(34rem,calc(100vw_-_2rem))] overflow-y-auto border-2 border-[#244b45] bg-[#fff] font-arial text-[#18312d] shadow-[8px_8px_0_rgba(20,48,44,0.24)]`}
            style={position}
            role="dialog"
            aria-label={`${point.label} information`}
            onAnimationEnd={(event) => {
                if (isClosing && event.target === event.currentTarget) onClose();
            }}
        >
            <div className="flex items-start justify-between gap-4 border-b-2 border-[#244b45] bg-[#26736a] px-6 py-5 text-white sm:px-8">
                <h2 className="text-3xl font-semibold leading-tight sm:text-4xl">{point.label}</h2>
                <button
                    type="button"
                    className="flex size-11 flex-none items-center justify-center border-2 border-[#244b45] bg-white text-[#18312d] transition-colors hover:bg-[#f1f0eb] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                    aria-label="Informatie sluiten"
                    onClick={closeCard}
                >
                    <XMarkIcon className="size-6" aria-hidden="true" />
                </button>
            </div>
            <div className="space-y-6 p-6 sm:p-8">
                {images.map((image, index) => (
                    <img
                        key={`${image}-${index}`}
                        className="max-h-[45vh] w-full border-2 border-[#244b45]/20 object-cover"
                        src={image}
                        alt={images.length > 1 ? `${point.label}, image ${index + 1}` : point.label}
                    />
                ))}
                {point.text && (
                    <p className="whitespace-pre-wrap text-xl leading-relaxed text-[#18312d] sm:text-2xl">
                        {point.text}
                    </p>
                )}
                {point.audio && (
                    <audio className="w-full" controls src={point.audio} aria-label={`${point.label} narration`}>
                        Your browser does not support audio playback.
                    </audio>
                )}
                {point.ambientAudio && (
                    <audio className="w-full" controls src={point.ambientAudio} aria-label={`${point.label} ambient audio`}>
                        Your browser does not support audio playback.
                    </audio>
                )}
            </div>
        </section>
    );
}