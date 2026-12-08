import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  FileSpreadsheet,
  Layers,
  ShieldAlert,
} from 'lucide-react';
import { useQM } from '../context/QMContext';
import { LOTS_WITHOUT_INSPECTION_PLAN } from '../data/initialData';

type PeriodFilter = 'Today' | 'Last 7 Days' | 'Last 30 Days' | 'Last 90 Days';
type ViolationGroupBy = 'By Work Center' | 'By Material' | 'By Characteristic';

export const EngineerOverviewScreen: React.FC = () => {
  const { lots, plant: globalPlant, setBreadcrumbs, navigateTo } = useQM();
  const [filterPlant, setFilterPlant] = useState(globalPlant);
  const [hoveredSegment, setHoveredSegment] = useState<string | null>(null);

  // Interactive per-card Fiori OVP selectors
  const [defectsPeriod, setDefectsPeriod] = useState<PeriodFilter>('Today');
  const [topMatPeriod, setTopMatPeriod] = useState<PeriodFilter>('Today');
  const [topDefPeriod, setTopDefPeriod] = useState<PeriodFilter>('Today');
  const [violationGroupBy, setViolationGroupBy] = useState<ViolationGroupBy>('By Work Center');

  useEffect(() => {
    setFilterPlant(globalPlant);
  }, [globalPlant]);

  useEffect(() => {
    setBreadcrumbs([
      { label: 'Quality Engineer Overview (F2361)' },
      { label: `Plant ${filterPlant}` },
    ]);
  }, [filterPlant, setBreadcrumbs]);

  const scopedLots = useMemo(
    () => lots.filter((l) => !filterPlant || l.plant === filterPlant),
    [lots, filterPlant]
  );

  // Live state deltas synced onto SAP Plant 1100 baseline (96 open UD lots: 86 Not Started, 2 In Process, 0 Violations, 8 Completed)
  const liveNotStarted = scopedLots.filter((l) => !l.udMade && l.resultsStatus === 'Not Started').length;
  const liveInProcess = scopedLots.filter((l) => !l.udMade && l.resultsStatus === 'In Process').length;
  const liveCompletedViolations = scopedLots.filter(
    (l) =>
      !l.udMade &&
      l.resultsStatus === 'Completed' &&
      l.characteristics.some((c) => c.valuation === 'Rejected')
  ).length;
  const liveCompletedClean = scopedLots.filter(
    (l) =>
      !l.udMade &&
      l.resultsStatus === 'Completed' &&
      !l.characteristics.some((c) => c.valuation === 'Rejected')
  ).length;

  // Baseline counts from Plant 1100 operational backlog adjusted live by user actions on the demo lots
  // Initial demo lots have 3 Not Started, 1 In Process, 0 Completed-without-UD (Lot 250 already has UD)
  const donutNotStarted = Math.max(0, 86 + (liveNotStarted - 3));
  const donutInProcess = Math.max(0, 2 + (liveInProcess - 1));
  const donutViolations = Math.max(0, liveCompletedViolations);
  const donutCompleted = Math.max(0, 8 + liveCompletedClean);
  const totalWithoutUD = donutNotStarted + donutInProcess + donutViolations + donutCompleted;

  // Donut chart geometry (r=46, C = 2*PI*46 ≈ 289.03)
  const C = 2 * Math.PI * 46;
  const denom = Math.max(totalWithoutUD, 1);
  const segNotStarted = (donutNotStarted / denom) * C;
  const segInProcess = (donutInProcess / denom) * C;
  const segViolations = (donutViolations / denom) * C;
  const segCompleted = (donutCompleted / denom) * C;

  // Card 3: Inspection Lots Ready for Usage Decision (6 of 6)
  const readyForUDRows = useMemo(() => {
    const liveReady = scopedLots
      .filter((l) => !l.udMade && l.resultsStatus === 'Completed')
      .map((l) => ({
        lotNumber: l.lotNumber,
        material: `${l.materialCode} — ${l.materialDesc}`,
        batch: l.batch,
        qty: `${l.lotQty.toLocaleString()} ${l.uom}`,
        clickable: true,
      }));
    const baselineReady = [
      { lotNumber: '50000000251', material: 'RM000021 — LDPE', batch: '0000001189', qty: '800 PC', clickable: true },
      { lotNumber: '10000000406', material: 'RM000002 — SUGAR', batch: '0000001042', qty: '500 KG', clickable: true },
      { lotNumber: '50000000202', material: 'RM000021 — LDPE', batch: '0000000991', qty: '600 PC', clickable: true },
      { lotNumber: '50000000255', material: 'RM000112 — FRUIT MELON', batch: '0000001194', qty: '300 KG', clickable: true },
      { lotNumber: '50000000248', material: 'FG000208 — EDIN TOMATO KETCHUP 15G', batch: '0000001180', qty: '2,400 PC', clickable: false },
      { lotNumber: '50000000246', material: 'RM000021 — LDPE', batch: '0000001175', qty: '400 PC', clickable: false },
    ];
    const merged = [...liveReady];
    baselineReady.forEach((b) => {
      if (!merged.some((m) => m.lotNumber === b.lotNumber)) {
        merged.push(b);
      }
    });
    return merged.slice(0, 6);
  }, [scopedLots]);

  // Period-reactive defect counts
  const liveCustomDefectsToday = scopedLots.reduce(
    (sum, l) => sum + l.defects.filter((d) => d.date === '2026-12-08' && d.id !== 'DEF-9012').length,
    0
  );
  const defectsCountByPeriod: Record<PeriodFilter, number> = {
    Today: liveCustomDefectsToday,
    'Last 7 Days': 2 + liveCustomDefectsToday,
    'Last 30 Days': 5 + liveCustomDefectsToday,
    'Last 90 Days': 11 + liveCustomDefectsToday,
  };

  const topDefectiveMaterialsByPeriod: Record<
    PeriodFilter,
    { code: string; name: string; count: number; pct: number }[]
  > = {
    Today:
      liveCustomDefectsToday > 0
        ? [{ code: 'RM000021', name: 'LDPE', count: liveCustomDefectsToday, pct: 100 }]
        : [],
    'Last 7 Days': [
      { code: 'RM000021', name: 'LDPE', count: 1 + liveCustomDefectsToday, pct: 60 },
      { code: 'RM000002', name: 'SUGAR', count: 1, pct: 40 },
    ],
    'Last 30 Days': [
      { code: 'RM000021', name: 'LDPE', count: 3 + liveCustomDefectsToday, pct: 52 },
      { code: 'RM000002', name: 'SUGAR', count: 2, pct: 34 },
      { code: 'RM000112', name: 'FRUIT MELON', count: 1, pct: 14 },
    ],
    'Last 90 Days': [
      { code: 'RM000021', name: 'LDPE', count: 5 + liveCustomDefectsToday, pct: 46 },
      { code: 'RM000002', name: 'SUGAR', count: 4, pct: 36 },
      { code: 'RM000112', name: 'FRUIT MELON', count: 2, pct: 18 },
    ],
  };

  const topDefectsByPeriod: Record<
    PeriodFilter,
    { code: string; label: string; count: number; severity: string }[]
  > = {
    Today:
      liveCustomDefectsToday > 0
        ? [
            {
              code: 'RM01 / UNSA',
              label: 'New Defect Logged Today',
              count: liveCustomDefectsToday,
              severity: 'Minor',
            },
          ]
        : [],
    'Last 7 Days': [
      { code: 'RM01 / UNSA', label: 'Colour Tint Discoloration', count: 1 + liveCustomDefectsToday, severity: 'Minor' },
      { code: 'QM01 / OOS', label: 'pH Out of Specification', count: 1, severity: 'Major' },
    ],
    'Last 30 Days': [
      { code: 'RM01 / UNSA', label: 'Colour Tint Discoloration', count: 3 + liveCustomDefectsToday, severity: 'Minor' },
      { code: 'SUG1 / ICUMSA_HI', label: 'ICUMSA Colour > 45 IU', count: 2, severity: 'Major' },
      { code: 'QM01 / OOS', label: 'pH Out of Specification', count: 1, severity: 'Major' },
    ],
    'Last 90 Days': [
      { code: 'RM01 / UNSA', label: 'Colour Tint Discoloration', count: 5 + liveCustomDefectsToday, severity: 'Minor' },
      { code: 'SUG1 / ICUMSA_HI', label: 'ICUMSA Colour > 45 IU', count: 4, severity: 'Major' },
      { code: 'QM01 / OOS', label: 'pH Out of Specification', count: 2, severity: 'Major' },
    ],
  };

  const violationRowsByMode: Record<
    ViolationGroupBy,
    { label: string; sub: string; count: number }[]
  > = {
    'By Work Center': [
      { label: 'QCLAB-01', sub: 'Padukka Central QC Lab', count: 0 },
      { label: 'QCLAB-02', sub: 'Microbiology & Fresh Lab', count: 0 },
    ],
    'By Material': [
      { label: 'RM000021 — LDPE', sub: 'Plan 4/1 (pH & Colour)', count: 0 },
      { label: 'RM000002 — SUGAR', sub: 'Plan 5/1 (ICUMSA)', count: 0 },
    ],
    'By Characteristic': [
      { label: 'PH_VALUE', sub: 'Spec 5.00 .. 8.00 pH', count: 0 },
      { label: 'ICUMSA', sub: 'Spec 10.0 .. 45.0 IU', count: 0 },
    ],
  };

  const qualityTasksByPlannedEnd = [
    { label: 'Overdue', count: 2, color: '#FF5C77', pct: 33 },
    { label: 'Today', count: 1, color: '#F5B041', pct: 17 },
    { label: 'Upcoming', count: 3, color: '#4DB1FF', pct: 50 },
  ];

  const periodOptions: PeriodFilter[] = ['Today', 'Last 7 Days', 'Last 30 Days', 'Last 90 Days'];

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-white">Quality Engineer Overview</h1>
          <p className="text-xs text-[#98A6B5] mt-1">
            Fiori App F2361 · SAP S/4HANA Overview Page (11 Analytical Cards) — Plant {filterPlant}
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigateTo({ route: 'inspection-plans', selectedPlanId: '4/1' })}
            className="px-3.5 py-2 rounded-md border border-[#394759] hover:bg-[#242F3D] text-xs font-medium text-[#DCE2E8] flex items-center gap-1.5 whitespace-nowrap"
          >
            <ClipboardList className="w-3.5 h-3.5 text-[#4DB1FF]" />
            <span>Manage Plans</span>
          </button>
          <button
            type="button"
            onClick={() => navigateTo({ route: 'usage-decisions' })}
            className="px-4 py-2 rounded-md bg-[#0070F2] hover:bg-[#1B80F5] text-white text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Manage Usage Decisions</span>
          </button>
        </div>
      </div>

      {/* Global OVP Filter Bar */}
      <div className="bg-[#1B232D] border border-[#2A3441] rounded-lg p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <label className="text-xs text-[#98A6B5]">Plant</label>
          <input
            type="text"
            value={filterPlant}
            onChange={(e) => setFilterPlant(e.target.value)}
            className="w-24 h-8 px-2.5 rounded bg-[#12171C] border border-[#324050] font-mono-num text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
          />
          <span className="text-xs text-[#8FA3B8]">General Plant - Padukka</span>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs text-[#98A6B5]">
          <span>
            Without UD: <strong className="font-mono-num text-white">{totalWithoutUD}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Ready for UD: <strong className="font-mono-num text-[#5DC122]">{readyForUDRows.length}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Without Plan: <strong className="font-mono-num text-[#F5B041]">19</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Action Limit Violations: <strong className="font-mono-num text-[#5DC122]">0</strong>
          </span>
        </div>
      </div>

      {/* FULL 11-CARD SAP FIORI OVP GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {/* CARD 1: Inspection Lots Without Inspection Plan (3 of 19) */}
        <div className="bg-[#1B232D] border border-[#2A3441] rounded-lg p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#25303D]">
              <div>
                <h2 className="text-sm font-semibold text-white">
                  Inspection Lots Without Inspection Plan
                </h2>
                <p className="text-xs text-[#98A6B5] mt-0.5">Missing task list assignment</p>
              </div>
              <span className="font-mono-num text-xs font-medium text-[#98A6B5] whitespace-nowrap">
                3 of 19
              </span>
            </div>

            <div className="mt-2 divide-y divide-[#25303D]">
              {LOTS_WITHOUT_INSPECTION_PLAN.map((item) => (
                <button
                  key={item.lotNumber}
                  type="button"
                  onClick={() => navigateTo({ route: 'inspection-plans' })}
                  className="w-full py-2.5 flex items-center justify-between text-left hover:bg-[#222C38] px-2 -mx-2 rounded transition-colors"
                >
                  <div className="min-w-0 pr-2">
                    <div className="font-mono-num text-xs font-semibold text-[#4DB1FF]">
                      {item.lotNumber}
                    </div>
                    <div className="text-xs font-medium text-white truncate">
                      {item.materialDesc}
                    </div>
                    <div className="text-[11px] text-[#8FA3B8]">
                      {item.materialCode} · Plant {item.plant} · {item.createdDate}
                    </div>
                  </div>
                  <div className="text-right font-mono-num text-xs text-[#DCE2E8] shrink-0">
                    {item.lotQty.toLocaleString()} {item.uom}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigateTo({ route: 'inspection-plans' })}
            className="mt-3 pt-2.5 border-t border-[#25303D] text-xs font-medium text-[#4DB1FF] hover:underline flex items-center justify-between"
          >
            <span>Assign Plan in Manage Inspection Plans</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* CARD 2: Inspection Lots Without Usage Decision (96 — Interactive Donut) */}
        <div className="bg-[#1B232D] border border-[#2A3441] rounded-lg p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#25303D]">
              <div>
                <h2 className="text-sm font-semibold text-white">
                  Inspection Lots Without Usage Decision
                </h2>
                <p className="text-xs text-[#98A6B5] mt-0.5">
                  By results recording status · Click to drill down
                </p>
              </div>
              <div className="text-right shrink-0">
                <div className="font-mono-num text-2xl font-semibold text-white leading-none">
                  {totalWithoutUD}
                </div>
                <div className="text-[10px] text-[#8FA3B8] mt-0.5">Inspection Lots</div>
              </div>
            </div>

            <div className="my-4 flex items-center justify-center gap-5">
              <svg width="120" height="120" viewBox="0 0 120 120" className="shrink-0 -rotate-90">
                <circle cx="60" cy="60" r="46" fill="none" stroke="#25303D" strokeWidth="14" />
                <circle
                  cx="60"
                  cy="60"
                  r="46"
                  fill="none"
                  stroke="#4DB1FF"
                  strokeWidth={hoveredSegment === 'Not Started' ? 17 : 14}
                  strokeDasharray={`${segNotStarted} ${C}`}
                  strokeDashoffset={0}
                  className="cursor-pointer transition-all"
                  onMouseEnter={() => setHoveredSegment('Not Started')}
                  onMouseLeave={() => setHoveredSegment(null)}
                  onClick={() => navigateTo({ route: 'usage-decisions' })}
                />
                <circle
                  cx="60"
                  cy="60"
                  r="46"
                  fill="none"
                  stroke="#F5B041"
                  strokeWidth={hoveredSegment === 'In Process' ? 17 : 14}
                  strokeDasharray={`${segInProcess} ${C}`}
                  strokeDashoffset={-segNotStarted}
                  className="cursor-pointer transition-all"
                  onMouseEnter={() => setHoveredSegment('In Process')}
                  onMouseLeave={() => setHoveredSegment(null)}
                  onClick={() => navigateTo({ route: 'usage-decisions' })}
                />
                {donutViolations > 0 && (
                  <circle
                    cx="60"
                    cy="60"
                    r="46"
                    fill="none"
                    stroke="#FF5C77"
                    strokeWidth={hoveredSegment === 'Violations' ? 17 : 14}
                    strokeDasharray={`${segViolations} ${C}`}
                    strokeDashoffset={-(segNotStarted + segInProcess)}
                    className="cursor-pointer transition-all"
                    onMouseEnter={() => setHoveredSegment('Violations')}
                    onMouseLeave={() => setHoveredSegment(null)}
                    onClick={() => navigateTo({ route: 'usage-decisions' })}
                  />
                )}
                <circle
                  cx="60"
                  cy="60"
                  r="46"
                  fill="none"
                  stroke="#5DC122"
                  strokeWidth={hoveredSegment === 'Completed' ? 17 : 14}
                  strokeDasharray={`${segCompleted} ${C}`}
                  strokeDashoffset={-(segNotStarted + segInProcess + segViolations)}
                  className="cursor-pointer transition-all"
                  onMouseEnter={() => setHoveredSegment('Completed')}
                  onMouseLeave={() => setHoveredSegment(null)}
                  onClick={() => navigateTo({ route: 'usage-decisions' })}
                />
                <text
                  x="60"
                  y="65"
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontSize="19"
                  fontWeight="600"
                  className="font-mono-num"
                  transform="rotate(90 60 60)"
                >
                  {totalWithoutUD}
                </text>
              </svg>

              <div className="space-y-2 text-xs flex-1 min-w-0">
                <button
                  type="button"
                  onMouseEnter={() => setHoveredSegment('Not Started')}
                  onMouseLeave={() => setHoveredSegment(null)}
                  onClick={() => navigateTo({ route: 'usage-decisions' })}
                  className="w-full flex items-center justify-between gap-2 text-left hover:text-white"
                >
                  <span className="flex items-center gap-2 text-[#DCE2E8] truncate">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#4DB1FF] shrink-0" />
                    <span className="truncate">Not Started</span>
                  </span>
                  <span className="font-mono-num font-semibold text-white shrink-0">
                    {donutNotStarted}
                  </span>
                </button>
                <button
                  type="button"
                  onMouseEnter={() => setHoveredSegment('In Process')}
                  onMouseLeave={() => setHoveredSegment(null)}
                  onClick={() => navigateTo({ route: 'usage-decisions' })}
                  className="w-full flex items-center justify-between gap-2 text-left hover:text-white"
                >
                  <span className="flex items-center gap-2 text-[#DCE2E8] truncate">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#F5B041] shrink-0" />
                    <span className="truncate">In Process</span>
                  </span>
                  <span className="font-mono-num font-semibold text-white shrink-0">
                    {donutInProcess}
                  </span>
                </button>
                <button
                  type="button"
                  onMouseEnter={() => setHoveredSegment('Violations')}
                  onMouseLeave={() => setHoveredSegment(null)}
                  onClick={() => navigateTo({ route: 'usage-decisions' })}
                  className="w-full flex items-center justify-between gap-2 text-left hover:text-white"
                >
                  <span className="flex items-center gap-2 text-[#DCE2E8] truncate">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#FF5C77] shrink-0" />
                    <span className="truncate">Completed with Violations</span>
                  </span>
                  <span className="font-mono-num font-semibold text-white shrink-0">
                    {donutViolations}
                  </span>
                </button>
                <button
                  type="button"
                  onMouseEnter={() => setHoveredSegment('Completed')}
                  onMouseLeave={() => setHoveredSegment(null)}
                  onClick={() => navigateTo({ route: 'usage-decisions' })}
                  className="w-full flex items-center justify-between gap-2 text-left hover:text-white"
                >
                  <span className="flex items-center gap-2 text-[#DCE2E8] truncate">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#5DC122] shrink-0" />
                    <span className="truncate">Completed</span>
                  </span>
                  <span className="font-mono-num font-semibold text-white shrink-0">
                    {donutCompleted}
                  </span>
                </button>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigateTo({ route: 'usage-decisions' })}
            className="mt-2 pt-2.5 border-t border-[#25303D] text-xs font-medium text-[#4DB1FF] hover:underline flex items-center justify-between"
          >
            <span>Open Manage Usage Decisions</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* CARD 3: Inspection Lots Ready for Usage Decision (6 of 6, View All) */}
        <div className="bg-[#1B232D] border border-[#2A3441] rounded-lg p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#25303D]">
              <div>
                <h2 className="text-sm font-semibold text-white">
                  Inspection Lots Ready for Usage Decision
                </h2>
                <p className="text-xs text-[#98A6B5] mt-0.5">Awaiting QA Engineer release</p>
              </div>
              <span className="font-mono-num text-xs font-medium text-[#5DC122] whitespace-nowrap">
                {readyForUDRows.length} of {readyForUDRows.length}
              </span>
            </div>

            <div className="mt-2 max-h-48 overflow-y-auto divide-y divide-[#25303D] pr-1">
              {readyForUDRows.map((row) => (
                <button
                  key={row.lotNumber}
                  type="button"
                  onClick={() =>
                    navigateTo({
                      route: 'usage-decisions',
                      selectedLotId: row.clickable ? row.lotNumber : undefined,
                    })
                  }
                  className="w-full py-2 flex items-center justify-between text-left hover:bg-[#222C38] px-2 -mx-2 rounded transition-colors"
                >
                  <div className="min-w-0 pr-2">
                    <div className="font-mono-num text-xs font-semibold text-[#4DB1FF]">
                      {row.lotNumber}
                    </div>
                    <div className="text-xs text-[#DCE2E8] truncate">{row.material}</div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono-num text-xs text-white">{row.qty}</div>
                    <div className="font-mono-num text-[10px] text-[#8FA3B8]">{row.batch}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigateTo({ route: 'usage-decisions' })}
            className="mt-3 pt-2.5 border-t border-[#25303D] text-xs font-medium text-[#4DB1FF] hover:underline flex items-center justify-between"
          >
            <span>View All</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* CARD 4: Inspection Lots with Defects (0, Today ▾) */}
        <div className="bg-[#1B232D] border border-[#2A3441] rounded-lg p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#25303D]">
              <div>
                <h2 className="text-sm font-semibold text-white">Inspection Lots with Defects</h2>
                <p className="text-xs text-[#98A6B5] mt-0.5">Defect notifications & rejected lots</p>
              </div>
              <select
                value={defectsPeriod}
                onChange={(e) => setDefectsPeriod(e.target.value as PeriodFilter)}
                aria-label="Inspection Lots with Defects Period"
                className="h-7 px-2 rounded bg-[#12171C] border border-[#324050] text-[11px] text-[#DCE2E8] focus:border-[#4DB1FF] focus:outline-none"
              >
                {periodOptions.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div className="py-5 flex items-baseline justify-between">
              <div className="font-mono-num text-4xl font-semibold text-white">
                {defectsCountByPeriod[defectsPeriod]}
              </div>
              <div className="text-xs text-[#8FA3B8] text-right">
                <div>Period: {defectsPeriod}</div>
                <div className="mt-0.5 text-[#5DC122]">
                  {defectsCountByPeriod[defectsPeriod] === 0
                    ? 'Within zero-defect target'
                    : 'Review active defects'}
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigateTo({ route: 'usage-decisions', selectedLotId: '50000000250' })}
            className="pt-2.5 border-t border-[#25303D] text-xs font-medium text-[#4DB1FF] hover:underline flex items-center justify-between"
          >
            <span>Inspect Lot 50000000250 Defects</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* CARD 5: Top Defective Materials (Today ▾) */}
        <div className="bg-[#1B232D] border border-[#2A3441] rounded-lg p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#25303D]">
              <div>
                <h2 className="text-sm font-semibold text-white">Top Defective Materials</h2>
                <p className="text-xs text-[#98A6B5] mt-0.5">Non-conformance share by material</p>
              </div>
              <select
                value={topMatPeriod}
                onChange={(e) => setTopMatPeriod(e.target.value as PeriodFilter)}
                aria-label="Top Defective Materials Period"
                className="h-7 px-2 rounded bg-[#12171C] border border-[#324050] text-[11px] text-[#DCE2E8] focus:border-[#4DB1FF] focus:outline-none"
              >
                {periodOptions.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-4">
              {topDefectiveMaterialsByPeriod[topMatPeriod].length === 0 ? (
                <div className="py-6 text-center text-xs text-[#8FA3B8] flex flex-col items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-[#5DC122]" />
                  <span>No defective materials logged for {topMatPeriod}.</span>
                </div>
              ) : (
                <div className="space-y-3">
                  {topDefectiveMaterialsByPeriod[topMatPeriod].map((m) => (
                    <div key={m.code}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-[#DCE2E8] truncate pr-2">
                          <span className="font-mono-num text-white">{m.code}</span> — {m.name}
                        </span>
                        <span className="font-mono-num text-[#98A6B5] shrink-0">
                          {m.count} ({m.pct}%)
                        </span>
                      </div>
                      <div className="h-2 bg-[#12171C] rounded-full overflow-hidden">
                        <div
                          style={{ width: `${m.pct}%` }}
                          className="h-full bg-[#4DB1FF] rounded-full"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="mt-3 pt-2.5 border-t border-[#25303D] text-[11px] text-[#8FA3B8]">
            Switch period selector above to compare 7, 30, or 90-day Pareto
          </div>
        </div>

        {/* CARD 6: Top Defects (Today ▾) */}
        <div className="bg-[#1B232D] border border-[#2A3441] rounded-lg p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#25303D]">
              <div>
                <h2 className="text-sm font-semibold text-white">Top Defects</h2>
                <p className="text-xs text-[#98A6B5] mt-0.5">Most frequent catalog defect codes</p>
              </div>
              <select
                value={topDefPeriod}
                onChange={(e) => setTopDefPeriod(e.target.value as PeriodFilter)}
                aria-label="Top Defects Period"
                className="h-7 px-2 rounded bg-[#12171C] border border-[#324050] text-[11px] text-[#DCE2E8] focus:border-[#4DB1FF] focus:outline-none"
              >
                {periodOptions.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-3">
              {topDefectsByPeriod[topDefPeriod].length === 0 ? (
                <div className="py-6 text-center text-xs text-[#8FA3B8] flex flex-col items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-[#5DC122]" />
                  <span>No defect catalog entries recorded for {topDefPeriod}.</span>
                </div>
              ) : (
                <div className="divide-y divide-[#25303D]">
                  {topDefectsByPeriod[topDefPeriod].map((d) => (
                    <div
                      key={d.code}
                      className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="font-mono-num text-xs font-semibold text-white">
                          {d.code}
                        </div>
                        <div className="text-xs text-[#98A6B5] truncate">{d.label}</div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-mono-num text-sm font-semibold text-[#FF5C77]">
                          {d.count}
                        </div>
                        <div className="text-[10px] text-[#8FA3B8]">{d.severity}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="mt-3 pt-2.5 border-t border-[#25303D] text-[11px] text-[#8FA3B8]">
            Catalog Group RM01 · SUG1 · QM01
          </div>
        </div>

        {/* CARD 7: Quality Levels for Characteristics (0, By Skip Status) */}
        <div className="bg-[#1B232D] border border-[#2A3441] rounded-lg p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#25303D]">
              <div>
                <h2 className="text-sm font-semibold text-white">
                  Quality Levels for Characteristics
                </h2>
                <p className="text-xs text-[#98A6B5] mt-0.5">By Skip Status</p>
              </div>
              <span className="font-mono-num text-2xl font-semibold text-white">0</span>
            </div>

            <div className="mt-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#DCE2E8]">Active Skip Characteristics</span>
                <span className="font-mono-num text-white font-medium">0</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#DCE2E8]">No Skip (Normal Inspection)</span>
                <span className="font-mono-num text-[#4DB1FF] font-medium">2</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#DCE2E8]">Tightened Characteristics</span>
                <span className="font-mono-num text-[#F5B041] font-medium">0</span>
              </div>
            </div>
          </div>

          <div className="mt-3 pt-2.5 border-t border-[#25303D] text-[11px] text-[#8FA3B8]">
            Dynamic Modification Level 1 (Lot-Level Rule ZDM1 active)
          </div>
        </div>

        {/* CARD 8: Quality Levels for Inspection Lots (By Skip Status) */}
        <div className="bg-[#1B232D] border border-[#2A3441] rounded-lg p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#25303D]">
              <div>
                <h2 className="text-sm font-semibold text-white">
                  Quality Levels for Inspection Lots
                </h2>
                <p className="text-xs text-[#98A6B5] mt-0.5">By Skip Status</p>
              </div>
              <Layers className="w-4 h-4 text-[#4DB1FF]" />
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-[#DCE2E8]">No Skip (Normal / Tightened)</span>
                  <span className="font-mono-num text-white font-semibold">4</span>
                </div>
                <div className="h-2 bg-[#12171C] rounded overflow-hidden">
                  <div className="h-full bg-[#4DB1FF]" style={{ width: '80%' }} />
                </div>
              </div>
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-[#DCE2E8]">Skip Permitted (Reduced Stage)</span>
                  <span className="font-mono-num text-[#5DC122] font-semibold">1</span>
                </div>
                <div className="h-2 bg-[#12171C] rounded overflow-hidden">
                  <div className="h-full bg-[#5DC122]" style={{ width: '20%' }} />
                </div>
              </div>
              <div className="pt-1 text-[11px] text-[#8FA3B8]">
                RM000021 (LDPE): Stage 20 Normal (3/5 OK lots) · RM000002 (SUGAR): Stage 30
                Tightened
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigateTo({ route: 'material-master' })}
            className="mt-3 pt-2.5 border-t border-[#25303D] text-xs font-medium text-[#4DB1FF] hover:underline flex items-center justify-between"
          >
            <span>Inspect Dynamic Mod. Rule in MM02</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* CARD 9: Inspection Severity of Next Inspection Stage */}
        <div className="bg-[#1B232D] border border-[#2A3441] rounded-lg p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#25303D]">
              <div>
                <h2 className="text-sm font-semibold text-white">
                  Inspection Severity of Next Inspection Stage
                </h2>
                <p className="text-xs text-[#98A6B5] mt-0.5">
                  For Inspection Lots and Characteristics
                </p>
              </div>
              <ShieldAlert className="w-4 h-4 text-[#4DB1FF]" />
            </div>

            <div className="mt-4 space-y-3 text-xs">
              {[
                { stage: 'Reduced Inspection (002)', count: 1, color: '#5DC122', pct: 20 },
                { stage: 'Normal Inspection (004)', count: 3, color: '#4DB1FF', pct: 60 },
                { stage: 'Tightened Inspection (006)', count: 1, color: '#F5B041', pct: 20 },
              ].map((s) => (
                <div key={s.stage}>
                  <div className="flex justify-between mb-1">
                    <span className="text-[#DCE2E8]">{s.stage}</span>
                    <span className="font-mono-num text-white font-semibold">{s.count}</span>
                  </div>
                  <div className="h-2 bg-[#12171C] rounded overflow-hidden">
                    <div
                      style={{ width: `${s.pct}%`, backgroundColor: s.color }}
                      className="h-full"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-3 pt-2.5 border-t border-[#25303D] text-[11px] text-[#8FA3B8]">
            ISO 2859-1 Dynamic Modification Stage Projection
          </div>
        </div>

        {/* CARD 10: Action Limit Violations (0, Today and Last 6 Days, By Work Center ▾) */}
        <div className="bg-[#1B232D] border border-[#2A3441] rounded-lg p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#25303D]">
              <div>
                <h2 className="text-sm font-semibold text-white">Action Limit Violations</h2>
                <p className="text-xs text-[#98A6B5] mt-0.5">Today and Last 6 Days</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <select
                  value={violationGroupBy}
                  onChange={(e) => setViolationGroupBy(e.target.value as ViolationGroupBy)}
                  aria-label="Action Limit Violations Grouping"
                  className="h-7 px-2 rounded bg-[#12171C] border border-[#324050] text-[11px] text-[#DCE2E8] focus:border-[#4DB1FF] focus:outline-none"
                >
                  <option value="By Work Center">By Work Center</option>
                  <option value="By Material">By Material</option>
                  <option value="By Characteristic">By Characteristic</option>
                </select>
                <span className="font-mono-num text-2xl font-semibold text-[#5DC122]">0</span>
              </div>
            </div>

            <div className="mt-3 divide-y divide-[#25303D]">
              {violationRowsByMode[violationGroupBy].map((row) => (
                <div
                  key={row.label}
                  className="py-2.5 flex items-center justify-between text-xs"
                >
                  <div>
                    <div className="font-mono-num font-medium text-white">{row.label}</div>
                    <div className="text-[11px] text-[#8FA3B8]">{row.sub}</div>
                  </div>
                  <span className="font-mono-num font-semibold text-[#5DC122]">{row.count}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-2 pt-2.5 border-t border-[#25303D] text-[11px] text-[#8FA3B8] flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-[#5DC122]" />
            <span>All SPC Upper/Lower Action Limits nominal</span>
          </div>
        </div>

        {/* CARD 11: Quality Tasks by Planned End (Created, In Process) */}
        <div className="bg-[#1B232D] border border-[#2A3441] rounded-lg p-5 flex flex-col justify-between xl:col-span-2">
          <div>
            <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#25303D]">
              <div>
                <h2 className="text-sm font-semibold text-white">Quality Tasks by Planned End</h2>
                <p className="text-xs text-[#98A6B5] mt-0.5">
                  Created, In Process — CAPA & Supplier Quality Notifications
                </p>
              </div>
              <span className="font-mono-num text-2xl font-semibold text-white">6</span>
            </div>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
              {qualityTasksByPlannedEnd.map((bucket) => (
                <div
                  key={bucket.label}
                  className="bg-[#151C24] border border-[#2A3441] rounded-md p-3.5"
                >
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="text-[#DCE2E8] font-medium">{bucket.label}</span>
                    <span
                      className="font-mono-num text-base font-semibold"
                      style={{ color: bucket.color }}
                    >
                      {bucket.count}
                    </span>
                  </div>
                  <div className="h-2 bg-[#12171C] rounded overflow-hidden">
                    <div
                      style={{ width: `${bucket.pct}%`, backgroundColor: bucket.color }}
                      className="h-full"
                    />
                  </div>
                  <div className="text-[11px] text-[#8FA3B8] mt-2">
                    {bucket.label === 'Overdue'
                      ? 'SUP-40089 Sugar ICUMSA CAPA'
                      : bucket.label === 'Today'
                      ? 'LDPE Batch 0000001188 Tint Review'
                      : 'Scheduled Lab Calibration & Audit'}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigateTo({ route: 'usage-decisions', selectedLotId: '50000000250' })}
            className="mt-4 pt-2.5 border-t border-[#25303D] text-xs font-medium text-[#4DB1FF] hover:underline flex items-center justify-between"
          >
            <span>Review Linked Quality Lot & Commercial Concession</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
