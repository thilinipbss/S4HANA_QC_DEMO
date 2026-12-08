import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownAZ,
  ArrowLeft,
  ArrowUpAZ,
  CheckCircle2,
  ChevronRight,
  Edit3,
  FileText,
  History,
  Layers,
  Lock,
  Printer,
  RotateCcw,
  Save,
  Search,
  SlidersHorizontal,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import {
  AnchorSectionDef,
  FioriAnchorTabBar,
  useObjectPageScrollSpy,
} from '../components/fiori/FioriObjectPage';
import { useQM } from '../context/QMContext';
import {
  QUALITY_SCORE_HISTORY,
  TARGET_BATCH_VALUE_HELP,
  TARGET_NEW_MATERIALS,
  UD_QUICK_CODES,
} from '../data/initialData';
import { InspectionLot, MaterialDocument, StockPostings, UDCode } from '../types/qm';

type SortField =
  | 'lotNumber'
  | 'materialCode'
  | 'batch'
  | 'systemStatus'
  | 'udText'
  | 'udQualityScore'
  | 'lotQty'
  | 'lotEndDateLabel';

type GroupByField = 'NONE' | 'materialCode' | 'udMade' | 'systemStatus' | 'resultsStatus';

interface FilterFieldMeta {
  key: string;
  label: string;
}

const ALL_UD_FILTER_FIELDS: FilterFieldMeta[] = [
  { key: 'search', label: 'Search' },
  { key: 'editingStatus', label: 'Editing Status' },
  { key: 'lot', label: 'Inspection Lot' },
  { key: 'origin', label: 'Inspection Lot Origin' },
  { key: 'plant', label: 'Plant' },
  { key: 'material', label: 'Material' },
  { key: 'udMade', label: 'Usage Decision Made' },
  { key: 'resultsStatus', label: 'Results Recording Status' },
  { key: 'lotStatus', label: 'Inspection Lot Status' },
  { key: 'endDate', label: 'End of Inspection' },
  { key: 'serial', label: 'Serial Numbers Relevant' },
];

/* -------------------------------------------------------------------------- */
/* USAGE DECISION OBJECT PAGE (STICKY HEADER + ALL 11 STACKED SECTIONS)       */
/* -------------------------------------------------------------------------- */
const UsageDecisionObjectPage: React.FC<{
  selectedLot: InspectionLot;
  materialDocs: MaterialDocument[];
  canMakeUD: boolean;
  onSwitchToEngineer: () => void;
  onBack: () => void;
  onOpenCOA: (lotNo: string) => void;
  onSaveUD: (params: {
    lotNumber: string;
    udCode: UDCode;
    udComments: string;
    stockPostings: StockPostings;
  }) => { udDocNumber: string } | null;
  onCompleteInspection: (lotNo: string) => void;
  onResetUD: (lotNo: string) => void;
  onNavigateDoc: (docNo: string) => void;
  onNavigateMaterial: () => void;
}> = ({
  selectedLot,
  materialDocs,
  canMakeUD,
  onSwitchToEngineer,
  onBack,
  onOpenCOA,
  onSaveUD,
  onCompleteInspection,
  onResetUD,
  onNavigateDoc,
  onNavigateMaterial,
}) => {
  const [editMode, setEditMode] = useState(false);
  const [draftUDCode, setDraftUDCode] = useState<UDCode>(selectedLot.udCode || 'A1');
  const [draftComments, setDraftComments] = useState(selectedLot.udComments || '');
  const [draftPostings, setDraftPostings] = useState<StockPostings>({
    ...selectedLot.stockPostings,
  });
  const [batchVHOpen, setBatchVHOpen] = useState(false);
  const [batchVHSearch, setBatchVHSearch] = useState('');
  const [batchVHMatCode, setBatchVHMatCode] = useState<string>(
    selectedLot.stockPostings.newMaterialCode || 'FG000001'
  );
  const [batchVHNewBatch, setBatchVHNewBatch] = useState('');

  useEffect(() => {
    setDraftUDCode(selectedLot.udCode || 'A1');
    setDraftComments(selectedLot.udComments || '');
    setDraftPostings({ ...selectedLot.stockPostings });
    setBatchVHMatCode(selectedLot.stockPostings.newMaterialCode || 'FG000001');
    setEditMode(false);
    setBatchVHOpen(false);
  }, [selectedLot]);

  const linkedMaterialDocs = useMemo(
    () =>
      materialDocs.filter(
        (d) =>
          d.docNumber === selectedLot.grMaterialDoc ||
          d.docNumber === selectedLot.udMaterialDoc ||
          d.items.some((i) => i.inspectionLot === selectedLot.lotNumber)
      ),
    [materialDocs, selectedLot]
  );

  // All 11 SAP S/4HANA Fiori Usage Decision Object Page Sections
  const sections: AnchorSectionDef[] = useMemo(
    () => [
      { id: 'ud-general', label: 'General Information' },
      { id: 'ud-decision', label: 'Usage Decision' },
      { id: 'ud-stock', label: 'Stock Posting Summary' },
      { id: 'ud-results', label: `Results History (${selectedLot.characteristics.length})` },
      { id: 'ud-defects', label: `Defects (${selectedLot.defects.length})` },
      { id: 'ud-qscore', label: 'Quality Score History' },
      { id: 'ud-points', label: 'Inspection Points' },
      { id: 'ud-matdocs', label: `Material Documents (${linkedMaterialDocs.length})` },
      { id: 'ud-admin', label: 'Administrative Data' },
      { id: 'ud-attachments', label: `Attachments (${selectedLot.attachments.length})` },
      { id: 'ud-changes', label: `Changes (${selectedLot.changeLog?.length || 0})` },
    ],
    [
      selectedLot.characteristics.length,
      selectedLot.defects.length,
      linkedMaterialDocs.length,
      selectedLot.attachments.length,
      selectedLot.changeLog?.length,
    ]
  );

  const { activeSectionId, stickyHeaderRef, registerSection, scrollToSection } =
    useObjectPageScrollSpy({
      sections,
      resetKey: selectedLot.lotNumber,
    });

  const activePostings = editMode ? draftPostings : selectedLot.stockPostings;
  const totalPosted =
    activePostings.unrestricted +
    activePostings.scrap +
    activePostings.sampleConsumption +
    activePostings.blocked +
    activePostings.newMaterial +
    activePostings.reserves +
    activePostings.returnInventory;
  const remainingQty = selectedLot.lotQty - totalPosted;
  const isStockBalanced = remainingQty === 0;

  const rejectedCharsCount = selectedLot.characteristics.filter(
    (c) => c.valuation === 'Rejected'
  ).length;

  const selectedUDMeta = UD_QUICK_CODES.find(
    (c) => c.code === (editMode ? draftUDCode : selectedLot.udCode)
  );

  const handlePostingChange = (field: keyof StockPostings, value: number) => {
    setDraftPostings((prev) => ({ ...prev, [field]: Math.max(0, value) }));
  };

  const handleAutoBalance = () => {
    const otherSum =
      draftPostings.scrap +
      draftPostings.sampleConsumption +
      draftPostings.blocked +
      draftPostings.newMaterial +
      draftPostings.reserves +
      draftPostings.returnInventory;
    setDraftPostings((prev) => ({
      ...prev,
      unrestricted: Math.max(0, selectedLot.lotQty - otherSum),
    }));
  };

  const handleSave = () => {
    if (!isStockBalanced) {
      scrollToSection('ud-stock');
      return;
    }
    const res = onSaveUD({
      lotNumber: selectedLot.lotNumber,
      udCode: draftUDCode || 'A1',
      udComments: draftComments,
      stockPostings: draftPostings,
    });
    if (res) {
      setEditMode(false);
    }
  };

  const historyData = [
    ...QUALITY_SCORE_HISTORY,
    ...(selectedLot.lotNumber !== '50000000250' && selectedLot.udMade
      ? [
          {
            lot: selectedLot.lotNumber,
            date: '2026-12-08',
            score: selectedLot.udQualityScore,
            ud: selectedLot.udCode,
            batch: selectedLot.batch,
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-5">
      {/* Role Segregation of Duties Banner */}
      {!canMakeUD && (
        <div className="bg-[#1B232D] border border-[#6E4D1B] rounded-lg px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-[#F5B041]">
            <Lock className="w-4 h-4 shrink-0" />
            <span>
              <strong>Segregation of Duties (SoD):</strong> Usage Decision release and inventory
              stock postings require the <strong>Quality Engineer</strong> role (Auth Object
              Q_INSPTYPE / QA11). Currently viewing as Quality Technician.
            </span>
          </div>
          <button
            type="button"
            onClick={onSwitchToEngineer}
            className="px-3 py-1.5 rounded bg-[#263240] hover:bg-[#314052] text-xs font-medium text-[#4DB1FF] whitespace-nowrap"
          >
            Switch to Quality Engineer
          </button>
        </div>
      )}

      {/* STICKY OBJECT HEADER + TOP-RIGHT ACTIONS + STICKY 11-SECTION ANCHOR TAB BAR */}
      <div
        ref={stickyHeaderRef}
        className="sticky -top-6 z-20 -mx-6 px-6 pt-4 pb-0 bg-[#1B232D]/95 backdrop-blur border-b border-[#2A3441] shadow-md"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs text-[#98A6B5]">
              <button
                type="button"
                onClick={onBack}
                className="text-[#4DB1FF] hover:underline flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Manage Usage Decisions</span>
              </button>
              <span aria-hidden="true">·</span>
              <span>Plant {selectedLot.plant}</span>
              <span aria-hidden="true">·</span>
              <span>Plan {selectedLot.planId}</span>
            </div>
            <h1 className="text-lg font-semibold text-white">
              Usage Decision — Inspection Lot {selectedLot.lotNumber}
            </h1>
          </div>

          {/* Exact Top-Right Actions: Edit | Complete Inspection | Reset Usage Decision | Print Inspection Report (ISO COA) */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {!editMode ? (
              <button
                type="button"
                disabled={!canMakeUD}
                onClick={() => setEditMode(true)}
                className="px-3.5 py-1.5 rounded-md bg-[#0070F2] hover:bg-[#1B80F5] disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-medium flex items-center gap-1.5 whitespace-nowrap"
              >
                {canMakeUD ? <Edit3 className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                <span>Edit</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={!isStockBalanced}
                  title={
                    !isStockBalanced
                      ? 'Remaining Inspection Lot Quantity must equal 0 before saving'
                      : 'Save Usage Decision & Post Stock Movements'
                  }
                  className="px-3.5 py-1.5 rounded-md bg-[#0070F2] hover:bg-[#1B80F5] disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-medium flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDraftUDCode(selectedLot.udCode || 'A1');
                    setDraftComments(selectedLot.udComments || '');
                    setDraftPostings({ ...selectedLot.stockPostings });
                    setEditMode(false);
                  }}
                  className="px-3 py-1.5 rounded-md border border-[#394759] text-xs text-[#DCE2E8]"
                >
                  Cancel
                </button>
              </>
            )}

            <button
              type="button"
              disabled={!canMakeUD || selectedLot.resultsStatus === 'Completed'}
              onClick={() => onCompleteInspection(selectedLot.lotNumber)}
              className="px-3 py-1.5 rounded-md border border-[#394759] hover:bg-[#242F3D] disabled:opacity-40 disabled:cursor-not-allowed text-xs font-medium text-[#DCE2E8] whitespace-nowrap"
            >
              Complete Inspection
            </button>

            <button
              type="button"
              disabled={!canMakeUD || !selectedLot.udMade}
              onClick={() => onResetUD(selectedLot.lotNumber)}
              className="px-3 py-1.5 rounded-md border border-[#394759] hover:bg-[#242F3D] disabled:opacity-40 disabled:cursor-not-allowed text-xs font-medium text-[#F5B041] flex items-center gap-1.5 whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Usage Decision</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenCOA(selectedLot.lotNumber)}
              className="px-3 py-1.5 rounded-md border border-[#394759] hover:bg-[#242F3D] text-xs font-medium text-white flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5 text-[#4DB1FF]" />
              <span>Print Inspection Report (ISO COA)</span>
            </button>
          </div>
        </div>

        {/* Compact Header KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mt-3.5 pt-3 border-t border-[#25303D]">
          <div>
            <div className="text-[11px] text-[#98A6B5]">Material</div>
            <button
              type="button"
              onClick={onNavigateMaterial}
              className="text-xs font-semibold text-white hover:underline mt-0.5 text-left"
            >
              <span className="font-mono-num text-[#4DB1FF]">{selectedLot.materialCode}</span> (
              {selectedLot.materialDesc})
            </button>
          </div>
          <div>
            <div className="text-[11px] text-[#98A6B5]">Batch</div>
            <div className="font-mono-num text-xs font-semibold text-white mt-0.5">
              {selectedLot.batch}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#98A6B5]">System Status</div>
            <div className="font-mono-num text-xs font-semibold text-[#4DB1FF] mt-0.5">
              {selectedLot.systemStatus}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#98A6B5]">Usage Decision</div>
            <div
              className={`text-xs font-semibold mt-0.5 ${
                selectedLot.udMade
                  ? selectedLot.udCode === 'R1'
                    ? 'text-[#FF5C77]'
                    : 'text-[#5DC122]'
                  : 'text-[#F5B041]'
              }`}
            >
              {selectedLot.udMade
                ? `${selectedLot.udCode} ${selectedLot.udText}`
                : 'Pending Decision'}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#98A6B5]">Quality Score</div>
            <div className="font-mono-num text-base font-semibold text-white mt-0.5">
              {editMode
                ? selectedUDMeta?.qualityScore ?? 100
                : selectedLot.udMade
                ? selectedLot.udQualityScore
                : '—'}
            </div>
          </div>
        </div>

        <FioriAnchorTabBar
          sections={sections}
          activeSectionId={activeSectionId}
          onSelectSection={scrollToSection}
        />
      </div>

      {/* SECTION 1: GENERAL INFORMATION */}
      <section
        ref={registerSection('ud-general')}
        className="bg-[#1B232D] border border-[#2A3441] rounded-lg p-6"
      >
        <h2 className="text-sm font-semibold text-white mb-4">General Information</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 text-sm">
          <div>
            <div className="text-xs text-[#98A6B5]">Lot Quantity</div>
            <div className="font-mono-num text-base font-semibold text-white mt-0.5">
              {selectedLot.lotQty.toLocaleString()} {selectedLot.uom}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#98A6B5]">Sample Size</div>
            <div className="font-mono-num text-base font-semibold text-white mt-0.5">
              {selectedLot.sampleSize} {selectedLot.uom}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#98A6B5]">Rejected Characteristics</div>
            <div
              className={`font-mono-num text-base font-semibold mt-0.5 ${
                rejectedCharsCount > 0 ? 'text-[#FF5C77]' : 'text-[#5DC122]'
              }`}
            >
              {rejectedCharsCount} / {selectedLot.characteristics.length}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#98A6B5]">Defects Logged</div>
            <div className="font-mono-num text-base font-semibold text-white mt-0.5">
              {selectedLot.defects.length}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#98A6B5]">Inspection Origin</div>
            <div className="text-white mt-0.5">{selectedLot.origin}</div>
          </div>
          <div>
            <div className="text-xs text-[#98A6B5]">Storage Location</div>
            <div className="text-white mt-0.5">{selectedLot.storageLocation}</div>
          </div>
          <div>
            <div className="text-xs text-[#98A6B5]">Manufacture / Expiry Date</div>
            <div className="font-mono-num text-white mt-0.5">
              {selectedLot.mfgDate} → {selectedLot.expiryDate}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#98A6B5]">Supplier / Source</div>
            <div className="text-white mt-0.5">{selectedLot.supplier}</div>
          </div>
        </div>
      </section>

      {/* SECTION 2: USAGE DECISION */}
      <section ref={registerSection('ud-decision')} className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 bg-[#1B232D] border border-[#2A3441] rounded-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-white">
                Usage Decision — Codes for Quick Selection
              </h2>
              <p className="text-xs text-[#98A6B5] mt-0.5">
                Catalog 3 · Selected Set 01 (Plant {selectedLot.plant})
              </p>
            </div>
            {!editMode && canMakeUD && (
              <button
                type="button"
                onClick={() => setEditMode(true)}
                className="text-xs text-[#4DB1FF] hover:underline"
              >
                Switch to Edit Mode
              </button>
            )}
          </div>

          <div className="space-y-2.5">
            {UD_QUICK_CODES.map((opt) => {
              const activeCode = editMode ? draftUDCode : selectedLot.udCode;
              const checked = activeCode === opt.code;
              return (
                <label
                  key={opt.code}
                  className={`block p-3.5 rounded-md border transition-colors ${
                    checked
                      ? 'bg-[#0070F2]/15 border-[#4DB1FF]'
                      : 'bg-[#151C24] border-[#2A3441] hover:border-[#3E526A]'
                  } ${editMode ? 'cursor-pointer' : 'cursor-default'}`}
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="radio"
                      name="ud-quick-code"
                      checked={checked}
                      disabled={!editMode}
                      onChange={() => setDraftUDCode(opt.code)}
                      className="mt-1 accent-[#0070F2]"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-sm font-medium ${
                            opt.code === 'R1' ? 'text-[#FF5C77]' : 'text-white'
                          }`}
                        >
                          {opt.label}
                        </span>
                        <span className="font-mono-num text-xs text-[#98A6B5]">
                          Score {opt.qualityScore}
                        </span>
                      </div>
                      <div className="text-xs text-[#8FA3B8] mt-0.5">{opt.followUpAction}</div>
                    </div>
                  </div>
                </label>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-6 bg-[#1B232D] border border-[#2A3441] rounded-lg p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-semibold text-white mb-1">
              Usage Decision Comments (Commercial Approval & QA Notes)
            </h2>
            <p className="text-xs text-[#98A6B5] mb-4">
              Printed directly on the ISO Certificate of Analysis (COA) and stored permanently in
              the QA audit log.
            </p>

            {editMode ? (
              <textarea
                rows={7}
                value={draftComments}
                onChange={(e) => setDraftComments(e.target.value)}
                placeholder="Enter QA release justification, commercial override rationale, or downgrade instructions..."
                className="w-full p-3.5 rounded-md bg-[#12171C] border border-[#394759] text-sm text-white leading-relaxed focus:border-[#4DB1FF] focus:outline-none"
              />
            ) : (
              <div className="p-4 rounded-md bg-[#151C24] border border-[#2A3441] text-sm text-[#DCE2E8] leading-relaxed min-h-[140px]">
                {selectedLot.udComments || 'No usage decision comments recorded yet.'}
              </div>
            )}
          </div>

          <div className="mt-5 pt-4 border-t border-[#2A3441] flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="text-[#98A6B5]">
              Stock Balance Status:{' '}
              <strong className={isStockBalanced ? 'text-[#5DC122]' : 'text-[#FF5C77]'}>
                {isStockBalanced
                  ? `Balanced (0 ${selectedLot.uom} remaining)`
                  : `${remainingQty.toLocaleString()} ${selectedLot.uom} unallocated`}
              </strong>
            </div>
            <button
              type="button"
              onClick={() => scrollToSection('ud-stock')}
              className="text-[#4DB1FF] font-medium hover:underline"
            >
              Jump to Stock Posting Summary ↓
            </button>
          </div>
        </div>
      </section>

      {/* SECTION 3: STOCK POSTING SUMMARY (ALL 7 BUCKETS + LIVE SUMMARY) */}
      <section
        ref={registerSection('ud-stock')}
        className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
      >
        <div className="lg:col-span-8 bg-[#1B232D] border border-[#2A3441] rounded-lg p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2A3441] pb-3">
            <div>
              <h2 className="text-sm font-semibold text-white">
                Stock Posting Summary (7 SAP QM Buckets)
              </h2>
              <p className="text-xs text-[#98A6B5] mt-0.5">
                Distribute full lot quantity ({selectedLot.lotQty.toLocaleString()}{' '}
                {selectedLot.uom}) across inventory movement categories
              </p>
            </div>
            {editMode && (
              <button
                type="button"
                onClick={handleAutoBalance}
                className="px-3 py-1.5 rounded bg-[#222C38] hover:bg-[#2C3949] border border-[#394759] text-xs font-medium text-[#4DB1FF]"
              >
                Auto-Balance to Unrestricted
              </button>
            )}
          </div>

          <div className="divide-y divide-[#25303D]">
            {[
              {
                field: 'unrestricted' as const,
                label: 'To Unrestricted Use',
                mvt: 'Mvt 321',
                desc: 'Release stock for normal production consumption',
              },
              {
                field: 'scrap' as const,
                label: 'To Scrap',
                mvt: 'Mvt 553',
                desc: 'Write off damaged or non-conforming units to scrap expense',
              },
              {
                field: 'sampleConsumption' as const,
                label: 'To Sample Consumption',
                mvt: 'Mvt 331',
                desc: 'Deduct destructive laboratory sample units',
              },
              {
                field: 'blocked' as const,
                label: 'To Blocked Stock',
                mvt: 'Mvt 350',
                desc: 'Quarantine rejected stock pending supplier claim',
              },
              {
                field: 'newMaterial' as const,
                label: 'To New Material',
                mvt: 'Mvt 309',
                desc: 'Reclassify/downgrade material (e.g. A-Grade → B-Grade Sugar)',
              },
              {
                field: 'reserves' as const,
                label: 'To Reserves',
                mvt: 'Mvt 323',
                desc: 'Allocate retention samples to Quality Reserves',
              },
              {
                field: 'returnInventory' as const,
                label: 'Return Inventory Posting',
                mvt: 'Mvt 122',
                desc: 'Return rejected goods back to external supplier',
              },
            ].map((bucket) => (
              <div key={bucket.field} className="py-3.5 flex flex-col gap-2.5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-white">{bucket.label}</span>
                      <span className="font-mono-num text-[11px] text-[#4DB1FF]">
                        [{bucket.mvt}]
                      </span>
                    </div>
                    <div className="text-xs text-[#8FA3B8] mt-0.5">{bucket.desc}</div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {editMode ? (
                      <input
                        type="number"
                        min={0}
                        max={selectedLot.lotQty}
                        value={draftPostings[bucket.field]}
                        onChange={(e) =>
                          handlePostingChange(bucket.field, parseInt(e.target.value, 10) || 0)
                        }
                        className="w-28 h-9 px-3 rounded bg-[#12171C] border border-[#394759] font-mono-num text-right text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
                      />
                    ) : (
                      <div className="w-28 text-right font-mono-num text-sm font-semibold text-white">
                        {activePostings[bucket.field].toLocaleString()}
                      </div>
                    )}
                    <span className="text-xs font-mono-num text-[#98A6B5] w-8">
                      {selectedLot.uom}
                    </span>
                  </div>
                </div>

                {bucket.field === 'newMaterial' &&
                  (activePostings.newMaterial > 0 || editMode) && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pl-4 pt-2 border-t border-[#232D3A]">
                      <div>
                        <label className="block text-[11px] text-[#98A6B5] mb-1">
                          Target Material (Downgrade / Reclassification)
                        </label>
                        <select
                          disabled={!editMode}
                          value={activePostings.newMaterialCode}
                          onChange={(e) => {
                            const target = TARGET_NEW_MATERIALS.find(
                              (m) => m.code === e.target.value
                            );
                            setDraftPostings((prev) => ({
                              ...prev,
                              newMaterialCode: e.target.value,
                              newMaterialBatch: target?.defaultBatch || prev.newMaterialBatch,
                            }));
                          }}
                          className="w-full h-8 px-2.5 rounded bg-[#12171C] border border-[#324050] text-xs text-white disabled:opacity-70"
                        >
                          {TARGET_NEW_MATERIALS.map((tm) => (
                            <option key={tm.code} value={tm.code}>
                              {tm.code} — {tm.desc}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] text-[#98A6B5] mb-1">
                          Batch Transferred To (F4 Value Help)
                        </label>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            disabled={!editMode}
                            value={activePostings.newMaterialBatch}
                            onChange={(e) =>
                              setDraftPostings((prev) => ({
                                ...prev,
                                newMaterialBatch: e.target.value,
                              }))
                            }
                            className="flex-1 h-8 px-2.5 rounded bg-[#12171C] border border-[#324050] font-mono-num text-xs text-white disabled:opacity-70"
                          />
                          {editMode && (
                            <button
                              type="button"
                              onClick={() => {
                                setBatchVHMatCode(draftPostings.newMaterialCode || 'FG000001');
                                setBatchVHSearch('');
                                setBatchVHNewBatch('');
                                setBatchVHOpen(true);
                              }}
                              title="Select: Batch Transferred To (F4)"
                              className="h-8 px-2.5 rounded bg-[#222C38] hover:bg-[#2C3949] border border-[#394759] text-xs font-medium text-[#4DB1FF] flex items-center gap-1 shrink-0"
                            >
                              <Search className="w-3.5 h-3.5" />
                              <span>Select Batch</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
              </div>
            ))}
          </div>

          {/* SAP F4 Value-Help Modal: Select: Batch Transferred To */}
          {batchVHOpen && (
            <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
              <div className="bg-[#1B232D] border border-[#344254] rounded-lg w-full max-w-2xl shadow-2xl flex flex-col max-h-[85vh] overflow-hidden">
                <div className="px-5 py-4 border-b border-[#2A3441] flex items-center justify-between shrink-0">
                  <div>
                    <h3 className="text-sm font-semibold text-white">
                      Select: Batch Transferred To (Mvt 309)
                    </h3>
                    <p className="text-xs text-[#98A6B5] mt-0.5">
                      Pick a target downgrade material and select an existing batch or create a new
                      batch number
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setBatchVHOpen(false)}
                    className="text-[#98A6B5] hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Target Material & Search Controls */}
                <div className="px-5 py-3.5 bg-[#151C24] border-b border-[#2A3441] grid grid-cols-1 sm:grid-cols-2 gap-3 shrink-0">
                  <div>
                    <label className="block text-[11px] text-[#98A6B5] mb-1">
                      Target Material
                    </label>
                    <select
                      value={batchVHMatCode}
                      onChange={(e) => setBatchVHMatCode(e.target.value)}
                      className="w-full h-9 px-2.5 rounded bg-[#12171C] border border-[#324050] text-xs text-white focus:border-[#4DB1FF] focus:outline-none"
                    >
                      {TARGET_NEW_MATERIALS.map((tm) => (
                        <option key={tm.code} value={tm.code}>
                          {tm.code} — {tm.desc}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#98A6B5] mb-1">
                      Filter Existing Batches
                    </label>
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-[#8FA3B8] absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={batchVHSearch}
                        onChange={(e) => setBatchVHSearch(e.target.value)}
                        placeholder="Search batch or storage location..."
                        className="w-full h-9 pl-8 pr-3 rounded bg-[#12171C] border border-[#324050] text-xs text-white focus:border-[#4DB1FF] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Existing Batches Table */}
                <div className="overflow-y-auto overflow-x-auto flex-1">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="bg-[#151C24] border-b border-[#2A3441] text-[#98A6B5] text-left">
                        <th className="px-5 py-2.5 font-medium">Batch</th>
                        <th className="px-4 py-2.5 font-medium">Material</th>
                        <th className="px-4 py-2.5 font-medium">Plant / SLoc</th>
                        <th className="px-4 py-2.5 font-medium text-right">Unrestricted</th>
                        <th className="px-4 py-2.5 font-medium">SLED / Expiry</th>
                        <th className="px-4 py-2.5 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#25303D]">
                      {TARGET_BATCH_VALUE_HELP.filter(
                        (b) =>
                          b.materialCode === batchVHMatCode &&
                          (!batchVHSearch ||
                            `${b.batch} ${b.sloc} ${b.plant}`
                              .toLowerCase()
                              .includes(batchVHSearch.toLowerCase()))
                      ).map((row) => (
                        <tr
                          key={`${row.materialCode}-${row.batch}`}
                          onClick={() => {
                            setDraftPostings((prev) => ({
                              ...prev,
                              newMaterialCode: row.materialCode,
                              newMaterialBatch: row.batch,
                            }));
                            setBatchVHOpen(false);
                          }}
                          className="hover:bg-[#222C38] cursor-pointer transition-colors"
                        >
                          <td className="px-5 py-3 font-mono-num font-semibold text-[#4DB1FF]">
                            {row.batch}
                          </td>
                          <td className="px-4 py-3 font-mono-num text-white">{row.materialCode}</td>
                          <td className="px-4 py-3 text-[#DCE2E8]">
                            {row.plant} · {row.sloc}
                          </td>
                          <td className="px-4 py-3 text-right font-mono-num text-white">
                            {row.unrestrictedStock.toLocaleString()} {row.uom}
                          </td>
                          <td className="px-4 py-3 font-mono-num text-[#C8D1DB]">{row.sled}</td>
                          <td className="px-4 py-3 text-[#5DC122] font-medium">{row.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Or Enter New Batch Number */}
                <div className="px-5 py-3.5 bg-[#151C24] border-t border-[#2A3441] flex flex-wrap items-end justify-between gap-3 shrink-0">
                  <div className="flex-1 min-w-[200px]">
                    <label className="block text-[11px] text-[#98A6B5] mb-1">
                      Or Type a New Target Batch Number
                    </label>
                    <input
                      type="text"
                      value={batchVHNewBatch}
                      onChange={(e) => setBatchVHNewBatch(e.target.value)}
                      placeholder="e.g. 0000009099"
                      className="w-full h-9 px-3 rounded bg-[#12171C] border border-[#324050] font-mono-num text-xs text-white focus:border-[#4DB1FF] focus:outline-none"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={!batchVHNewBatch.trim()}
                      onClick={() => {
                        setDraftPostings((prev) => ({
                          ...prev,
                          newMaterialCode: batchVHMatCode,
                          newMaterialBatch: batchVHNewBatch.trim(),
                        }));
                        setBatchVHOpen(false);
                      }}
                      className="h-9 px-3.5 rounded bg-[#0070F2] hover:bg-[#1B80F5] disabled:opacity-45 text-white text-xs font-medium"
                    >
                      Use New Batch
                    </button>
                    <button
                      type="button"
                      onClick={() => setBatchVHOpen(false)}
                      className="h-9 px-3.5 rounded border border-[#394759] text-xs text-[#DCE2E8]"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right: Live Summary Panel */}
        <div className="lg:col-span-4 bg-[#1B232D] border border-[#2A3441] rounded-lg p-6 space-y-5">
          <div className="border-b border-[#2A3441] pb-3">
            <h3 className="text-sm font-semibold text-white">Summary</h3>
            <p className="text-xs text-[#98A6B5] mt-0.5">
              Live SAP QM stock quantity reconciliation
            </p>
          </div>

          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-[#98A6B5]">Total Inspection Lot Qty</span>
              <span className="font-mono-num font-semibold text-white">
                {selectedLot.lotQty.toLocaleString()} {selectedLot.uom}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#98A6B5]">Total Quantity Posted</span>
              <span className="font-mono-num font-semibold text-[#4DB1FF]">
                {totalPosted.toLocaleString()} {selectedLot.uom}
              </span>
            </div>
            <div className="pt-3 border-t border-[#2A3441] flex items-center justify-between">
              <span className="font-medium text-white">Remaining Lot Quantity</span>
              <span
                className={`font-mono-num text-lg font-bold ${
                  isStockBalanced ? 'text-[#5DC122]' : 'text-[#FF5C77]'
                }`}
              >
                {remainingQty.toLocaleString()} {selectedLot.uom}
              </span>
            </div>
          </div>

          <div
            className={`p-3.5 rounded-md border text-xs leading-relaxed ${
              isStockBalanced
                ? 'bg-[#162619] border-[#2E5933] text-[#9BE17D]'
                : 'bg-[#29171C] border-[#662A38] text-[#FF9AAA]'
            }`}
          >
            {isStockBalanced ? (
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#5DC122]" />
                <span>
                  Stock postings reconciled cleanly to <strong>0 {selectedLot.uom}</strong>{' '}
                  remaining. Ready to save Usage Decision & trigger SAP Material Document.
                </span>
              </div>
            ) : (
              <div className="flex items-start gap-2">
                <XCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#FF5C77]" />
                <span>
                  SAP QM Rule: Remaining Inspection Lot Quantity must equal{' '}
                  <strong>0 {selectedLot.uom}</strong> before saving Usage Decision.{' '}
                  {remainingQty > 0
                    ? `Allocate ${remainingQty.toLocaleString()} ${selectedLot.uom} more.`
                    : `Reduce posted quantity by ${Math.abs(remainingQty).toLocaleString()} ${selectedLot.uom}.`}
                </span>
              </div>
            )}
          </div>

          {editMode && (
            <button
              type="button"
              onClick={handleSave}
              disabled={!isStockBalanced}
              className="w-full py-2.5 rounded-md bg-[#0070F2] hover:bg-[#1B80F5] disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-medium flex items-center justify-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save Usage Decision & Post Stock</span>
            </button>
          )}
        </div>
      </section>

      {/* SECTION 4: RESULTS HISTORY */}
      <section
        ref={registerSection('ud-results')}
        className="bg-[#1B232D] border border-[#2A3441] rounded-lg overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-[#2A3441] flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-white">
              Results History ({selectedLot.characteristics.length})
            </h2>
            <p className="text-xs text-[#98A6B5] mt-0.5">
              Read-only Technician audit trail preserving original laboratory valuations
            </p>
          </div>
          {selectedLot.resultsRecordedBy && (
            <span className="text-xs text-[#98A6B5]">
              Recorded by <strong className="text-white">{selectedLot.resultsRecordedBy}</strong> ·{' '}
              <span className="font-mono-num">{selectedLot.resultsRecordedOn}</span>
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#151C24] border-b border-[#2A3441] text-xs text-[#98A6B5] text-left">
                <th className="px-5 py-3 font-medium">Char.</th>
                <th className="px-4 py-3 font-medium">Characteristic</th>
                <th className="px-4 py-3 font-medium">Specification</th>
                <th className="px-4 py-3 font-medium">Measured Value / Code</th>
                <th className="px-4 py-3 font-medium">Lab Valuation</th>
                <th className="px-4 py-3 font-medium">Remark</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#25303D]">
              {selectedLot.characteristics.map((ch) => (
                <tr key={ch.id}>
                  <td className="px-5 py-3.5 font-mono-num text-[#4DB1FF]">{ch.itemNo}</td>
                  <td className="px-4 py-3.5 font-medium text-white">
                    {ch.description} ({ch.micCode})
                  </td>
                  <td className="px-4 py-3.5 font-mono-num text-xs text-[#DCE2E8]">
                    {ch.type === 'Quantitative'
                      ? `${ch.lowerLimit?.toFixed(2)} .. ${ch.upperLimit?.toFixed(2)} ${ch.uom || ''}`
                      : `Catalog ${ch.catalogType} / ${ch.selectedSet}`}
                  </td>
                  <td className="px-4 py-3.5 font-mono-num font-semibold text-white">
                    {ch.measuredValue
                      ? ch.type === 'Quantitative'
                        ? `${ch.measuredValue} ${ch.uom || ''}`
                        : `${ch.measuredValue}${ch.codeText ? ` (${ch.codeText})` : ''}`
                      : 'Pending'}
                  </td>
                  <td className="px-4 py-3.5">
                    {ch.valuation === 'Accepted' && (
                      <span className="text-[#5DC122] font-semibold">✓ Accepted</span>
                    )}
                    {ch.valuation === 'Rejected' && (
                      <span className="text-[#FF5C77] font-semibold">✗ Rejected</span>
                    )}
                    {ch.valuation === 'Skipped' && (
                      <span className="text-[#8FA3B8]">Skipped</span>
                    )}
                    {ch.valuation === 'Pending' && (
                      <span className="text-[#98A6B5]">Pending</span>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-[#C8D1DB]">{ch.remark || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* SECTION 5: DEFECTS */}
      <section
        ref={registerSection('ud-defects')}
        className="bg-[#1B232D] border border-[#2A3441] rounded-lg p-6"
      >
        <h2 className="text-sm font-semibold text-white mb-3">
          Defects ({selectedLot.defects.length})
        </h2>
        {selectedLot.defects.length === 0 ? (
          <div className="py-6 text-center text-xs text-[#98A6B5]">
            No defects recorded for Inspection Lot {selectedLot.lotNumber}.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-[#151C24] border-b border-[#2A3441] text-[#98A6B5] text-left">
                  <th className="px-4 py-2.5 font-medium">Defect ID</th>
                  <th className="px-4 py-2.5 font-medium">Code Group / Code</th>
                  <th className="px-4 py-2.5 font-medium">Description</th>
                  <th className="px-4 py-2.5 font-medium">Severity</th>
                  <th className="px-4 py-2.5 font-medium text-right">Count</th>
                  <th className="px-4 py-2.5 font-medium">Detected By / Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#25303D]">
                {selectedLot.defects.map((def) => (
                  <tr key={def.id}>
                    <td className="px-4 py-3 font-mono-num font-semibold text-[#FF5C77]">
                      {def.id}
                    </td>
                    <td className="px-4 py-3 font-mono-num text-white">
                      {def.codeGroup} / {def.defectCode}
                    </td>
                    <td className="px-4 py-3 text-[#DCE2E8]">{def.description}</td>
                    <td className="px-4 py-3 font-medium text-[#F5B041]">{def.severity}</td>
                    <td className="px-4 py-3 text-right font-mono-num text-white">
                      {def.defectCount}
                    </td>
                    <td className="px-4 py-3 text-[#98A6B5]">
                      {def.detectedBy} · <span className="font-mono-num">{def.date}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* SECTION 6: QUALITY SCORE HISTORY */}
      <section
        ref={registerSection('ud-qscore')}
        className="bg-[#1B232D] border border-[#2A3441] rounded-lg p-6"
      >
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-sm font-semibold text-white">Quality Score History</h2>
            <p className="text-xs text-[#98A6B5] mt-0.5">
              Historical lot quality scores for Material {selectedLot.materialCode} (Plant{' '}
              {selectedLot.plant})
            </p>
          </div>
          <span className="font-mono-num text-xs text-[#4DB1FF]">Scale 0 – 100</span>
        </div>

        <div className="h-52 flex items-end justify-between gap-3 pt-4 px-2 border-b border-[#2A3441]">
          {historyData.map((pt) => {
            const isCurrent = pt.lot === selectedLot.lotNumber;
            const barColor =
              pt.score >= 95 ? '#5DC122' : pt.score >= 75 ? '#F5B041' : '#FF5C77';
            return (
              <div
                key={pt.lot}
                className="flex-1 flex flex-col items-center h-full justify-end group"
              >
                <span className="font-mono-num text-[11px] font-semibold text-white mb-1">
                  {pt.score}
                </span>
                <div className="w-full max-w-[52px] h-36 bg-[#141A21] rounded-t flex items-end overflow-hidden border border-[#2A3441]">
                  <div
                    style={{ height: `${pt.score}%`, backgroundColor: barColor }}
                    className={`w-full transition-opacity ${
                      isCurrent ? 'opacity-100' : 'opacity-80 group-hover:opacity-100'
                    }`}
                  />
                </div>
                <div className="mt-2 text-center pb-2">
                  <div
                    className={`font-mono-num text-[10px] ${
                      isCurrent ? 'text-[#4DB1FF] font-semibold' : 'text-[#98A6B5]'
                    }`}
                  >
                    ...{pt.lot.slice(-3)}
                  </div>
                  <div className="text-[10px] text-[#7B8B9C] font-mono-num">{pt.ud}</div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* SECTION 7: INSPECTION POINTS */}
      <section
        ref={registerSection('ud-points')}
        className="bg-[#1B232D] border border-[#2A3441] rounded-lg p-6"
      >
        <h2 className="text-sm font-semibold text-white mb-2">Inspection Points</h2>
        <p className="text-xs text-[#98A6B5]">
          Inspection Plan <span className="font-mono-num text-white">{selectedLot.planId}</span>{' '}
          uses Lot-Level Inspection (000 Without Inspection Points). All characteristic measurements
          are aggregated directly at Operation 0010.
        </p>
      </section>

      {/* SECTION 8: MATERIAL DOCUMENTS */}
      <section
        ref={registerSection('ud-matdocs')}
        className="bg-[#1B232D] border border-[#2A3441] rounded-lg overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-[#2A3441]">
          <h2 className="text-sm font-semibold text-white">
            Material Documents ({linkedMaterialDocs.length})
          </h2>
          <p className="text-xs text-[#98A6B5] mt-0.5">
            Click any Material Document number to open Process Flow, GRN Output Management, and G/L
            Accounting
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#151C24] border-b border-[#2A3441] text-xs text-[#98A6B5] text-left">
                <th className="px-5 py-3 font-medium">Material Document</th>
                <th className="px-4 py-3 font-medium">Document Type</th>
                <th className="px-4 py-3 font-medium">Header Text</th>
                <th className="px-4 py-3 font-medium">Posting Date</th>
                <th className="px-4 py-3 font-medium text-right">Line Items</th>
                <th className="px-4 py-3 w-8"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#25303D]">
              {linkedMaterialDocs.map((doc) => (
                <tr
                  key={doc.docNumber}
                  onClick={() => onNavigateDoc(doc.docNumber)}
                  className="hover:bg-[#222C38] cursor-pointer transition-colors"
                >
                  <td className="px-5 py-3.5 font-mono-num font-semibold text-[#4DB1FF]">
                    {doc.docNumber}
                  </td>
                  <td className="px-4 py-3.5 text-white font-medium">{doc.docType}</td>
                  <td className="px-4 py-3.5 text-[#DCE2E8]">{doc.headerText}</td>
                  <td className="px-4 py-3.5 font-mono-num text-[#DCE2E8]">{doc.postingDate}</td>
                  <td className="px-4 py-3.5 text-right font-mono-num text-white">
                    {doc.items.length}
                  </td>
                  <td className="px-4 py-3.5 text-[#8FA3B8]">
                    <ChevronRight className="w-4 h-4" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* SECTION 9: ADMINISTRATIVE DATA */}
      <section
        ref={registerSection('ud-admin')}
        className="bg-[#1B232D] border border-[#2A3441] rounded-lg p-6"
      >
        <h2 className="text-sm font-semibold text-white mb-4">Administrative Data</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 text-sm">
          <div>
            <div className="text-xs text-[#98A6B5]">Lot Created On</div>
            <div className="font-mono-num text-white mt-0.5">{selectedLot.createdDate}</div>
          </div>
          <div>
            <div className="text-xs text-[#98A6B5]">Results Recorded By</div>
            <div className="text-white mt-0.5">
              {selectedLot.resultsRecordedBy || 'Not Recorded Yet'}
            </div>
            <div className="font-mono-num text-xs text-[#8FA3B8]">
              {selectedLot.resultsRecordedOn}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#98A6B5]">Usage Decision Made By</div>
            <div className="text-white mt-0.5">{selectedLot.udMadeBy || 'Pending'}</div>
            <div className="font-mono-num text-xs text-[#8FA3B8]">{selectedLot.udMadeOn}</div>
          </div>
          <div>
            <div className="text-xs text-[#98A6B5]">System Status String</div>
            <div className="font-mono-num text-[#4DB1FF] mt-0.5">{selectedLot.systemStatus}</div>
          </div>
        </div>
      </section>

      {/* SECTION 10: ATTACHMENTS */}
      <section
        ref={registerSection('ud-attachments')}
        className="bg-[#1B232D] border border-[#2A3441] rounded-lg p-6"
      >
        <h2 className="text-sm font-semibold text-white mb-3">
          Attachments ({selectedLot.attachments.length})
        </h2>
        {selectedLot.attachments.length === 0 ? (
          <div className="py-5 text-center text-xs text-[#98A6B5]">
            No attachments uploaded for Lot {selectedLot.lotNumber}.
          </div>
        ) : (
          <div className="divide-y divide-[#25303D]">
            {selectedLot.attachments.map((att, i) => (
              <div key={i} className="py-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <FileText className="w-4 h-4 text-[#4DB1FF]" />
                  <div>
                    <div className="text-sm font-medium text-white">{att.name}</div>
                    <div className="text-xs text-[#98A6B5]">
                      {att.type} · {att.size} · {att.date}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* SECTION 11: CHANGES (AUDIT CHANGE LOG) */}
      <section
        ref={registerSection('ud-changes')}
        className="bg-[#1B232D] border border-[#2A3441] rounded-lg overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-[#2A3441] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-[#4DB1FF]" />
            <h2 className="text-sm font-semibold text-white">
              Changes ({selectedLot.changeLog?.length || 0})
            </h2>
          </div>
          <span className="text-xs text-[#98A6B5]">
            SAP S/4HANA Change Document Audit Log (CDHDR / CDPOS)
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-[#151C24] border-b border-[#2A3441] text-[#98A6B5] text-left">
                <th className="px-5 py-3 font-medium">Date / Time</th>
                <th className="px-4 py-3 font-medium">Changed By</th>
                <th className="px-4 py-3 font-medium">Object / Area</th>
                <th className="px-4 py-3 font-medium">Field / Event</th>
                <th className="px-4 py-3 font-medium">Old Value</th>
                <th className="px-4 py-3 font-medium">New Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#25303D]">
              {(selectedLot.changeLog || []).length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-[#98A6B5]">
                    No change history entries recorded yet.
                  </td>
                </tr>
              ) : (
                (selectedLot.changeLog || []).map((entry) => (
                  <tr key={entry.id} className="hover:bg-[#222C38]/40">
                    <td className="px-5 py-3 font-mono-num text-[#DCE2E8] whitespace-nowrap">
                      {entry.timestamp}
                    </td>
                    <td className="px-4 py-3 text-white font-medium whitespace-nowrap">
                      {entry.user}
                    </td>
                    <td className="px-4 py-3 text-[#4DB1FF] whitespace-nowrap">
                      {entry.objectArea}
                    </td>
                    <td className="px-4 py-3 text-white">{entry.field}</td>
                    <td className="px-4 py-3 text-[#98A6B5]">{entry.oldValue}</td>
                    <td className="px-4 py-3 text-[#5DC122]">{entry.newValue}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* MAIN SCREEN: MANAGE USAGE DECISIONS (11-FIELD LIST VIEW + OBJECT PAGE)     */
/* -------------------------------------------------------------------------- */
export const UsageDecisionsScreen: React.FC = () => {
  const {
    lots,
    materialDocs,
    plant: globalPlant,
    role,
    setRole,
    selectedLotId,
    setSelectedLotId,
    saveUsageDecision,
    completeInspection,
    resetUsageDecision,
    makeQuickUsageDecision,
    openCOAModal,
    setBreadcrumbs,
    navigateTo,
    pushToast,
  } = useQM();

  // Full 11-Field SAP Fiori Filter Bar State
  const [filterSearch, setFilterSearch] = useState('');
  const [filterEditingStatus, setFilterEditingStatus] = useState('ALL');
  const [filterLot, setFilterLot] = useState('');
  const [filterOrigin, setFilterOrigin] = useState('ALL');
  const [filterPlant, setFilterPlant] = useState(globalPlant);
  const [materialTokens, setMaterialTokens] = useState<string[]>([]);
  const [materialTokenInput, setMaterialTokenInput] = useState('');
  const [filterUDMade, setFilterUDMade] = useState<'ALL' | 'YES' | 'NO'>('ALL');
  const [filterResultsStatus, setFilterResultsStatus] = useState('ALL');
  const [filterLotStatus, setFilterLotStatus] = useState('ALL');
  const [filterEndDate, setFilterEndDate] = useState('ALL');
  const [filterSerial, setFilterSerial] = useState('ALL');

  // Adapt Filters visibility
  const [adaptModalOpen, setAdaptModalOpen] = useState(false);
  const [visibleFilterKeys, setVisibleFilterKeys] = useState<string[]>(
    ALL_UD_FILTER_FIELDS.map((f) => f.key)
  );

  // Multi-select & Quick UD Modal
  const [checkedLots, setCheckedLots] = useState<string[]>([]);
  const [quickUDModalOpen, setQuickUDModalOpen] = useState(false);
  const [quickUDCode, setQuickUDCode] = useState<UDCode>('A1');
  const [quickUDComments, setQuickUDComments] = useState('');

  // SAP Fiori Column Settings Popover (Sort Ascending, Sort Descending, Group By)
  const [sortField, setSortField] = useState<SortField>('lotNumber');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [groupBy, setGroupBy] = useState<GroupByField>('NONE');
  const [openColMenu, setOpenColMenu] = useState<string | null>(null);
  const colMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setFilterPlant(globalPlant);
  }, [globalPlant]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (colMenuRef.current && !colMenuRef.current.contains(e.target as Node)) {
        setOpenColMenu(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const selectedLot = useMemo(
    () => lots.find((l) => l.lotNumber === selectedLotId) ?? null,
    [lots, selectedLotId]
  );

  useEffect(() => {
    const crumbs: { label: string; onClick?: () => void }[] = [
      {
        label: 'Manage Usage Decisions (QA11 / F2345)',
        onClick: () => setSelectedLotId(null),
      },
    ];
    if (selectedLot) {
      crumbs.push({
        label: `Lot ${selectedLot.lotNumber} (${selectedLot.materialCode} · ${
          selectedLot.udMade ? 'Completed' : 'Open'
        })`,
      });
    }
    setBreadcrumbs(crumbs);
  }, [selectedLot, setBreadcrumbs, setSelectedLotId]);

  const canMakeUD = role === 'ALL' || role === 'ENGINEER';

  const handleAddMaterialToken = (val: string) => {
    const cleaned = val.trim().toUpperCase();
    if (!cleaned) return;
    if (!materialTokens.includes(cleaned)) {
      setMaterialTokens((prev) => [...prev, cleaned]);
    }
    setMaterialTokenInput('');
  };

  const filteredAndSortedLots = useMemo(() => {
    const filtered = lots.filter((l) => {
      if (filterSearch.trim()) {
        const q = filterSearch.trim().toLowerCase();
        const hit =
          l.lotNumber.toLowerCase().includes(q) ||
          l.materialCode.toLowerCase().includes(q) ||
          l.materialDesc.toLowerCase().includes(q) ||
          l.batch.toLowerCase().includes(q) ||
          l.systemStatus.toLowerCase().includes(q) ||
          l.udText.toLowerCase().includes(q);
        if (!hit) return false;
      }
      if (filterEditingStatus === 'OWN_DRAFT' && l.udMade) return false;
      if (filterEditingStatus === 'UNCHANGED' && !l.udMade) return false;
      if (filterLot && !l.lotNumber.includes(filterLot.trim())) return false;
      if (filterOrigin !== 'ALL' && l.inspType !== filterOrigin) return false;
      if (filterPlant && l.plant !== filterPlant.trim()) return false;

      // Material token filter (OR match across tokens + live input)
      const activeMatQueries = [
        ...materialTokens,
        ...(materialTokenInput.trim() ? [materialTokenInput.trim()] : []),
      ];
      if (activeMatQueries.length > 0) {
        const matchesAny = activeMatQueries.some(
          (tok) =>
            l.materialCode.toLowerCase().includes(tok.toLowerCase()) ||
            l.materialDesc.toLowerCase().includes(tok.toLowerCase())
        );
        if (!matchesAny) return false;
      }

      if (filterUDMade === 'YES' && !l.udMade) return false;
      if (filterUDMade === 'NO' && l.udMade) return false;
      if (filterResultsStatus !== 'ALL' && l.resultsStatus !== filterResultsStatus) return false;
      if (filterLotStatus !== 'ALL' && !l.systemStatus.includes(filterLotStatus)) return false;
      if (filterEndDate !== 'ALL' && l.scheduleBucket !== filterEndDate) return false;
      if (filterSerial === 'YES' && !l.serialNumbersRelevant) return false;
      if (filterSerial === 'NO' && l.serialNumbersRelevant) return false;
      return true;
    });

    const sorted = [...filtered].sort((a, b) => {
      let cmp = 0;
      if (sortField === 'lotQty') {
        cmp = a.lotQty - b.lotQty;
      } else if (sortField === 'udQualityScore') {
        cmp = (a.udMade ? a.udQualityScore : -1) - (b.udMade ? b.udQualityScore : -1);
      } else {
        const av = String(a[sortField] ?? '');
        const bv = String(b[sortField] ?? '');
        cmp = av.localeCompare(bv);
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });

    return sorted;
  }, [
    lots,
    filterSearch,
    filterEditingStatus,
    filterLot,
    filterOrigin,
    filterPlant,
    materialTokens,
    materialTokenInput,
    filterUDMade,
    filterResultsStatus,
    filterLotStatus,
    filterEndDate,
    filterSerial,
    sortField,
    sortDir,
  ]);

  // Dynamic Grouping when user picks "Group By" from any Column Settings popover
  const groupedTableRows = useMemo(() => {
    if (groupBy === 'NONE') {
      return [{ groupTitle: null as string | null, items: filteredAndSortedLots }];
    }
    const map = new Map<string, InspectionLot[]>();
    filteredAndSortedLots.forEach((lot) => {
      let key = '';
      if (groupBy === 'materialCode') {
        key = `Material: ${lot.materialCode} (${lot.materialDesc})`;
      } else if (groupBy === 'udMade') {
        key = lot.udMade ? 'Usage Decision: Made (Posted)' : 'Usage Decision: Open (Pending)';
      } else if (groupBy === 'systemStatus') {
        key = `System Status: ${lot.systemStatus}`;
      } else if (groupBy === 'resultsStatus') {
        key = `Results Recording Status: ${lot.resultsStatus}`;
      }
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(lot);
    });
    return Array.from(map.entries()).map(([groupTitle, items]) => ({ groupTitle, items }));
  }, [filteredAndSortedLots, groupBy]);

  // DETAIL VIEW: 11-SECTION OBJECT PAGE
  if (selectedLot) {
    return (
      <UsageDecisionObjectPage
        selectedLot={selectedLot}
        materialDocs={materialDocs}
        canMakeUD={canMakeUD}
        onSwitchToEngineer={() => setRole('ENGINEER')}
        onBack={() => setSelectedLotId(null)}
        onOpenCOA={(lotNo) => openCOAModal(lotNo)}
        onSaveUD={saveUsageDecision}
        onCompleteInspection={completeInspection}
        onResetUD={resetUsageDecision}
        onNavigateDoc={(docNo) =>
          navigateTo({ route: 'material-documents', selectedDocId: docNo })
        }
        onNavigateMaterial={() => navigateTo({ route: 'material-master' })}
      />
    );
  }

  const toggleCheck = (lotNo: string) => {
    setCheckedLots((prev) =>
      prev.includes(lotNo) ? prev.filter((x) => x !== lotNo) : [...prev, lotNo]
    );
  };

  const handleConfirmQuickUD = () => {
    makeQuickUsageDecision(checkedLots, quickUDCode, quickUDComments);
    setQuickUDModalOpen(false);
    setQuickUDComments('');
    setCheckedLots([]);
  };

  const renderColumnHeader = (
    colId: string,
    label: string,
    field: SortField,
    groupOption?: GroupByField,
    alignRight = false
  ) => {
    const isMenuOpen = openColMenu === colId;
    const isSorted = sortField === field;

    return (
      <th
        className={`px-4 py-3 font-medium relative select-none ${
          alignRight ? 'text-right' : 'text-left'
        }`}
      >
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setOpenColMenu(isMenuOpen ? null : colId);
          }}
          className={`inline-flex items-center gap-1 hover:text-white transition-colors whitespace-nowrap ${
            isSorted ? 'text-[#4DB1FF]' : 'text-[#98A6B5]'
          }`}
        >
          <span>{label}</span>
          {isSorted && (
            <span className="text-[10px]">{sortDir === 'asc' ? '↑' : '↓'}</span>
          )}
        </button>

        {isMenuOpen && (
          <div
            ref={colMenuRef}
            className={`absolute ${
              alignRight ? 'right-2' : 'left-2'
            } top-full mt-1 w-48 bg-[#1B232D] border border-[#394759] rounded-md shadow-2xl py-1 z-30 text-left font-normal`}
          >
            <div className="px-3 py-1.5 text-[10px] font-semibold text-[#8FA3B8] border-b border-[#25303D]">
              Column Settings — {label}
            </div>
            <button
              type="button"
              onClick={() => {
                setSortField(field);
                setSortDir('asc');
                setOpenColMenu(null);
              }}
              className="w-full px-3 py-2 text-xs text-[#EAECEE] hover:bg-[#242F3D] flex items-center gap-2"
            >
              <ArrowUpAZ className="w-3.5 h-3.5 text-[#4DB1FF]" />
              <span>Sort Ascending</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSortField(field);
                setSortDir('desc');
                setOpenColMenu(null);
              }}
              className="w-full px-3 py-2 text-xs text-[#EAECEE] hover:bg-[#242F3D] flex items-center gap-2"
            >
              <ArrowDownAZ className="w-3.5 h-3.5 text-[#4DB1FF]" />
              <span>Sort Descending</span>
            </button>
            {groupOption && (
              <button
                type="button"
                onClick={() => {
                  setGroupBy(groupBy === groupOption ? 'NONE' : groupOption);
                  setOpenColMenu(null);
                }}
                className="w-full px-3 py-2 text-xs text-[#EAECEE] hover:bg-[#242F3D] border-t border-[#25303D] flex items-center gap-2"
              >
                <Layers className="w-3.5 h-3.5 text-[#5DC122]" />
                <span>{groupBy === groupOption ? 'Clear Group By' : `Group By ${label}`}</span>
              </button>
            )}
          </div>
        )}
      </th>
    );
  };

  // LIST VIEW: MANAGE USAGE DECISIONS (11-FIELD FILTER BAR + QUICK UD + COLUMN POPOVERS)
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-white">Manage Usage Decisions</h1>
          <p className="text-xs text-[#98A6B5] mt-1">
            Fiori App F2345 / QA11 · Click any column header for Sort & Group By · Check rows for
            Make Quick Usage Decision
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedLotId('50000000250')}
            className="px-3.5 py-2 rounded-md border border-[#394759] hover:bg-[#242F3D] text-xs font-medium text-white whitespace-nowrap"
          >
            Inspect Lot 50000000250
          </button>
          <button
            type="button"
            onClick={() => setSelectedLotId('50000000251')}
            className="px-3.5 py-2 rounded-md bg-[#0070F2] hover:bg-[#1B80F5] text-white text-xs font-medium whitespace-nowrap"
          >
            Open Lot 50000000251
          </button>
        </div>
      </div>

      {/* FULL 11-FIELD SAP FIORI FILTER BAR */}
      <div className="bg-[#1B232D] border border-[#2A3441] rounded-lg p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3 text-xs">
          {/* 1. Search */}
          {visibleFilterKeys.includes('search') && (
            <div>
              <label className="block text-[#98A6B5] mb-1">Search</label>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#8FA3B8] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={filterSearch}
                  onChange={(e) => setFilterSearch(e.target.value)}
                  placeholder="Lot, Batch, Status..."
                  className="w-full h-8 pl-8 pr-2.5 rounded bg-[#12171C] border border-[#324050] text-white focus:border-[#4DB1FF] focus:outline-none"
                />
              </div>
            </div>
          )}

          {/* 2. Editing Status */}
          {visibleFilterKeys.includes('editingStatus') && (
            <div>
              <label className="block text-[#98A6B5] mb-1">Editing Status</label>
              <select
                value={filterEditingStatus}
                onChange={(e) => setFilterEditingStatus(e.target.value)}
                className="w-full h-8 px-2 rounded bg-[#12171C] border border-[#324050] text-white focus:border-[#4DB1FF] focus:outline-none"
              >
                <option value="ALL">All</option>
                <option value="OWN_DRAFT">Own Draft</option>
                <option value="LOCKED">Locked by Another User</option>
                <option value="UNSAVED">Unsaved Changes</option>
                <option value="UNCHANGED">Unchanged</option>
              </select>
            </div>
          )}

          {/* 3. Inspection Lot */}
          {visibleFilterKeys.includes('lot') && (
            <div>
              <label className="block text-[#98A6B5] mb-1">Inspection Lot</label>
              <input
                type="text"
                value={filterLot}
                onChange={(e) => setFilterLot(e.target.value)}
                placeholder="e.g. 50000000250"
                className="w-full h-8 px-2.5 rounded bg-[#12171C] border border-[#324050] font-mono-num text-white focus:border-[#4DB1FF] focus:outline-none"
              />
            </div>
          )}

          {/* 4. Inspection Lot Origin */}
          {visibleFilterKeys.includes('origin') && (
            <div>
              <label className="block text-[#98A6B5] mb-1">Inspection Lot Origin</label>
              <select
                value={filterOrigin}
                onChange={(e) => setFilterOrigin(e.target.value)}
                className="w-full h-8 px-2 rounded bg-[#12171C] border border-[#324050] text-white focus:border-[#4DB1FF] focus:outline-none"
              >
                <option value="ALL">All Origins</option>
                <option value="01">01 — Goods Receipt for PO</option>
                <option value="04">04 — GR from Production</option>
                <option value="05">05 — Other Goods Receipt</option>
              </select>
            </div>
          )}

          {/* 5. Plant */}
          {visibleFilterKeys.includes('plant') && (
            <div>
              <label className="block text-[#98A6B5] mb-1">Plant</label>
              <input
                type="text"
                value={filterPlant}
                onChange={(e) => setFilterPlant(e.target.value)}
                className="w-full h-8 px-2.5 rounded bg-[#12171C] border border-[#324050] font-mono-num text-white focus:border-[#4DB1FF] focus:outline-none"
              />
            </div>
          )}

          {/* 6. Material Token Filter (Multi-Input) */}
          {visibleFilterKeys.includes('material') && (
            <div className="sm:col-span-2 lg:col-span-2">
              <label className="block text-[#98A6B5] mb-1">
                Material <span className="text-[10px] text-[#7B8B9C]">(Enter to add token)</span>
              </label>
              <div className="min-h-[32px] px-2 py-1 rounded bg-[#12171C] border border-[#324050] focus-within:border-[#4DB1FF] flex flex-wrap items-center gap-1.5">
                {materialTokens.map((tok) => (
                  <span
                    key={tok}
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#222C38] border border-[#394759] font-mono-num text-[11px] text-[#4DB1FF]"
                  >
                    <span>={tok}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setMaterialTokens((prev) => prev.filter((x) => x !== tok))
                      }
                      aria-label={`Remove token ${tok}`}
                      className="text-[#8FA3B8] hover:text-white"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
                <input
                  type="text"
                  value={materialTokenInput}
                  onChange={(e) => setMaterialTokenInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ',') {
                      e.preventDefault();
                      handleAddMaterialToken(materialTokenInput);
                    }
                  }}
                  placeholder={materialTokens.length === 0 ? 'RM000021, LDPE...' : 'Add...'}
                  className="flex-1 min-w-[90px] bg-transparent text-xs text-white focus:outline-none"
                />
              </div>
            </div>
          )}

          {/* 7. Usage Decision Made */}
          {visibleFilterKeys.includes('udMade') && (
            <div>
              <label className="block text-[#98A6B5] mb-1">Usage Decision Made</label>
              <select
                value={filterUDMade}
                onChange={(e) => setFilterUDMade(e.target.value as 'ALL' | 'YES' | 'NO')}
                className="w-full h-8 px-2 rounded bg-[#12171C] border border-[#324050] text-white focus:border-[#4DB1FF] focus:outline-none"
              >
                <option value="ALL">All</option>
                <option value="YES">Yes</option>
                <option value="NO">No</option>
              </select>
            </div>
          )}

          {/* 8. Results Recording Status */}
          {visibleFilterKeys.includes('resultsStatus') && (
            <div>
              <label className="block text-[#98A6B5] mb-1">Results Recording Status</label>
              <select
                value={filterResultsStatus}
                onChange={(e) => setFilterResultsStatus(e.target.value)}
                className="w-full h-8 px-2 rounded bg-[#12171C] border border-[#324050] text-white focus:border-[#4DB1FF] focus:outline-none"
              >
                <option value="ALL">All Statuses</option>
                <option value="Not Started">Not Started</option>
                <option value="In Process">In Process</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
          )}

          {/* 9. Inspection Lot Status */}
          {visibleFilterKeys.includes('lotStatus') && (
            <div>
              <label className="block text-[#98A6B5] mb-1">Inspection Lot Status</label>
              <select
                value={filterLotStatus}
                onChange={(e) => setFilterLotStatus(e.target.value)}
                className="w-full h-8 px-2 rounded bg-[#12171C] border border-[#324050] font-mono-num text-white focus:border-[#4DB1FF] focus:outline-none"
              >
                <option value="ALL">All System Statuses</option>
                <option value="REL CALC SPRQ">REL CALC SPRQ</option>
                <option value="UD ICCO SPCO">UD ICCO SPCO</option>
              </select>
            </div>
          )}

          {/* 10. End of Inspection */}
          {visibleFilterKeys.includes('endDate') && (
            <div>
              <label className="block text-[#98A6B5] mb-1">End of Inspection</label>
              <select
                value={filterEndDate}
                onChange={(e) => setFilterEndDate(e.target.value)}
                className="w-full h-8 px-2 rounded bg-[#12171C] border border-[#324050] text-white focus:border-[#4DB1FF] focus:outline-none"
              >
                <option value="ALL">All Dates</option>
                <option value="Overdue">Overdue</option>
                <option value="Today">Today (08.12.2026)</option>
                <option value="Upcoming">Upcoming</option>
              </select>
            </div>
          )}

          {/* 11. Serial Numbers Relevant */}
          {visibleFilterKeys.includes('serial') && (
            <div>
              <label className="block text-[#98A6B5] mb-1">Serial Numbers Relevant</label>
              <select
                value={filterSerial}
                onChange={(e) => setFilterSerial(e.target.value)}
                className="w-full h-8 px-2 rounded bg-[#12171C] border border-[#324050] text-white focus:border-[#4DB1FF] focus:outline-none"
              >
                <option value="ALL">All</option>
                <option value="YES">Yes</option>
                <option value="NO">No</option>
              </select>
            </div>
          )}
        </div>

        {/* Filter Bar Footer: Go + Adapt Filters + Quick Material Token Shortcuts */}
        <div className="pt-3 border-t border-[#25303D] flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2 text-[#98A6B5]">
            <span>Quick Material Token:</span>
            {['RM000021', 'RM000002', 'RM000112'].map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => handleAddMaterialToken(code)}
                className="font-mono-num text-[11px] text-[#4DB1FF] hover:underline"
              >
                +{code}
              </button>
            ))}
            {groupBy !== 'NONE' && (
              <>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => setGroupBy('NONE')}
                  className="text-[#F5B041] hover:underline"
                >
                  Clear Grouping ({groupBy}) ×
                </button>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setFilterSearch('');
                setFilterEditingStatus('ALL');
                setFilterLot('');
                setFilterOrigin('ALL');
                setFilterPlant('1100');
                setMaterialTokens([]);
                setMaterialTokenInput('');
                setFilterUDMade('ALL');
                setFilterResultsStatus('ALL');
                setFilterLotStatus('ALL');
                setFilterEndDate('ALL');
                setFilterSerial('ALL');
                setGroupBy('NONE');
              }}
              className="h-8 px-3 rounded border border-[#324050] hover:bg-[#242F3D] text-[#DCE2E8]"
            >
              Reset
            </button>
            <button
              type="button"
              onClick={() => setAdaptModalOpen(true)}
              className="h-8 px-3 rounded border border-[#394759] hover:bg-[#242F3D] text-[#DCE2E8] flex items-center gap-1.5"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#4DB1FF]" />
              <span>Adapt Filters ({visibleFilterKeys.length})</span>
            </button>
            <button
              type="button"
              onClick={() =>
                pushToast({
                  type: 'info',
                  title: `Worklist refreshed (${filteredAndSortedLots.length} lots)`,
                  detail: `Active filters applied for Plant ${filterPlant || 'All'}.`,
                })
              }
              className="h-8 px-4 rounded bg-[#0070F2] hover:bg-[#1B80F5] text-white font-medium"
            >
              Go
            </button>
          </div>
        </div>
      </div>

      {/* INSPECTION LOTS TABLE WITH MULTI-SELECT, MAKE QUICK USAGE DECISION & COLUMN SETTINGS POPOVER */}
      <div className="bg-[#1B232D] border border-[#2A3441] rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#2A3441] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-white">
              Inspection Lots ({filteredAndSortedLots.length})
            </h2>
            <p className="text-xs text-[#98A6B5] mt-0.5">
              Select rows for Make Quick Usage Decision, or click any column heading for Sort /
              Group By
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={checkedLots.length === 0 || !canMakeUD}
              onClick={() => setQuickUDModalOpen(true)}
              className="h-8 px-3.5 rounded bg-[#0070F2] hover:bg-[#1B80F5] disabled:bg-[#222C38] disabled:text-[#7B8B9C] disabled:cursor-not-allowed text-white text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>
                Make Quick Usage Decision{checkedLots.length > 0 ? ` (${checkedLots.length})` : ''}
              </span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px] text-sm">
            <thead>
              <tr className="bg-[#151C24] border-b border-[#2A3441] text-xs">
                <th className="px-4 py-3 w-10 text-center">
                  <input
                    type="checkbox"
                    aria-label="Select all lots"
                    checked={
                      filteredAndSortedLots.length > 0 &&
                      checkedLots.length === filteredAndSortedLots.length
                    }
                    onChange={(e) =>
                      setCheckedLots(
                        e.target.checked ? filteredAndSortedLots.map((l) => l.lotNumber) : []
                      )
                    }
                    className="accent-[#0070F2] w-3.5 h-3.5 cursor-pointer"
                  />
                </th>
                {renderColumnHeader('lot', 'Inspection Lot', 'lotNumber')}
                {renderColumnHeader('material', 'Material', 'materialCode', 'materialCode')}
                {renderColumnHeader('batch', 'Batch', 'batch')}
                {renderColumnHeader('status', 'System Status', 'systemStatus', 'systemStatus')}
                {renderColumnHeader('ud', 'Usage Decision', 'udText', 'udMade')}
                {renderColumnHeader('end', 'End of Inspection', 'lotEndDateLabel', 'resultsStatus')}
                {renderColumnHeader('score', 'Score', 'udQualityScore', undefined, true)}
                {renderColumnHeader('qty', 'Lot Qty', 'lotQty', undefined, true)}
                <th className="px-4 py-3 w-8"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#25303D]">
              {filteredAndSortedLots.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-5 py-10 text-center text-sm text-[#98A6B5]">
                    No inspection lots match your filter criteria.
                  </td>
                </tr>
              ) : (
                groupedTableRows.map((grp, gIdx) => (
                  <React.Fragment key={grp.groupTitle ?? `flat-${gIdx}`}>
                    {grp.groupTitle && (
                      <tr className="bg-[#141A21] border-y border-[#2A3441]">
                        <td
                          colSpan={10}
                          className="px-4 py-2 text-xs font-semibold text-[#4DB1FF]"
                        >
                          {grp.groupTitle}{' '}
                          <span className="text-[#8FA3B8] font-normal">
                            ({grp.items.length} {grp.items.length === 1 ? 'Lot' : 'Lots'})
                          </span>
                        </td>
                      </tr>
                    )}

                    {grp.items.map((lot) => {
                      const isChecked = checkedLots.includes(lot.lotNumber);
                      return (
                        <tr
                          key={lot.lotNumber}
                          onClick={() => setSelectedLotId(lot.lotNumber)}
                          className={`cursor-pointer transition-colors ${
                            isChecked ? 'bg-[#0070F2]/10' : 'hover:bg-[#222C38]'
                          }`}
                        >
                          <td
                            className="px-4 py-3.5 text-center"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => toggleCheck(lot.lotNumber)}
                              aria-label={`Select lot ${lot.lotNumber}`}
                              className="accent-[#0070F2] w-3.5 h-3.5 cursor-pointer"
                            />
                          </td>

                          {/* Clickable Lot Link */}
                          <td className="px-4 py-3.5">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedLotId(lot.lotNumber);
                              }}
                              className="font-mono-num font-semibold text-[#4DB1FF] hover:underline"
                            >
                              {lot.lotNumber}
                            </button>
                            <div className="text-[11px] text-[#8FA3B8]">
                              Origin {lot.inspType} · Plant {lot.plant}
                            </div>
                          </td>

                          {/* Clickable Material Link */}
                          <td className="px-4 py-3.5">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                navigateTo({ route: 'material-master' });
                              }}
                              className="font-mono-num text-[#4DB1FF] hover:underline font-medium"
                            >
                              {lot.materialCode}
                            </button>
                            <span className="text-[#DCE2E8] ml-1.5 text-xs">
                              ({lot.materialDesc})
                            </span>
                          </td>

                          {/* Clickable Batch Link */}
                          <td className="px-4 py-3.5">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedLotId(lot.lotNumber);
                              }}
                              className="font-mono-num text-[#4DB1FF] hover:underline"
                            >
                              {lot.batch}
                            </button>
                          </td>

                          <td className="px-4 py-3.5 font-mono-num text-xs text-[#DCE2E8]">
                            {lot.systemStatus}
                          </td>

                          <td className="px-4 py-3.5 font-medium text-xs">
                            {lot.udMade ? (
                              <span
                                className={
                                  lot.udCode === 'R1' ? 'text-[#FF5C77]' : 'text-[#5DC122]'
                                }
                              >
                                {lot.udCode} · {lot.udText}
                              </span>
                            ) : (
                              <span className="text-[#F5B041]">Open ({lot.resultsStatus})</span>
                            )}
                          </td>

                          <td className="px-4 py-3.5 text-xs whitespace-nowrap">
                            <span
                              className={
                                lot.scheduleBucket === 'Overdue'
                                  ? 'text-[#FF5C77]'
                                  : lot.scheduleBucket === 'Today'
                                  ? 'text-[#F5B041]'
                                  : 'text-[#4DB1FF]'
                              }
                            >
                              {lot.lotEndDateLabel}
                            </span>
                          </td>

                          <td className="px-4 py-3.5 text-right font-mono-num text-white">
                            {lot.udMade ? lot.udQualityScore : '—'}
                          </td>

                          <td className="px-4 py-3.5 text-right font-mono-num text-white whitespace-nowrap">
                            {lot.lotQty.toLocaleString()} {lot.uom}
                          </td>

                          <td className="px-4 py-3.5 text-[#8FA3B8]">
                            <ChevronRight className="w-4 h-4" />
                          </td>
                        </tr>
                      );
                    })}
                  </React.Fragment>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ADAPT FILTERS MODAL */}
      {adaptModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-[#1B232D] border border-[#394759] rounded-lg w-full max-w-md max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#2A3441] flex items-center justify-between shrink-0">
              <div>
                <h2 className="text-sm font-semibold text-white">Adapt Filters</h2>
                <p className="text-xs text-[#98A6B5] mt-0.5">
                  Choose which SAP Fiori filter bar fields are displayed
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAdaptModalOpen(false)}
                className="p-1 text-[#98A6B5] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 divide-y divide-[#25303D] overflow-y-auto">
              {ALL_UD_FILTER_FIELDS.map((field) => {
                const checked = visibleFilterKeys.includes(field.key);
                return (
                  <label
                    key={field.key}
                    className="py-2.5 flex items-center justify-between cursor-pointer text-xs"
                  >
                    <span className="text-[#EAECEE]">{field.label}</span>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setVisibleFilterKeys((prev) =>
                          prev.includes(field.key)
                            ? prev.filter((k) => k !== field.key)
                            : [...prev, field.key]
                        )
                      }
                      className="accent-[#0070F2] w-4 h-4"
                    />
                  </label>
                );
              })}
            </div>
            <div className="px-5 py-3 border-t border-[#2A3441] flex justify-between items-center shrink-0">
              <button
                type="button"
                onClick={() => setVisibleFilterKeys(ALL_UD_FILTER_FIELDS.map((f) => f.key))}
                className="text-xs text-[#4DB1FF] hover:underline"
              >
                Show All 11 Fields
              </button>
              <button
                type="button"
                onClick={() => setAdaptModalOpen(false)}
                className="px-4 py-1.5 rounded bg-[#0070F2] hover:bg-[#1B80F5] text-white text-xs font-medium"
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MAKE QUICK USAGE DECISION MODAL */}
      {quickUDModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-[#1B232D] border border-[#394759] rounded-lg w-full max-w-lg max-h-[88vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#2A3441] flex items-center justify-between shrink-0">
              <div>
                <h2 className="text-sm font-semibold text-white">Make Quick Usage Decision</h2>
                <p className="text-xs text-[#98A6B5] mt-0.5">
                  Apply decision code to {checkedLots.length} selected inspection lot
                  {checkedLots.length > 1 ? 's' : ''} ({checkedLots.join(', ')})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQuickUDModalOpen(false)}
                className="p-1 text-[#98A6B5] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto text-xs">
              <div>
                <label className="block text-[#98A6B5] mb-2">Select Usage Decision Code</label>
                <div className="space-y-2">
                  {UD_QUICK_CODES.map((opt) => (
                    <label
                      key={opt.code}
                      className={`flex items-center justify-between p-3 rounded border cursor-pointer ${
                        quickUDCode === opt.code
                          ? 'bg-[#0070F2]/15 border-[#4DB1FF]'
                          : 'bg-[#151C24] border-[#2A3441]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <input
                          type="radio"
                          name="quick-ud-code"
                          checked={quickUDCode === opt.code}
                          onChange={() => setQuickUDCode(opt.code)}
                          className="accent-[#0070F2]"
                        />
                        <span
                          className={`font-medium ${
                            opt.code === 'R1' ? 'text-[#FF5C77]' : 'text-white'
                          }`}
                        >
                          {opt.label}
                        </span>
                      </span>
                      <span className="font-mono-num text-[#98A6B5]">
                        Score {opt.qualityScore}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[#98A6B5] mb-1">
                  Quick Usage Decision Note (Optional)
                </label>
                <textarea
                  rows={2}
                  value={quickUDComments}
                  onChange={(e) => setQuickUDComments(e.target.value)}
                  placeholder="Optional QA release note recorded in Changes audit log..."
                  className="w-full p-2.5 rounded bg-[#12171C] border border-[#394759] text-white focus:border-[#4DB1FF] focus:outline-none"
                />
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-[#2A3441] flex justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setQuickUDModalOpen(false)}
                className="px-3.5 py-2 rounded-md border border-[#394759] text-xs text-[#DCE2E8]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmQuickUD}
                className="px-4 py-2 rounded-md bg-[#0070F2] hover:bg-[#1B80F5] text-white text-xs font-medium"
              >
                Post Quick Usage Decision
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
