import type { GameCategory } from '../core/catalog';
export function GameArt({ category }: { category: GameCategory }) {
  return (
    <div className={'game-art art-' + category} aria-hidden="true">
      <span className="art-grid" />
      {category === 'arcade' && (
        <>
          <div className="neon-road" />
          <div className="neon-cube">
            <i />
            <b />
          </div>
          <div className="neon-obstacle" />
          <i className="art-spark spark-one" />
          <i className="art-spark spark-two" />
        </>
      )}
      {category === 'memory' && (
        <>
          <span className="flip-card flip-back">✦</span>
          <span className="flip-card flip-middle">◈</span>
          <span className="flip-card flip-front">?</span>
          <i className="art-spark spark-one" />
        </>
      )}
      {category === 'reflex' && (
        <>
          <div className="color-ring" />
          <span className="color-ball ball-one" />
          <span className="color-ball ball-two" />
          <span className="color-ball ball-three" />
          <span className="color-ball ball-four" />
          <i className="art-spark spark-one" />
        </>
      )}
    </div>
  );
}
