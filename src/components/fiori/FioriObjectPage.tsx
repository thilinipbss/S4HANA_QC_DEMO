import React, { useCallback, useEffect, useRef, useState } from 'react';

export interface AnchorSectionDef {
  id: string;
  label: string;
}

interface UseObjectPageScrollSpyOptions {
  sections: AnchorSectionDef[];
  initialSectionId?: string;
  scrollContainerId?: string;
  resetKey?: string | number | null;
}

/**
 * SAP S/4HANA Fiori Object Page Anchor-Tab scroll controller.
 * - Keeps all sections stacked vertically in a single scrollable container.
 * - Smooth-scrolls to a section when its anchor tab is clicked.
 * - Automatically updates active tab highlight as the user scrolls.
 */
export function useObjectPageScrollSpy({
  sections,
  initialSectionId,
  scrollContainerId = 'fiori-main-scroll',
  resetKey,
}: UseObjectPageScrollSpyOptions) {
  const [activeSectionId, setActiveSectionId] = useState<string>(
    initialSectionId || sections[0]?.id || ''
  );
  const stickyHeaderRef = useRef<HTMLDivElement>(null);
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});
  const isProgrammaticScrollRef = useRef<boolean>(false);
  const programmaticTimeoutRef = useRef<number | null>(null);

  const registerSection = useCallback(
    (id: string) => (el: HTMLElement | null) => {
      sectionRefs.current[id] = el;
    },
    []
  );

  // Reset scroll to top & active tab when switching object identity
  useEffect(() => {
    const targetInitial = initialSectionId || sections[0]?.id || '';
    setActiveSectionId(targetInitial);
    const container = document.getElementById(scrollContainerId);
    if (container) {
      container.scrollTo({ top: 0, behavior: 'auto' });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetKey]);

  // Scroll spy listener
  useEffect(() => {
    const container = document.getElementById(scrollContainerId);
    if (!container) return;

    let rafId: number | null = null;

    const handleScroll = () => {
      if (isProgrammaticScrollRef.current) return;
      if (rafId !== null) return;

      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        const containerRect = container.getBoundingClientRect();
        const headerHeight = stickyHeaderRef.current?.offsetHeight ?? 140;
        const thresholdY = containerRect.top + headerHeight + 36;

        // If scrolled all the way to bottom, activate last section
        const nearBottom =
          container.scrollHeight - container.scrollTop - container.clientHeight < 24;
        if (nearBottom && sections.length > 0) {
          setActiveSectionId(sections[sections.length - 1].id);
          return;
        }

        let currentId = sections[0]?.id || '';
        for (const sec of sections) {
          const el = sectionRefs.current[sec.id];
          if (!el) continue;
          const rect = el.getBoundingClientRect();
          if (rect.top <= thresholdY) {
            currentId = sec.id;
          }
        }
        if (currentId) {
          setActiveSectionId(currentId);
        }
      });
    };

    container.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      container.removeEventListener('scroll', handleScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [sections, scrollContainerId]);

  const scrollToSection = useCallback(
    (id: string) => {
      setActiveSectionId(id);
      const container = document.getElementById(scrollContainerId);
      const el = sectionRefs.current[id];
      if (!container || !el) return;

      const headerHeight = stickyHeaderRef.current?.offsetHeight ?? 140;
      const containerRect = container.getBoundingClientRect();
      const elRect = el.getBoundingClientRect();
      const targetTop = container.scrollTop + (elRect.top - containerRect.top) - headerHeight - 16;

      isProgrammaticScrollRef.current = true;
      if (programmaticTimeoutRef.current !== null) {
        window.clearTimeout(programmaticTimeoutRef.current);
      }

      container.scrollTo({
        top: Math.max(0, targetTop),
        behavior: 'smooth',
      });

      programmaticTimeoutRef.current = window.setTimeout(() => {
        isProgrammaticScrollRef.current = false;
      }, 650);
    },
    [scrollContainerId]
  );

  return {
    activeSectionId,
    stickyHeaderRef,
    registerSection,
    scrollToSection,
  };
}

interface AnchorTabBarProps {
  sections: AnchorSectionDef[];
  activeSectionId: string;
  onSelectSection: (id: string) => void;
  hideTopBorder?: boolean;
}

export const FioriAnchorTabBar: React.FC<AnchorTabBarProps> = ({
  sections,
  activeSectionId,
  onSelectSection,
  hideTopBorder = false,
}) => {
  return (
    <div
      role="tablist"
      aria-label="Object Page Sections"
      className={`flex items-center gap-5 overflow-x-auto no-scrollbar ${
        hideTopBorder ? 'pt-3' : 'border-t border-[#2e3742] mt-4 pt-2.5'
      }`}
    >
      {sections.map((sec) => {
        const isActive = activeSectionId === sec.id;
        return (
          <button
            key={sec.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onSelectSection(sec.id)}
            className={`pb-2.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
              isActive
                ? 'border-[#4DB1FF] text-[#4DB1FF]'
                : 'border-transparent text-[#98A6B5] hover:text-white'
            }`}
          >
            {sec.label}
          </button>
        );
      })}
    </div>
  );
};
