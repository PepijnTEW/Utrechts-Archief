export default function Logo() {
    const ROWS = [
        "HET/////////",
        "UTRECHTS",
        "ARCHIEF//",
        "///////////////",
        "///////////////",
    ];

    return (
      <div
        className="box-border flex size-16 aspect-square flex-none flex-col justify-between overflow-hidden bg-[#dc4435] p-1 text-white font-sans text-[9px] font-bold italic leading-none tracking-[0.1px] sm:size-36 sm:text-base sm:tracking-[0.5px] lg:size-44 lg:p-2 lg:text-xl"
        aria-label="Het Utrechts Archief"
      >
        {ROWS.map((line, rowsIndex) => (
          <div key={rowsIndex} className="flex w-full justify-between whitespace-nowrap">
            {line.split("").map((char, charIndex) => (
              <span
                key={charIndex}
                className={` ${char === "/" ? "font-normal" : undefined}`}
              >
                {char}
              </span>
            ))}
          </div>
        ))}
      </div>  
    );
}