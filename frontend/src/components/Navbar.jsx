import { useState, useEffect } from 'react';
import { Sun, Moon, Bell, LogOut, ChevronDown, Languages, Command } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useI18n } from '../context/LanguageContext';
import api from '../services/api';
import GlobalSearch from './GlobalSearch';

export default function Navbar({ title }) {
  const { user, logout } = useAuth();
  const { dark, toggle } = useTheme();
  const { lang, setLanguage } = useI18n();
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    api.get('/notifications').then(({ data }) => setNotifications(data.data)).catch(() => {});
  }, []);

  const unread = notifications.filter((n) => !n.is_read).length;

  const markAllRead = async () => {
    await api.patch('/notifications/read-all').catch(() => {});
    setNotifications((n) => n.map((x) => ({ ...x, is_read: 1 })));
  };

  return (
    <header className="h-16 sticky top-0 z-30 bg-white/80 dark:bg-slate-900/80 backdrop-blur border-b border-slate-100 dark:border-slate-800 flex items-center justify-between px-6 gap-4">
      <h1 className="text-lg font-semibold text-slate-800 dark:text-slate-100 shrink-0">{title}</h1>

      <GlobalSearch />

      <div className="flex items-center gap-2 ml-auto">
        <button
          title="Press Ctrl+K to open the command palette"
          className="hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-slate-400 border border-slate-200 dark:border-slate-700"
        >
          <Command size={12} /> K
        </button>

        <button
          onClick={() => setLanguage(lang === 'en' ? 'hi' : 'en')}
          title="Toggle Hindi / English"
          className="flex items-center gap-1 px-2.5 h-9 rounded-lg text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
        >
          <Languages size={16} /> {lang === 'en' ? 'हिं' : 'EN'}
        </button>

        <button onClick={toggle} className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500">
          {dark ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        <div className="relative">
          <button onClick={() => setNotifOpen((o) => !o)} className="relative w-9 h-9 rounded-lg flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500">
            <Bell size={18} />
            {unread > 0 && <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />}
          </button>
          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 card p-0 overflow-hidden shadow-xl">
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800">
                <span className="font-medium text-sm">Notifications</span>
                <button onClick={markAllRead} className="text-xs text-primary-600 hover:underline">Mark all as read</button>
              </div>
              <div className="max-h-80 overflow-y-auto">
                {notifications.length === 0 && <p className="text-sm text-slate-400 p-4">No notifications yet.</p>}
                {notifications.map((n) => (
                  <div key={n.id} className={`px-4 py-3 border-b border-slate-50 dark:border-slate-800 text-sm ${!n.is_read ? 'bg-primary-50/50 dark:bg-primary-900/10' : ''}`}>
                    <p className="font-medium text-slate-700 dark:text-slate-200">{n.title}</p>
                    <p className="text-slate-500 dark:text-slate-400 text-xs mt-0.5">{n.message}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="relative">
          <button onClick={() => setProfileOpen((o) => !o)} className="flex items-center gap-2 pl-2 pr-1 py-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center text-white text-sm font-semibold">
              {user?.name?.charAt(0) || 'U'}
            </div>
            <div className="text-left hidden sm:block">
              <p className="text-sm font-medium leading-tight">{user?.name}</p>
              <p className="text-xs text-slate-400 leading-tight">{user?.role_name}</p>
            </div>
            <ChevronDown size={16} className="text-slate-400" />
          </button>
          {profileOpen && (
            <div className="absolute right-0 mt-2 w-48 card p-1 shadow-xl">
              <button onClick={logout} className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-950">
                <LogOut size={16} /> Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
