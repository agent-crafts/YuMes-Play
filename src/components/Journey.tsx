import { useEffect, useRef, useState, type ReactNode } from 'react';
import { LockKeyhole, Star, ChevronRight, Play } from 'lucide-react';
import { type Game } from '../core/catalog';
import { worlds, loadProgress, nextLevel } from '../core/journey';
import './journey.css';
import { GameArt } from './GameArt';

export function Journey({
  games,
  ar,
  onOpen,
  onResume,
  getDetails,
}: {
  games: Game[];
  ar: boolean;
  onOpen: (game: Game) => void;
  onResume: (game: Game) => void;
  getDetails: (game: Game) => { art?: ReactNode; subtitle?: string; stat?: string };
}) {
  return (
    <div className="resume-grid">
      {games.map((game) => {
        const details = getDetails(game);
        return (
          <article key={game.id} className="resume-card surface">
            <button className="resume-game-main" onClick={() => onOpen(game)}>
              <div className="resume-art">
                {details.art ?? <GameArt category={game.category} />}
              </div>
              <div className="resume-copy">
                <h3>{ar ? (game.titleAr ?? game.title) : game.title}</h3>
                {details.subtitle && <p>{ar ? 'آخر مغامرة: ' : 'Last adventure: '}{details.subtitle}</p>}
                {details.stat && <small>{details.stat}</small>}
              </div>
            </button>
            <div className="resume-actions">
              <button className="primary-button" onClick={() => onResume(game)}>
                <Play size={18} />
                {ar ? 'كمّل لعب' : 'Continue playing'}
              </button>
              <button className="resume-details" onClick={() => onOpen(game)}>
                {ar ? 'المغامرات' : 'Adventures'}
                <ChevronRight size={17} className="direction-icon" />
              </button>
            </div>
          </article>
        );
      })}
    </div>
  );
}
export function GameJourney({ game, ar }: { game: Game; ar: boolean }) {
  const w = worlds[game.id],
    progress = loadProgress(),
    next = nextLevel(progress, game.id),
    [selected, setSelected] = useState(Math.min(next, w.levels)),
    current = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    current.current?.scrollIntoView({ block: 'nearest' });
  }, []);
  return (
    <div className="game-journey">
      <h3>{ar ? w.ar : w.en}</h3>
      <p>
        {next - 1}/{w.levels} {ar ? 'مستوى مكتمل' : 'levels cleared'}
      </p>
      <div className="world-map" style={{ backgroundColor: w.colors[0], color: w.colors[1] }}>
        <svg
          className="world-trail"
          viewBox="0 0 100 1000"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d={Array.from(
              { length: 50 },
              (_, i) => (i ? 'L' : 'M') + (i % 2 ? 72 : 28) + ' ' + (10 + i * 20),
            ).join(' ')}
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
            strokeDasharray="2 3"
            opacity=".5"
          />
        </svg>
        {Array.from({ length: w.levels }, (_, i) => {
          const n = i + 1,
            r = progress[game.id]?.[n];
          return (
            <div key={n} className={'world-stop ' + (i % 2 ? 'right' : 'left')}>
              <span aria-hidden="true" className="world-decoration">
                {w.symbol}
              </span>
              <button
                ref={n === next ? current : undefined}
                disabled={n > next}
                aria-label={(ar ? 'المستوى ' : 'Level ') + n}
                aria-pressed={selected === n}
                className={'world-level ' + (n === next ? 'current ' : '') + (r ? 'cleared' : '')}
                onClick={() => setSelected(n)}
              >
                {n > next ? <LockKeyhole size={18} /> : n}
                <small>
                  {r
                    ? Array.from({ length: r.stars }, (_, j) => (
                        <Star key={j} size={10} fill="currentColor" />
                      ))
                    : n === next
                      ? ar
                        ? 'التالي'
                        : 'NEXT'
                      : n}
                </small>
              </button>
            </div>
          );
        })}
      </div>
      <p role="status">
        {ar ? 'المستوى' : 'Level'} {selected} · {ar ? 'اللعبة قيد التطوير' : 'Game in development'}
      </p>
    </div>
  );
}
