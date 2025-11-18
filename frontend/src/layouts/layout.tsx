import { Outlet, NavLink } from 'react-router-dom';

export const MainLayout = () => {
  return (
    <div className="min-h-screen flex flex-col bg-abyssal">
      <header className="bg-black/40 border-b border-white/5 text-primary-foreground backdrop-blur">
        <nav className="container mx-auto flex flex-wrap gap-4 p-4 text-sm font-semibold">
          <NavLink
            to="/"
            className={({ isActive }) =>
              `transition hover:opacity-80 ${isActive ? 'text-[#00E5FF]' : 'text-slate-200'}`
            }
            end
          >
            Home
          </NavLink>
          <NavLink
            to="/wallet-ui"
            className={({ isActive }) =>
              `transition hover:opacity-80 ${isActive ? 'text-[#00E5FF]' : 'text-slate-200'}`
            }
          >
            Wallet UI
          </NavLink>
          <NavLink
            to="/market/1"
            className={({ isActive }) =>
              `transition hover:opacity-80 ${isActive ? 'text-[#00E5FF]' : 'text-slate-200'}`
            }
          >
            Market Terminal
          </NavLink>
          <NavLink
            to="/portfolio"
            className={({ isActive }) =>
              `transition hover:opacity-80 ${isActive ? 'text-[#00E5FF]' : 'text-slate-200'}`
            }
          >
            Shadow Book
          </NavLink>
          <NavLink
            to="/tape"
            className={({ isActive }) =>
              `transition hover:opacity-80 ${isActive ? 'text-[#00E5FF]' : 'text-slate-200'}`
            }
          >
            The Tape
          </NavLink>
        </nav>
      </header>
      <main className="container mx-auto flex-1 py-8">
        <Outlet />
      </main>
    </div>
  );
};
