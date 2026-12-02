import { useState, useRef, useEffect } from "react";
import PlayPauseBtn, { type PlaybackStatus } from "./components/PlayPauseBtn";
import TimelineBtn from "./components/TimelineBtn";
import ProgressBar from "./components/ProgressBar";
import Logo from "./components/Logo";
import Map from "./components/Map";
import GrachtVideo from "./assets/gracht.mp4"
import PopupSound from "./assets/audio/popup.mp3";
import type { InfoPointData } from "./components/InfoPoint";

type BtnType = "back" | "play" | "forward";

function isInfoPointData(value: unknown): value is InfoPointData[] {
  return Array.isArray(value) && value.every(
    (point): point is InfoPointData =>
      typeof point === "object" &&
      point !== null &&
      "time" in point &&
      typeof point.time === "number" &&
      Number.isFinite(point.time) &&
      point.time >= 0 &&
      "label" in point &&
      typeof point.label === "string" &&
      (!("text" in point) || typeof point.text === "string") &&
      (!("image" in point) || typeof point.image === "string") &&
      (!("audio" in point) || typeof point.audio === "string") &&
      (!("coordinates" in point) || (
        Array.isArray(point.coordinates) &&
        point.coordinates.length === 2 &&
        typeof point.coordinates[0] === "number" &&
        Number.isFinite(point.coordinates[0]) &&
        point.coordinates[0] >= -180 &&
        point.coordinates[0] <= 180 &&
        typeof point.coordinates[1] === "number" &&
        Number.isFinite(point.coordinates[1]) &&
        point.coordinates[1] >= -90 &&
        point.coordinates[1] <= 90
      )),
  );
}

export default function App() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const popupSoundRef = useRef<HTMLAudioElement>(null);
  const previousTimeRef = useRef(0);
  const [status, setStatus] = useState<PlaybackStatus>("play");
  const [percentage, setPercentage] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [infoPoints, setInfoPoints] = useState<InfoPointData[]>([]);
  const [activeInfoPoint, setActiveInfoPoint] = useState<InfoPointData | null>(null);
  const [infoPointsError, setInfoPointsError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    fetch(`${import.meta.env.BASE_URL}info-points.json`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Could not load info points (${response.status}).`);
        }
        return response.json() as Promise<unknown>;
      })
      .then((data) => {
        if (!isInfoPointData(data)) {
          throw new Error("The info-points.json file has an invalid format.");
        }
        setInfoPoints(data);
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setInfoPointsError(error instanceof Error ? error.message : "Could not load info points.");
      });

    return () => controller.abort();
  }, []);

  const handleButtonPress = (btnType: BtnType) => {
    const video = videoRef.current;
    if (!video) return;
    if (btnType === "forward" || btnType === "back") {
      const sortedInfoPoints = infoPoints
        .filter(({ time }) => time >= 0 && time <= video.duration)
        .toSorted((left, right) => left.time - right.time);
      const target = btnType === "forward"
        ? sortedInfoPoints.find(({ time }) => time > video.currentTime + 0.1)
        : sortedInfoPoints.toReversed().find(({ time }) => time < video.currentTime - 0.1);

      if (target) {
        selectInfoPoint(target);
      } else {
        video.currentTime = 0;
        previousTimeRef.current = 0;
        getPercentage(video);
        setActiveInfoPoint(null);
      }
    } else if (video.paused) {
      void video.play()
        .then(() => setStatus("play"))
        .catch(() => setStatus("pause"));
    } else {
      video.pause();
      setStatus("pause");
    }
  }

  const getPercentage = (currentVideo: HTMLVideoElement) => {
    setCurrentTime(currentVideo.currentTime);
    if (!Number.isFinite(currentVideo.duration) || currentVideo.duration <= 0) {
      setPercentage(0);
      return;
    }

    setDuration(currentVideo.duration);
    const progress = (currentVideo.currentTime / currentVideo.duration) * 100;
    setPercentage(Math.min(100, Math.max(0, progress)));
  }

  const handleTimeUpdate = (currentVideo: HTMLVideoElement) => {
    const previousTime = previousTimeRef.current;
    const currentTime = currentVideo.currentTime;
    previousTimeRef.current = currentTime;
    getPercentage(currentVideo);

    if (currentVideo.paused || currentTime <= previousTime) return;

    const reachedInfoPoint = infoPoints
      .toSorted((left, right) => left.time - right.time)
      .find(({ time }) => time > previousTime && time <= currentTime);

    if (reachedInfoPoint) {
      const popupSound = popupSoundRef.current;
      if (popupSound) {
        popupSound.currentTime = 0;
        void popupSound.play().catch((error: unknown) => {
          console.error("Could not play info point sound.", error);
        });
      }
      selectInfoPoint(reachedInfoPoint);
    }
  };

  const selectInfoPoint = (point: InfoPointData) => {
    const video = videoRef.current;
    if (!video || !Number.isFinite(video.duration) || point.time > video.duration) return;

    video.currentTime = point.time;
    previousTimeRef.current = point.time;
    getPercentage(video);
    video.pause();
    setActiveInfoPoint(point);
  };

  return (
    <div className="relative h-svh w-full overflow-hidden bg-[#020501]">
      <div className="absolute inset-0">
        <audio ref={popupSoundRef} src={PopupSound} preload="auto" />
        <video
          ref={videoRef}
          className="h-full w-full object-contain"
          loop
          autoPlay
          muted
          playsInline
          onLoadedMetadata={(event) => {
            setDuration(event.currentTarget.duration);
            setCurrentTime(event.currentTarget.currentTime);
            previousTimeRef.current = event.currentTarget.currentTime;
          }}
          onTimeUpdate={(event) => handleTimeUpdate(event.currentTarget)}
          onPlay={() => {
            setStatus("play");
            previousTimeRef.current = videoRef.current?.currentTime ?? 0;
            setActiveInfoPoint(null);
          }}
          onPause={() => setStatus("pause")}
        >
          <source src={GrachtVideo} type="video/mp4"/>
        </video>
        <div className="pointer-events-none absolute bottom-4 left-28 right-10 z-[60] flex items-end justify-center p-2 sm:inset-x-0 sm:bottom-4 sm:p-4">
          <div className="pointer-events-auto flex items-center gap-1 rounded-xl border border-white/20 bg-black/65 p-2 shadow-[4px_4px_0_rgba(0,0,0,0.45)] backdrop-blur-md sm:gap-2 sm:p-3">
            <TimelineBtn direction="back" onClick={() => handleButtonPress("back")}/>
            <PlayPauseBtn status={status} onToggle={() => handleButtonPress("play")}/>
            <TimelineBtn direction="forward" onClick={() => handleButtonPress("forward")}/>
          </div>
        </div>
      </div>
      <div className="absolute inset-y-0 left-0 z-20 flex w-28 flex-col items-center justify-between p-2 sm:w-52 sm:p-4 lg:w-60 lg:p-8">
        <Logo />
        <Map
          infoPoints={infoPoints}
          currentTime={currentTime}
          isInfoCardOpen={activeInfoPoint !== null}
        />
      </div>
      <div className="absolute inset-y-0 right-4 z-20 flex w-10 items-center justify-center sm:right-6 sm:w-16 lg:right-8 lg:w-40">
        <ProgressBar
          procentage={percentage}
          duration={duration}
          infoPoints={infoPoints}
          activeInfoPoint={activeInfoPoint}
          onInfoPointSelect={selectInfoPoint}
          onInfoCardClose={() => setActiveInfoPoint(null)}
        />
      </div>
      {infoPointsError && (
        <p className="absolute bottom-4 right-4 text-lg font-semibold text-red-800" role="alert">
          {infoPointsError}
        </p>
      )}
    </div>
  );
}
