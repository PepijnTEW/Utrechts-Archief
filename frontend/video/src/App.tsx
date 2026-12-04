import { useState, useRef, useEffect } from "react";
import PlayPauseBtn, { type PlaybackStatus } from "./components/PlayPauseBtn";
import TimelineBtn from "./components/TimelineBtn";
import ProgressBar from "./components/ProgressBar";
import Logo from "./components/Logo";
import Map from "./components/Map";
import type { MapRoutePoint } from "./components/Map";
import GrachtVideo from "./assets/gracht.mp4"
import PopupSound from "./assets/audio/popup.mp3";
import type { InfoPointData } from "./components/InfoPoint";

type BtnType = "back" | "play" | "forward";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function secondsFromApiTime(value: unknown): number {
  if (typeof value !== "string") {
    throw new Error("The API returned an info point without a valid time.");
  }

  const match = /^(\d{1,3}):([0-5]\d):([0-5]\d)$/.exec(value);
  if (!match) {
    throw new Error("The API returned an info point with an invalid time.");
  }

  return Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]);
}

function infoPointFromApi(value: unknown): InfoPointData {
  if (
    !isRecord(value) ||
    typeof value.title !== "string" ||
    typeof value.description !== "string"
  ) {
    throw new Error("The API returned invalid info point data.");
  }

  const imagePaths: string[] = [];
  if (value.images !== undefined) {
    if (!Array.isArray(value.images)) {
      throw new Error("The API returned invalid info point images.");
    }

    for (const image of value.images) {
      if (!isRecord(image) || typeof image.image_path !== "string") {
        throw new Error("The API returned invalid info point images.");
      }
      imagePaths.push(image.image_path);
    }
  }

  for (const field of ["voice_path", "ambient_path"] as const) {
    if (value[field] !== undefined && value[field] !== null && typeof value[field] !== "string") {
      throw new Error("The API returned invalid info point media.");
    }
  }

  let coordinates: [number, number] | undefined;
  if (value.coordinates !== undefined) {
    const candidate = value.coordinates;
    if (
      !Array.isArray(candidate) ||
      candidate.length !== 2 ||
      typeof candidate[0] !== "number" ||
      !Number.isFinite(candidate[0]) ||
      candidate[0] < -180 ||
      candidate[0] > 180 ||
      typeof candidate[1] !== "number" ||
      !Number.isFinite(candidate[1]) ||
      candidate[1] < -90 ||
      candidate[1] > 90
    ) {
      throw new Error("The API returned invalid info point coordinates.");
    }
    coordinates = [candidate[0], candidate[1]];
  }

  return {
    time: secondsFromApiTime(value.time),
    label: value.title,
    text: value.description,
    images: imagePaths,
    audio: typeof value.voice_path === "string" ? value.voice_path : undefined,
    ambientAudio: typeof value.ambient_path === "string" ? value.ambient_path : undefined,
    coordinates,
  };
}

function mapRoutePointFromJson(value: unknown): MapRoutePoint {
  if (!isRecord(value) || typeof value.time !== "number" || !Number.isFinite(value.time) || value.time < 0) {
    throw new Error("The map coordinates contain an invalid time.");
  }

  const coordinates = value.coordinates;
  if (
    !Array.isArray(coordinates) ||
    coordinates.length !== 2 ||
    typeof coordinates[0] !== "number" ||
    !Number.isFinite(coordinates[0]) ||
    coordinates[0] < -180 ||
    coordinates[0] > 180 ||
    typeof coordinates[1] !== "number" ||
    !Number.isFinite(coordinates[1]) ||
    coordinates[1] < -90 ||
    coordinates[1] > 90
  ) {
    throw new Error("The map coordinates contain an invalid longitude or latitude.");
  }

  return {
    time: value.time,
    coordinates: [coordinates[0], coordinates[1]],
  };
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
  const [routePoints, setRoutePoints] = useState<MapRoutePoint[]>([]);
  const [activeInfoPoint, setActiveInfoPoint] = useState<InfoPointData | null>(null);
  const [infoPointsError, setInfoPointsError] = useState<string | null>(null);
  const [routePointsError, setRoutePointsError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    fetch("/info-points", { signal: controller.signal, cache: "no-store" })
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Could not load info points (${response.status}).`);
        }
        return response.json() as Promise<unknown>;
      })
      .then((data) => {
        if (!isRecord(data) || !Array.isArray(data.data)) {
          throw new Error("The API returned an invalid info points response.");
        }
        const activeInfoPoints = data.data.filter((infoPoint) => {
          if (!isRecord(infoPoint) || typeof infoPoint.active !== "boolean") {
            throw new Error("The API returned an info point without a valid active status.");
          }
          return infoPoint.active;
        });
        setInfoPoints(activeInfoPoints.map(infoPointFromApi));
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setInfoPointsError(error instanceof Error ? error.message : "Could not load info points.");
      });

    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    fetch("/cordinates.json", { signal: controller.signal })
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Could not load map coordinates (${response.status}).`);
        }
        return response.json() as Promise<unknown>;
      })
      .then((data) => {
        if (!Array.isArray(data)) {
          throw new Error("The map coordinates file must contain an array.");
        }
        setRoutePoints(data.map(mapRoutePointFromJson));
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setRoutePointsError(error instanceof Error ? error.message : "Could not load map coordinates.");
      });

    return () => controller.abort();
  }, []);

  const handleButtonPress = (btnType: BtnType) => {
    const video = videoRef.current;
    if (!video) return;
    if (btnType === "forward" || btnType === "back") {
      if (!Number.isFinite(video.duration)) return;

      const direction = btnType === "forward" ? 1 : -1;
      const targetTime = Math.max(0, Math.min(video.duration, video.currentTime + direction * 5));
      const crossedInfoPoint = infoPoints
        .filter(({ time }) => direction > 0
          ? time > video.currentTime + 0.1 && time <= targetTime
          : time < video.currentTime - 0.1 && time >= targetTime)
        .toSorted((left, right) => direction * (left.time - right.time))[0];

      if (crossedInfoPoint) {
        selectInfoPoint(crossedInfoPoint);
      } else {
        video.currentTime = targetTime;
        previousTimeRef.current = targetTime;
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
          <div className="pointer-events-auto flex items-center gap-1 border border-white/25 bg-[#020501]/45 p-2 shadow-[3px_3px_0_rgba(0,0,0,0.2)] backdrop-blur-md sm:gap-2 sm:p-3">
            <TimelineBtn direction="back" onClick={() => handleButtonPress("back")}/>
            <PlayPauseBtn status={status} onToggle={() => handleButtonPress("play")}/>
            <TimelineBtn direction="forward" onClick={() => handleButtonPress("forward")}/>
          </div>
        </div>
      </div>
      <div className="absolute inset-y-0 left-0 z-20 flex w-28 flex-col items-center justify-between p-2 sm:w-52 sm:p-4 lg:w-60 lg:p-8">
        <Logo />
        <Map
          routePoints={routePoints}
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
      {(infoPointsError || routePointsError) && (
        <div className="absolute bottom-4 right-4 z-[80] max-w-[min(32rem,calc(100vw_-_2rem))] border border-red-800/30 bg-white/95 p-3 text-sm font-semibold text-red-800" role="alert">
          {infoPointsError && <p>{infoPointsError}</p>}
          {routePointsError && <p>{routePointsError}</p>}
        </div>
      )}
    </div>
  );
}
