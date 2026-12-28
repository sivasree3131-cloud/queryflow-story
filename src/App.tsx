import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart2,
  BookOpen,
  Download,
  Home,
  LayoutDashboard,
  LogOut,
  Upload,
} from 'lucide-react';
import { STORY_CHAPTERS } from './data/storyChapters';
import { BI_SUMMARY } from './data/biDataset';
import { useNarrationEngine } from './hooks/useNarrationEngine';
import { ChapterRail } from './components/ChapterRail';
import { EvidenceDeck } from './components/EvidenceDeck';
import { TellStoryPanel } from './components/TellStoryPanel';
import { LoginGate } from './components/LoginGate';
import { WorkspaceHub } from './components/WorkspaceHub';
import { DatasetUploadView } from './components/DatasetUploadView';
import { DashboardBuilderView } from './components/DashboardBuilderView';
import {
  buildDefaultSampleDataset,
  buildSaasSampleDataset,
  generateChaptersFromDashboard,
  generateChaptersFromDataset,
} from './services/datasetStoryGenerator';
import type { AuthUser, DashboardState, UploadedDataset, WorkspaceView } from './types/auth';
import type { StoryChapter, WorkspaceSessionResponse } from './types/story';
import { cn } from './utils/format';

const AUTH_STORAGE_KEY = 'queryflow_story_auth_v1';

const DEFAULT_SESSION: WorkspaceSessionResponse = {
  mode: 'local-demo',
  authenticated: true,
  geminiConfigured: false,
  workspace: {
    name: 'Local Demo Workspace',
    user: 'Lead Analyst',
    role: 'BI Storyteller',
    datasetName: 'warehouse.orders_fy25 (1,200 rows)',
  },
};

function loadStoredUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthUser;
    return parsed && parsed.email && parsed.name ? parsed : null;
  } catch {
    return null;
  }
}

export const App: React.FC = () => {
  const [authUser, setAuthUser] = useState<AuthUser | null>(() => loadStoredUser());
  const [workspaceView, setWorkspaceView] = useState<WorkspaceView>('hub');

  // Datasets & dynamic 7-chapter story deck state
  const initialDatasets = useMemo<UploadedDataset[]>(
    () => [buildDefaultSampleDataset(), buildSaasSampleDataset()],
    []
  );
  const [datasets, setDatasets] = useState<UploadedDataset[]>(initialDatasets);
  const [activeDatasetId, setActiveDatasetId] = useState<string>(initialDatasets[0].id);
  const [activeChapters, setActiveChapters] = useState<StoryChapter[]>(STORY_CHAPTERS);
  const [activeDeckTitle, setActiveDeckTitle] = useState<string>(
    'FY 2025 Revenue & Margin Inflection Audit'
  );

  const [activeChapterIndex, setActiveChapterIndex] = useState<number>(0);
  const [visitedIndices, setVisitedIndices] = useState<Set<number>>(() => new Set([0]));
  const [session, setSession] = useState<WorkspaceSessionResponse>(DEFAULT_SESSION);
  const evidenceScrollRef = useRef<HTMLDivElement | null>(null);

  const activeDataset = useMemo(
    () => datasets.find((d) => d.id === activeDatasetId) ?? datasets[0],
    [datasets, activeDatasetId]
  );

  const narration = useNarrationEngine({
    chapters: activeChapters,
    activeChapterIndex,
    onChapterChange: setActiveChapterIndex,
  });

  // Check backend status once (Gemini availability, etc.)
  useEffect(() => {
    let active = true;
    fetch('/api/workspace/session')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: WorkspaceSessionResponse | null) => {
        if (active && data) {
          setSession(data);
        }
      })
      .catch(() => {
        // Offline / local fallback keeps workspace active
      });
    return () => {
      active = false;
    };
  }, []);

  // Track visited chapters and gently scroll evidence stage to top when chapter changes.
  // Never cancels narration playback so Play Full Deck auto-advance runs smoothly.
  useEffect(() => {
    setVisitedIndices((prev) => {
      if (prev.has(activeChapterIndex)) return prev;
      const next = new Set(prev);
      next.add(activeChapterIndex);
      return next;
    });
    if (evidenceScrollRef.current) {
      evidenceScrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [activeChapterIndex]);

  const resetDeckAndAudio = (nextChapters: StoryChapter[], nextDeckTitle: string) => {
    narration.stopPlayback();
    narration.clearAllCustomAudio();
    setActiveChapters(nextChapters);
    setActiveDeckTitle(nextDeckTitle);
    setActiveChapterIndex(0);
    setVisitedIndices(new Set([0]));
  };

  const handleAuthenticated = (user: AuthUser) => {
    try {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
    } catch {
      // Storage quota safe ignore
    }
    setAuthUser(user);
    setWorkspaceView('hub');
  };

  const handleSignOut = () => {
    narration.stopPlayback();
    narration.clearAllCustomAudio();
    try {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {
      // Safe ignore
    }
    setAuthUser(null);
    setActiveChapterIndex(0);
    setWorkspaceView('hub');
  };

  const handleDatasetSelected = (dataset: UploadedDataset) => {
    narration.stopPlayback();
    narration.clearAllCustomAudio();
    setDatasets((prev) => {
      const exists = prev.some((d) => d.id === dataset.id);
      return exists ? prev.map((d) => (d.id === dataset.id ? dataset : d)) : [dataset, ...prev];
    });
    setActiveDatasetId(dataset.id);
  };

  const handleGenerateStoryFromDataset = (dataset: UploadedDataset) => {
    const generated =
      dataset.id === 'sample-orders-fy25'
        ? STORY_CHAPTERS
        : generateChaptersFromDataset(dataset);
    const title =
      dataset.id === 'sample-orders-fy25'
        ? 'FY 2025 Revenue & Margin Inflection Audit'
        : `${dataset.name} — 7-Chapter Story`;
    resetDeckAndAudio(generated, title);
    setWorkspaceView('story');
  };

  const handleGenerateStoryFromDashboard = (dashboard: DashboardState, dataset: UploadedDataset) => {
    const generated = generateChaptersFromDashboard(dashboard, dataset);
    resetDeckAndAudio(generated, dashboard.name);
    setWorkspaceView('story');
  };

  const handleOpenDefaultAuditDeck = () => {
    setWorkspaceView('story');
  };

  const handleExportDeckJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      deckTitle: activeDeckTitle,
      datasetSummary: {
        datasetName: activeDataset.name,
        totalRows: activeDataset.rowCount,
        referenceBaselineOrders: BI_SUMMARY.totalOrders,
      },
      chapters: activeChapters.map((ch) => ({
        number: ch.number,
        title: ch.title,
        headlineTakeaway: ch.headlineTakeaway,
        kpis: ch.kpis,
        sqlChecksum: ch.sqlAudit.checksum,
        sqlQuery: ch.sqlAudit.query,
        slideNotes: ch.slideNotes,
      })),
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'queryflow-story-audit-deck.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  // Render clean professional Login Gate FIRST when unauthenticated
  if (!authUser) {
    return <LoginGate onAuthenticated={handleAuthenticated} />;
  }

  const activeChapter = activeChapters[activeChapterIndex] ?? activeChapters[0];

  const navItems: Array<{ id: WorkspaceView; label: string; icon: React.ReactNode }> = [
    { id: 'hub', label: 'Hub', icon: <Home className="h-3.5 w-3.5" /> },
    { id: 'upload', label: 'Upload Dataset', icon: <Upload className="h-3.5 w-3.5" /> },
    { id: 'dashboard', label: 'Create Dashboard', icon: <LayoutDashboard className="h-3.5 w-3.5" /> },
    { id: 'story', label: 'Story Deck', icon: <BookOpen className="h-3.5 w-3.5" /> },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-canvas-app text-ink-900">
      {/* Global English Chrome Header */}
      <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-canvas-border bg-white px-4 lg:px-5">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => {
              if (workspaceView === 'story') {
                narration.stopPlayback();
              }
              setWorkspaceView('hub');
            }}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg btn-primary-brand text-white">
              <BarChart2 className="h-4 w-4" />
            </div>
            <span className="hidden text-sm font-bold tracking-tight text-ink-950 sm:inline">
              QueryFlow Story
            </span>
          </button>

          {/* Post-login Dual Flow Top Switcher */}
          <nav
            aria-label="Workspace View Switcher"
            className="inline-flex items-center gap-0.5 rounded-lg border border-canvas-border bg-canvas-subtle p-0.5"
          >
            {navItems.map((item) => {
              const active = workspaceView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (workspaceView === 'story' && item.id !== 'story') {
                      narration.stopPlayback();
                    }
                    setWorkspaceView(item.id);
                  }}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                    active
                      ? 'bg-white text-brand-700 shadow-sm'
                      : 'text-ink-600 hover:text-ink-950'
                  )}
                >
                  {item.icon}
                  <span className="hidden md:inline">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          {workspaceView === 'story' && (
            <button
              type="button"
              onClick={handleExportDeckJson}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-canvas-border bg-white px-2.5 py-1.5 text-xs font-semibold text-ink-700 hover:bg-canvas-subtle transition-colors"
            >
              <Download className="h-3.5 w-3.5 text-ink-500" />
              <span>Export Audit JSON</span>
            </button>
          )}

          <div className="hidden lg:flex items-center gap-2 rounded-lg border border-canvas-border bg-canvas-subtle/60 px-2.5 py-1">
            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-brand-600 text-[10px] font-bold text-white">
              {authUser.name.slice(0, 1).toUpperCase()}
            </span>
            <span className="max-w-[120px] truncate text-xs font-medium text-ink-800">
              {authUser.name}
            </span>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 rounded-lg border border-canvas-border bg-white px-2.5 py-1.5 text-xs font-semibold text-ink-700 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 transition-colors"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </header>

      {/* Main Content Area by Active View */}
      {workspaceView === 'hub' && (
        <WorkspaceHub
          user={authUser}
          activeDataset={activeDataset}
          activeDeckTitle={activeDeckTitle}
          onNavigate={setWorkspaceView}
          onOpenDefaultAuditDeck={handleOpenDefaultAuditDeck}
        />
      )}

      {workspaceView === 'upload' && (
        <DatasetUploadView
          activeDataset={activeDataset}
          onDatasetSelected={handleDatasetSelected}
          onGenerateStory={handleGenerateStoryFromDataset}
        />
      )}

      {workspaceView === 'dashboard' && (
        <DashboardBuilderView
          availableDatasets={datasets}
          activeDataset={activeDataset}
          onSelectDataset={(datasetId) => {
            narration.stopPlayback();
            narration.clearAllCustomAudio();
            setActiveDatasetId(datasetId);
          }}
          onGenerateStoryFromDashboard={handleGenerateStoryFromDashboard}
        />
      )}

      {workspaceView === 'story' && (
        /* 60 / 40 Evidence Scrollytelling Desktop Layout (unchanged working core) */
        <main className="flex flex-1 flex-col lg:h-[calc(100vh-56px)] lg:flex-row lg:overflow-hidden">
          <section
            aria-label="BI Evidence Deck"
            className="flex w-full min-w-0 flex-col bg-canvas-app lg:w-[60%] lg:flex-row lg:overflow-hidden"
          >
            <ChapterRail
              chapters={activeChapters}
              activeChapterIndex={activeChapterIndex}
              language={narration.language}
              customAudioMap={narration.customAudioMap}
              visitedIndices={visitedIndices}
              onSelectChapter={(idx) => narration.selectChapterByUser(idx)}
            />

            <div ref={evidenceScrollRef} className="flex flex-1 flex-col min-w-0 overflow-y-auto">
              <EvidenceDeck chapter={activeChapter} />
            </div>
          </section>

          <section
            aria-label="Story Narration Panel"
            className="w-full min-w-0 lg:w-[40%] lg:h-full lg:overflow-hidden"
          >
            <TellStoryPanel
              chapters={activeChapters}
              activeChapterIndex={activeChapterIndex}
              language={narration.language}
              playbackRate={narration.playbackRate}
              status={narration.status}
              isFullDeckPlaying={narration.isFullDeckPlaying}
              isEnded={narration.isEnded}
              activeCueId={narration.activeCueId}
              scriptOnlyNotice={narration.scriptOnlyNotice}
              customAudioMap={narration.customAudioMap}
              geminiConfigured={session.geminiConfigured}
              onLanguageChange={narration.setLanguage}
              onPlaybackRateChange={narration.setPlaybackRate}
              onPlayChapter={narration.playChapter}
              onPlayFullDeck={narration.playFullDeck}
              onStopPlayback={narration.stopPlayback}
              onEndStory={narration.endStory}
              onSelectTranscriptChapter={(idx) => narration.selectChapterByUser(idx)}
              onAttachCustomAudio={narration.attachCustomAudio}
              onRemoveCustomAudio={narration.removeCustomAudio}
            />
          </section>
        </main>
      )}
    </div>
  );
};

export default App;
