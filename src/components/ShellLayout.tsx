import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Bell,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  ClipboardList,
  Database,
  FileCheck2,
  FileSpreadsheet,
  FlaskConical,
  GitBranch,
  HelpCircle,
  Layers,
  LayoutGrid,
  Menu,
  PackagePlus,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useQM } from '../context/QMContext';
import { PLANTS } from '../data/initialData';
import { AppRouteId, UserRole } from '../types/qm';

const PBSS_LOGO_URL = 'https://www.perfectbss.com/wp-content/uploads/2022/12/PBSS-logo-2.png';

export type NavGroupId =
  | '1. QM Master Data & Planning'
  | '2. Goods Movement Trigger'
  | '3. Quality Technician (Parameter Entering)'
  | '4. Quality Engineer (Approving & Lots)';

export interface NavAppItem {
  id: AppRouteId;
  stepNo: string;
  label: string;
  shortLabel: string;
  subtitle?: string;
  highlightSubtitle?: boolean;
  tcode: string;
  group: NavGroupId;
  icon: React.ComponentType<{ className?: string }>;
}

export const NAV_APPS: NavAppItem[] = [
  // 1. QM Master Data & Planning (6 real apps)
  {
    id: 'inspection-plans',
    stepNo: '01',
    label: 'Manage Inspection Plans',
    shortLabel: 'Manage Inspection Plans',
    subtitle: '4/1 LDPE Inspection Plan',
    tcode: 'QP03 / F3788',
    group: '1. QM Master Data & Planning',
    icon: ClipboardList,
  },
  {
    id: 'master-chars',
    stepNo: '02',
    label: 'Display Master Inspection Characteristics',
    shortLabel: 'Display Master Inspection Characteristics',
    subtitle: 'QS23 · Master Inspection Characteristic',
    tcode: 'QS23 / UI5',
    group: '1. QM Master Data & Planning',
    icon: SlidersHorizontal,
  },
  {
    id: 'edit-code-groups',
    stepNo: '03',
    label: 'Edit Code Groups',
    shortLabel: 'Edit Code Groups',
    subtitle: 'QS41 · WebGUI',
    tcode: 'QS41',
    group: '1. QM Master Data & Planning',
    icon: BookOpen,
  },
  {
    id: 'edit-selected-sets',
    stepNo: '04',
    label: 'Edit Selected Sets',
    shortLabel: 'Edit Selected Sets',
    subtitle: 'QS51 · WebGUI',
    tcode: 'QS51',
    group: '1. QM Master Data & Planning',
    icon: Layers,
  },
  {
    id: 'sampling-procedures',
    stepNo: '05',
    label: 'Change Sampling Procedure',
    shortLabel: 'Change Sampling Procedure',
    subtitle: 'QDV2 / QDV1 · WebGUI',
    tcode: 'QDV2 / QDV1',
    group: '1. QM Master Data & Planning',
    icon: FlaskConical,
  },
  {
    id: 'material-master',
    stepNo: '06',
    label: 'Change Material',
    shortLabel: 'Change Material',
    subtitle: 'MM02 · Quality Management',
    tcode: 'MM02',
    group: '1. QM Master Data & Planning',
    icon: Database,
  },

  // 2. Goods Movement Trigger (1 real app)
  {
    id: 'migo',
    stepNo: '07',
    label: 'Post Goods Movement',
    shortLabel: 'Post Goods Movement',
    subtitle: 'MIGO · 501 / 101',
    tcode: 'MIGO',
    group: '2. Goods Movement Trigger',
    icon: PackagePlus,
  },

  // 3. Quality Technician (2 real apps)
  {
    id: 'tech-overview',
    stepNo: '08',
    label: 'Quality Technician Overview',
    shortLabel: 'Quality Technician Overview',
    subtitle: 'Quality Technician · F2360',
    tcode: 'F2360',
    group: '3. Quality Technician (Parameter Entering)',
    icon: Activity,
  },
  {
    id: 'record-results',
    stepNo: '09',
    label: 'Record Inspection Results',
    shortLabel: 'Record Inspection Results',
    subtitle: 'Parameter Entering App · F1685',
    highlightSubtitle: true,
    tcode: 'F1685',
    group: '3. Quality Technician (Parameter Entering)',
    icon: ClipboardCheck,
  },

  // 4. Quality Engineer & Outputs (4 real apps)
  {
    id: 'engineer-overview',
    stepNo: '10',
    label: 'Quality Engineer Overview',
    shortLabel: 'Quality Engineer Overview',
    subtitle: 'Quality Engineer · F2361',
    tcode: 'F2361',
    group: '4. Quality Engineer (Approving & Lots)',
    icon: BarChart3,
  },
  {
    id: 'usage-decisions',
    stepNo: '11',
    label: 'Manage Usage Decisions',
    shortLabel: 'Manage Usage Decisions',
    subtitle: 'Approving App · QA11 / QA32',
    highlightSubtitle: true,
    tcode: 'QA11 / QA32',
    group: '4. Quality Engineer (Approving & Lots)',
    icon: FileSpreadsheet,
  },
  {
    id: 'material-documents',
    stepNo: '12',
    label: 'Material Documents Overview',
    shortLabel: 'Material Documents Overview',
    subtitle: 'F1077 · GRN & Stock Postings',
    tcode: 'F1077',
    group: '4. Quality Engineer (Approving & Lots)',
    icon: GitBranch,
  },
  {
    id: 'inspection-lots',
    stepNo: '13',
    label: 'Manage Inspection Lots',
    shortLabel: 'Manage Inspection Lots',
    subtitle: 'F2343 · Inspection Report / COA',
    tcode: 'F2343',
    group: '4. Quality Engineer (Approving & Lots)',
    icon: FileCheck2,
  },
];

const ROLE_OPTIONS: {
  value: UserRole;
  label: string;
  userName: string;
  initials: string;
  desc: string;
}[] = [
  {
    value: 'ALL',
    label: 'All Roles',
    userName: 'PBSS Quality Admin',
    initials: 'PP',
    desc: 'Unrestricted end-to-end simulation',
  },
  {
    value: 'TECHNICIAN',
    label: 'Quality Technician',
    userName: 'Kasun Jayawardena',
    initials: 'KJ',
    desc: 'Lab results entry (UD read-only)',
  },
  {
    value: 'ENGINEER',
    label: 'Quality Engineer',
    userName: 'Chanaka Gunasekera',
    initials: 'CG',
    desc: 'Plans & UD release (Lab entry locked)',
  },
];

export const ShellLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    activeRoute,
    navigateTo,
    plant,
    setPlant,
    role,
    setRole,
    breadcrumbs,
    launchpadSearch,
    setLaunchpadSearch,
    masterChars,
    plans,
    lots,
    materialDocs,
    toasts,
    dismissToast,
    resetDemoData,
  } = useQM();

  const [railOpen, setRailOpen] = useState(true);
  const [logoError, setLogoError] = useState(false);
  const [appMenuOpen, setAppMenuOpen] = useState(false);
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [avatarOpen, setAvatarOpen] = useState(false);
  const [readNotifIds, setReadNotifIds] = useState<string[]>([]);
  const [searchScope, setSearchScope] = useState<'Apps' | 'All'>('Apps');
  const [searchFocused, setSearchFocused] = useState(false);
  const [routeHistory, setRouteHistory] = useState<AppRouteId[]>(['launchpad']);

  const appMenuRef = useRef<HTMLDivElement>(null);
  const roleMenuRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const helpRef = useRef<HTMLDivElement>(null);
  const avatarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.title = 'Perfect Business — Quality Management (QC Module)';
  }, []);

  useEffect(() => {
    setRouteHistory((prev) => {
      if (prev[prev.length - 1] === activeRoute) return prev;
      return [...prev.slice(-12), activeRoute];
    });
  }, [activeRoute]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (appMenuRef.current && !appMenuRef.current.contains(target)) setAppMenuOpen(false);
      if (roleMenuRef.current && !roleMenuRef.current.contains(target)) setRoleMenuOpen(false);
      if (searchRef.current && !searchRef.current.contains(target)) setSearchFocused(false);
      if (notifRef.current && !notifRef.current.contains(target)) setNotifOpen(false);
      if (helpRef.current && !helpRef.current.contains(target)) setHelpOpen(false);
      if (avatarRef.current && !avatarRef.current.contains(target)) setAvatarOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    const mainEl = document.getElementById('fiori-main-scroll');
    if (mainEl) {
      mainEl.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [activeRoute]);

  const handleBackNavigation = () => {
    if (routeHistory.length > 1) {
      const nextHistory = routeHistory.slice(0, -1);
      const prevRoute = nextHistory[nextHistory.length - 1] ?? 'launchpad';
      setRouteHistory(nextHistory);
      navigateTo({ route: prevRoute });
    } else {
      navigateTo({ route: 'launchpad' });
    }
  };

  const currentApp =
    activeRoute === 'launchpad'
      ? { label: 'Home', tcode: 'PBSS Launchpad' }
      : activeRoute === 'master-chars'
      ? { label: 'Master Inspection Characteristic', tcode: 'QS23 / UI5' }
      : NAV_APPS.find((a) => a.id === activeRoute) ?? NAV_APPS[0];
  const currentRoleMeta = ROLE_OPTIONS.find((r) => r.value === role) ?? ROLE_OPTIONS[0];

  const openResultsCount = useMemo(
    () => lots.filter((l) => l.resultsStatus !== 'Completed').length,
    [lots]
  );
  const openUDCount = useMemo(() => lots.filter((l) => !l.udMade).length, [lots]);

  // Live QC Notification Alerts
  const qcNotifications = useMemo(() => {
    const items: {
      id: string;
      severity: 'critical' | 'warning' | 'info';
      title: string;
      detail: string;
      meta: string;
      onOpen: () => void;
    }[] = [];

    lots
      .filter((l) => l.isOverdue && !l.udMade)
      .slice(0, 3)
      .forEach((lot) => {
        items.push({
          id: `overdue-${lot.lotNumber}`,
          severity: 'critical',
          title: `Overdue Inspection Lot ${lot.lotNumber}`,
          detail: `${lot.materialCode} (${lot.materialDesc}) · Batch ${lot.batch} · ${lot.lotQty} ${lot.uom}`,
          meta: `Plant ${lot.plant} · Results: ${lot.resultsStatus}`,
          onOpen: () =>
            navigateTo({
              route: lot.resultsStatus === 'Completed' ? 'usage-decisions' : 'record-results',
              selectedLotId: lot.lotNumber,
            }),
        });
      });

    lots
      .filter((l) => l.resultsStatus === 'Completed' && !l.udMade)
      .slice(0, 3)
      .forEach((lot) => {
        if (!items.some((x) => x.id === `overdue-${lot.lotNumber}`)) {
          items.push({
            id: `ud-ready-${lot.lotNumber}`,
            severity: 'warning',
            title: `Ready for Usage Decision — Lot ${lot.lotNumber}`,
            detail: `${lot.materialCode} (${lot.materialDesc}) · All characteristics recorded`,
            meta: `Plant ${lot.plant} · Approving App (QA11)`,
            onOpen: () =>
              navigateTo({
                route: 'usage-decisions',
                selectedLotId: lot.lotNumber,
              }),
          });
        }
      });

    const latestDoc = materialDocs[0];
    if (latestDoc) {
      items.push({
        id: `doc-${latestDoc.docNumber}`,
        severity: 'info',
        title: `Material Document ${latestDoc.docNumber} Posted`,
        detail: `${latestDoc.docType} · ${latestDoc.headerText}`,
        meta: `Posting Date ${latestDoc.postingDate} · Plant ${latestDoc.plant}`,
        onOpen: () =>
          navigateTo({
            route: 'material-documents',
            selectedDocId: latestDoc.docNumber,
          }),
      });
    }

    return items;
  }, [lots, materialDocs, navigateTo]);

  const unreadNotifCount = useMemo(
    () => qcNotifications.filter((n) => !readNotifIds.includes(n.id)).length,
    [qcNotifications, readNotifIds]
  );

  const searchResults = useMemo(() => {
    const q = launchpadSearch.trim().toLowerCase();
    if (!q) return [];
    const matches: { category: string; title: string; subtitle: string; onSelect: () => void }[] =
      [];

    NAV_APPS.forEach((app) => {
      const hay =
        `${app.label} ${app.shortLabel} ${app.subtitle ?? ''} ${app.tcode} ${app.group}`.toLowerCase();
      if (hay.includes(q)) {
        matches.push({
          category: 'App',
          title: app.label,
          subtitle: `${app.subtitle ? `${app.subtitle} · ` : ''}${app.tcode}`,
          onSelect: () => navigateTo({ route: app.id }),
        });
      }
    });

    if (searchScope === 'Apps') {
      return matches.slice(0, 8);
    }

    plans.forEach((p) => {
      if (
        p.id.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.materialCode.toLowerCase().includes(q)
      ) {
        matches.push({
          category: 'Inspection Plan',
          title: `Plan ${p.id} — ${p.description}`,
          subtitle: `${p.materialCode} · Plant ${p.plant} · ${p.status}`,
          onSelect: () => navigateTo({ route: 'inspection-plans', selectedPlanId: p.id }),
        });
      }
    });

    lots.forEach((l) => {
      if (
        l.lotNumber.toLowerCase().includes(q) ||
        l.batch.toLowerCase().includes(q) ||
        l.materialCode.toLowerCase().includes(q) ||
        l.materialDesc.toLowerCase().includes(q) ||
        l.supplier.toLowerCase().includes(q) ||
        (l.orderNumber && l.orderNumber.toLowerCase().includes(q)) ||
        'coa'.includes(q)
      ) {
        matches.push({
          category: 'Inspection Lot & COA',
          title: `Lot ${l.lotNumber} — ${l.materialCode} (${l.materialDesc})`,
          subtitle: `Batch ${l.batch} · Plant ${l.plant} · ${l.lotQty} ${l.uom} · ${l.systemStatus}`,
          onSelect: () =>
            navigateTo({
              route: 'inspection-lots',
              selectedLotId: l.lotNumber,
            }),
        });
      }
    });

    materialDocs.forEach((d) => {
      if (
        d.docNumber.toLowerCase().includes(q) ||
        d.headerText.toLowerCase().includes(q) ||
        d.reference.toLowerCase().includes(q)
      ) {
        matches.push({
          category: 'Material Document',
          title: `Doc ${d.docNumber} (${d.docType})`,
          subtitle: `${d.headerText} · ${d.postingDate}`,
          onSelect: () => navigateTo({ route: 'material-documents', selectedDocId: d.docNumber }),
        });
      }
    });

    masterChars.forEach((m) => {
      if (
        m.micCode.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q) ||
        'mic'.includes(q) ||
        'qs21'.includes(q) ||
        'qs23'.includes(q)
      ) {
        matches.push({
          category: 'Master Insp. Characteristic (QS23)',
          title: `${m.micCode} — ${m.description}`,
          subtitle: `Plant ${m.plant} · ${m.type} · Sampling ${m.samplingProcedure}`,
          onSelect: () => navigateTo({ route: 'master-chars', selectedMicId: m.id }),
        });
      }
    });

    if ('rm000021'.includes(q) || 'ldpe'.includes(q) || 'mm03'.includes(q) || 'mm02'.includes(q)) {
      matches.push({
        category: 'Material Master',
        title: 'RM000021 — LDPE (MM02 / MM03 QM View)',
        subtitle: 'Plant 1100 · Insp. Types 01 & 05 Active',
        onSelect: () => navigateTo({ route: 'material-master' }),
      });
    }

    if ('qs41'.includes(q) || 'code group'.includes(q)) {
      matches.push({
        category: 'Edit Code Groups (QS41)',
        title: 'Catalog 1 & Catalog 3 Code Groups (RM01 / UD05)',
        subtitle: 'QS41 · Manage master codes',
        onSelect: () => navigateTo({ route: 'edit-code-groups' }),
      });
    }

    if ('qs51'.includes(q) || 'rm01'.includes(q) || 'ud05'.includes(q) || 'selected set'.includes(q)) {
      matches.push({
        category: 'Edit Selected Sets (QS51)',
        title: 'Plant 1100 Selected Sets (RM01 / UD05)',
        subtitle: 'QS51 · Valuations & Stock Posting Proposals',
        onSelect: () => navigateTo({ route: 'edit-selected-sets' }),
      });
    }

    if (
      'qdv1'.includes(q) ||
      'qdv2'.includes(q) ||
      'qdv3'.includes(q) ||
      'z_test_1'.includes(q) ||
      '100_perc'.includes(q) ||
      'z_fg_15'.includes(q) ||
      'sampling'.includes(q)
    ) {
      matches.push({
        category: 'Change Sampling Procedure (QDV2/QDV1)',
        title: 'Sampling Procedures (Z_TEST_1, 100_PERC, Z_FG_15)',
        subtitle: 'QDV2 / QDV1 · Plant 1100',
        onSelect: () => navigateTo({ route: 'sampling-procedures' }),
      });
    }

    return matches.slice(0, 8);
  }, [launchpadSearch, searchScope, masterChars, plans, lots, materialDocs, navigateTo]);

  const groups: NavGroupId[] = [
    '1. QM Master Data & Planning',
    '2. Goods Movement Trigger',
    '3. Quality Technician (Parameter Entering)',
    '4. Quality Engineer (Approving & Lots)',
  ];

  return (
    <div className="h-screen overflow-hidden flex flex-col bg-[#12171c] text-[#EAECEE]">
      {/* Top Fiori Quartz Dark Shell Bar (#1c2228 with 1px solid #2e3742 bottom border) */}
      <header className="shrink-0 z-40 h-14 bg-[#1c2228] border-b border-[#2e3742] px-3.5 flex items-center justify-between gap-3 no-print">
        {/* Left: Hamburger + Back (<) + Official PBSS Logo + Perfect Business + App Switcher */}
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => setRailOpen((v) => !v)}
            aria-label="Toggle Navigation Rail"
            className="h-9 w-9 flex items-center justify-center rounded-md text-[#98A6B5] hover:text-white hover:bg-[#242d37] transition-colors shrink-0"
          >
            <Menu className="w-4 h-4" />
          </button>

          {activeRoute !== 'launchpad' && (
            <button
              type="button"
              onClick={handleBackNavigation}
              title="Back to previous screen / Launchpad"
              aria-label="Back to previous screen"
              className="h-9 w-9 flex items-center justify-center rounded-md text-[#C8D1DB] hover:text-white hover:bg-[#242d37] transition-colors shrink-0"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={() => navigateTo({ route: 'launchpad' })}
            title="Perfect Business Launchpad Home"
            className="flex items-center gap-2.5 shrink-0 text-left px-1.5 py-1 rounded hover:bg-[#242d37]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4db1ff] transition-colors"
          >
            {!logoError ? (
              <img
                src={PBSS_LOGO_URL}
                alt="PBSS Group"
                onError={() => setLogoError(true)}
                className="h-7 w-auto object-contain shrink-0"
              />
            ) : (
              <span className="h-7 px-2.5 rounded bg-[#0070F2] text-white font-display font-bold text-xs tracking-wider inline-flex items-center">
                PBSS
              </span>
            )}
            <span className="font-display font-semibold text-sm text-white whitespace-nowrap hidden sm:inline">
              Perfect Business
            </span>
          </button>

          <span className="h-5 w-px bg-[#2e3742] hidden sm:inline-block shrink-0" />

          {/* Current App Dropdown Switcher */}
          <div className="relative" ref={appMenuRef}>
            <button
              type="button"
              onClick={() => setAppMenuOpen((v) => !v)}
              className="h-9 px-3 rounded-md bg-[#232b34] hover:bg-[#2a3440] border border-[#2e3742] flex items-center gap-2 text-sm font-medium text-white transition-colors whitespace-nowrap"
            >
              <span className="truncate max-w-[140px] sm:max-w-[200px]">{currentApp.label}</span>
              <ChevronDown className="w-4 h-4 text-[#98A6B5] shrink-0" />
            </button>

            {appMenuOpen && (
              <div className="absolute left-0 mt-1.5 w-84 max-h-[75vh] overflow-y-auto bg-[#1c2228] border border-[#2e3742] rounded-lg shadow-2xl py-1.5 z-50">
                <button
                  type="button"
                  onClick={() => {
                    navigateTo({ route: 'launchpad' });
                    setAppMenuOpen(false);
                  }}
                  className={`w-full px-3 py-2 flex items-center justify-between text-left text-sm transition-colors border-b border-[#2e3742] mb-1 ${
                    activeRoute === 'launchpad'
                      ? 'bg-[#0070F2]/18 text-[#4db1ff] font-medium'
                      : 'text-white hover:bg-[#242d37]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <LayoutGrid className="w-4 h-4 shrink-0 text-[#4db1ff]" />
                    <span>Launchpad Home (Tiles)</span>
                  </span>
                  <span className="font-mono-num text-[11px] text-[#8FA3B8]">Home</span>
                </button>
                <div className="px-3 py-1.5 text-xs font-medium text-[#98A6B5]">
                  Perfect Business — Quality Management Apps
                </div>
                {NAV_APPS.map((app) => {
                  const Icon = app.icon;
                  const active = app.id === activeRoute;
                  return (
                    <button
                      key={app.id}
                      type="button"
                      onClick={() => {
                        navigateTo({ route: app.id });
                        setAppMenuOpen(false);
                      }}
                      className={`w-full px-3 py-2 flex items-center justify-between text-left text-sm transition-colors ${
                        active
                          ? 'bg-[#0070F2]/18 text-[#4db1ff]'
                          : 'text-[#DCE2E8] hover:bg-[#242d37]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon className="w-4 h-4 shrink-0 opacity-80" />
                        <span className="truncate">{app.label}</span>
                      </span>
                      <span className="font-mono-num text-[11px] text-[#8FA3B8] ml-2 shrink-0">
                        {app.tcode}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Center: Global Apps ▾ Search Input */}
        <div className="relative hidden md:block flex-1 max-w-md" ref={searchRef}>
          <div className="flex items-center h-9 rounded-md bg-[#12171c] border border-[#2e3742] focus-within:border-[#4db1ff] transition-colors overflow-hidden">
            <select
              value={searchScope}
              onChange={(e) => setSearchScope(e.target.value as 'Apps' | 'All')}
              aria-label="Search Scope"
              className="h-full pl-2.5 pr-1.5 bg-[#1c2228] border-r border-[#2e3742] text-xs font-medium text-[#C8D1DB] focus:outline-none cursor-pointer shrink-0"
            >
              <option value="Apps" className="bg-[#1c2228] text-white">
                Apps
              </option>
              <option value="All" className="bg-[#1c2228] text-white">
                All
              </option>
            </select>
            <div className="relative flex-1 flex items-center">
              <input
                type="text"
                value={launchpadSearch}
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => setLaunchpadSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && searchScope === 'Apps') {
                    navigateTo({ route: 'launchpad' });
                    setSearchFocused(false);
                  }
                }}
                placeholder={
                  searchScope === 'Apps'
                    ? 'Search Apps (e.g. Quality, Parameter, MIC)...'
                    : 'Search Plan 4/1, Lot, Batch, MIC, Doc...'
                }
                className="w-full h-full pl-2.5 pr-14 bg-transparent text-xs text-white placeholder-[#7B8B9C] focus:outline-none"
              />
              {launchpadSearch && (
                <button
                  type="button"
                  onClick={() => setLaunchpadSearch('')}
                  aria-label="Clear search"
                  className="absolute right-7 text-[#8FA3B8] hover:text-white p-0.5"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  if (searchScope === 'Apps') {
                    navigateTo({ route: 'launchpad' });
                    setSearchFocused(false);
                  } else {
                    setSearchFocused(true);
                  }
                }}
                aria-label="Run search"
                className="absolute right-2 text-[#4db1ff] hover:text-white p-0.5"
              >
                <Search className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {searchFocused &&
            launchpadSearch.trim() &&
            !(activeRoute === 'launchpad' && searchScope === 'Apps') && (
              <div className="absolute right-0 mt-1.5 w-96 bg-[#1c2228] border border-[#2e3742] rounded-lg shadow-2xl overflow-hidden z-50">
                <div className="px-3 py-2 text-xs text-[#98A6B5] border-b border-[#2e3742] flex justify-between items-center">
                  <span>Perfect Business Search ({searchScope})</span>
                  <span className="font-mono-num">{searchResults.length} results</span>
                </div>
                {searchResults.length === 0 ? (
                  <div className="px-4 py-6 text-center text-sm text-[#8FA3B8]">
                    No matching {searchScope === 'Apps' ? 'Apps' : 'Apps, Plans, Lots, or Docs'}.
                  </div>
                ) : (
                  <div className="max-h-80 overflow-y-auto divide-y divide-[#252e38]">
                    {searchResults.map((res, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          res.onSelect();
                          setSearchFocused(false);
                        }}
                        className="w-full px-3.5 py-2.5 text-left hover:bg-[#242d37] transition-colors"
                      >
                        <div className="text-[11px] font-medium text-[#4db1ff]">{res.category}</div>
                        <div className="text-sm font-medium text-white truncate">{res.title}</div>
                        <div className="text-xs text-[#98A6B5] truncate">{res.subtitle}</div>
                      </button>
                    ))}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => {
                    navigateTo({ route: 'launchpad' });
                    setSearchFocused(false);
                  }}
                  className="w-full px-3.5 py-2 text-xs font-medium text-[#4db1ff] bg-[#161c22] hover:bg-[#242d37] border-t border-[#2e3742] text-center"
                >
                  View matching tiles in Launchpad →
                </button>
              </div>
            )}
        </div>

        {/* Right: Plant Context + Role Switcher + Notification Bell + Help (?) + User Avatar (PP) */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Plant Context Selector */}
          <div className="hidden xl:flex items-center gap-1.5 bg-[#12171c] border border-[#2e3742] rounded-md px-2.5 h-9">
            <span className="text-xs text-[#8FA3B8] whitespace-nowrap">Plant</span>
            <select
              value={plant}
              onChange={(e) => setPlant(e.target.value)}
              aria-label="Plant Context"
              className="bg-transparent text-xs font-medium text-[#EAECEE] focus:outline-none cursor-pointer pr-1"
            >
              {PLANTS.map((pl) => (
                <option key={pl.code} value={pl.code} className="bg-[#1c2228] text-white">
                  {pl.code} - {pl.name}
                </option>
              ))}
            </select>
          </div>

          {/* Role Switcher (Segregation of Duties) */}
          <div className="relative" ref={roleMenuRef}>
            <button
              type="button"
              onClick={() => setRoleMenuOpen((v) => !v)}
              className="h-9 px-2.5 rounded-md bg-[#232b34] hover:bg-[#2a3440] border border-[#2e3742] flex items-center gap-1.5 text-xs font-medium text-white transition-colors whitespace-nowrap"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#4db1ff] shrink-0" />
              <span className="hidden lg:inline">{currentRoleMeta.label}</span>
              <ChevronDown className="w-3.5 h-3.5 text-[#98A6B5] shrink-0" />
            </button>

            {roleMenuOpen && (
              <div className="absolute right-0 mt-1.5 w-72 bg-[#1c2228] border border-[#2e3742] rounded-lg shadow-2xl py-1.5 z-50">
                <div className="px-3 py-2 border-b border-[#2e3742]">
                  <div className="text-xs font-semibold text-white">
                    Role-Based Segregation of Duties
                  </div>
                  <div className="text-[11px] text-[#8FA3B8] mt-0.5">
                    Switch Perfect Business role to test authorization controls
                  </div>
                </div>
                {ROLE_OPTIONS.map((opt) => {
                  const selected = role === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setRole(opt.value);
                        setRoleMenuOpen(false);
                      }}
                      className={`w-full px-3 py-2.5 text-left transition-colors ${
                        selected ? 'bg-[#0070F2]/18' : 'hover:bg-[#242d37]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={`text-sm font-medium ${selected ? 'text-[#4db1ff]' : 'text-white'}`}
                        >
                          {opt.label}
                        </span>
                        {selected && <CheckCircle2 className="w-4 h-4 text-[#4db1ff]" />}
                      </div>
                      <div className="text-xs text-[#98A6B5] mt-0.5">
                        {opt.userName} · {opt.desc}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Notification Bell with Live Unread Badge & Popover */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => setNotifOpen((v) => !v)}
              aria-label="QC Notifications"
              title="Notifications"
              className="relative h-9 w-9 flex items-center justify-center rounded-md text-[#C8D1DB] hover:text-white hover:bg-[#242d37] transition-colors"
            >
              <Bell className="w-4 h-4" />
              {unreadNotifCount > 0 && (
                <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#FF5C77] text-white font-mono-num text-[10px] font-semibold flex items-center justify-center leading-none">
                  {unreadNotifCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-1.5 w-96 bg-[#1c2228] border border-[#2e3742] rounded-lg shadow-2xl overflow-hidden z-50">
                <div className="px-4 py-3 border-b border-[#2e3742] flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold text-white">
                      QC Notifications ({qcNotifications.length})
                    </div>
                    <div className="text-[11px] text-[#98A6B5]">
                      Live alerts from Plant {plant} inspection queues
                    </div>
                  </div>
                  {unreadNotifCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setReadNotifIds(qcNotifications.map((n) => n.id))}
                      className="text-[11px] font-medium text-[#4db1ff] hover:underline"
                    >
                      Mark all read
                    </button>
                  )}
                </div>
                <div className="max-h-80 overflow-y-auto divide-y divide-[#252e38]">
                  {qcNotifications.map((n) => {
                    const isRead = readNotifIds.includes(n.id);
                    return (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          setReadNotifIds((prev) =>
                            prev.includes(n.id) ? prev : [...prev, n.id]
                          );
                          n.onOpen();
                          setNotifOpen(false);
                        }}
                        className={`w-full px-4 py-3 text-left hover:bg-[#242d37] transition-colors flex items-start gap-3 ${
                          isRead ? 'opacity-70' : ''
                        }`}
                      >
                        <AlertTriangle
                          className={`w-4 h-4 shrink-0 mt-0.5 ${
                            n.severity === 'critical'
                              ? 'text-[#FF5C77]'
                              : n.severity === 'warning'
                              ? 'text-[#F5B041]'
                              : 'text-[#4db1ff]'
                          }`}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold text-white">{n.title}</div>
                          <div className="text-xs text-[#C8D1DB] mt-0.5 truncate">{n.detail}</div>
                          <div className="text-[11px] text-[#8FA3B8] mt-0.5">{n.meta}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Help (?) Icon Button + Popover */}
          <div className="relative" ref={helpRef}>
            <button
              type="button"
              onClick={() => setHelpOpen((v) => !v)}
              aria-label="Perfect Business QM Help"
              title="Help"
              className="h-9 w-9 flex items-center justify-center rounded-md text-[#C8D1DB] hover:text-white hover:bg-[#242d37] transition-colors"
            >
              <HelpCircle className="w-4 h-4" />
            </button>

            {helpOpen && (
              <div className="absolute right-0 mt-1.5 w-84 bg-[#1c2228] border border-[#2e3742] rounded-lg shadow-2xl p-4 z-50 space-y-3">
                <div className="flex items-center justify-between border-b border-[#2e3742] pb-2">
                  <div className="text-xs font-semibold text-white">
                    Perfect Business — QC Workflow Guide
                  </div>
                  <button
                    type="button"
                    onClick={() => setHelpOpen(false)}
                    className="text-[#8FA3B8] hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <ol className="space-y-2 text-xs text-[#C8D1DB] list-decimal list-inside">
                  <li>
                    <strong className="text-white">Master Data &amp; Planning:</strong> Configure
                    MICs (QS23), Edit Code Groups (QS41), Edit Selected Sets (QS51), Change
                    Sampling Procedure (QDV2), Plan 4/1, and Change Material (MM02).
                  </li>
                  <li>
                    <strong className="text-white">Goods Receipt (MIGO):</strong> Post 501/101
                    receipts to auto-create Inspection Lots.
                  </li>
                  <li>
                    <strong className="text-white">Parameter Entering (F1685):</strong> Quality
                    Technicians record pH &amp; Colour results.
                  </li>
                  <li>
                    <strong className="text-white">Approving App (QA11/QA32):</strong> Quality
                    Engineers make Usage Decisions, post stock movements, and print ISO COAs.
                  </li>
                </ol>
              </div>
            )}
          </div>

          {/* User Avatar (PP) Pill */}
          <div className="relative" ref={avatarRef}>
            <button
              type="button"
              onClick={() => setAvatarOpen((v) => !v)}
              title={`${currentRoleMeta.userName} (${currentRoleMeta.label})`}
              aria-label="User Profile"
              className="h-8 w-8 rounded-full bg-[#0070F2]/25 border border-[#4db1ff]/60 hover:border-[#4db1ff] text-[#4db1ff] text-xs font-semibold flex items-center justify-center transition-colors shrink-0"
            >
              {currentRoleMeta.initials}
            </button>

            {avatarOpen && (
              <div className="absolute right-0 mt-1.5 w-64 bg-[#1c2228] border border-[#2e3742] rounded-lg shadow-2xl p-3.5 z-50 space-y-3">
                <div className="flex items-center gap-3 pb-2.5 border-b border-[#2e3742]">
                  <div className="h-9 w-9 rounded-full bg-[#0070F2]/25 border border-[#4db1ff]/60 text-[#4db1ff] text-xs font-semibold flex items-center justify-center shrink-0">
                    {currentRoleMeta.initials}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white truncate">
                      {currentRoleMeta.userName}
                    </div>
                    <div className="text-[11px] text-[#98A6B5] truncate">
                      PBSS · Perfect Business
                    </div>
                  </div>
                </div>
                <div className="text-xs text-[#98A6B5] space-y-1">
                  <div className="flex justify-between">
                    <span>Active Plant</span>
                    <span className="font-mono-num text-white">{plant}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Business Role</span>
                    <span className="text-[#4db1ff] font-medium">{currentRoleMeta.label}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigateTo({ route: 'launchpad' });
                    setAvatarOpen(false);
                  }}
                  className="w-full px-3 py-1.5 rounded bg-[#232b34] hover:bg-[#2c3642] border border-[#2e3742] text-xs text-white font-medium"
                >
                  Open Launchpad Home
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Workspace Container */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Left Navigation Rail */}
        {railOpen && (
          <aside className="w-72 bg-[#161c22] border-r border-[#2e3742] flex flex-col justify-between shrink-0 min-h-0 no-print">
            <nav className="flex-1 p-3 space-y-4 overflow-y-auto">
              {/* Launchpad Home (Tiles) Entry */}
              <div className="pb-2 border-b border-[#2e3742]">
                <button
                  type="button"
                  onClick={() => navigateTo({ route: 'launchpad' })}
                  className={`w-full px-2.5 py-2 rounded-md flex items-center justify-between gap-2 text-left transition-colors ${
                    activeRoute === 'launchpad'
                      ? 'bg-[#0070F2]/20 text-[#4db1ff] font-medium border border-[#0070F2]/40'
                      : 'text-[#EAECEE] hover:bg-[#1c2228] hover:text-white border border-transparent'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <LayoutGrid
                      className={`w-4 h-4 shrink-0 ${
                        activeRoute === 'launchpad' ? 'text-[#4db1ff]' : 'text-[#8798AA]'
                      }`}
                    />
                    <span className="flex flex-col min-w-0">
                      <span className="text-[13px] leading-snug truncate">
                        Launchpad Home (Tiles)
                      </span>
                      <span className="text-[10.5px] text-[#7F91A4] leading-tight">
                        Perfect Business · App Finder
                      </span>
                    </span>
                  </span>
                </button>
              </div>

              {groups.map((group) => (
                <div key={group}>
                  <div className="px-2.5 mb-1.5 text-[11px] font-semibold tracking-wide text-[#8CA0B5]">
                    {group}
                  </div>
                  <div className="space-y-0.5">
                    {NAV_APPS.filter((a) => a.group === group).map((app) => {
                      const Icon = app.icon;
                      const active = activeRoute === app.id;
                      const countHint =
                        app.id === 'record-results'
                          ? openResultsCount
                          : app.id === 'usage-decisions'
                          ? openUDCount
                          : null;

                      return (
                        <button
                          key={app.id}
                          type="button"
                          onClick={() => navigateTo({ route: app.id })}
                          className={`w-full px-2.5 py-2 rounded-md flex items-start justify-between gap-2 text-left transition-colors ${
                            active
                              ? 'bg-[#0070F2]/18 text-[#4db1ff] font-medium'
                              : 'text-[#C8D1DB] hover:bg-[#1c2228] hover:text-white'
                          }`}
                        >
                          <span className="flex items-start gap-2.5 min-w-0">
                            <Icon
                              className={`w-4 h-4 shrink-0 mt-0.5 ${
                                active ? 'text-[#4db1ff]' : 'text-[#8798AA]'
                              }`}
                            />
                            <span className="min-w-0 flex flex-col">
                              <span className="text-[13px] leading-snug">
                                {app.shortLabel}
                              </span>
                              {app.subtitle && (
                                <span
                                  className={`text-[10.5px] leading-tight mt-0.5 truncate ${
                                    app.highlightSubtitle
                                      ? active
                                        ? 'text-[#7CC4FF] font-medium'
                                        : 'text-[#4db1ff]/90 font-medium'
                                      : 'text-[#7F91A4]'
                                  }`}
                                >
                                  {app.subtitle}
                                </span>
                              )}
                            </span>
                          </span>
                          {countHint !== null && countHint > 0 && (
                            <span className="font-mono-num text-[11px] text-[#98A6B5] shrink-0 mt-0.5">
                              {countHint}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </nav>

            {/* Bottom Utility Area */}
            <div className="p-3 border-t border-[#2e3742] space-y-2 shrink-0 bg-[#1c2228]/50">
              <div className="px-2 py-1 text-xs text-[#8FA3B8]">
                <div className="font-medium text-[#EAECEE]">{currentRoleMeta.userName}</div>
                <div className="mt-0.5 text-[11px]">
                  Plant · <span className="font-mono-num text-[#C8D1DB]">{plant}</span> ·{' '}
                  {currentRoleMeta.label}
                </div>
              </div>
              <button
                type="button"
                onClick={resetDemoData}
                className="w-full px-3 py-1.5 rounded-md border border-[#2e3742] hover:bg-[#242d37] text-xs text-[#98A6B5] hover:text-white flex items-center justify-center gap-1.5 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset LDPE Demo Data</span>
              </button>
            </div>
          </aside>
        )}

        {/* Right Main Viewport */}
        <div className="flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden">
          {/* Breadcrumb Sub-Bar */}
          <div className="shrink-0 bg-[#161c22] border-b border-[#2e3742] px-6 py-2 flex items-center justify-between gap-4 no-print">
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-1.5 text-xs text-[#98A6B5] overflow-x-auto"
            >
              {breadcrumbs.map((crumb, idx) => {
                const isLast = idx === breadcrumbs.length - 1;
                return (
                  <React.Fragment key={idx}>
                    {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-[#58687A] shrink-0" />}
                    {crumb.onClick && !isLast ? (
                      <button
                        type="button"
                        onClick={crumb.onClick}
                        className="hover:text-[#4db1ff] transition-colors whitespace-nowrap"
                      >
                        {crumb.label}
                      </button>
                    ) : (
                      <span
                        className={`whitespace-nowrap ${
                          isLast ? 'text-[#EAECEE] font-medium' : 'text-[#98A6B5]'
                        }`}
                      >
                        {crumb.label}
                      </span>
                    )}
                  </React.Fragment>
                );
              })}
            </nav>

            <div className="hidden sm:flex items-center gap-2 text-xs text-[#8FA3B8] shrink-0">
              <span>{currentApp.tcode}</span>
              <span aria-hidden="true">·</span>
              <span>Plant {plant}</span>
            </div>
          </div>

          {/* Main Screen Content */}
          <main
            id="fiori-main-scroll"
            className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden scroll-smooth p-6 bg-[#12171c]"
          >
            <div className="max-w-[1440px] mx-auto pb-8">{children}</div>
          </main>
        </div>
      </div>

      {/* Non-blocking Quartz Dark Message Toast Stack */}
      {toasts.length > 0 && (
        <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-md no-print">
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className="bg-[#1c2228] border border-[#3a4654] rounded-lg shadow-2xl p-3.5 flex items-start gap-3"
            >
              <div className="flex-1 min-w-0">
                <div
                  className={`text-sm font-semibold ${
                    toast.type === 'success'
                      ? 'text-[#5DC122]'
                      : toast.type === 'error'
                      ? 'text-[#FF5C77]'
                      : toast.type === 'warning'
                      ? 'text-[#F5B041]'
                      : 'text-[#4db1ff]'
                  }`}
                >
                  {toast.title}
                </div>
                {toast.detail && (
                  <div className="text-xs text-[#C8D1DB] mt-0.5 leading-relaxed">
                    {toast.detail}
                  </div>
                )}
                {toast.actionLabel && toast.onAction && (
                  <button
                    type="button"
                    onClick={() => {
                      toast.onAction?.();
                      dismissToast(toast.id);
                    }}
                    className="mt-2 text-xs font-medium text-[#4db1ff] hover:underline"
                  >
                    {toast.actionLabel} →
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="text-[#8FA3B8] hover:text-white p-0.5"
                aria-label="Dismiss notification"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
