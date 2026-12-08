import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, ClipboardCheck, Clock, Search } from 'lucide-react';
import { useQM } from '../context/QMContext';
import { LOTS_WITHOUT_INSPECTION_PLAN } from '../data/initialData';

export const TechOverviewScreen: React.FC = () => {
  const { lots, plant: globalPlant, setBreadcrumbs, navigateTo } = useQM();

  const [filterPlant, setFilterPlant] = useState(globalPlant);
  const [filterMaterial, setFilterMaterial] = useState('');

  useEffect(() => {
    setFilterPlant(globalPlant);
  }, [globalPlant]);

  useEffect(() => {
    setBreadcrumbs([
      { label: 'Quality Technician Overview (F2360)' },
      { label: `Plant ${filterPlant}` },
    ]);
  }, [filterPlant, setBreadcrumbs]);

  const scopedLots = useMemo(() => {
    return lots.filter((l) => {
      if (filterPlant && l.plant !== filterPlant) return false;
      if (
        filterMaterial &&
        !l.materialCode.toLowerCase().includes(filterMaterial.toLowerCase()) &&
        !l.materialDesc.toLowerCase().includes(filterMaterial.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [lots, filterPlant, filterMaterial]);

  const unassignedLots = useMemo(() => {
    return LOTS_WITHOUT_INSPECTION_PLAN.filter((item) => {
      if (filterPlant && item.plant !== filterPlant) return false;
      if (
        filterMaterial &&
        !item.materialCode.toLowerCase().includes(filterMaterial.toLowerCase()) &&
        !item.materialDesc.toLowerCase().includes(filterMaterial.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [filterPlant, filterMaterial]);

  const openLots = scopedLots.filter((l) => l.resultsStatus !== 'Completed');
  const overdueOpenLots = openLots.filter((l) => l.scheduleBucket === 'Overdue');
  const todayOpenLots = openLots.filter((l) => l.scheduleBucket === 'Today');
  const upcomingOpenLots = openLots.filter((l) => l.scheduleBucket === 'Upcoming');

  const maxBar = Math.max(
    overdueOpenLots.length,
    todayOpenLots.length,
    upcomingOpenLots.length,
    3
  );

  return (
    <div className="space-y-5">
      {/* Page Title */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-white">Quality Technician Overview</h1>
          <p className="text-xs text-[#98A6B5] mt-1">
            Fiori App F2360 · Daily laboratory inspection queue, unassigned lots, and open results recording
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigateTo({ route: 'record-results', filterPreset: 'OPEN' })}
          className="px-4 py-2 rounded-md bg-[#0070F2] hover:bg-[#1B80F5] text-white text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap"
        >
          <ClipboardCheck className="w-3.5 h-3.5" />
          <span>Open Record Results Queue</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-[#1B232D] border border-[#2A3441] rounded-lg p-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
          <div>
            <label className="block text-xs text-[#98A6B5] mb-1">Plant</label>
            <input
              type="text"
              value={filterPlant}
              onChange={(e) => setFilterPlant(e.target.value)}
              className="w-full h-9 px-3 rounded bg-[#12171C] border border-[#324050] font-mono-num text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs text-[#98A6B5] mb-1">Material Filter</label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#8FA3B8] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={filterMaterial}
                onChange={(e) => setFilterMaterial(e.target.value)}
                placeholder="RM000021 (LDPE), TOMATO PASTE, or All"
                className="w-full h-9 pl-8 pr-3 rounded bg-[#12171C] border border-[#324050] text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
              />
            </div>
          </div>
          <div className="flex items-center justify-end gap-3 text-xs text-[#98A6B5]">
            <span>
              Active Scope: <strong className="font-mono-num text-white">{scopedLots.length} Lots</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Open Recording: <strong className="font-mono-num text-[#4DB1FF]">{openLots.length}</strong>
            </span>
          </div>
        </div>
      </div>

      {/* 4 Fiori Analytical KPI Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Card 1: Inspection Lots Without Inspection Plan (1000000000, 1000000001, 1000000002 — TOMATO PASTE BULK) */}
        <div className="bg-[#1B232D] border border-[#2A3441] rounded-lg p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-white">
                  Inspection Lots Without Inspection Plan
                </h2>
                <p className="text-xs text-[#98A6B5] mt-0.5">
                  Plant {filterPlant} · Lots awaiting inspection task list assignment
                </p>
              </div>
              <span className="font-mono-num text-3xl font-semibold text-[#F5B041]">
                {unassignedLots.length}
              </span>
            </div>

            <div className="mt-4 pt-2 border-t border-[#25303D] divide-y divide-[#25303D]">
              {unassignedLots.length === 0 ? (
                <div className="py-5 text-xs text-[#98A6B5]">
                  No unassigned lots match the current filter.
                </div>
              ) : (
                unassignedLots.map((item) => (
                  <button
                    key={item.lotNumber}
                    type="button"
                    onClick={() => navigateTo({ route: 'inspection-plans' })}
                    className="w-full py-2.5 flex items-center justify-between gap-3 text-left hover:bg-[#222C38] px-2 -mx-2 rounded transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-mono-num font-semibold text-[#4DB1FF]">
                          {item.lotNumber}
                        </span>
                        <span className="text-white font-medium truncate">
                          {item.materialDesc}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#8FA3B8] mt-0.5">
                        Plant {item.plant} · {item.materialCode} · Created {item.createdDate}
                      </div>
                    </div>
                    <div className="text-right shrink-0 font-mono-num text-xs text-[#DCE2E8]">
                      {item.lotQty.toLocaleString()} {item.uom}
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigateTo({ route: 'inspection-plans' })}
            className="mt-3 pt-2.5 border-t border-[#25303D] text-xs font-medium text-[#4DB1FF] hover:underline flex items-center gap-1"
          >
            <span>Assign Inspection Plan in Manage Inspection Plans</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Card 2: Inspection Lots with Open Results Recording, No Inspection Points (Overdue | Today | Upcoming) */}
        <div className="bg-[#1B232D] border border-[#2A3441] rounded-lg p-5 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-white">
                Inspection Lots with Open Results Recording, No Inspection Points
              </h2>
              <p className="text-xs text-[#98A6B5] mt-0.5">
                Click any bar (Overdue / Today / Upcoming) to filter Record Inspection Results
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigateTo({ route: 'record-results', filterPreset: 'OPEN' })}
              className="font-mono-num text-3xl font-semibold text-[#4DB1FF] hover:underline shrink-0"
            >
              {openLots.length}
            </button>
          </div>

          {/* 3-Bar Interactive Chart: Overdue | Today | Upcoming */}
          <div className="mt-5 pt-4 border-t border-[#25303D]">
            <div className="grid grid-cols-3 gap-5 items-end h-40 px-2">
              {/* Bar 1: Overdue */}
              <button
                type="button"
                onClick={() => navigateTo({ route: 'record-results', filterPreset: 'OVERDUE' })}
                className="group flex flex-col items-center justify-end h-full focus:outline-none"
              >
                <span className="font-mono-num text-sm font-semibold text-[#FF5C77] mb-1.5">
                  {overdueOpenLots.length}
                </span>
                <div className="w-full max-w-[78px] bg-[#141A21] rounded-t flex items-end h-24 overflow-hidden border border-[#2A3441]">
                  <div
                    style={{
                      height: `${Math.max(
                        overdueOpenLots.length > 0 ? 18 : 6,
                        Math.round((overdueOpenLots.length / maxBar) * 100)
                      )}%`,
                    }}
                    className="w-full bg-[#D9435A] group-hover:bg-[#FF5C77] transition-all"
                  />
                </div>
                <span className="text-xs text-[#DCE2E8] font-medium mt-2 group-hover:text-white">
                  Overdue
                </span>
              </button>

              {/* Bar 2: Today */}
              <button
                type="button"
                onClick={() => navigateTo({ route: 'record-results', filterPreset: 'TODAY' })}
                className="group flex flex-col items-center justify-end h-full focus:outline-none"
              >
                <span className="font-mono-num text-sm font-semibold text-[#F5B041] mb-1.5">
                  {todayOpenLots.length}
                </span>
                <div className="w-full max-w-[78px] bg-[#141A21] rounded-t flex items-end h-24 overflow-hidden border border-[#2A3441]">
                  <div
                    style={{
                      height: `${Math.max(
                        todayOpenLots.length > 0 ? 18 : 6,
                        Math.round((todayOpenLots.length / maxBar) * 100)
                      )}%`,
                    }}
                    className="w-full bg-[#D9820B] group-hover:bg-[#F5B041] transition-all"
                  />
                </div>
                <span className="text-xs text-[#DCE2E8] font-medium mt-2 group-hover:text-white">
                  Today
                </span>
              </button>

              {/* Bar 3: Upcoming */}
              <button
                type="button"
                onClick={() => navigateTo({ route: 'record-results', filterPreset: 'UPCOMING' })}
                className="group flex flex-col items-center justify-end h-full focus:outline-none"
              >
                <span className="font-mono-num text-sm font-semibold text-[#4DB1FF] mb-1.5">
                  {upcomingOpenLots.length}
                </span>
                <div className="w-full max-w-[78px] bg-[#141A21] rounded-t flex items-end h-24 overflow-hidden border border-[#2A3441]">
                  <div
                    style={{
                      height: `${Math.max(
                        upcomingOpenLots.length > 0 ? 18 : 6,
                        Math.round((upcomingOpenLots.length / maxBar) * 100)
                      )}%`,
                    }}
                    className="w-full bg-[#0070F2] group-hover:bg-[#4DB1FF] transition-all"
                  />
                </div>
                <span className="text-xs text-[#DCE2E8] font-medium mt-2 group-hover:text-white">
                  Upcoming
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Card 3: Open Results Recording: Inspection Points (0) */}
        <div className="bg-[#1B232D] border border-[#2A3441] rounded-lg p-5 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-white">
                Open Results Recording: Inspection Points
              </h2>
              <p className="text-xs text-[#98A6B5] mt-0.5">
                In-process time/quantity inspection points (Control Key QM01)
              </p>
            </div>
            <span className="font-mono-num text-3xl font-semibold text-[#98A6B5]">0</span>
          </div>

          <div className="mt-6 pt-4 border-t border-[#25303D] text-xs text-[#98A6B5] leading-relaxed">
            No open shop-floor inspection points pending in Plant {filterPlant}. Goods receipt lots (Origin 01 / 04 / 05) use lot-level characteristic recording.
          </div>
        </div>

        {/* Card 4: My Tasks */}
        <div className="bg-[#1B232D] border border-[#2A3441] rounded-lg p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-sm font-semibold text-white">My Tasks</h2>
              <p className="text-xs text-[#98A6B5] mt-0.5">
                Assigned laboratory worklist — click any task to record measurements
              </p>
            </div>
            <span className="font-mono-num text-xs text-[#4DB1FF] font-semibold">
              {openLots.length} Open
            </span>
          </div>

          <div className="divide-y divide-[#25303D] flex-1">
            {openLots.length === 0 ? (
              <div className="py-8 text-center text-xs text-[#98A6B5]">
                All inspection lots in Plant {filterPlant} have completed results recording.
              </div>
            ) : (
              openLots.map((lot) => (
                <button
                  key={lot.lotNumber}
                  type="button"
                  onClick={() =>
                    navigateTo({
                      route: 'record-results',
                      selectedLotId: lot.lotNumber,
                    })
                  }
                  className="w-full py-3 flex items-center justify-between gap-3 text-left hover:bg-[#222C38] px-2 -mx-2 rounded transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-sm">
                      <span className="font-mono-num font-semibold text-[#4DB1FF]">
                        {lot.lotNumber}
                      </span>
                      <span className="text-white font-medium truncate">
                        {lot.materialCode} — {lot.materialDesc}
                      </span>
                    </div>
                    <div className="text-xs text-[#98A6B5] mt-0.5 flex items-center gap-2">
                      <span className="font-mono-num">Batch {lot.batch}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num">
                        {lot.lotQty.toLocaleString()} {lot.uom}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{lot.characteristics.length} characteristics</span>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div
                      className={`text-xs font-medium flex items-center justify-end gap-1 ${
                        lot.scheduleBucket === 'Overdue'
                          ? 'text-[#FF5C77]'
                          : lot.scheduleBucket === 'Today'
                          ? 'text-[#F5B041]'
                          : 'text-[#4DB1FF]'
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5" />
                      <span>{lot.lotEndDateLabel}</span>
                    </div>
                    <div className="font-mono-num text-[11px] text-[#8FA3B8] mt-0.5">
                      {lot.resultsStatus}
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
