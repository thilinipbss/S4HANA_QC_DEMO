import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  BookOpen,
  ClipboardCheck,
  ClipboardList,
  Database,
  FileCheck2,
  FileSpreadsheet,
  GitBranch,
  PackagePlus,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useQM } from '../context/QMContext';
import { INITIAL_INSPECTION_LOTS } from '../data/initialData';
import { AppRouteId } from '../types/qm';

type LaunchpadTab =
  | 'All'
  | 'Apps'
  | 'QC Execution & Approval'
  | 'Master Data'
  | 'Logistics & COA';

interface FioriTileDef {
  id: string;
  route: AppRouteId;
  title: string;
  subtitle: string;
  category: 'QC Execution & Approval' | 'Master Data' | 'Logistics & COA';
  featured: boolean;
  tcode: string;
  tooltip: string;
  keywords: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  kpiValue?: number;
  kpiUnit?: string;
}

const FILTER_TABS: LaunchpadTab[] = [
  'All',
  'Apps',
  'QC Execution & Approval',
  'Master Data',
  'Logistics & COA',
];

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const HighlightedText: React.FC<{ text: string; query: string }> = ({ text, query }) => {
  const trimmed = query.trim();
  if (!trimmed) return <>{text}</>;

  const tokens = trimmed
    .split(/\s+/)
    .filter(Boolean)
    .map(escapeRegex);

  if (tokens.length === 0) return <>{text}</>;

  const regex = new RegExp(`(${tokens.join('|')})`, 'gi');
  const parts = text.split(regex);

  return (
    <>
      {parts.map((part, idx) => {
        const isMatch = tokens.some((tok) => new RegExp(`^${tok}$`, 'i').test(part));
        if (!isMatch) return <React.Fragment key={idx}>{part}</React.Fragment>;
        return (
          <mark
            key={idx}
            className="bg-[#0e4f5c] text-[#6ce5f0] border border-[#1d8fa3]/60 rounded px-1 py-0.5 font-semibold not-italic"
          >
            {part}
          </mark>
        );
      })}
    </>
  );
};

const FioriSquareTile: React.FC<{
  tile: FioriTileDef;
  searchQuery: string;
  onOpen: (route: AppRouteId) => void;
}> = ({ tile, searchQuery, onOpen }) => {
  const Icon = tile.icon;

  return (
    <div className="relative group">
      <button
        type="button"
        onClick={() => onOpen(tile.route)}
        className="w-full aspect-square rounded-xl bg-[#1c2228] border border-[#2e3742] hover:border-[#4db1ff] focus-visible:outline-none focus-visible:border-[#4db1ff] hover:bg-[#222a32] hover:shadow-[0_0_0_1px_rgba(77,177,255,0.45),0_10px_24px_rgba(0,112,242,0.18)] focus-visible:shadow-[0_0_0_2px_rgba(77,177,255,0.55)] p-4 flex flex-col justify-between text-left transition-all duration-150 hover:-translate-y-0.5 cursor-pointer"
      >
        {/* Top-left: Bold White App Title + Muted Subtitle */}
        <div className="min-w-0">
          <div className="text-[14px] font-semibold text-white leading-snug line-clamp-2 group-hover:text-[#F4F8FC]">
            <HighlightedText text={tile.title} query={searchQuery} />
          </div>
          <div className="text-[11.5px] text-[#94A7BA] leading-snug mt-1 line-clamp-2">
            <HighlightedText text={tile.subtitle} query={searchQuery} />
          </div>
        </div>

        {/* Bottom: Clean Outline Icon (bottom-left) + Optional Live KPI Count (bottom-right) */}
        <div className="flex items-end justify-between gap-2 pt-2">
          <Icon
            className="w-7 h-7 text-[#4db1ff]/85 group-hover:text-[#4db1ff] transition-colors shrink-0"
            strokeWidth={1.5}
          />
          {tile.kpiValue !== undefined ? (
            <div className="text-right leading-none">
              <div className="font-mono-num text-[28px] font-semibold text-[#EAECEE] group-hover:text-white tracking-tight">
                {tile.kpiValue}
              </div>
              {tile.kpiUnit && (
                <div className="text-[10px] text-[#8CA0B5] mt-0.5">{tile.kpiUnit}</div>
              )}
            </div>
          ) : (
            <span className="font-mono-num text-[10px] text-[#7B90A6] group-hover:text-[#98B4CE] truncate">
              {tile.tcode}
            </span>
          )}
        </div>
      </button>

      {/* Subtle SAP Dark Tooltip on Hover */}
      <div
        role="tooltip"
        className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute left-1/2 -translate-x-1/2 -bottom-2 translate-y-full z-30 w-56 px-3 py-2 rounded-lg bg-[#161c22] border border-[#2e3742] shadow-2xl text-left"
      >
        <div className="text-xs font-semibold text-white">{tile.title}</div>
        <div className="text-[11px] text-[#4db1ff] font-mono-num mt-0.5">{tile.tcode}</div>
        <div className="text-[11px] text-[#9FB1C3] mt-1 leading-snug">{tile.tooltip}</div>
      </div>
    </div>
  );
};

export const LaunchpadScreen: React.FC = () => {
  const {
    lots,
    plant,
    launchpadSearch,
    setLaunchpadSearch,
    navigateTo,
    setBreadcrumbs,
  } = useQM();

  const [activeTab, setActiveTab] = useState<LaunchpadTab>('Apps');

  useEffect(() => {
    setBreadcrumbs([
      { label: 'Perfect Business' },
      { label: launchpadSearch.trim() ? `Search: "${launchpadSearch.trim()}"` : 'Home / Apps' },
    ]);
  }, [launchpadSearch, setBreadcrumbs]);

  // Baseline exact counts 93 (Technician Overview) & 96 (Engineer Overview) with live delta if new lots are posted
  const lotDelta = Math.max(0, lots.length - INITIAL_INSPECTION_LOTS.length);
  const techKpiCount = 93 + lotDelta;
  const engKpiCount = 96 + lotDelta;

  const allTiles: FioriTileDef[] = useMemo(
    () => [
      // Featured Top Row (Exact 4 tiles side-by-side first)
      {
        id: 'tile-tech-overview',
        route: 'tech-overview',
        title: 'Quality Technician Overview',
        subtitle: 'Quality Technician',
        category: 'QC Execution & Approval',
        featured: true,
        tcode: 'F2360',
        tooltip: 'Monitor open inspection lots, due dates, and pending laboratory tests.',
        keywords: 'technician overview queue overdue lab F2360',
        icon: Activity,
        kpiValue: techKpiCount,
        kpiUnit: 'Open Lots',
      },
      {
        id: 'tile-param-entering',
        route: 'record-results',
        title: 'Parameter Entering App',
        subtitle: 'Record Inspection Results · F1685',
        category: 'QC Execution & Approval',
        featured: true,
        tcode: 'F1685',
        tooltip: 'Enter quantitative readings (pH) and qualitative catalog codes (Colour) per lot.',
        keywords: 'parameter entering record inspection results qe51n f1685 technician lab',
        icon: ClipboardCheck,
      },
      {
        id: 'tile-eng-overview',
        route: 'engineer-overview',
        title: 'Quality Engineer Overview',
        subtitle: 'Quality Engineer',
        category: 'QC Execution & Approval',
        featured: true,
        tcode: 'F2361',
        tooltip: 'Track lots awaiting usage decision, defect analytics, and quality score trends.',
        keywords: 'engineer overview analytics defects kpi F2361',
        icon: BarChart3,
        kpiValue: engKpiCount,
        kpiUnit: 'Pending UD',
      },
      {
        id: 'tile-approving-app',
        route: 'usage-decisions',
        title: 'Approving App',
        subtitle: 'Manage Usage Decisions · QA11/QA32',
        category: 'QC Execution & Approval',
        featured: true,
        tcode: 'QA11 / QA32',
        tooltip: 'Approve or reject batches, assign UD codes (A1/A2/A3/R1), and post stock movements.',
        keywords: 'approving app manage usage decisions qa11 qa32 f2345 release stock posting engineer',
        icon: FileSpreadsheet,
      },

      // Remaining 7 QC Module Apps
      {
        id: 'tile-inspection-plans',
        route: 'inspection-plans',
        title: 'Manage Inspection Plans',
        subtitle: 'Master Data · 4/1 LDPE',
        category: 'Master Data',
        featured: false,
        tcode: 'QP03 / F3788',
        tooltip: 'Maintain LDPE Inspection Plan 4/1, Operation 0010, and inspection characteristics.',
        keywords: 'manage inspection plans 4/1 ldpe qp01 qp02 qp03 f3788 operations',
        icon: ClipboardList,
      },
      {
        id: 'tile-mic',
        route: 'master-chars',
        title: 'Master Inspection Chars (MIC)',
        subtitle: 'Master Data · QS21/QS23',
        category: 'Master Data',
        featured: false,
        tcode: 'QS21 / QS23',
        tooltip: 'Define reusable quantitative limits and qualitative catalog characteristics.',
        keywords: 'master inspection characteristics mic qs21 qs23 ph_value colour odour weight volume moisture',
        icon: SlidersHorizontal,
      },
      {
        id: 'tile-catalogs-sampling',
        route: 'catalogs-sampling',
        title: 'Catalogs & Sampling',
        subtitle: 'Master Data · QS41/QDV1',
        category: 'Master Data',
        featured: false,
        tcode: 'QS41 / QDV1',
        tooltip: 'Maintain Catalog 1/3 Selected Sets (RM01, UD05) and QDV1 Sampling Procedures.',
        keywords: 'catalogs sampling procedures qs41 qs51 qdv1 rm01 ud05 z_test_1',
        icon: BookOpen,
      },
      {
        id: 'tile-material-master',
        route: 'material-master',
        title: 'Material Master — QM View',
        subtitle: 'Master Data · MM02',
        category: 'Master Data',
        featured: false,
        tcode: 'MM02 / MM03',
        tooltip: 'Configure Plant 1100 QM Inspection Setup (Types 01 & 05) for RM000021 LDPE.',
        keywords: 'material master qm view mm02 mm03 rm000021 ldpe inspection setup',
        icon: Database,
      },
      {
        id: 'tile-migo',
        route: 'migo',
        title: 'Post Goods Movement (MIGO)',
        subtitle: 'Goods Receipt · 501/101',
        category: 'Logistics & COA',
        featured: false,
        tcode: 'MIGO 501/101',
        tooltip: 'Post Goods Receipt with multi-batch split to trigger automatic QM Inspection Lots.',
        keywords: 'post goods movement migo 501 101 receipt batch split grn',
        icon: PackagePlus,
      },
      {
        id: 'tile-mat-docs',
        route: 'material-documents',
        title: 'Material Documents & Flow',
        subtitle: 'GRN & Stock Postings',
        category: 'Logistics & COA',
        featured: false,
        tcode: 'F1077',
        tooltip: 'Trace end-to-end GRN, inspection lots, and 321/331/350/309 stock postings.',
        keywords: 'material documents process flow grn stock postings accounting f1077',
        icon: GitBranch,
      },
      {
        id: 'tile-lots-coa',
        route: 'inspection-lots',
        title: 'Manage Inspection Lots & COA',
        subtitle: 'ISO COA · Origin 01/04/05',
        category: 'Logistics & COA',
        featured: false,
        tcode: 'F2343',
        tooltip: 'Inspect all origin 01/04/05 lots, drill into Operations, and print ISO Certificates of Analysis.',
        keywords: 'manage inspection lots coa certificate of analysis f2343 origin 01 04 05 pdf',
        icon: FileCheck2,
      },
    ],
    [techKpiCount, engKpiCount]
  );

  const filteredTiles = useMemo(() => {
    const q = launchpadSearch.trim().toLowerCase();
    const tokens = q ? q.split(/\s+/).filter(Boolean) : [];

    return allTiles.filter((tile) => {
      if (
        activeTab !== 'All' &&
        activeTab !== 'Apps' &&
        tile.category !== activeTab
      ) {
        return false;
      }

      if (tokens.length > 0) {
        const haystack =
          `${tile.title} ${tile.subtitle} ${tile.tcode} ${tile.category} ${tile.keywords}`.toLowerCase();
        return tokens.every((tok) => haystack.includes(tok));
      }

      return true;
    });
  }, [allTiles, activeTab, launchpadSearch]);

  const featuredTiles = useMemo(
    () => filteredTiles.filter((t) => t.featured),
    [filteredTiles]
  );
  const secondaryTiles = useMemo(
    () => filteredTiles.filter((t) => !t.featured),
    [filteredTiles]
  );

  const handleOpenTile = (route: AppRouteId) => {
    navigateTo({ route });
  };

  return (
    <div className="space-y-6">
      {/* Perfect Business Launchpad Filter Tab Bar + Search Context */}
      <div className="border-b border-[#2e3742] pb-0">
        <div className="flex flex-wrap items-end justify-between gap-4 pb-3">
          <div>
            <h1 className="text-xl font-semibold text-white tracking-tight">
              Perfect Business — Quality Management
            </h1>
            <p className="text-xs text-[#94A7BA] mt-1">
              Plant <span className="font-mono-num text-[#DCE2E8]">{plant}</span> · Select any
              application tile to launch the end-to-end Perfect Business QM workflow
            </p>
          </div>

          {/* Inline quick search mirror when user wants to type directly inside Launchpad */}
          <div className="flex items-center gap-2">
            {launchpadSearch.trim() && (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-[#0e4f5c]/40 border border-[#1d8fa3]/50 text-xs text-[#6ce5f0]">
                <Search className="w-3.5 h-3.5 shrink-0" />
                <span>
                  Showing <strong className="font-mono-num">{filteredTiles.length}</strong>{' '}
                  {filteredTiles.length === 1 ? 'app' : 'apps'} for &ldquo;{launchpadSearch.trim()}
                  &rdquo;
                </span>
                <button
                  type="button"
                  onClick={() => setLaunchpadSearch('')}
                  className="ml-1 p-0.5 rounded hover:bg-[#1d8fa3]/30 text-[#6ce5f0]"
                  aria-label="Clear app search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Horizontal SAP Fiori Launchpad Category Tabs */}
        <div
          role="tablist"
          aria-label="Launchpad App Categories"
          className="flex items-center gap-6 overflow-x-auto no-scrollbar -mb-px"
        >
          {FILTER_TABS.map((tab) => {
            const isActive = activeTab === tab;
            const tabCount =
              tab === 'All' || tab === 'Apps'
                ? allTiles.length
                : allTiles.filter((t) => t.category === tab).length;
            return (
              <button
                key={tab}
                role="tab"
                aria-selected={isActive}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                  isActive
                    ? 'border-[#4db1ff] text-[#4db1ff]'
                    : 'border-transparent text-[#94A7BA] hover:text-white'
                }`}
              >
                <span>{tab}</span>
                <span className="font-mono-num text-[11px] opacity-75">({tabCount})</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Empty Search State */}
      {filteredTiles.length === 0 ? (
        <div className="bg-[#1c2228] border border-[#2e3742] rounded-xl p-12 text-center space-y-3">
          <Search className="w-8 h-8 text-[#5E7389] mx-auto" />
          <div className="text-sm font-medium text-white">
            No Perfect Business apps match &ldquo;{launchpadSearch.trim()}&rdquo;
          </div>
          <p className="text-xs text-[#94A7BA]">
            Try searching for &ldquo;Quality&rdquo;, &ldquo;Parameter&rdquo;,
            &ldquo;Approving&rdquo;, &ldquo;MIC&rdquo;, &ldquo;MIGO&rdquo;, or &ldquo;COA&rdquo;.
          </p>
          <button
            type="button"
            onClick={() => {
              setLaunchpadSearch('');
              setActiveTab('Apps');
            }}
            className="mt-2 px-4 py-1.5 rounded-md bg-[#0070F2] hover:bg-[#1B80F5] text-white text-xs font-medium"
          >
            Show All Apps
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {/* FEATURED TOP ROW — EXACT 4 TILES SIDE-BY-SIDE FIRST */}
          {featuredTiles.length > 0 && (
            <section aria-label="QC Execution and Approval">
              <div className="flex items-center justify-between mb-3.5">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#94A7BA]">
                  QC Execution & Approval
                </h2>
                <span className="text-[11px] text-[#7B90A6]">
                  Quality Technician & Quality Engineer Workspaces
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-[792px]">
                {featuredTiles.map((tile) => (
                  <FioriSquareTile
                    key={tile.id}
                    tile={tile}
                    searchQuery={launchpadSearch}
                    onOpen={handleOpenTile}
                  />
                ))}
              </div>
            </section>
          )}

          {/* REMAINING QC MODULE APPS AS MATCHING SAP FIORI SQUARE TILES */}
          {secondaryTiles.length > 0 && (
            <section aria-label="QM Parameter Master Data, Goods Movement and Outputs">
              <div className="flex items-center justify-between mb-3.5">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#94A7BA]">
                  {activeTab === 'Master Data'
                    ? 'QM Parameter & Master Data'
                    : activeTab === 'Logistics & COA'
                    ? 'Goods Movement, Documents & COA'
                    : 'QM Master Data, Goods Movement & Outputs'}
                </h2>
                <span className="text-[11px] text-[#7B90A6]">
                  {secondaryTiles.length} applications
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-[792px]">
                {secondaryTiles.map((tile) => (
                  <FioriSquareTile
                    key={tile.id}
                    tile={tile}
                    searchQuery={launchpadSearch}
                    onOpen={handleOpenTile}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
};
