import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  ClipboardList,
  Database,
  FileCheck2,
  FileSpreadsheet,
  GitBranch,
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

export type NavGroupId =
  | '1. QM Parameter & Master Data'
  | '2. Goods Receipt Trigger'
  | '3. Parameter Entering App (Quality Technician)'
  | '4. Approving App (Quality Engineer) & Outputs';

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
  {
    id: 'master-chars',
    stepNo: '01',
    label: 'Master Inspection Characteristics (MIC)',
    shortLabel: 'Master Inspection Chars (MIC)',
    subtitle: 'QS21 / QS23',
    tcode: 'QS21 / QS23',
    group: '1. QM Parameter & Master Data',
    icon: SlidersHorizontal,
  },
  {
    id: 'catalogs-sampling',
    stepNo: '02',
    label: 'Catalogs & Sampling Procedures',
    shortLabel: 'Catalogs & Sampling Procedures',
    subtitle: 'QS41 / QS51 / QDV1',
    tcode: 'QS41 / QS51 / QDV1',
    group: '1. QM Parameter & Master Data',
    icon: BookOpen,
  },
  {
    id: 'inspection-plans',
    stepNo: '03',
    label: 'Manage Inspection Plans',
    shortLabel: 'Manage Inspection Plans',
    subtitle: '4/1 LDPE Inspection Plan',
    tcode: 'QP03 / F3788',
    group: '1. QM Parameter & Master Data',
    icon: ClipboardList,
  },
  {
    id: 'material-master',
    stepNo: '04',
    label: 'Material Master — QM View (MM02)',
    shortLabel: 'Material Master — QM View',
    subtitle: 'MM02 · RM000021',
    tcode: 'MM02 / MM03',
    group: '1. QM Parameter & Master Data',
    icon: Database,
  },
  {
    id: 'migo',
    stepNo: '05',
    label: 'Post Goods Movement (MIGO)',
    shortLabel: 'Post Goods Movement (MIGO)',
    subtitle: '501 / 101',
    tcode: 'MIGO 501/101',
    group: '2. Goods Receipt Trigger',
    icon: PackagePlus,
  },
  {
    id: 'tech-overview',
    stepNo: '06',
    label: 'Quality Technician Overview',
    shortLabel: 'Quality Technician Overview',
    tcode: 'F2360',
    group: '3. Parameter Entering App (Quality Technician)',
    icon: Activity,
  },
  {
    id: 'record-results',
    stepNo: '07',
    label: 'Record Inspection Results',
    shortLabel: 'Record Inspection Results',
    subtitle: 'Parameter Entering App · F1685',
    highlightSubtitle: true,
    tcode: 'QE51N / F1685',
    group: '3. Parameter Entering App (Quality Technician)',
    icon: ClipboardCheck,
  },
  {
    id: 'engineer-overview',
    stepNo: '08',
    label: 'Quality Engineer Overview',
    shortLabel: 'Quality Engineer Overview',
    tcode: 'F2361',
    group: '4. Approving App (Quality Engineer) & Outputs',
    icon: BarChart3,
  },
  {
    id: 'usage-decisions',
    stepNo: '09',
    label: 'Manage Usage Decisions',
    shortLabel: 'Manage Usage Decisions',
    subtitle: 'Approving App · QA11/QA32',
    highlightSubtitle: true,
    tcode: 'QA11 / QA32',
    group: '4. Approving App (Quality Engineer) & Outputs',
    icon: FileSpreadsheet,
  },
  {
    id: 'material-documents',
    stepNo: '10',
    label: 'Material Documents & Process Flow',
    shortLabel: 'Material Documents & Flow',
    tcode: 'MIGO / F1077',
    group: '4. Approving App (Quality Engineer) & Outputs',
    icon: GitBranch,
  },
  {
    id: 'inspection-lots',
    stepNo: '11',
    label: 'Manage Inspection Lots & COA',
    shortLabel: 'Manage Inspection Lots & COA',
    tcode: 'QA32 / F2343',
    group: '4. Approving App (Quality Engineer) & Outputs',
    icon: FileCheck2,
  },
];

const ROLE_OPTIONS: { value: UserRole; label: string; userName: string; desc: string }[] = [
  { value: 'ALL', label: 'All Roles', userName: 'SAP QM Admin', desc: 'Unrestricted end-to-end simulation' },
  { value: 'TECHNICIAN', label: 'Quality Technician', userName: 'Kasun Jayawardena', desc: 'Lab results entry (UD read-only)' },
  { value: 'ENGINEER', label: 'Quality Engineer', userName: 'Chanaka Gunasekera', desc: 'Plans & UD release (Lab entry locked)' },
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
    masterChars,
    plans,
    lots,
    materialDocs,
    toasts,
    dismissToast,
    resetDemoData,
  } = useQM();

  const [railOpen, setRailOpen] = useState(true);
  const [appMenuOpen, setAppMenuOpen] = useState(false);
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  const appMenuRef = useRef<HTMLDivElement>(null);
  const roleMenuRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (appMenuRef.current && !appMenuRef.current.contains(e.target as Node)) {
        setAppMenuOpen(false);
      }
      if (roleMenuRef.current && !roleMenuRef.current.contains(e.target as Node)) {
        setRoleMenuOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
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

  const currentApp = NAV_APPS.find((a) => a.id === activeRoute) ?? NAV_APPS[0];
  const currentRoleMeta = ROLE_OPTIONS.find((r) => r.value === role) ?? ROLE_OPTIONS[0];

  const openResultsCount = useMemo(
    () => lots.filter((l) => l.resultsStatus !== 'Completed').length,
    [lots]
  );
  const openUDCount = useMemo(() => lots.filter((l) => !l.udMade).length, [lots]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const matches: { category: string; title: string; subtitle: string; onSelect: () => void }[] = [];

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

    if ('qs41'.includes(q) || 'qs51'.includes(q) || 'qdv1'.includes(q) || 'rm01'.includes(q) || 'ud05'.includes(q) || 'z_test_1'.includes(q)) {
      matches.push({
        category: 'Catalogs & Sampling Procedures',
        title: 'Catalogs (RM01 / UD05) & Sampling (Z_TEST_1)',
        subtitle: 'QS41 / QS51 / QDV1 · Plant 1100',
        onSelect: () => navigateTo({ route: 'catalogs-sampling' }),
      });
    }

    return matches.slice(0, 8);
  }, [searchQuery, masterChars, plans, lots, materialDocs, navigateTo]);

  const groups: NavGroupId[] = [
    '1. QM Parameter & Master Data',
    '2. Goods Receipt Trigger',
    '3. Parameter Entering App (Quality Technician)',
    '4. Approving App (Quality Engineer) & Outputs',
  ];

  return (
    <div className="h-screen overflow-hidden flex flex-col bg-[#12171C] text-[#EAECEE]">
      {/* Top SAP Fiori Launchpad Shell Bar */}
      <header className="shrink-0 z-40 h-14 bg-[#1A2129] border-b border-[#2A3441] px-4 flex items-center justify-between gap-4 no-print">
        {/* Left: Hamburger + SAP Brand + App Switcher Dropdown */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setRailOpen((v) => !v)}
            aria-label="Toggle Navigation Rail"
            className="h-9 w-9 flex items-center justify-center rounded-md text-[#98A6B5] hover:text-white hover:bg-[#242E3A] transition-colors shrink-0"
          >
            <Menu className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => navigateTo({ route: 'inspection-plans', selectedPlanId: '' })}
            className="flex items-center gap-2.5 shrink-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4DB1FF] rounded"
          >
            {/* Authentic SAP Geometric Trapezoid Mark */}
            <svg width="42" height="22" viewBox="0 0 64 32" fill="none" aria-hidden="true" className="shrink-0">
              <path d="M0 0H64L32 32H0V0Z" fill="#0070F2" />
              <text
                x="7"
                y="21"
                fill="#FFFFFF"
                fontFamily="Plus Jakarta Sans, sans-serif"
                fontWeight="700"
                fontSize="15"
                letterSpacing="0.5"
              >
                SAP
              </text>
            </svg>
            <span className="font-display font-semibold text-sm text-white whitespace-nowrap hidden xl:inline">
              S/4HANA Cloud — QC Module Wireframe
            </span>
          </button>

          <span className="h-5 w-px bg-[#2E3A48] hidden sm:inline-block shrink-0" />

          {/* Current App Dropdown Switcher */}
          <div className="relative" ref={appMenuRef}>
            <button
              type="button"
              onClick={() => setAppMenuOpen((v) => !v)}
              className="h-9 px-3 rounded-md bg-[#222B36] hover:bg-[#2A3543] border border-[#324050] flex items-center gap-2 text-sm font-medium text-white transition-colors whitespace-nowrap"
            >
              <span className="truncate max-w-[180px] sm:max-w-[240px]">{currentApp.label}</span>
              <ChevronDown className="w-4 h-4 text-[#98A6B5] shrink-0" />
            </button>

            {appMenuOpen && (
              <div className="absolute left-0 mt-1.5 w-80 bg-[#1B232D] border border-[#344254] rounded-lg shadow-2xl py-1.5 z-50">
                <div className="px-3 py-1.5 text-xs font-medium text-[#98A6B5] border-b border-[#2A3441]">
                  Quality Management Apps (LDPE 4/1 Workflow)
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
                          ? 'bg-[#0070F2]/15 text-[#4DB1FF]'
                          : 'text-[#DCE2E8] hover:bg-[#242F3D]'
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

        {/* Center/Right: Global Search + Plant Context + Role Switcher */}
        <div className="flex items-center gap-3 shrink-0">
          {/* Global Search */}
          <div className="relative hidden md:block w-60 lg:w-72" ref={searchRef}>
            <Search className="w-4 h-4 text-[#8FA3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Plan 4/1, Lot, Batch, Doc..."
              className="w-full h-9 pl-9 pr-8 rounded-md bg-[#12171C] border border-[#2F3B49] text-sm text-white placeholder-[#7B8B9C] focus:outline-none focus:border-[#4DB1FF] transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8FA3B8] hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}

            {searchFocused && searchQuery.trim() && (
              <div className="absolute right-0 mt-1.5 w-96 bg-[#1B232D] border border-[#344254] rounded-lg shadow-2xl overflow-hidden z-50">
                <div className="px-3 py-2 text-xs text-[#98A6B5] border-b border-[#2A3441] flex justify-between">
                  <span>Enterprise QM Search</span>
                  <span className="font-mono-num">{searchResults.length} results</span>
                </div>
                {searchResults.length === 0 ? (
                  <div className="px-4 py-6 text-center text-sm text-[#8FA3B8]">
                    No matching Plans, Lots, Batches, or Material Documents.
                  </div>
                ) : (
                  <div className="max-h-80 overflow-y-auto divide-y divide-[#25303D]">
                    {searchResults.map((res, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          res.onSelect();
                          setSearchFocused(false);
                          setSearchQuery('');
                        }}
                        className="w-full px-3.5 py-2.5 text-left hover:bg-[#242F3D] transition-colors"
                      >
                        <div className="text-[11px] font-medium text-[#4DB1FF]">{res.category}</div>
                        <div className="text-sm font-medium text-white truncate">{res.title}</div>
                        <div className="text-xs text-[#98A6B5] truncate">{res.subtitle}</div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Plant Context Selector */}
          <div className="hidden lg:flex items-center gap-2 bg-[#141A21] border border-[#2C3745] rounded-md px-2.5 h-9">
            <span className="text-xs text-[#8FA3B8] whitespace-nowrap">Plant</span>
            <select
              value={plant}
              onChange={(e) => setPlant(e.target.value)}
              aria-label="Plant Context"
              className="bg-transparent text-xs font-medium text-[#EAECEE] focus:outline-none cursor-pointer pr-1"
            >
              {PLANTS.map((pl) => (
                <option key={pl.code} value={pl.code} className="bg-[#1B232D] text-white">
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
              className="h-9 px-3 rounded-md bg-[#222B36] hover:bg-[#2A3543] border border-[#324050] flex items-center gap-2 text-xs font-medium text-white transition-colors whitespace-nowrap"
            >
              <ShieldCheck className="w-4 h-4 text-[#4DB1FF] shrink-0" />
              <span>{currentRoleMeta.label}</span>
              <ChevronDown className="w-3.5 h-3.5 text-[#98A6B5] shrink-0" />
            </button>

            {roleMenuOpen && (
              <div className="absolute right-0 mt-1.5 w-72 bg-[#1B232D] border border-[#344254] rounded-lg shadow-2xl py-1.5 z-50">
                <div className="px-3 py-2 border-b border-[#2A3441]">
                  <div className="text-xs font-semibold text-white">Role-Based Segregation of Duties</div>
                  <div className="text-[11px] text-[#8FA3B8] mt-0.5">
                    Switch SAP Fiori business role to test authorization controls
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
                        selected ? 'bg-[#0070F2]/15' : 'hover:bg-[#242F3D]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className={`text-sm font-medium ${selected ? 'text-[#4DB1FF]' : 'text-white'}`}>
                          {opt.label}
                        </span>
                        {selected && <CheckCircle2 className="w-4 h-4 text-[#4DB1FF]" />}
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
        </div>
      </header>

      {/* Main Workspace Container */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Left Navigation Rail */}
        {railOpen && (
          <aside className="w-72 bg-[#161D25] border-r border-[#2A3441] flex flex-col justify-between shrink-0 min-h-0 no-print">
            <nav className="flex-1 p-3 space-y-4 overflow-y-auto">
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
                              ? 'bg-[#0070F2]/18 text-[#4DB1FF] font-medium'
                              : 'text-[#C8D1DB] hover:bg-[#1F2935] hover:text-white'
                          }`}
                        >
                          <span className="flex items-start gap-2.5 min-w-0">
                            <Icon
                              className={`w-4 h-4 shrink-0 mt-0.5 ${
                                active ? 'text-[#4DB1FF]' : 'text-[#8798AA]'
                              }`}
                            />
                            <span className="min-w-0 flex flex-col">
                              <span className="text-[13px] leading-snug truncate">
                                {app.shortLabel}
                              </span>
                              {app.subtitle && (
                                <span
                                  className={`text-[10.5px] leading-tight mt-0.5 truncate ${
                                    app.highlightSubtitle
                                      ? active
                                        ? 'text-[#7CC4FF] font-medium'
                                        : 'text-[#4DB1FF]/90 font-medium'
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
            <div className="p-3 border-t border-[#26313E] space-y-2 shrink-0">
              <div className="px-2 py-1 text-xs text-[#8FA3B8]">
                <div className="font-medium text-[#D1D9E2]">{currentRoleMeta.userName}</div>
                <div className="mt-0.5 text-[11px]">
                  Plant {plant} · {currentRoleMeta.label}
                </div>
              </div>
              <button
                type="button"
                onClick={resetDemoData}
                className="w-full px-3 py-1.5 rounded-md border border-[#2E3A48] hover:bg-[#222C38] text-xs text-[#98A6B5] hover:text-white flex items-center justify-center gap-1.5 transition-colors"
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
          <div className="shrink-0 bg-[#151C24] border-b border-[#26313E] px-6 py-2 flex items-center justify-between gap-4 no-print">
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-[#98A6B5] overflow-x-auto">
              {breadcrumbs.map((crumb, idx) => {
                const isLast = idx === breadcrumbs.length - 1;
                return (
                  <React.Fragment key={idx}>
                    {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-[#58687A] shrink-0" />}
                    {crumb.onClick && !isLast ? (
                      <button
                        type="button"
                        onClick={crumb.onClick}
                        className="hover:text-[#4DB1FF] transition-colors whitespace-nowrap"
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
            className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden scroll-smooth p-6"
          >
            <div className="max-w-[1440px] mx-auto pb-8">{children}</div>
          </main>
        </div>
      </div>

      {/* Non-blocking SAP Message Toast Stack */}
      {toasts.length > 0 && (
        <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-md no-print">
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className="bg-[#1E2834] border border-[#394A5E] rounded-lg shadow-2xl p-3.5 flex items-start gap-3"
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
                      : 'text-[#4DB1FF]'
                  }`}
                >
                  {toast.title}
                </div>
                {toast.detail && (
                  <div className="text-xs text-[#C8D1DB] mt-0.5 leading-relaxed">{toast.detail}</div>
                )}
                {toast.actionLabel && toast.onAction && (
                  <button
                    type="button"
                    onClick={() => {
                      toast.onAction?.();
                      dismissToast(toast.id);
                    }}
                    className="mt-2 text-xs font-medium text-[#4DB1FF] hover:underline"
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
