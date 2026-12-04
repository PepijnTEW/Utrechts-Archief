import { useRef } from "react";
import InfoCard from "./InfoCard";
import InfoPoint from "./InfoPoint";
import type { InfoPointData } from "./InfoPoint";

interface ProgressBarProps {
    procentage: number;
    duration: number;
    infoPoints: InfoPointData[];
    activeInfoPoint: InfoPointData | null;
    onInfoPointSelect: (point: InfoPointData) => void;
    onInfoCardClose: () => void;
}

export default function ProgressBar({
    procentage,
    duration,
    infoPoints,
    activeInfoPoint,
    onInfoPointSelect,
    onInfoCardClose,
}: ProgressBarProps) {
    const activePointRef = useRef<HTMLButtonElement>(null);
    const visibleInfoPoints = Number.isFinite(duration) && duration > 0
        ? infoPoints
            .filter(({ time }) => time >= 0 && time <= duration)
            .toSorted((left, right) => left.time - right.time)
        : [];

    return (
        <div className="flex h-full w-full justify-center items-center p-16">
            <div className="relative h-full w-2.5">
                <div className="absolute inset-0 overflow-hidden border border-[#244b45] bg-[#f6f5f0]">
                    <div
                        className="absolute bottom-0 w-full bg-[#dc4435] transition-[height] duration-500 ease-out"
                        style={{ height: `${procentage}%` }}
                    />
                </div>
                {visibleInfoPoints.map((point, index) => (
                    <InfoPoint
                        key={`${point.time}-${point.label}-${index}`}
                        point={point}
                        number={index + 1}
                        duration={duration}
                        isReached={point.time <= (procentage / 100) * duration}
                        isOpen={activeInfoPoint === point}
                        onSelect={onInfoPointSelect}
                        buttonRef={activeInfoPoint === point ? activePointRef : undefined}
                    />
                ))}
                {activeInfoPoint && duration > 0 && activeInfoPoint.time <= duration && (
                    <InfoCard
                        key={`${activeInfoPoint.time}-${activeInfoPoint.label}`}
                        point={activeInfoPoint}
                        onClose={onInfoCardClose}
                        anchorRef={activePointRef}
                    />
                )}
            </div>
        </div>
    );
}