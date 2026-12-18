import { useEffect, useState, type ReactNode } from 'react';
import { ArrowRight, ArrowDownToLine, Bookmark, ChevronRight, CircleUserRound, Coins, Gamepad2, Globe2, House, Route, LockKeyhole, Palette, Sparkles, Trophy, WifiOff, Zap } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { copy, type Copy } from '../core/i18n';
import { games, type Game, type GameCategory } from '../core/catalog';
import { loadPreferences, savePreferences } from '../core/preferences';
import { themes, type Theme } from '../core/themes';
import { Brand } from '../components/Brand';
import { GameCard } from '../components/GameCard';
import { GameArt } from '../components/GameArt';
import { Modal } from '../components/Modal';
import { Adventure } from '../components/Adventure';
import { progressTotals,loadProgress,nextLevel } from '../core/journey';
import { Journey, GameJourney } from '../components/Journey';
import { ThemePicker } from '../components/ThemePicker';

const nav = [{id:'home', icon:House},{id:'games', icon:Gamepad2},{id:'journey', icon:Route},{id:'profile', icon:CircleUserRound}] as const;
type Page = typeof nav[number]['id'];
type Filter = 'allGames' | 'saved' | GameCategory;
type InstallEvent = Event & {prompt:()=>Promise<unknown>; userChoice:Promise<{outcome:string}>};
function getPage():Page { const route=location.hash.slice(1).split('/').filter(Boolean)[0]; return nav.some(n=>n.id===route)?route as Page:'home'; }
function SectionHeading({title,sub,action}:{title:string;sub?:string;action?:ReactNode}) {
 return <div className="section-heading"><div><h2>{title}</h2>{sub&&<p>{sub}</p>}</div>{action}</div>;
}
export function App() {
 const [prefs,setPrefs]=useState(loadPreferences);
 const [page,setPage]=useState<Page>(getPage);
 const [filter,setFilter]=useState<Filter>('allGames');
 const [route,setRoute]=useState(()=>location.hash.slice(1));
 const parts=route.split('/').filter(Boolean);
 const selected=parts[0]==='games'?games.find(g=>g.id===parts[1]):undefined;
 const world=parts[2]==='world', levelId=Number(parts[3]), level=parts[2]==='levels'&&Number.isInteger(levelId)&&levelId>=1&&levelId<=5&&levelId<=nextLevel(loadProgress(),'yumes-adventure');
 const playing=!!selected&&selected.id==='yumes-adventure'&&level;
 const go=(path:string)=>{location.hash=path;setRoute(path);window.scrollTo(0,0);};
 const setSelected=(g:Game)=>go('/games/'+g.id);
 const totals=progressTotals();
 const [panel,setPanel]=useState<'install'|'themes'|null>(null);
 const [installEvent,setInstallEvent]=useState<InstallEvent|null>(null);
 const [standalone,setStandalone]=useState(()=>matchMedia('(display-mode: standalone)').matches || Boolean((navigator as Navigator & {standalone?:boolean}).standalone));
 const [online,setOnline]=useState(navigator.onLine);
 const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 const ar=prefs.locale==='ar';
 const {needRefresh:[needRefresh], updateServiceWorker}=useRegisterSW({immediate:false});
 const t=copy(prefs.locale);
 useEffect(()=>{savePreferences(prefs);document.documentElement.lang=prefs.locale;document.documentElement.dir=prefs.locale==='ar'?'rtl':'ltr';document.documentElement.dataset.theme=prefs.theme;document.querySelector('meta[name="theme-color"]')?.setAttribute('content',themes.find(x=>x.id===prefs.theme)!.colors[0]);},[prefs]);
 useEffect(()=>{
  const route=()=>{setRoute(location.hash.slice(1));setPage(getPage());setFilter('allGames');window.scrollTo(0,0);};
  const onInstall=(e:Event)=>{e.preventDefault();setInstallEvent(e as InstallEvent);};
  const installed=()=>{setStandalone(true);setInstallEvent(null);setPanel(null);};
  const updateOnline=()=>setOnline(navigator.onLine);
  const display=matchMedia('(display-mode: standalone)');
  const displayChanged=()=>setStandalone(display.matches||Boolean((navigator as Navigator & {standalone?:boolean}).standalone));
  display.addEventListener('change',displayChanged);
  window.addEventListener('hashchange', route);window.addEventListener('beforeinstallprompt',onInstall);window.addEventListener('appinstalled',installed);window.addEventListener('online',updateOnline);window.addEventListener('offline',updateOnline);
  return()=>{display.removeEventListener('change',displayChanged);window.removeEventListener('hashchange',route);window.removeEventListener('beforeinstallprompt',onInstall);window.removeEventListener('appinstalled',installed);window.removeEventListener('online',updateOnline);window.removeEventListener('offline',updateOnline);};
 },[]);
 const navigate=(next:Page)=>{if(next!==page||selected){setRoute(next);location.hash=next;setPage(next);setFilter('allGames');window.scrollTo(0,0);}};
 const changeTheme=(theme:Theme)=>setPrefs(prev=>({...prev,theme}));
 const toggleSaved=(id:string)=>setPrefs(prev=>({...prev,saved:prev.saved.includes(id)?prev.saved.filter(x=>x!==id):[...prev.saved,id]}));
 const toggleLanguage=()=>setPrefs(prev=>({...prev,locale:prev.locale==='en'?'ar':'en'}));
 const install=async()=>{if(installEvent){try{await installEvent.prompt();const result=await installEvent.userChoice;if(result.outcome==='accepted')setPanel(null);}catch{setPanel('install');}finally{setInstallEvent(null);}}else setPanel('install');};
 const gameGrid=(list:Game[]) => <div className="game-grid">{list.map(game=><GameCard key={game.id} game={game} t={t} saved={prefs.saved.includes(game.id)} onSave={()=>toggleSaved(game.id)} onOpen={()=>setSelected(game)}/>)}</div>;
 const shown=games.filter(g=>filter==='allGames'||(filter==='saved'?prefs.saved.includes(g.id):g.category===filter));
 const navItems=(mobile:boolean)=><nav className={mobile?'bottom-nav':'desktop-nav'} aria-label={t.mainNav}>{nav.map(({id,icon:Icon})=><button key={id} className={page===id?'active':''} aria-current={page===id?'page':undefined} onClick={()=>navigate(id)}><Icon size={22}/><span>{t[id]}</span>{!mobile&&page===id&&<i/>}</button>)}</nav>;
 if(playing)return <div className='modal adventure-dialog' style={{display:'block'}}><Adventure key={levelId} levelId={levelId} ar={ar} onExit={()=>go('/games/yumes-adventure')}/></div>;
 return <div className="app-shell">
  <aside className="sidebar"><button className="brand-button" onClick={()=>navigate('home')}><Brand/></button>{navItems(false)}<div className="sidebar-bottom"><button className="side-action" onClick={()=>setPanel('themes')}><Palette size={19}/>{t.theme}</button>{!standalone&&<button className="side-action" onClick={install}><ArrowDownToLine size={19}/>{t.install}</button>}<span className="side-tagline">{t.tagline}</span></div></aside>
  <div className="main-shell">
   <header className="topbar"><button className="brand-button mobile-brand" onClick={()=>navigate('home')}><Brand/></button><span className="desktop-page">{t[page]}</span><div className="top-actions">
    {!online&&<span className="offline-pill" title={t.offline}><WifiOff size={17}/></span>}
    <button className="icon-button theme-trigger" aria-label={t.theme} title={t.theme} onClick={()=>setPanel('themes')}><Palette size={20}/></button>
    <button className="language-button" aria-label={t.language} onClick={toggleLanguage}><Globe2 size={18}/><span>{prefs.locale==='en'?'ع':'EN'}</span></button>
    <button className="avatar" aria-label={t.profile} onClick={()=>navigate('profile')}><CircleUserRound size={22}/></button>
   </div></header>
   <main className="content" id="main">
    {needRefresh&&<div className="update-banner" role="status">{t.update}<button className="text-button" onClick={()=>void updateServiceWorker(true)}>{t.reload}</button></div>}
    {!selected&&page==='home'&&<>
      {!standalone&&<section className="daily-card surface"><span className="daily-icon"><ArrowDownToLine size={26}/></span><div><h2>{ar?'ثبّت YuMes Play':'Install YuMes Play'}</h2><p>{ar?'افتح التطبيق من الشاشة الرئيسية والعب بدون إنترنت بعد تحميله.':'Launch from your home screen and use the app offline after loading.'}</p></div><button className="text-button" onClick={install}>{t.install}</button></section>}
      <section className="hero">
       <div className="hero-visual" aria-hidden="true"/>
       <div className="hero-copy"><div className="hero-kicker"><Sparkles size={17}/>{t.tagline}</div><h1>{t.hero}</h1><p>{t.heroSub}</p><button className="primary-button" onClick={()=>navigate('games')}>{t.explore}<ArrowRight size={20} className="direction-icon"/></button></div>
      </section>
      <section className="quick-progress surface">
       <div className="progress-top"><span className="progress-icon"><Zap size={25} fill="currentColor"/></span><div className="progress-info"><h2>{t.progress}</h2><p>{t.level} 1 <span>·</span> {totals.xp} {t.xp}</p></div><span className="coin-count"><Coins size={20}/> {totals.coins}</span></div>
       <div className="progress-track" role="progressbar" aria-label={t.progress} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100,totals.xp)}><span style={{width:Math.min(100,totals.xp)+'%'}}/></div>
       <p className="progress-foot">{totals.cleared? (ar?'اكتمل المستوى الأول':'First level cleared'):t.startProgress}</p>
      </section>
      <section className="game-section"><SectionHeading title={t.upcoming} action={<button className="text-button" onClick={()=>navigate('games')}>{t.viewAll}<ChevronRight size={17} className="direction-icon"/></button>}/>{gameGrid(games)}</section>
      <section className="daily-card surface"><span className="daily-icon"><Trophy size={28}/></span><div><h2>{t.daily}</h2><p>{t.dailySub}</p></div><LockKeyhole size={19} className="muted"/></section>
    </>}
    {!selected&&page==='games'&&<section className="page-section"><h1>{t.gameLibrary}</h1><p className="page-subtitle">{t.librarySub}</p><div className="filters" aria-label={t.gameLibrary}>{(['allGames','arcade','memory','reflex','saved'] as const).map(f=><button key={f} aria-pressed={filter===f} className={'chip '+(filter===f?'selected':'')} onClick={()=>setFilter(f)}>{f==='saved'&&<Bookmark size={16}/>} {t[f]}</button>)}</div>{shown.length?gameGrid(shown):<div className="empty-state surface"><Bookmark size={34}/><h2>{filter==='saved'?t.noSaved:t.noResults}</h2><p>{filter==='saved'?t.savedSub:''}</p><button className="primary-button" onClick={()=>setFilter('allGames')}>{t.goLibrary}</button></div>}</section>}
    {!selected&&page==='journey'&&<section className="page-section"><h1>{t.journeyTitle}</h1><p className="page-subtitle">{ar?'رحلتك المستقلة في كل لعبة':'Your own adventure in every game'}</p><Journey ar={ar} onOpen={setSelected}/></section>}
    {!selected&&page==='profile'&&<section className="page-section"><h1>{t.profileTitle}</h1><p className="page-subtitle">{t.local}</p><div className="profile-card surface"><div className="profile-avatar"><CircleUserRound size={46}/></div><h2>{t.guest}</h2><div className="profile-stats"><div><strong>1</strong><span>{t.level}</span></div><div><strong>{totals.xp}</strong><span>{t.xp}</span></div><div><strong>{totals.coins}</strong><span>{t.coins}</span></div></div></div><div className="settings-card surface"><SectionHeading title={t.settings}/><button className="setting-row" onClick={toggleLanguage}><Globe2 size={22}/><span>{t.language}</span><strong>{prefs.locale==='ar'?'العربية':'English'}</strong></button><button className="setting-row" onClick={()=>setPanel('themes')}><Palette size={22}/><span>{t.theme}</span><strong>{themes.find(x=>x.id===prefs.theme)?.name}</strong></button>{!standalone&&<button className="setting-row" onClick={install}><ArrowDownToLine size={22}/><span>{t.install}</span><ChevronRight size={18}/></button>}</div><div className="daily-card surface"><span className="daily-icon"><Trophy size={26}/></span><div><h2>{t.achievements}</h2><p>{t.achievementsSub}</p></div></div></section>}
    {selected&&<section className="page-section">{(selected.id!=='yumes-adventure'||level||world)&&<h1>{selected.title}</h1>}{world?<GameJourney game={selected} ar={ar} onStart={n=>go('/games/'+selected.id+'/levels/'+n+'/play')}/>:level&&selected.id==='yumes-adventure'?<><GameArt category={selected.category} id={selected.id}/><h2>{ar?'١ · بداية الحكاية':'01 · The beginning'}</h2><p>{ar?'مسك في رحلة جميلة وسط وادي الزمرد. ساعديها تجمع الجواهر وتعدّي الجسور وتواجه الحارس علشان تفتح البوابة الذهبية.':'Join Mesk in Emerald Valley, collect gems, cross bridges and defeat the guardian to open the golden gate.'}</p><p>{ar?'زر الحركة والسيف، اسحبي لفوق للنط ولتحت للزحف.':'Hold move, press sword, swipe up to jump and down to crawl.'}</p><button className="primary-button full-button" onClick={()=>go('/games/'+selected.id+'/levels/1/play')}>{ar?'ابدأ الرحلة':'Start adventure'}</button></>:<>{selected.id==='yumes-adventure'?<div className="adventure-detail-hero"><small>{ar?'مغامرة مسك':'Mesk’s adventure'}</small><h1>{selected.title}</h1><p>{ar?'أربع عوالم سحرية، ورحلة مليانة اكتشافات!':'Four magical worlds, one journey full of discoveries!'}</p></div>:<><GameArt category={selected.category} id={selected.id}/><p>{selected.description[prefs.locale]}</p></>}<GameJourney key={selected.id} game={selected} ar={ar} onStart={n=>go('/games/'+selected.id+'/levels/'+n+'/play')}/><button className="text-button" onClick={()=>toggleSaved(selected.id)}>{prefs.saved.includes(selected.id)?t.unsaveGame:t.watch}</button></>}</section>}
   </main>
  </div>
  {navItems(true)}
  {panel==='themes'&&<Modal title={t.theme} closeLabel={t.close} onClose={()=>setPanel(null)}><p>{t.themeSub}</p><ThemePicker theme={prefs.theme} locale={prefs.locale} t={t} onChange={changeTheme}/><button className="primary-button full-button" onClick={()=>setPanel(null)}>{t.close}</button></Modal>}
  {panel==='install'&&<Modal title={t.installTitle} closeLabel={t.close} onClose={()=>setPanel(null)}><p>{t.installSub}</p><p>{ios?(ar?'افتح الموقع في Safari، واضغط مشاركة، ثم إضافة إلى الشاشة الرئيسية.':'Open in Safari, tap Share, then Add to Home Screen.'):(ar?'افتح قائمة المتصفح واختر تثبيت التطبيق أو إضافة إلى الشاشة الرئيسية إذا كان الخيار متاحًا.':'Open your browser menu and choose Install app or Add to Home screen if available.')}</p><button className="primary-button full-button" onClick={()=>setPanel(null)}>{t.close}</button></Modal>}
 </div>;
}

