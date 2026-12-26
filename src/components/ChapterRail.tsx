import React from 'react';
import { Check, Mic } from 'lucide-react';
import type { CustomAudioMap, LanguageCode, StoryChapter } from '../types/story';
import { cn } from '../utils/format';

interface ChapterRailProps {
  chapters: StoryChapter[];
  activeChapterIndex: number;
  language: LanguageCode;
  customAudioMap: CustomAudioMap;
  visitedIndices: Set<number>;
  onSelectChapter: (index: number) => void;
}

export const ChapterRail: React.FC<ChapterRailProps> = ({
  chapters,
  activeChapterIndex,
  language,
  customAudioMap,
  visitedIndices,
  onSelectChapter,
}) => {
  return (
    <nav
      aria-label="Story Chapters Navigation Rail"
      className="shrink-0 border-b border-canvas-border bg-white lg:w-52 lg:border-b-0 lg:border-r"
    >
      <div className="px-3.5 py-3 border-b border-canvas-border/70 hidden lg:flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-500">
          Evidence Chapters
        </span>
        <span className="font-mono text-[11px] text-ink-400">
          {String(activeChapterIndex + 1).padStart(2, '0')} / 07
        </span>
      </div>

      {/* Horizontal pill strip on <lg screens, vertical rail on lg+ desktop */}
      <div className="flex gap-1.5 overflow-x-auto px-3 py-2.5 lg:flex-col lg:gap-1 lg:p-2.5">
        {chapters.map((chapter) => {
          const isActive = chapter.index === activeChapterIndex;
          const isVisited = visitedIndices.has(chapter.index) && !isActive;
          const hasCustomVoice = Boolean(customAudioMap[chapter.id]?.[language]);

          return (
            <button
              key={chapter.id}
              type="button"
              onClick={() => onSelectChapter(chapter.index)}
              aria-current={isActive ? 'step' : undefined}
              className={cn(
                'group flex shrink-0 items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-all lg:w-full',
                isActive
                  ? 'bg-brand-50 text-brand-800 ring-1 ring-brand-200 shadow-sm'
                  : 'text-ink-700 hover:bg-canvas-subtle'
              )}
            >
              <span
                className={cn(
                  'inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-mono text-[11px] font-semibold transition-colors',
                  isActive
                    ? 'bg-brand-600 text-white'
                    : isVisited
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-canvas-subtle text-ink-500 border border-canvas-border group-hover:bg-white'
                )}
              >
                {chapter.number}
              </span>

              <div className="min-w-0 flex-1">
                <p
                  className={cn(
                    'truncate text-xs font-semibold',
                    isActive ? 'text-brand-900' : 'text-ink-800'
                  )}
                >
                  {chapter.shortTitle}
                </p>
                <p className="hidden truncate text-[10px] text-ink-400 lg:block">
                  {chapter.tag}
                </p>
              </div>

              {hasCustomVoice ? (
                <Mic
                  className="hidden h-3 w-3 shrink-0 text-brand-600 lg:block"
                  aria-label="Custom voice attached"
                />
              ) : isVisited ? (
                <Check
                  className="hidden h-3 w-3 shrink-0 text-emerald-600 lg:block"
                  aria-label="Reviewed"
                />
              ) : null}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
