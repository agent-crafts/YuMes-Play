import { Bookmark, ArrowUpRight } from 'lucide-react';
import type { Game } from '../core/catalog';
import type { Copy } from '../core/i18n';
import { GameArt } from './GameArt';
export function GameCard({game, t, saved, onSave, onOpen, ar=false}: {game:Game;t:Copy;ar?:boolean;saved:boolean;onSave:()=>void;onOpen:()=>void}) {
  return <article className="game-card">
    <button className="game-card-main" onClick={onOpen} aria-label={(ar?(game.titleAr??game.title):game.title)+' — '+t.preview}>
      <GameArt category={game.category}/>
      <div className="game-card-content">
        <div className="game-card-name"><h3>{(ar?(game.titleAr??game.title):game.title)}</h3><ArrowUpRight size={17}/></div>
        <span>{t[game.category]}</span>
        <span className="game-status"><i/>{t.comingSoon}</span>
      </div>
    </button>
    <button className={'bookmark-button '+(saved?'is-saved':'')} title={saved?t.unsaveGame:t.saveGame} aria-label={(saved?t.unsaveGame:t.saveGame)+' '+(ar?(game.titleAr??game.title):game.title)} aria-pressed={saved} onClick={onSave}><Bookmark size={18} fill={saved?'currentColor':'none'}/></button>
  </article>;
}
