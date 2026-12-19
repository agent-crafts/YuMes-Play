import { ArrowUpRight, Bookmark } from 'lucide-react';
import type { Game } from '../core/catalog';
import type { Copy } from '../core/i18n';
import { TrackRushCardArt } from '../games/track-rush/TrackRushCardArt';
import { GameArt } from './GameArt';

interface GameCardProps {
  game: Game;
  t: Copy;
  ar?: boolean;
  saved: boolean;
  onSave: () => void;
  onOpen: () => void;
}

export function GameCard({ game, t, saved, onSave, onOpen, ar = false }: GameCardProps) {
  const title = ar ? (game.titleAr ?? game.title) : game.title;
  const saveLabel = saved ? t.unsaveGame : t.saveGame;

  return (
    <article className="game-card">
      <button className="game-card-main" onClick={onOpen} aria-label={title + ' — ' + (game.available ? t.playNow : t.preview)}>
        {game.id === 'neon-rush' ? <div className="game-art"><TrackRushCardArt /></div> : <GameArt category={game.category} />}
        <div className="game-card-content">
          <div className="game-card-name">
            <h3>{title}</h3>
            <ArrowUpRight size={17} />
          </div>
          <div className="game-card-meta">
            <span>{t[game.category]}</span>
            <span className="game-status">
              <i />
              {game.available ? t.playNow : t.comingSoon}
            </span>
          </div>
        </div>
      </button>
      <button
        className={'bookmark-button ' + (saved ? 'is-saved' : '')}
        title={saveLabel}
        aria-label={saveLabel + ' ' + title}
        aria-pressed={saved}
        onClick={onSave}
      >
        <Bookmark size={18} fill={saved ? 'currentColor' : 'none'} />
      </button>
    </article>
  );
}
