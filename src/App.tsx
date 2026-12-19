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

const nav = [
  { to: '/report', label: 'Report' },
  { to: '/track', label: 'Track' },
  { to: '/alerts', label: 'Alerts' },
  { to: '/stats', label: 'Trends' },
  { to: '/quiz', label: 'Quiz' },
  { to: '/review', label: 'Reviewer' },
];

export default function App() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Link to="/" className="flex items-center gap-2 text-lg font-extrabold tracking-tight">
            <img src="/favicon.svg" className="h-7 w-7" alt="" /> Phish<span className="text-indigo-600">Desk</span>
          </Link>
          <nav className="flex flex-wrap gap-1 text-sm">
            {nav.map((n) => (
              <NavLink key={n.to} to={n.to} className={({ isActive }) => `rounded-lg px-3 py-1.5 font-medium ${isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-100'}`}>
                {n.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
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
          <Route path="*" element={<p className="text-center text-slate-500">Page not found. <Link className="text-indigo-600" to="/">Go home</Link></p>} />
        </Routes>
      </main>
      <footer className="border-t border-slate-200 py-5 text-center text-xs text-slate-500">
        PhishDesk · Report it, don't forward it. Never share OTPs, passwords or pay "registration fees".
      </footer>
    </div>
  );
}
