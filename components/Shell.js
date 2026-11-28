'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useSchool } from './SchoolProvider';
import { Icon } from './ui';
import { InstallHelp, usePwa } from './PwaSetup';
import { PAGES, ROLES, href, pageFromPath, unmarkedToday } from '@/lib/school';

// Phone bottom bar: the first four of these the role can open, then "More",
// which opens the sidebar drawer with every page.
const TABS = [['dashboard','Home'],['students','Students'],['attendance','Attendance'],['gradebook','Grades'],['reports','Reports'],['classes','Classes']];

function Modal(){
  const { modal, closeModal } = useSchool();
  const body = useRef(null), lastFocus = useRef(null);
  const open = !!modal;
  useEffect(() => {
    if (!open) return;
    lastFocus.current = document.activeElement;
    const onKey = e => { if (e.key==='Escape') closeModal(); };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      const f = lastFocus.current; if (f && document.contains(f)) f.focus();
    };
  }, [open, closeModal]);
  useEffect(() => { const f = body.current?.querySelector('input,select,textarea,button'); f && f.focus(); }, [modal]);
  if (!modal) return null;
  return <div className="modal" onClick={e => { if (e.target === e.currentTarget) closeModal(); }}>
    <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="mtitle">
      <div className="dhead"><h2 id="mtitle">{modal.title}</h2><button className="x" onClick={closeModal} aria-label="Close">×</button></div>
      <div className="mbody" ref={body}>{modal.content}</div>
    </div>
  </div>;
}

export default function Shell({ children }){
  const { S, ui, role, setRole, toast, toastMsg, openModal, closeModal, loadError } = useSchool();
  const path = usePathname(), router = useRouter();
  const [sideOpen, setSideOpen] = useState(false);
  const pwa = usePwa();
  // Light/dark: follows the device until the user picks one (kept in localStorage).
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const saved = localStorage.getItem('sala-sms-theme');
    if (saved) document.documentElement.dataset.theme = saved;
    setDark(saved ? saved==='dark' : matchMedia('(prefers-color-scheme: dark)').matches);
  }, []);
  const toggleTheme = () => {
    const next = dark ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    localStorage.setItem('sala-sms-theme', next);
    setDark(!dark);
  };
  const install = async () => {
    if (pwa.canPrompt){ if (await pwa.promptInstall()) toast('Sala SMS is installing on this device'); }
    else openModal('Install Sala SMS', <InstallHelp ios={pwa.ios}/>);
  };
  const cur = pageFromPath(path);
  const allowed = ROLES[role].includes(cur) && PAGES.some(p => p[0]===cur);
  const label = PAGES.find(x => x[0]===cur)?.[1] || 'Dashboard';

  useEffect(() => { setSideOpen(false); closeModal(); }, [path, closeModal]);
  useEffect(() => { if (S && !allowed) router.replace('/'); }, [S, allowed, router]);
  useEffect(() => { if (S) document.title = label + ' – ' + S.settings.school; }, [S, label]);

  if (loadError) return <div className="boot"><div className="card">
    <img src="/logo.png" alt="School logo" width="72" height="72" style={{display:'block',margin:'0 auto 14px'}}/>
    <h3>Cannot reach the school data</h3>
    <p className="small">{loadError}</p>
    <p className="small">{!navigator.onLine || /Failed to fetch|Load failed|NetworkError/.test(loadError)
      ? 'You are offline. Connect to the internet, then reload to see school data.'
      : 'Check that PostgreSQL is running and that DATABASE_URL in .env.local is correct, then reload.'}</p>
  </div></div>;
  if (!S || !ui) return <div className="boot" role="status"><img src="/logo-mark.png" alt="" width="72" height="72"/><div className="spinner"></div><span>Loading school data…</span></div>;

  const counts = {attendance: unmarkedToday(S).length};
  let grp = null;
  const nav = [];
  PAGES.filter(p => ROLES[role].includes(p[0])).forEach(([id,text,g]) => {
    if (g !== grp){ grp = g; if (g) nav.push(<div key={'g'+g} className="ngroup">{g}</div>); }
    nav.push(<Link key={id} href={href(id)} className={id===cur?'on':''} aria-current={id===cur?'page':undefined}>
      <Icon id={id}/>{text}{counts[id] ? <span className="count" title="Needs attention">{counts[id]}</span> : null}
    </Link>);
  });
  const tabs = TABS.filter(([id]) => ROLES[role].includes(id)).slice(0, 4);
  const inTabs = tabs.some(([id]) => id===cur);

  return <>
    <div className="app">
      <aside className={`side ${sideOpen?'open':''}`} aria-label="Main navigation">
        <div className="brand">
          <img className="mark" src="/logo-mark.png" alt="" width="42" height="42"/>
          <div><div className="bname">{S.settings.school}</div><div className="bsub">Academic year {S.settings.year}</div></div>
        </div>
        <nav>{nav}</nav>
        <div className="side-foot">
          <label>Signed in as
            <select aria-label="Role" value={role} onChange={e => { setRole(e.target.value); toast('Viewing as ' + e.target.value); }}>
              <option>Admin</option><option>Teacher</option><option>Accountant</option>
            </select>
          </label>
        </div>
      </aside>
      <div className="scrim" onClick={() => setSideOpen(false)}></div>
      <div className="main">
        <header className="top">
          <button className="burger" onClick={() => setSideOpen(true)} aria-label="Open menu">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18M3 12h18M3 18h18"/></svg>
          </button>
          <h1>{label}</h1>
          <span className="date">{new Date().toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</span>
          <button className="theme" onClick={toggleTheme} aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'} title={dark ? 'Light mode' : 'Dark mode'}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              {dark ? <path d="M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/> : <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>}
            </svg>
          </button>
          {!pwa.installed && <button className="btn sm install" onClick={install} title="Install Sala SMS on this device">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>
            Install app
          </button>}
        </header>
        <main className="view">{allowed ? children : null}</main>
      </div>
    </div>
    <nav className="tabbar" aria-label="Quick navigation">
      {tabs.map(([id,text]) => <Link key={id} href={href(id)} className={id===cur?'on':''} aria-current={id===cur?'page':undefined}>
        <Icon id={id}/>{text}{counts[id] ? <span className="count">{counts[id]}</span> : null}
      </Link>)}
      <button className={inTabs?'':'on'} onClick={() => setSideOpen(true)} aria-label="More pages">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>More
      </button>
    </nav>
    <Modal/>
    <div className={`toast ${toastMsg.show?'show':''}`} role="status" aria-live="polite">{toastMsg.text}</div>
  </>;
}
