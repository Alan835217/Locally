import { useEffect, useMemo, useRef, useState } from 'react';
import { makeI18n, I18nCtx, useI18n } from './i18n.js';
import {
  Menu, Search, Sun, Moon, X, Github, Home, LayoutGrid, Bookmark, Settings,
  Star, ShieldCheck, Lock, Zap, Upload, Clipboard, File, Cpu, Gauge,
  Image, FileText, Table, Code, Type, Palette as PaletteIcon, FolderArchive, Wrench,
  GraduationCap, Clapperboard, IndianRupee, Calculator, Share2, Clock, HeartPulse, Circle,
} from 'lucide-react';

const ICONS = {
  menu: Menu, search: Search, sun: Sun, moon: Moon, x: X, github: Github,
  home: Home, 'layout-grid': LayoutGrid, bookmark: Bookmark, settings: Settings,
  star: Star, 'shield-check': ShieldCheck, lock: Lock, zap: Zap, upload: Upload,
  clipboard: Clipboard, file: File, cpu: Cpu, gauge: Gauge, image: Image,
  'file-text': FileText, table: Table, code: Code, type: Type, palette: PaletteIcon,
  'folder-archive': FolderArchive, wrench: Wrench, 'graduation-cap': GraduationCap,
  clapperboard: Clapperboard, 'indian-rupee': IndianRupee, calculator: Calculator,
  'share-2': Share2, clock: Clock, 'heart-pulse': HeartPulse,
};

const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('locally.' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('locally.' + k, JSON.stringify(v)); } catch {} },
};

function useHash() {
  const [hash, setHash] = useState(() => location.hash.slice(1) || '/');
  useEffect(() => {
    const on = () => setHash(location.hash.slice(1) || '/');
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return hash;
}

function Ico({ name, size = 18 }) {
  const Cmp = ICONS[name] || Circle;
  return <Cmp size={size} strokeWidth={2} aria-hidden="true" />;
}

function CatIcon({ cat, size = 17 }) {
  const c = window.CATS[cat];
  if (!c) return null;
  return (
    <span className="cic" style={{ background: c.color }}>
      <Ico name={c.icon} size={size} />
    </span>
  );
}

function parseHash(hash) {
  const parts = (hash || '/').split('/').filter(Boolean);
  return { kind: parts[0] || '', id: parts[1] || '' };
}

export default function App() {
  const hash = useHash();
  const { kind, id } = parseHash(hash);
  const [drawer, setDrawer] = useState(false);
  const [palette, setPalette] = useState(false);
  const [tick, setTick] = useState(0);
  const bump = () => setTick(n => n + 1);

  const CATS = window.CATS || {};
  const TOOLS = window.TOOLS || [];
  const toolById = window.toolById || (x => TOOLS.find(t => t.id === x));
  const byPopular = useMemo(
    () => [...TOOLS].sort((a, b) => (a.popular ?? 99) - (b.popular ?? 99)),
    [TOOLS.length]
  );

  const i18n = useMemo(() => makeI18n('en'), []);
  const { t } = i18n;
  useEffect(() => {
    document.documentElement.lang = 'en';
    try { localStorage.removeItem('locally.lang'); } catch {}
  }, []);
  const setTheme = (mode) => {
    const dark = mode === 'dark' || (mode === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem('locally.theme', mode === 'system' ? 'system' : (dark ? 'dark' : 'light'));
    bump();
  };

  const pins = () => store.get('pins', []);
  const togglePin = (tid) => {
    const p = pins();
    const i = p.indexOf(tid);
    if (i >= 0) p.splice(i, 1); else p.unshift(tid);
    store.set('pins', p);
    window.toast?.(i >= 0 ? t('unpinned') : t('pinnedToast'));
    bump();
  };

  const closeDrawer = () => setDrawer(false);
  useEffect(() => { closeDrawer(); setPalette(false); window.scrollTo({ top: 0, behavior: 'instant' }); }, [hash]);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPalette(p => !p);
      } else if (e.key === 'Escape') setPalette(false);
      else if (e.key === '/' && !e.target.closest('input,textarea,select')) {
        e.preventDefault();
        setPalette(true);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  let tab = 'home';
  if (kind === 'browse' || kind === 'c') tab = 'browse';
  else if (kind === 'saved') tab = 'saved';
  else if (kind === 'settings') tab = 'settings';
  else if (kind === 'tool') tab = '';
  if (palette) tab = 'search';

  return (
    <I18nCtx.Provider value={i18n}>
      <Header
        setTheme={setTheme}
        onMenu={() => setDrawer(true)}
        onSearch={() => setPalette(true)}
      />
      {drawer && (
        <Drawer cats={CATS} tools={TOOLS} onClose={closeDrawer} />
      )}
      <main id="main" className="wrap page-enter">
        <Pages
          kind={kind}
          id={id}
          cats={CATS}
          tools={TOOLS}
          byPopular={byPopular}
          toolById={toolById}
          pins={pins()}
          togglePin={togglePin}
          setTheme={setTheme}
          bump={bump}
          openPalette={() => setPalette(true)}
        />
      </main>
      <Footer cats={CATS} />
      {palette && (
        <Palette
          tools={TOOLS}
          cats={CATS}
          byPopular={byPopular}
          toolById={toolById}
          onClose={() => setPalette(false)}
        />
      )}
      <Dock tab={tab} onSearch={() => setPalette(p => !p)} />
      <div className="toast" id="toast" role="status" aria-live="polite" />
    </I18nCtx.Provider>
  );
}

function Header({ setTheme, onMenu, onSearch }) {
  const { t, catName } = useI18n();
  const dark = document.documentElement.classList.contains('dark');
  return (
    <header className="top" id="topbar">
      <div className="wrap top-in">
        <button className="icon-btn menu-btn" aria-label={t('openMenu')} onClick={onMenu}><Ico name="menu" /></button>
        <a href="#/" className="logo" aria-label={t('homeAria')}>
          <img className="logo-mark" src="./assets/logo.png" width="36" height="36" alt="" />
          <span className="logo-t">Locally</span>
        </a>
        <button className="top-search" aria-label={t('searchTools')} onClick={onSearch}>
          <Ico name="search" /><span>{t('searchTools')}</span><kbd>Ctrl K</kbd>
        </button>
        <nav className="top-nav">
          <a href="#/c/images">{catName('images')}</a>
          <a href="#/c/pdf">{catName('pdf')}</a>
          <a href="#/c/files">{catName('files')}</a>
          <a href="#/c/developer">{catName('developer')}</a>
          <a href="#/c/media">{catName('media')}</a>
        </nav>
        <div className="top-actions">
          <button
            className="icon-btn desk-only"
            aria-label={t('toggleDark')}
            onClick={() => setTheme(dark ? 'light' : 'dark')}
          >
            {dark ? <Ico name="sun" /> : <Ico name="moon" />}
          </button>
        </div>
      </div>
    </header>
  );
}

function Drawer({ cats, tools, onClose }) {
  const { t, catName } = useI18n();
  return (
    <>
      <div className="drawer-bg" onClick={onClose} />
      <aside className="drawer" aria-label={t('menu')}>
        <div className="drawer-head">
          <a href="#/" className="logo" onClick={onClose}>
            <img className="logo-mark" src="./assets/logo.png" width="36" height="36" alt="" />
            <span className="logo-t">Locally</span>
          </a>
          <button className="icon-btn" aria-label={t('closeMenu')} onClick={onClose}><Ico name="x" /></button>
        </div>
        <p className="drawer-kicker">{t('categories')}</p>
        <nav className="drawer-nav">
          {Object.keys(cats).map(c => (
            <a key={c} href={`#/c/${c}`} onClick={onClose}>
              <CatIcon cat={c} />
              <span>{catName(c)}</span>
              <small>{tools.filter(x => x.cat === c).length}</small>
            </a>
          ))}
        </nav>
        <p className="drawer-kicker">{t('credits')}</p>
        <a className="credit-card" href="https://github.com/Alan835217" target="_blank" rel="noopener noreferrer">
          <span className="gh-mark" aria-hidden="true"><Ico name="github" size={22} /></span>
          <span><b>GitHub</b><small>Parmeshwar Kumar Mahto</small></span>
        </a>
      </aside>
    </>
  );
}

function Footer({ cats }) {
  const { t, catName } = useI18n();
  return (
    <footer className="foot">
      <div className="wrap foot-in">
        <div>
          <div className="foot-brand">
            <img src="./assets/logo.png" width="28" height="28" alt="" />
            <div className="logo-t sm">Locally</div>
          </div>
          <p>{t('footBlurb')}</p>
          <p className="foot-by">
            {t('builtBy')} <b>Parmeshwar Kumar Mahto</b><br />
            <a className="gh" href="https://github.com/Alan835217" target="_blank" rel="noopener noreferrer">github.com/Alan835217</a>
            <span className="gh-note">{t('otherProjects')}</span>
          </p>
        </div>
        <div className="foot-cols">
          {Object.keys(cats).map(c => (
            <a key={c} href={`#/c/${c}`}>{t('catTools', { name: catName(c) })}</a>
          ))}
          <a href="#/tool/qr-generator">QR Code Generator</a>
          <a href="#/tool/image-compressor">Compress to 100 KB</a>
          <a href="#/tool/merge-pdf">Merge PDF</a>
        </div>
      </div>
      <div className="wrap foot-bot">
        <span>© {new Date().getFullYear()} Locally · Parmeshwar Kumar Mahto</span>
        <nav className="foot-legal">
          <a href="#/terms">{t('terms')}</a>
          <a href="#/privacy">{t('privacy')}</a>
          <a href="mailto:mahtoparmeshwar321@gmail.com">{t('contact')}</a>
        </nav>
      </div>
    </footer>
  );
}

function Dock({ tab, onSearch }) {
  const { t } = useI18n();
  const items = [
    { id: 'home', href: '#/', icon: 'home', label: t('home') },
    { id: 'browse', href: '#/browse', icon: 'layout-grid', label: t('browse') },
    { id: 'search', href: null, icon: 'search', label: t('search') },
    { id: 'saved', href: '#/saved', icon: 'bookmark', label: t('saved') },
    { id: 'settings', href: '#/settings', icon: 'settings', label: t('settings') },
  ];
  return (
    <nav className="dock" aria-label={t('primary')}>
      {items.map(it => it.href ? (
        <a key={it.id} href={it.href} data-tab={it.id} className={tab === it.id ? 'on' : ''}>
          <span className="dock-ic"><Ico name={it.icon} size={22} /></span>
          <span className="dock-lb">{it.label}</span>
        </a>
      ) : (
        <button key={it.id} type="button" data-tab={it.id} className={tab === it.id ? 'on' : ''} onClick={onSearch}>
          <span className="dock-ic"><Ico name={it.icon} size={22} /></span>
          <span className="dock-lb">{it.label}</span>
        </button>
      ))}
    </nav>
  );
}

function Card({ t, pinned, onPin }) {
  const { t: tr } = useI18n();
  return (
    <a className="card rise" href={`#/tool/${t.id}`}>
      <CatIcon cat={t.cat} />
      {t.isNew ? <span className="new">{tr('new')}</span> : null}
      <div className="card-t">{t.name}</div>
      <div className="card-d">{t.desc}</div>
      <button
        className={`star${pinned ? ' on' : ''}`}
        aria-label={tr('pinNamed', { name: t.name })}
        title={tr('pinToHome')}
        onClick={(e) => { e.preventDefault(); e.stopPropagation(); onPin(t.id); }}
      >
        <Ico name="star" />
      </button>
    </a>
  );
}

function Pages(props) {
  const { kind, id } = props;
  if (kind === 'tool') return <ToolPage {...props} />;
  if (kind === 'c') return <CatPage {...props} />;
  if (kind === 'browse') return <BrowsePage {...props} />;
  if (kind === 'saved') return <SavedPage {...props} />;
  if (kind === 'settings') return <SettingsPage {...props} />;
  if (kind === 'terms') return <TermsPage />;
  if (kind === 'privacy') return <PrivacyPage />;
  return <HomePage {...props} />;
}

function HomePage({ cats, tools, byPopular, pins, togglePin, openPalette, toolById }) {
  const { t, catName, catDesc } = useI18n();
  const p = pins.map(toolById).filter(Boolean);
  const list = p.length ? p : byPopular.slice(0, 8);
  const recent = store.get('recent', []).map(toolById).filter(Boolean).filter(x => !pins.includes(x.id)).slice(0, 6);
  useEffect(() => { document.title = t('titleHome'); }, [t]);
  useEffect(() => {
    const onPaste = (e) => {
      if (e.target.closest('input,textarea')) return;
      const f = [...(e.clipboardData?.files || [])][0];
      if (f) { e.preventDefault(); window.__locallyDropFile?.(f); return; }
      const tx = e.clipboardData?.getData('text');
      if (tx) { e.preventDefault(); window.__locallyDropText?.(tx); }
    };
    document.addEventListener('paste', onPaste);
    return () => document.removeEventListener('paste', onPaste);
  }, []);
  return (
    <>
      <section className="hero">
        <div>
          <span className="pill"><span className="dot" />{t('pill', { n: tools.length })}</span>
          <h1>{t('heroTitle1')} <em>{t('heroTitle2')}</em>{t('heroTitle3')}</h1>
          <p className="lead">{t('lead')}</p>
          <div className="hero-search" role="button" tabIndex={0} onClick={openPalette} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openPalette(); } }}>
            <Ico name="search" size={20} /><span>{t('searchHint')}</span><kbd>Ctrl K</kbd>
          </div>
          <div className="trust">
            <span><Ico name="shield-check" size={16} />{t('trust1')}</span>
            <span><Ico name="lock" size={16} />{t('trust2')}</span>
            <span><Ico name="zap" size={16} />{t('trust3')}</span>
          </div>
        </div>
        <DropCard toolById={toolById} />
      </section>
      <section className="sec">
        <div className="sec-h">
          <div><h2>{p.length ? t('pinned') : t('mostUsed')}</h2></div>
          <a href="#/browse">{t('browseAll', { n: tools.length })}</a>
        </div>
        <div className="grid">{list.map(tool => <Card key={tool.id} t={tool} pinned={pins.includes(tool.id)} onPin={togglePin} />)}</div>
        {recent.length ? (
          <div className="links">
            <span className="hint" style={{ margin: '0 6px 0 0' }}>{t('recentlyUsed')}</span>
            {recent.map(tool => <a key={tool.id} href={`#/tool/${tool.id}`}>{tool.name}</a>)}
          </div>
        ) : null}
        {!p.length ? <div className="hint"><Ico name="star" size={14} /> {t('tapStar')}</div> : null}
      </section>
      <section className="sec">
        <div className="sec-h"><div><h2>{t('mainSections')}</h2><p>{t('mainSectionsP')}</p></div><a href="#/browse">{t('allTools')}</a></div>
        <div className="section-grid">
          {Object.keys(cats).map((c, i) => (
            <a key={c} className="section-card rise" href={`#/c/${c}`} style={{ '--d': `${i * 0.04}s` }}>
              <CatIcon cat={c} />
              <b>{catName(c)}</b>
              <p>{catDesc(c)}</p>
              <small>{tools.filter(x => x.cat === c).length} {t('toolsWord')} →</small>
            </a>
          ))}
        </div>
      </section>
      <section className="sec">
        <div className="sec-h"><div><h2>{t('why')}</h2><p>{t('whyP')}</p></div></div>
        <div className="how">
          <div><Ico name="cpu" size={24} /><b>{t('why1t')}</b><p>{t('why1p')}</p></div>
          <div><Ico name="lock" size={24} /><b>{t('why2t')}</b><p>{t('why2p')}</p></div>
          <div><Ico name="gauge" size={24} /><b>{t('why3t')}</b><p>{t('why3p')}</p></div>
        </div>
      </section>
    </>
  );
}

function DropCard({ toolById }) {
  const { t } = useI18n();
  const zoneRef = useRef(null);
  const [sugg, setSugg] = useState(null);

  const suggestForFile = (f) => {
    const TOOLS = window.TOOLS || [];
    let list = TOOLS.filter(t => t.accepts && t.accepts !== '*/*' && window.matchAccept(f, t.accepts));
    if (f.type.startsWith('image/')) list = ['image-compressor', 'exam-photo-resizer', 'image-resizer', 'image-converter', 'images-to-pdf', 'remove-metadata', 'photo-adjust', 'circle-crop', 'social-fit'].map(toolById).filter(Boolean).filter(t => window.matchAccept(f, t.accepts));
    if (/\.zip$/i.test(f.name) || /zip/.test(f.type)) list = ['zip-extractor', 'zip-inspector', 'file-inspector'].map(toolById).filter(Boolean);
    if (f.type.startsWith('audio/')) list = ['audio-trimmer', 'file-inspector'].map(toolById).filter(Boolean);
    if (f.type.startsWith('video/')) list = ['video-frame-grabber', 'file-inspector'].map(toolById).filter(Boolean);
    return [...new Set([...list, toolById('hash-generator')])].filter(Boolean).slice(0, 6);
  };

  const handleFile = (f) => {
    const textLike = /^text\//.test(f.type) || /\.(json|csv|txt|md|tsv)$/i.test(f.name);
    let items = suggestForFile(f);
    if (textLike) {
      const ids = [...(/\.json$/i.test(f.name) ? ['json-formatter'] : []), ...(/\.(csv|tsv)$/i.test(f.name) ? ['csv-json'] : []), 'word-counter', ...items.map(t => t.id)];
      items = [...new Set(ids)].map(toolById).filter(Boolean).slice(0, 5);
    }
    setSugg({ head: `${f.name} · ${window.fmtBytes(f.size)}`, items, file: f, textLike });
  };

  const handleText = (text) => {
    const ids = [];
    try { JSON.parse(text); if (/^[\[{]/.test(text.trim())) ids.push('json-formatter', 'csv-json'); } catch {}
    if (/^(Bearer\s+)?eyJ[\w-]+\.[\w-]+\.[\w-]*$/.test(text.trim())) ids.push('jwt-decoder');
    if (/^https?:\/\/\S+$/i.test(text.trim())) ids.push('qr-generator', 'url-encoder');
    ids.push('word-counter', 'case-converter', 'qr-generator', 'hash-generator');
    setSugg({ head: `Pasted text · ${text.length.toLocaleString()} characters`, items: [...new Set(ids)].map(toolById).filter(Boolean).slice(0, 5), text });
  };

  useEffect(() => {
    window.__locallyDropFile = handleFile;
    window.__locallyDropText = handleText;
    return () => { delete window.__locallyDropFile; delete window.__locallyDropText; };
  });

  const onPick = async (tid) => {
    const t = toolById(tid);
    if (sugg?.text) window.App.pendingText = sugg.text;
    else if (sugg?.file) {
      if (t?.textIn && sugg.textLike) window.App.pendingText = await sugg.file.text();
      else window.App.pending = [sugg.file];
    }
  };

  return (
    <div
      className="dropcard"
      onDragEnter={e => { e.preventDefault(); zoneRef.current?.classList.add('over'); }}
      onDragOver={e => { e.preventDefault(); zoneRef.current?.classList.add('over'); }}
      onDragLeave={e => { e.preventDefault(); zoneRef.current?.classList.remove('over'); }}
      onDrop={e => {
        e.preventDefault();
        zoneRef.current?.classList.remove('over');
        const f = e.dataTransfer.files[0];
        if (f) handleFile(f);
        else { const tx = e.dataTransfer.getData('text'); if (tx) handleText(tx); }
      }}
    >
      <h3>{t('dropTitle')}</h3>
      <p>{t('dropLead')}</p>
      <div className="dc-zone" ref={zoneRef}>
        <div className="dc-ic"><Ico name="upload" size={26} /></div>
        <div style={{ fontWeight: 600 }}>{t('dropZone')}</div>
        <div className="dc-btns">
          <label className="btn primary">{t('chooseFile')}<input type="file" hidden onChange={e => { const f = e.target.files[0]; if (f) handleFile(f); e.target.value = ''; }} /></label>
          <button className="btn" type="button" onClick={async () => {
            try {
              if (navigator.clipboard.read) {
                for (const item of await navigator.clipboard.read()) {
                  const img = item.types.find(x => x.startsWith('image/'));
                  if (img) {
                    const b = await item.getType(img);
                    handleFile(new File([b], 'pasted-image.' + (window.EXT?.[img] || 'png'), { type: img }));
                    return;
                  }
                }
              }
              const tx = await navigator.clipboard.readText();
              if (tx) handleText(tx); else window.toast?.(t('clipEmpty'));
            } catch { window.toast?.(t('pasteInstead')); }
          }}><Ico name="clipboard" /> {t('paste')}</button>
        </div>
        <div style={{ fontSize: 12, opacity: 0.6 }}>{t('orPaste')}</div>
      </div>
      {sugg && (
        <div className="dc-sugg">
          <div className="dc-file"><Ico name="file" />{sugg.head}</div>
          {sugg.items.map(tool => (
            <a key={tool.id} href={`#/tool/${tool.id}`} onClick={() => onPick(tool.id)}>
              <span>{tool.name}</span><small>{t('open')}</small>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

function CatPage({ id, cats, tools, byPopular, pins, togglePin }) {
  const { t, catName, catDesc } = useI18n();
  const c = cats[id];
  useEffect(() => { document.title = c ? t('titleCat', { name: catName(id) }) : 'Locally'; }, [id, c, t, catName]);
  if (!c) return <HomePage cats={cats} tools={tools} byPopular={byPopular} pins={pins} togglePin={togglePin} openPalette={() => {}} toolById={window.toolById} />;
  const list = byPopular.filter(x => x.cat === id);
  return (
    <>
      <div className="crumbs"><a href="#/">{t('homeCrumb')}</a><span>/</span><span>{catName(id)}</span></div>
      <div className="tool-head">
        <CatIcon cat={id} size={26} />
        <div><h1>{t('catPageH', { name: catName(id) })}</h1><p>{t('catPageP', { desc: catDesc(id), n: list.length })}</p></div>
      </div>
      <div className="grid">{list.map(tool => <Card key={tool.id} t={tool} pinned={pins.includes(tool.id)} onPin={togglePin} />)}</div>
      <section className="sec">
        <div className="sec-h"><div><h2>{t('otherCats')}</h2></div></div>
        <div className="cat-chips">
          {Object.keys(cats).filter(k => k !== id).map(k => (
            <a key={k} className="cat-chip" href={`#/c/${k}`}>
              <CatIcon cat={k} /><b>{catName(k)}</b><small>{tools.filter(x => x.cat === k).length}</small>
            </a>
          ))}
        </div>
      </section>
    </>
  );
}

function ToolPage({ id, cats, byPopular, pins, togglePin, toolById }) {
  const { t: tr, catName } = useI18n();
  const t = toolById(id);
  const rootRef = useRef(null);
  useEffect(() => {
    if (!t) return;
    document.title = tr('titleTool', { name: t.name });
    const r = store.get('recent', []).filter(x => x !== id);
    r.unshift(id);
    store.set('recent', r.slice(0, 8));
    const el = rootRef.current;
    if (!el) return;
    el.innerHTML = '';
    try { t.render(el); } catch (e) {
      el.innerHTML = `<div class="msg bad">Something went wrong loading this tool: ${window.esc?.(e.message) || e.message}</div>`;
    }
  }, [id, t, tr]);
  if (!t) return <p className="msg info">{tr('toolMissing')} <a href="#/">{tr('goHome')}</a></p>;
  const related = byPopular.filter(x => x.cat === t.cat && x.id !== t.id).slice(0, 4);
  return (
    <>
      <div className="crumbs"><a href="#/">{tr('homeCrumb')}</a><span>/</span><a href={`#/c/${t.cat}`}>{catName(t.cat)}</a><span>/</span><span>{t.name}</span></div>
      <div className="tool-head">
        <CatIcon cat={t.cat} size={26} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <h1>{t.name}</h1>
          <p>{t.desc}</p>
          <span className="badge"><Ico name="shield-check" size={14} />{tr('runsLocal')}</span>
        </div>
        <button className={`star${pins.includes(t.id) ? ' on' : ''}`} title={tr('pinToHome')} aria-label={tr('pinToHome')} onClick={() => togglePin(t.id)}>
          <Ico name="star" />
        </button>
      </div>
      <div className="tool-body" ref={rootRef} />
      <div className="privacy">
        <Ico name="lock" />
        <div><b style={{ color: 'var(--ink)' }}>{tr('privateDesign')}</b> {t.accepts ? tr('privateFiles') : tr('privateText')}</div>
      </div>
      {related.length ? (
        <section className="sec">
          <div className="sec-h"><div><h2>{tr('moreCat', { name: catName(t.cat) })}</h2></div><a href={`#/c/${t.cat}`}>{tr('seeAll')}</a></div>
          <div className="grid">{related.map(x => <Card key={x.id} t={x} pinned={pins.includes(x.id)} onPin={togglePin} />)}</div>
        </section>
      ) : null}
    </>
  );
}

function BrowsePage({ cats, tools, byPopular, pins, togglePin }) {
  const { t, catName, catDesc } = useI18n();
  useEffect(() => { document.title = t('titleBrowse'); }, [t]);
  const keys = Object.keys(cats);
  return (
    <>
      <div className="tool-head"><div><h1>{t('browseTitle')}</h1><p>{t('browseP', { n: tools.length, c: keys.length })}</p></div></div>
      <div className="cat-chips" style={{ marginBottom: 22 }}>
        {keys.map(c => (
          <a key={c} className="cat-chip" href={`#/c/${c}`}>
            <CatIcon cat={c} /><b>{catName(c)}</b><small>{tools.filter(x => x.cat === c).length}</small>
          </a>
        ))}
      </div>
      {keys.map(c => {
        const list = byPopular.filter(x => x.cat === c);
        return (
          <section className="cat-block" id={`cat-${c}`} key={c}>
            <div className="sec-h"><div><h2>{catName(c)}</h2><p>{catDesc(c)}</p></div><a href={`#/c/${c}`}>{t('allN', { n: list.length })}</a></div>
            <div className="grid">{list.slice(0, 4).map(tool => <Card key={tool.id} t={tool} pinned={pins.includes(tool.id)} onPin={togglePin} />)}</div>
          </section>
        );
      })}
    </>
  );
}

function SavedPage({ pins, togglePin, toolById }) {
  const { t } = useI18n();
  useEffect(() => { document.title = t('titleSaved'); }, [t]);
  const p = pins.map(toolById).filter(Boolean);
  const recent = store.get('recent', []).map(toolById).filter(Boolean);
  return (
    <>
      <div className="tool-head"><div><h1>{t('savedTitle')}</h1><p>{t('savedP')}</p></div></div>
      {p.length ? <div className="grid">{p.map(tool => <Card key={tool.id} t={tool} pinned onPin={togglePin} />)}</div> : <div className="msg info">{t('nothingPinned')}</div>}
      {recent.length ? (
        <section className="sec">
          <div className="sec-h"><div><h2>{t('recentlyUsedH')}</h2></div></div>
          <div className="grid">{recent.map(tool => <Card key={tool.id} t={tool} pinned={pins.includes(tool.id)} onPin={togglePin} />)}</div>
        </section>
      ) : null}
    </>
  );
}

function SettingsPage({ setTheme, pins, bump, tools }) {
  const { t } = useI18n();
  useEffect(() => { document.title = t('titleSettings'); }, [t]);
  const cur = localStorage.getItem('locally.theme') || 'system';
  return (
    <>
      <div className="tool-head"><div><h1>{t('settingsTitle')}</h1><p>{t('settingsP')}</p></div></div>
      <div className="tool-body">
        <div className="settings-row">
          <div><b>{t('appearance')}</b><small>{t('appearanceP')}</small></div>
          <div className="seg">
            {['light', 'dark', 'system'].map(v => (
              <button type="button" key={v} className={cur === v || (v === 'system' && cur !== 'light' && cur !== 'dark') ? 'on' : ''} onClick={() => setTheme(v)}>{t(v)}</button>
            ))}
          </div>
        </div>
        <div className="settings-row">
          <div><b>{t('savedTools')}</b><small>{t('nPinned', { n: pins.length })}</small></div>
          <button type="button" className="btn sm" onClick={() => { store.set('pins', []); window.toast?.(t('pinsCleared')); bump(); }}>{t('clearPins')}</button>
        </div>
        <div className="settings-row">
          <div><b>{t('recent')}</b><small>{t('nTools', { n: store.get('recent', []).length })}</small></div>
          <button type="button" className="btn sm" onClick={() => { store.set('recent', []); window.toast?.(t('recentCleared')); bump(); }}>{t('clearRecent')}</button>
        </div>
        <div className="settings-row">
          <div><b>{t('legal')}</b><small>{t('legalP')}</small></div>
          <span className="links" style={{ margin: 0 }}>
            <a href="#/terms">{t('terms')}</a>
            <a href="#/privacy">{t('privacy')}</a>
            <a href="mailto:mahtoparmeshwar321@gmail.com">{t('contact')}</a>
          </span>
        </div>
        <div className="settings-row">
          <div><b>Parmeshwar Kumar Mahto</b><small>{t('creditsP')}</small></div>
          <a className="btn sm" href="https://github.com/Alan835217" target="_blank" rel="noopener"><Ico name="github" /> GitHub</a>
        </div>
        <p className="hint" style={{ marginTop: 16 }}>{t('toolsStay', { n: tools.length })}</p>
      </div>
    </>
  );
}

function TermsPage() {
  const { t } = useI18n();
  useEffect(() => { document.title = t('titleTerms'); }, [t]);
  return (
    <article className="legal">
      <p className="crumbs"><a href="#/">{t('homeCrumb')}</a><span>/</span><span>{t('terms')}</span></p>
      <h1>{t('termsH')}</h1>
      <p>{t('termsUpdated')}</p>
      <h2>{t('terms1h')}</h2>
      <p>{t('terms1p')}</p>
      <h2>{t('terms2h')}</h2>
      <p>{t('terms2p')}</p>
      <h2>{t('terms3h')}</h2>
      <p>{t('terms3p')}</p>
      <h2>{t('terms4h')}</h2>
      <p><a href="mailto:mahtoparmeshwar321@gmail.com">{t('contact')}</a> {t('terms4p')} <a href="#/privacy">{t('privacy')}</a>.</p>
    </article>
  );
}

function PrivacyPage() {
  const { t } = useI18n();
  useEffect(() => { document.title = t('titlePrivacy'); }, [t]);
  return (
    <article className="legal">
      <p className="crumbs"><a href="#/">{t('homeCrumb')}</a><span>/</span><span>{t('privacy')}</span></p>
      <h1>{t('privacyH')}</h1>
      <p>{t('privacyUpdated')}</p>
      <h2>{t('priv1h')}</h2>
      <p>{t('priv1p')}</p>
      <h2>{t('priv2h')}</h2>
      <p>{t('priv2p')}</p>
      <h2>{t('priv3h')}</h2>
      <p>{t('priv3p')}</p>
      <h2>{t('priv4h')}</h2>
      <p>{t('priv4p')} <a href="mailto:mahtoparmeshwar321@gmail.com">{t('contact')}</a>. {t('alsoSee')} <a href="#/terms">{t('terms')}</a>.</p>
    </article>
  );
}

function Palette({ tools, cats, byPopular, toolById, onClose }) {
  const { t, catName } = useI18n();
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const inputRef = useRef(null);
  useEffect(() => { inputRef.current?.focus(); }, []);

  const results = useMemo(() => {
    const query = q.toLowerCase().trim();
    if (!query) {
      const r = store.get('recent', []).map(toolById).filter(Boolean);
      return [...new Set([...r, ...byPopular])].slice(0, 12);
    }
    const toks = query.split(/\s+/);
    return tools.map(t => {
      const name = t.name.toLowerCase();
      const hay = `${name} ${t.kw} ${t.desc} ${cats[t.cat]?.name || ''}`.toLowerCase();
      if (!toks.every(k => hay.includes(k))) return null;
      let s = 0;
      if (name.startsWith(query)) s += 100; else if (name.includes(query)) s += 60;
      toks.forEach(k => { if (name.includes(k)) s += 20; if (t.kw?.includes(k)) s += 8; });
      s -= (t.popular ?? 50) * 0.2;
      return { t, s };
    }).filter(Boolean).sort((a, b) => b.s - a.s).map(x => x.t);
  }, [q, tools, cats, byPopular, toolById]);

  useEffect(() => { setSel(0); }, [q]);

  return (
    <div className="pal-overlay" onClick={e => { if (e.target.classList.contains('pal-overlay')) onClose(); }}>
      <div className="pal" role="dialog" aria-modal="true" aria-label={t('searchTools')}>
        <div className="pal-top">
          <Ico name="search" />
          <input
            ref={inputRef}
            placeholder={t('palHint')}
            autoComplete="off"
            value={q}
            onChange={e => setQ(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'ArrowDown') { e.preventDefault(); setSel(i => Math.min(i + 1, Math.max(0, results.length - 1))); }
              else if (e.key === 'ArrowUp') { e.preventDefault(); setSel(i => Math.max(i - 1, 0)); }
              else if (e.key === 'Enter' && results[sel]) { location.hash = '/tool/' + results[sel].id; onClose(); }
            }}
          />
          <kbd>Esc</kbd>
        </div>
        <div className="pal-list">
          {!results.length ? <div className="pal-empty">{t('palEmpty')}</div> : results.map((tool, i) => (
            <a key={tool.id} className={`pal-item${i === sel ? ' active' : ''}`} href={`#/tool/${tool.id}`} data-i={i} onMouseMove={() => setSel(i)} onClick={onClose}>
              <CatIcon cat={tool.cat} />
              <div><b>{tool.name}</b><small>{tool.desc}</small></div>
              <em>{catName(tool.cat)}</em>
            </a>
          ))}
        </div>
        <div className="pal-foot"><span><kbd>↑</kbd><kbd>↓</kbd> {t('navigate')}</span><span><kbd>Enter</kbd> {t('palOpen')}</span></div>
      </div>
    </div>
  );
}
