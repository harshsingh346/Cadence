import { useEffect, useRef } from 'react';
import {
  Disc3,
  FolderPlus,
  Home,
  Library,
  ListMusic,
  Mic2,
  Moon,
  Plus,
  Search,
  SlidersHorizontal,
  Upload,
  Users,
  X,
} from 'lucide-react';
import type { Playlist, ViewMode } from '../types/music';
import { attachSmoothWheelScroll } from '../utils/smoothScroll';
import { CadenceLogo } from './CadenceLogo';

interface SidebarProps {
  activeView: ViewMode;
  onSelectView: (view: ViewMode) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  playlists: Playlist[];
  activePlaylistId: string | null;
  onSelectPlaylist: (id: string) => void;
  onOpenCreatePlaylist: () => void;
  onTriggerFileImport: () => void;
  onTriggerFolderImport: () => void;
  localTrackCount: number;
  sleepTimerActive: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const MENU_ITEMS: Array<{ id: ViewMode; label: string; icon: typeof Home }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'library', label: 'Library', icon: Library },
  { id: 'albums', label: 'Albums', icon: Disc3 },
  { id: 'artists', label: 'Artists', icon: Users },
];

const STUDIO_ITEMS: Array<{ id: ViewMode; label: string; icon: typeof Home }> = [
  { id: 'equalizer', label: 'Equalizer', icon: SlidersHorizontal },
  { id: 'lyrics', label: 'Lyrics', icon: Mic2 },
  { id: 'sleep-timer', label: 'Sleep Timer', icon: Moon },
];

export function Sidebar({
  activeView,
  onSelectView,
  searchQuery,
  onSearchChange,
  playlists,
  activePlaylistId,
  onSelectPlaylist,
  onOpenCreatePlaylist,
  onTriggerFileImport,
  onTriggerFolderImport,
  localTrackCount,
  sleepTimerActive,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const navRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const el = navRef.current;
    if (!el) return;
    return attachSmoothWheelScroll(el);
  }, [mobileOpen]);

  const handleNav = (view: ViewMode) => {
    onSelectView(view);
    onCloseMobile();
  };

  const navContent = (
    <div className="flex flex-col h-full glass-panel border-r border-white/[0.1] px-4 py-5 select-none">
      {/* Brand Wordmark */}
      <div className="flex items-center justify-between px-2 mb-6">
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="flex items-center gap-2.5 text-left focus-visible:outline-2 focus-visible:outline-[#FF455E] rounded-lg"
        >
          <CadenceLogo className="cadence-logo-shadow w-9 h-9 shrink-0 shadow-[0_6px_18px_rgba(255,69,94,0.22)] rounded-[10px]" />
          <span className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0">
            Cadence
          </span>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-lg text-[#B4B0D0] hover:text-white hover:bg-white/[0.06]"
          aria-label="Close navigation menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <label htmlFor="sidebar-search" className="sr-only">
          Search songs, artists, or albums
        </label>
        <Search className="w-4 h-4 text-[#8E89AD] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          id="sidebar-search"
          type="search"
          value={searchQuery}
          onChange={(e) => {
            onSearchChange(e.target.value);
            if (activeView !== 'home' && activeView !== 'library' && e.target.value.trim()) {
              onSelectView('library');
            }
          }}
          placeholder="Search library..."
          className="w-full glass-chip text-sm text-white placeholder-[#9D98BC] rounded-xl pl-9 pr-3 py-2.5 focus:outline-none focus:border-[#FF455E]/70 transition-colors"
        />
      </div>

      {/* Scrollable Navigation */}
      <nav ref={navRef} aria-label="Main navigation" className="flex-1 overflow-y-auto space-y-6 pr-0.5">
        <div>
          <div className="flex items-center justify-between px-2 mb-2 text-xs font-medium text-[#8E89AD]">
            <span>Menu</span>
            <span className="tabular-nums">{MENU_ITEMS.length}</span>
          </div>
          <ul className="space-y-1">
            {MENU_ITEMS.map(({ id, label, icon: Icon }) => {
              const isActive = activeView === id;
              return (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => handleNav(id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#FF455E] ${
                      isActive
                        ? 'bg-white/[0.1] text-white'
                        : 'text-[#B4B0D0] hover:text-white hover:bg-white/[0.05]'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#FF455E]' : 'text-[#8E89AD]'}`}
                    />
                    <span>{label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <div>
          <div className="flex items-center justify-between px-2 mb-2 text-xs font-medium text-[#8E89AD]">
            <span>Controls</span>
            <span className="tabular-nums">{STUDIO_ITEMS.length}</span>
          </div>
          <ul className="space-y-1">
            {STUDIO_ITEMS.map(({ id, label, icon: Icon }) => {
              const isActive = activeView === id;
              return (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => handleNav(id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#FF455E] ${
                      isActive
                        ? 'bg-white/[0.1] text-white'
                        : 'text-[#B4B0D0] hover:text-white hover:bg-white/[0.05]'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#FF455E]' : 'text-[#8E89AD]'}`}
                      />
                      <span>{label}</span>
                    </span>
                    {id === 'sleep-timer' && sleepTimerActive && (
                      <span className="text-[11px] font-medium text-[#FF6B81]">On</span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <div>
          <div className="flex items-center justify-between px-2 mb-2">
            <button
              type="button"
              onClick={() => handleNav('playlists')}
              className="text-xs font-medium text-[#8E89AD] hover:text-white transition-colors"
            >
              Playlists · <span className="tabular-nums">{playlists.length}</span>
            </button>
            <button
              type="button"
              onClick={onOpenCreatePlaylist}
              aria-label="Create new playlist"
              className="p-1 rounded-lg text-[#B4B0D0] hover:text-white hover:bg-white/[0.08] transition-colors focus-visible:outline-2 focus-visible:outline-[#FF455E]"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
          <ul className="space-y-1">
            {playlists.map((pl) => {
              const isSelected = activeView === 'playlists' && activePlaylistId === pl.id;
              return (
                <li key={pl.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectPlaylist(pl.id);
                      onCloseMobile();
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-sm transition-colors focus-visible:outline-2 focus-visible:outline-[#FF455E] ${
                      isSelected
                        ? 'bg-white/[0.1] text-white font-medium'
                        : 'text-[#B4B0D0] hover:text-white hover:bg-white/[0.05]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <ListMusic className="w-4 h-4 shrink-0 text-[#8E89AD]" />
                      <span className="truncate">{pl.name}</span>
                    </span>
                    <span className="text-xs text-[#8E89AD] tabular-nums shrink-0">
                      {pl.trackIds.length}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </nav>

      {/* Local / Internal Music Import */}
      <div className="pt-4 mt-4 border-t border-white/[0.07] space-y-2">
        <button
          type="button"
          onClick={() => {
            onTriggerFileImport();
            onCloseMobile();
          }}
          className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#FF455E] hover:bg-[#FF5B71] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF455E]"
        >
          <Upload className="w-4 h-4 shrink-0" />
          <span>Import Music</span>
        </button>
        <button
          type="button"
          onClick={() => {
            onTriggerFolderImport();
            onCloseMobile();
          }}
          className="w-full flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl glass-chip glass-shine text-[#E6E4F2] text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#FF455E]"
        >
          <FolderPlus className="w-3.5 h-3.5 shrink-0" />
          <span>Scan Folder</span>
        </button>
        {localTrackCount > 0 && (
          <p className="text-[11px] text-[#8E89AD] text-center tabular-nums">
            {localTrackCount} local {localTrackCount === 1 ? 'file' : 'files'} saved
          </p>
        )}
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block relative z-10 w-[240px] shrink-0 h-full">{navContent}</aside>

      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <button
            type="button"
            className="fixed inset-0 bg-black/65 backdrop-blur-[2px]"
            aria-label="Dismiss navigation"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 w-[268px] max-w-[82vw] h-full shadow-2xl">{navContent}</div>
        </div>
      )}
    </>
  );
}
