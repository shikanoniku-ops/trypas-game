/**
 * 画面で使うアイコン（絵文字の代わり）。24px の枠に、線だけで描く。
 * 色は親の文字色（currentColor）に従う。
 *
 * 使い方: <Icon name="volumeOn" size={20} />
 */
const PATHS = {
    volumeOn: (
        <>
            <path d="M4 9.5v5h3.2L12 18.5v-13L7.2 9.5H4z" />
            <path d="M15.5 9a4.2 4.2 0 0 1 0 6" />
            <path d="M18 6.5a7.8 7.8 0 0 1 0 11" />
        </>
    ),
    volumeOff: (
        <>
            <path d="M4 9.5v5h3.2L12 18.5v-13L7.2 9.5H4z" />
            <path d="m16 9.5 5 5M21 9.5l-5 5" />
        </>
    ),
    home: (
        <>
            <path d="m4 11.5 8-7 8 7" />
            <path d="M6.5 10v9.5h11V10" />
            <path d="M10 19.5v-5h4v5" />
        </>
    ),
    reset: (
        <>
            <path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5" />
            <path d="M4.5 4.5v4.2h4.2" />
        </>
    ),
    book: (
        <>
            <path d="M5 5.5c2.5-.9 4.8-.6 7 1v12.5c-2.2-1.6-4.5-1.9-7-1z" />
            <path d="M19 5.5c-2.5-.9-4.8-.6-7 1v12.5c2.2-1.6 4.5-1.9 7-1z" />
        </>
    ),
    trophy: (
        <>
            <path d="M8 4.5h8v5a4 4 0 0 1-8 0z" />
            <path d="M8 6H5v1.5a3 3 0 0 0 3 3M16 6h3v1.5a3 3 0 0 1-3 3" />
            <path d="M12 13.5V17M8.5 19.5h7M10 17h4" />
        </>
    ),
    crown: <path d="M4.5 8.5 8 12l4-6 4 6 3.5-3.5-1.5 9h-12z" />,
    eye: (
        <>
            <path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
            <circle cx="12" cy="12" r="2.8" />
        </>
    ),
    bulb: (
        <>
            <path d="M9.5 17.5h5M10.5 20.5h3" />
            <path d="M12 3.5a6 6 0 0 0-3.6 10.8c.5.4.8 1 .8 1.7h5.6c0-.7.3-1.3.8-1.7A6 6 0 0 0 12 3.5z" />
        </>
    ),
    mail: (
        <>
            <rect x="3.5" y="6" width="17" height="12" rx="2" />
            <path d="m4 7.5 8 6 8-6" />
        </>
    ),
    send: (
        <>
            <path d="M20.5 3.5 3.5 10.5l6.5 3 3 6.5z" />
            <path d="m10 13.5 4.5-4.5" />
        </>
    ),
    close: <path d="M6 6l12 12M18 6 6 18" />,
    check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
    tap: (
        <>
            <path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V10" />
            <path d="M12 10V8.8a1.4 1.4 0 0 1 2.8 0V11" />
            <path d="M14.8 11v-.7a1.4 1.4 0 0 1 2.7 0v3.2c0 3.6-1.9 6-5.5 6-2.4 0-3.7-.9-5-3l-2.2-3.6a1.4 1.4 0 0 1 2.3-1.6L9 13" />
        </>
    ),
    play: <path d="M7 4.5v15l12-7.5z" />,
    stepBack: (
        <>
            <path d="M17.5 5v14L8 12z" />
            <path d="M6.5 5v14" />
        </>
    ),
    stepForward: (
        <>
            <path d="M6.5 5v14l9.5-7z" />
            <path d="M17.5 5v14" />
        </>
    ),
    stop: <rect x="6" y="6" width="12" height="12" rx="1.5" />,
    replay: (
        <>
            <path d="M4.5 12a7.5 7.5 0 1 1 2.4 5.5" />
            <path d="M4.5 19.5v-4.2h4.2" />
            <path d="M12 8v4.2l2.8 1.8" />
        </>
    ),
    versus: <path d="m4 6 5 6-5 6M20 6l-5 6 5 6" />,
    user: (
        <>
            <circle cx="12" cy="8" r="3.5" />
            <path d="M5 20c.6-3.6 3.3-5.5 7-5.5s6.4 1.9 7 5.5" />
        </>
    ),
    users: (
        <>
            <circle cx="9" cy="8.5" r="3" />
            <path d="M3.5 19.5c.5-3.1 2.6-4.8 5.5-4.8s5 1.7 5.5 4.8" />
            <path d="M15.5 5.8a3 3 0 0 1 0 5.4M17.5 14.9c1.7.6 2.7 2.2 3 4.6" />
        </>
    ),
    chip: (
        <>
            <rect x="7" y="7" width="10" height="10" rx="1.5" />
            <path d="M10 3.5V7M14 3.5V7M10 17v3.5M14 17v3.5M3.5 10H7M3.5 14H7M17 10h3.5M17 14h3.5" />
        </>
    ),
    warn: (
        <>
            <path d="M12 4 21 19.5H3z" />
            <path d="M12 10v4.5M12 17v.3" />
        </>
    ),
    lock: (
        <>
            <rect x="5.5" y="10.5" width="13" height="9" rx="2" />
            <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
        </>
    ),
    ban: (
        <>
            <circle cx="12" cy="12" r="8" />
            <path d="m6.5 6.5 11 11" />
        </>
    ),
    clock: (
        <>
            <circle cx="12" cy="12" r="8" />
            <path d="M12 7.5V12l3 2" />
        </>
    ),
    star: <path d="m12 4 2.4 5 5.6.8-4 3.9.9 5.5-4.9-2.6-4.9 2.6.9-5.5-4-3.9L9.6 9z" />,
    flag: <path d="M6 20.5v-16M6 5.5h11l-2.2 3.5L17 12.5H6" />,
    arrowLeft: <path d="M19 12H5M11 6l-6 6 6 6" />,
    chevronRight: <path d="m9 6 6 6-6 6" />,
    route: (
        <>
            <circle cx="6" cy="18" r="2" />
            <circle cx="18" cy="6" r="2" />
            <path d="M8 18h6a3 3 0 0 0 0-6h-4a3 3 0 0 1 0-6h6" />
        </>
    ),
    globe: (
        <>
            <circle cx="12" cy="12" r="8" />
            <path d="M4 12h16M12 4c2.5 2.6 2.5 13.4 0 16M12 4c-2.5 2.6-2.5 13.4 0 16" />
        </>
    ),
    chart: <path d="M5 19.5V11M10 19.5V5M15 19.5v-6M20 19.5V8" />,
    target: (
        <>
            <circle cx="12" cy="12" r="8" />
            <circle cx="12" cy="12" r="4" />
            <circle cx="12" cy="12" r="0.6" />
        </>
    ),
    triangle: <path d="M12 4.5 20.5 19h-17z" />,
};

const Icon = ({ name, size = 20, strokeWidth = 1.6, className = '', title }) => {
    const shape = PATHS[name];
    if (!shape) return null;
    return (
        <svg
            className={className}
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
            role={title ? 'img' : undefined}
            aria-label={title}
            aria-hidden={title ? undefined : true}
            focusable="false"
        >
            {shape}
        </svg>
    );
};

export default Icon;
