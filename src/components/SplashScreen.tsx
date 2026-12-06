import { useEffect, useState } from 'react';
import {
  GOVERNORATE_GEOMETRY_LIST,
  MAP_VIEWBOX_HEIGHT,
  MAP_VIEWBOX_WIDTH,
} from '../data/iraqGeo';

interface SplashScreenProps {
  onComplete: () => void;
}

export function SplashScreen({ onComplete }: SplashScreenProps) {
  const [isLeaving, setIsLeaving] = useState(false);

  useEffect(() => {
    const leaveTimer = window.setTimeout(() => setIsLeaving(true), 3000);
    const completeTimer = window.setTimeout(onComplete, 3400);

    return () => {
      window.clearTimeout(leaveTimer);
      window.clearTimeout(completeTimer);
    };
  }, [onComplete]);

  return (
    <div
      className={`splash-screen ${isLeaving ? 'splash-screen-leaving' : ''}`}
      role="presentation"
      aria-label="أطلس العراق التفاعلي"
    >
      <div className="splash-ambient splash-ambient-one" />
      <div className="splash-ambient splash-ambient-two" />

      <div className="splash-content">
        <div className="splash-map-frame">
          <div className="splash-map-hud splash-map-hud-top">IRAQ · 18 GOVERNORATES</div>
          <svg
            className="splash-map"
            viewBox={`0 0 ${MAP_VIEWBOX_WIDTH} ${MAP_VIEWBOX_HEIGHT}`}
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="splash-gold-line" x1="0" y1="1" x2="1" y2="0">
                <stop offset="0" stopColor="#3FB7A2" />
                <stop offset="0.55" stopColor="#D9A441" />
                <stop offset="1" stopColor="#F0C878" />
              </linearGradient>
              <radialGradient id="splash-map-fill" cx="45%" cy="42%" r="65%">
                <stop offset="0" stopColor="#D9A441" stopOpacity="0.2" />
                <stop offset="1" stopColor="#3FB7A2" stopOpacity="0.02" />
              </radialGradient>
            </defs>

            <g className="splash-map-geometry">
              {GOVERNORATE_GEOMETRY_LIST.map((geometry, index) => (
                <path
                  key={geometry.id}
                  d={geometry.path}
                  pathLength="1"
                  style={{ animationDelay: `${index * 55}ms` }}
                  className="splash-governorate-line"
                />
              ))}
            </g>

            <g className="splash-map-fill">
              {GOVERNORATE_GEOMETRY_LIST.map((geometry, index) => (
                <path
                  key={`fill-${geometry.id}`}
                  d={geometry.path}
                  style={{ animationDelay: `${700 + index * 38}ms` }}
                />
              ))}
            </g>

            <path
              className="splash-trace-glow"
              d="M 112 704 C 181 671 214 608 270 552 C 326 496 356 422 401 352 C 444 285 495 222 590 144"
            />
            <path
              className="splash-trace-line"
              pathLength="1"
              d="M 112 704 C 181 671 214 608 270 552 C 326 496 356 422 401 352 C 444 285 495 222 590 144"
            />
            <circle className="splash-trace-point splash-trace-start" cx="112" cy="704" r="8" />
            <circle className="splash-trace-point splash-trace-end" cx="590" cy="144" r="8" />
          </svg>
          <div className="splash-map-hud splash-map-hud-bottom">38°45′N — 48°58′E</div>
        </div>

        <div className="splash-wordmark">
          <div className="splash-wordmark-kicker">INTERACTIVE ATLAS</div>
          <h1>أطلس العراق</h1>
          <div className="splash-wordmark-rule" />
          <p>خريطة · سكان · حكايات المكان</p>
        </div>

        <div className="splash-credit" dir="ltr">
          <span>DEVELOPED</span>
          <span className="splash-credit-by">BY</span>
          <strong>AHMED FALAH</strong>
        </div>
      </div>

      <div className="splash-loader" aria-hidden="true">
        <span />
      </div>
    </div>
  );
}
