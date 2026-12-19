import { NavLink, Route, Routes, Link } from 'react-router-dom';
import Home from './pages/Home';
import Report from './pages/Report';
import Result from './pages/Result';
import Track from './pages/Track';
import Alerts from './pages/Alerts';
import Stats from './pages/Stats';
import Quiz from './pages/Quiz';
import ReviewLogin from './pages/ReviewLogin';
import ReviewQueue from './pages/ReviewQueue';
import ReviewGroup from './pages/ReviewGroup';
import ThemeToggle from './components/ThemeToggle';
import { BrandMark } from './components/Brand';

const nav = [
  { to: '/report', label: 'Report' },
  { to: '/track', label: 'Track' },
  { to: '/alerts', label: 'Alerts' },
  { to: '/stats', label: 'Trends' },
  { to: '/quiz', label: 'Quiz' },
  { to: '/review', label: 'Reviewer' },
];

function NotFound() {
  return (
    <div className="flex flex-col items-center py-24 text-center">
      <span className="font-mono text-[11px] text-muted">404</span>
      <h1 className="mt-4 mb-3 max-w-xl text-[clamp(40px,6vw,64px)] font-bold leading-none tracking-[-0.05em]">This page <em className="serif">doesn't exist.</em></h1>
      <p className="mb-7 text-muted">The link may be wrong, or the page was moved.</p>
      <Link to="/" className="btn-primary">Back to home</Link>
    </div>
  );
}

export default function App() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-20 bg-page/85 backdrop-blur-md">
        <div className="mx-auto flex h-[76px] w-[min(1180px,calc(100%-40px))] items-center justify-between gap-4 border-b border-slate-200">
          <Link to="/" className="flex items-center gap-2.5 text-[15px] font-bold tracking-[-0.02em]" aria-label="PhishDesk home">
            <BrandMark /> PhishDesk
          </Link>
          <nav className="flex items-center gap-1 sm:gap-2" aria-label="Main navigation">
            <div className="hidden items-center gap-1 md:flex">
              {nav.map((n) => (
                <NavLink key={n.to} to={n.to} className={({ isActive }) => `rounded-lg px-2.5 py-1.5 text-[13px] font-medium transition ${isActive ? 'text-ink' : 'text-muted hover:text-ink'}`}>
                  {n.label}
                </NavLink>
              ))}
            </div>
            <ThemeToggle />
          </nav>
        </div>
        <div className="mx-auto grid w-[min(1180px,calc(100%-40px))] grid-cols-6 border-b border-slate-200 py-2 md:hidden">
          {nav.map((n) => (
            <NavLink key={n.to} to={n.to} className={({ isActive }) => `rounded-lg py-1 text-center text-[12px] font-medium ${isActive ? 'bg-slate-100 text-ink' : 'text-muted'}`}>
              {n.label}
            </NavLink>
          ))}
        </div>
      </header>
      <main className="mx-auto w-[min(1180px,calc(100%-40px))] flex-1 py-10">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/report" element={<Report />} />
          <Route path="/result/:code" element={<Result />} />
          <Route path="/track" element={<Track />} />
          <Route path="/track/:code" element={<Track />} />
          <Route path="/alerts" element={<Alerts />} />
          <Route path="/stats" element={<Stats />} />
          <Route path="/quiz" element={<Quiz />} />
          <Route path="/review/login" element={<ReviewLogin />} />
          <Route path="/review" element={<ReviewQueue />} />
          <Route path="/review/:id" element={<ReviewGroup />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <footer className="mx-auto grid w-[min(1180px,calc(100%-40px))] gap-4 border-t border-slate-200 py-7 text-[11px] text-muted sm:grid-cols-[1fr_auto_1fr] sm:items-center">
        <div className="flex items-center gap-2 font-bold text-ink"><BrandMark size={20} /> PhishDesk</div>
        <p className="sm:text-center">Report it, don't forward it. Never share OTPs or pay "registration fees".</p>
        <div className="flex gap-5 sm:justify-end">
          <Link to="/alerts" className="hover:text-ink">Alerts</Link>
          <Link to="/quiz" className="hover:text-ink">Quiz</Link>
          <Link to="/review" className="hover:text-ink">Reviewers</Link>
        </div>
      </footer>
    </div>
  );
}
