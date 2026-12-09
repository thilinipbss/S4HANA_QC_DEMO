import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Beaker,
  Check,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  ExternalLink,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  Mail,
  Plus,
  Printer,
  RefreshCw,
  Search,
  X,
  XCircle,
} from 'lucide-react';
import {
  AnchorSectionDef,
  FioriAnchorTabBar,
  useObjectPageScrollSpy,
} from '../components/fiori/FioriObjectPage';
import { useQM } from '../context/QMContext';
import { InspectionLot, MaterialDocument, RecordedCharacteristic } from '../types/qm';

interface OutputItemRow {
  id: string;
  outputType: string;
  description: string;
  channel: 'PRINT' | 'EMAIL';
  formTemplate: string;
  status: 'Completed' | 'In Preparation';
  dispatchTime: string;
  recipient: string;
  createdOn: string;
}

/* -------------------------------------------------------------------------- */
/* SAP SEGMENTED PROGRESS PILL (E.G. 14 | 2)                                  */
/* -------------------------------------------------------------------------- */
const SegmentedProgressPill: React.FC<{
  completed: number;
  remaining: number;
  rejected?: number;
}> = ({ completed, remaining, rejected = 0 }) => {
  const total = Math.max(1, completed + remaining);
  const completedPct = Math.round((completed / total) * 100);
  const remainingPct = 100 - completedPct;

  return (
    <div className="inline-flex items-center gap-2.5">
      <div className="inline-flex items-center h-7 min-w-[96px] rounded overflow-hidden border border-[#2e3742] font-mono-num text-xs font-bold shadow-inner">
        {completed > 0 && (
          <div
            style={{ width: `${Math.max(28, completedPct)}%` }}
            className={`h-full px-2.5 flex items-center justify-center ${
              rejected > 0
                ? 'bg-[#C47F17] text-white'
                : 'bg-[#2B7C2B] text-white'
            }`}
            title={`${completed} Processing Is Completed`}
          >
            {completed}
          </div>
        )}
        {remaining > 0 && (
          <div
            style={{ width: `${Math.max(24, remainingPct)}%` }}
            className="h-full px-2.5 bg-[#2A3746] text-[#DCE2E8] border-l border-[#12171c] flex items-center justify-center"
            title={`${remaining} Can Be Processed / Open`}
          >
            {remaining}
          </div>
        )}
      </div>
      <span className="font-mono-num text-xs text-[#98A6B5]">
        {completed} | {remaining}
      </span>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* DEDICATED INSPECTION OPERATION SCREEN (#InspectionOperation-display)       */
/* -------------------------------------------------------------------------- */
const InspectionOperationScreen: React.FC<{
  lot: InspectionLot;
  onBackToLot: () => void;
  onNavigateRecordResults: (lotNo: string) => void;
  onOpenCOA: (lotNo: string) => void;
}> = ({ lot, onBackToLot, onNavigateRecordResults, onOpenCOA }) => {
  const [charSearch, setCharSearch] = useState('');
  const [selectedChar, setSelectedChar] = useState<RecordedCharacteristic | null>(null);

  const opTitle =
    lot.operationTitle ||
    (lot.plant === 'PP05' ? '0010 PP 5 Quality Inspection' : '0010 Quality Inspection');
  const paddedMat = lot.paddedMaterialCode || lot.materialCode.padStart(18, '0');
  const paddedLot = lot.lotNumber.padStart(12, '0');

  const totalChars = lot.characteristics.length;
  const completedCount = lot.characteristics.filter(
    (c) => c.valuation === 'Accepted' || c.valuation === 'Rejected'
  ).length;
  const remainingCount = totalChars - completedCount;
  const rejectedCount = lot.characteristics.filter((c) => c.valuation === 'Rejected').length;

  const filteredChars = useMemo(() => {
    const q = charSearch.trim().toLowerCase();
    if (!q) return lot.characteristics;
    return lot.characteristics.filter((c) => {
      const spec =
        c.specText ||
        (c.type === 'Quantitative'
          ? `${c.lowerLimit} .. ${c.upperLimit}`
          : `${c.catalogType || ''} ${c.selectedSet || ''}`);
      return `${c.itemNo} ${c.description} ${c.micCode} ${c.measuredValue} ${spec}`
        .toLowerCase()
        .includes(q);
    });
  }, [lot.characteristics, charSearch]);

  return (
    <div className="space-y-5">
      {/* Sticky Operation Object Header */}
      <div className="sticky -top-6 z-20 -mx-6 px-6 py-4 bg-[#1c2228]/95 backdrop-blur border-b border-[#2e3742] shadow-md">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs text-[#98A6B5]">
              <button
                type="button"
                onClick={onBackToLot}
                className="text-[#4DB1FF] hover:underline flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Inspection Lot {lot.lotNumber}</span>
              </button>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num text-[#8FA3B8]">#InspectionOperation-display</span>
            </div>
            <h1 className="text-xl font-semibold text-white">{opTitle}</h1>
            <div className="text-xs text-[#C8D1DB] font-mono-num">
              {lot.materialDesc} ({paddedMat}) / Batch: {lot.batch}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigateRecordResults(lot.lotNumber)}
              className="px-3.5 py-2 rounded-md bg-[#0070F2] hover:bg-[#1B80F5] text-white text-xs font-medium flex items-center gap-1.5 whitespace-nowrap"
            >
              <ClipboardCheck className="w-3.5 h-3.5" />
              <span>Record Results</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenCOA(lot.lotNumber)}
              className="px-3.5 py-2 rounded-md border border-[#394759] hover:bg-[#242F3D] text-xs font-medium text-[#DCE2E8] flex items-center gap-1.5 whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5 text-[#4DB1FF]" />
              <span>Print COA</span>
            </button>
          </div>
        </div>

        {/* Operation Header KPI Strip */}
        <div className="flex flex-wrap items-center gap-8 mt-4 pt-3.5 border-t border-[#25303D]">
          <div>
            <div className="text-[11px] text-[#98A6B5]">Inspection Lot</div>
            <button
              type="button"
              onClick={onBackToLot}
              className="font-mono-num text-sm font-semibold text-[#4DB1FF] hover:underline mt-0.5"
            >
              {paddedLot}
            </button>
          </div>
          <div>
            <div className="text-[11px] text-[#98A6B5]">Plant</div>
            <div className="font-mono-num text-sm font-semibold text-white mt-0.5">
              {lot.plantDisplay || lot.plant}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#98A6B5]">Number of Characteristics</div>
            <div className="font-mono-num text-base font-bold text-white mt-0.5">{totalChars}</div>
          </div>
          <div>
            <div className="text-[11px] text-[#98A6B5] mb-1">Progress of Characteristics</div>
            <SegmentedProgressPill
              completed={completedCount}
              remaining={remainingCount}
              rejected={rejectedCount}
            />
          </div>
        </div>
      </div>

      {/* Characteristics Table Section */}
      <div className="bg-[#1c2228] border border-[#2e3742] rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#2e3742] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-white">
              Characteristics ({filteredChars.length}
              {charSearch.trim() ? ` of ${totalChars}` : ''})
            </h2>
            <p className="text-xs text-[#98A6B5] mt-0.5">
              Click any characteristic row for full single-result details or use Record Results to
              edit values
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-3.5 h-3.5 text-[#8FA3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={charSearch}
              onChange={(e) => setCharSearch(e.target.value)}
              placeholder="Search characteristics..."
              className="w-full h-9 pl-9 pr-8 rounded bg-[#12171c] border border-[#324050] text-xs text-white placeholder-[#7B8B9C] focus:border-[#4DB1FF] focus:outline-none"
            />
            {charSearch && (
              <button
                type="button"
                onClick={() => setCharSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8FA3B8] hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-[#161c22] border-b border-[#2e3742] text-[#98A6B5] text-left">
                <th className="px-5 py-3 font-medium">Characteristics</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium text-center">Valuation</th>
                <th className="px-4 py-3 font-medium text-right">Inspected / Nonconforming</th>
                <th className="px-4 py-3 font-medium text-right">Summarized Result</th>
                <th className="px-4 py-3 font-medium">Single Results</th>
                <th className="px-4 py-3 font-medium">Specification</th>
                <th className="px-3 py-3 w-8"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#25303D]">
              {filteredChars.map((ch) => {
                const isCompleted = ch.valuation === 'Accepted' || ch.valuation === 'Rejected';
                const isSkipped = ch.valuation === 'Skipped';
                const nonconf = ch.valuation === 'Rejected' ? Math.max(1, ch.inspectedCount) : 0;
                const statusLabel = isCompleted
                  ? 'Processing Is Completed'
                  : isSkipped
                  ? 'Skipped (Commercial Approval)'
                  : 'Can Be Processed';

                const specDisplay =
                  ch.specText ||
                  (ch.type === 'Quantitative'
                    ? `${ch.lowerLimit?.toFixed(1)} .. ${ch.upperLimit?.toFixed(1)}`
                    : `RM (OK/ NOT OK/ NA)`);

                const blockCount = Math.min(5, Math.max(1, ch.inspectedCount || ch.sampleSize || 1));

                return (
                  <tr
                    key={ch.id}
                    onClick={() => setSelectedChar(ch)}
                    className="hover:bg-[#222C38] cursor-pointer transition-colors"
                  >
                    {/* Characteristics: 0010 Weight (g) */}
                    <td className="px-5 py-3.5">
                      <div className="font-medium text-white">
                        <span className="font-mono-num text-[#4DB1FF] font-semibold mr-1.5">
                          {ch.itemNo}
                        </span>
                        <span>{ch.description}</span>
                      </div>
                      <div className="font-mono-num text-[11px] text-[#8FA3B8] mt-0.5">
                        {ch.micCode}
                      </div>
                    </td>

                    {/* Status */}
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span
                        className={
                          isCompleted
                            ? 'text-[#5DC122] font-medium'
                            : isSkipped
                            ? 'text-[#F5B041] font-medium'
                            : 'text-[#C8D1DB]'
                        }
                      >
                        {statusLabel}
                      </span>
                    </td>

                    {/* Valuation */}
                    <td className="px-4 py-3.5 text-center">
                      {ch.valuation === 'Accepted' && (
                        <span
                          className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#1C3B22] text-[#5DC122]"
                          title="Accepted"
                        >
                          <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                        </span>
                      )}
                      {ch.valuation === 'Rejected' && (
                        <span
                          className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#3D1D24] text-[#FF5C77]"
                          title="Rejected"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                        </span>
                      )}
                      {(ch.valuation === 'Pending' || ch.valuation === 'Skipped') && (
                        <span className="text-[#7B8B9C]">—</span>
                      )}
                    </td>

                    {/* Inspected / Nonconforming */}
                    <td className="px-4 py-3.5 text-right font-mono-num text-white whitespace-nowrap">
                      <span>{ch.inspectedCount}</span>
                      <span className="text-[#6E7E90] mx-1">/</span>
                      <span className={nonconf > 0 ? 'text-[#FF5C77] font-semibold' : 'text-[#C8D1DB]'}>
                        {nonconf}
                      </span>
                    </td>

                    {/* Summarized Result */}
                    <td className="px-4 py-3.5 text-right font-mono-num font-semibold text-white whitespace-nowrap">
                      {isCompleted && ch.measuredValue
                        ? ch.measuredValue
                        : isSkipped
                        ? 'Skipped'
                        : '—'}
                    </td>

                    {/* Single Results Visual Block Bars */}
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-1" title={`Single Results (${ch.valuation})`}>
                        {ch.valuation === 'Accepted' &&
                          Array.from({ length: blockCount }).map((_, idx) => (
                            <span
                              key={idx}
                              className="inline-block w-4 h-3.5 rounded-[2px] bg-[#36A41D] border border-[#5DC122]/60"
                            />
                          ))}
                        {ch.valuation === 'Rejected' &&
                          Array.from({ length: blockCount }).map((_, idx) => (
                            <span
                              key={idx}
                              className="inline-block w-4 h-3.5 rounded-[2px] bg-[#E03E52] border border-[#FF5C77]/70"
                            />
                          ))}
                        {ch.valuation === 'Pending' &&
                          Array.from({ length: Math.min(3, blockCount) }).map((_, idx) => (
                            <span
                              key={idx}
                              className="inline-block w-4 h-3.5 rounded-[2px] bg-[#161c22] border border-[#3B4A5C]"
                            />
                          ))}
                        {ch.valuation === 'Skipped' && (
                          <span className="inline-block w-8 h-3.5 rounded-[2px] bg-[#3A2F1C] border border-[#8E6928]" />
                        )}
                      </div>
                    </td>

                    {/* Specification */}
                    <td className="px-4 py-3.5 font-mono-num text-[#DCE2E8] whitespace-nowrap">
                      {specDisplay}
                    </td>

                    <td className="px-3 py-3.5 text-[#8FA3B8]">
                      <ChevronRight className="w-4 h-4" />
                    </td>
                  </tr>
                );
              })}

              {filteredChars.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-5 py-8 text-center text-xs text-[#98A6B5]">
                    No characteristics match &ldquo;{charSearch}&rdquo;.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Characteristic Single-Result Detail Modal */}
      {selectedChar && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-[#1c2228] border border-[#2e3742] rounded-lg w-full max-w-lg shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#2e3742] flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-white">
                  {selectedChar.itemNo} {selectedChar.description}
                </h3>
                <p className="text-xs text-[#98A6B5] font-mono-num mt-0.5">
                  Operation {opTitle} · Lot {paddedLot} · MIC {selectedChar.micCode}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedChar(null)}
                className="text-[#98A6B5] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 grid grid-cols-2 gap-4 text-xs">
              <div>
                <div className="text-[#98A6B5]">Processing Status</div>
                <div className="text-sm text-white font-medium mt-0.5">
                  {selectedChar.valuation === 'Accepted' || selectedChar.valuation === 'Rejected'
                    ? 'Processing Is Completed'
                    : selectedChar.valuation === 'Skipped'
                    ? 'Skipped'
                    : 'Can Be Processed'}
                </div>
              </div>
              <div>
                <div className="text-[#98A6B5]">Valuation</div>
                <div
                  className={`text-sm font-semibold mt-0.5 ${
                    selectedChar.valuation === 'Accepted'
                      ? 'text-[#5DC122]'
                      : selectedChar.valuation === 'Rejected'
                      ? 'text-[#FF5C77]'
                      : 'text-[#F5B041]'
                  }`}
                >
                  {selectedChar.valuation}
                </div>
              </div>
              <div>
                <div className="text-[#98A6B5]">Summarized Result</div>
                <div className="font-mono-num text-sm font-semibold text-white mt-0.5">
                  {selectedChar.measuredValue || '—'}
                  {selectedChar.type === 'Quantitative' && selectedChar.uom
                    ? ` ${selectedChar.uom}`
                    : ''}
                </div>
              </div>
              <div>
                <div className="text-[#98A6B5]">Inspected / Nonconforming</div>
                <div className="font-mono-num text-sm text-white mt-0.5">
                  {selectedChar.inspectedCount} /{' '}
                  {selectedChar.valuation === 'Rejected' ? Math.max(1, selectedChar.inspectedCount) : 0}
                </div>
              </div>
              <div className="col-span-2">
                <div className="text-[#98A6B5]">Specification</div>
                <div className="font-mono-num text-sm text-white mt-0.5">
                  {selectedChar.specText ||
                    (selectedChar.type === 'Quantitative'
                      ? `${selectedChar.lowerLimit} .. ${selectedChar.upperLimit} ${selectedChar.uom || ''}`
                      : 'RM (OK/ NOT OK/ NA)')}
                </div>
              </div>
              <div className="col-span-2">
                <div className="text-[#98A6B5]">Remark</div>
                <div className="text-sm text-[#DCE2E8] mt-0.5">{selectedChar.remark || '—'}</div>
              </div>
            </div>
            <div className="px-5 py-3.5 border-t border-[#2e3742] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedChar(null);
                  onNavigateRecordResults(lot.lotNumber);
                }}
                className="px-3.5 py-1.5 rounded bg-[#0070F2] hover:bg-[#1B80F5] text-xs font-medium text-white"
              >
                Record / Edit Result
              </button>
              <button
                type="button"
                onClick={() => setSelectedChar(null)}
                className="px-3.5 py-1.5 rounded border border-[#394759] text-xs text-[#DCE2E8]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* INSPECTION LOT OBJECT PAGE (CONTINUOUSLY SCROLLABLE + STICKY ANCHOR TABS)  */
/* -------------------------------------------------------------------------- */
const InspectionLotObjectPage: React.FC<{
  lot: InspectionLot;
  materialDocs: MaterialDocument[];
  onBack: () => void;
  onOpenOperation: () => void;
  onOpenCOA: (lotNo: string) => void;
  onOpenSampleDrawing: (lotNo: string) => void;
  onNavigatePlan: (planId: string) => void;
  onNavigateRecordResults: (lotNo: string) => void;
  onNavigateUsageDecision: (lotNo: string) => void;
  onNavigateDoc: (docNo: string) => void;
  onNotify: (title: string, detail: string) => void;
}> = ({
  lot,
  materialDocs,
  onBack,
  onOpenOperation,
  onOpenCOA,
  onOpenSampleDrawing,
  onNavigatePlan,
  onNavigateRecordResults,
  onNavigateUsageDecision,
  onNavigateDoc,
  onNotify,
}) => {
  const [outputDialogOpen, setOutputDialogOpen] = useState(false);
  const [selectedChar, setSelectedChar] = useState<RecordedCharacteristic | null>(null);
  const [orderModalOpen, setOrderModalOpen] = useState(false);

  const [outputItems, setOutputItems] = useState<OutputItemRow[]>([
    {
      id: 'out-1',
      outputType: 'FORM_INSPECTION_REPORT',
      description: 'Inspection Report / Certificate of Analysis (COA)',
      channel: 'PRINT',
      formTemplate: 'QM_COA_EDINBOROUGH_ISO',
      status: 'Completed',
      dispatchTime: '1 (Immediately)',
      recipient: 'LP01 — Padukka QA Laser Printer',
      createdOn: lot.udMadeOn || `${lot.createdDate} 14:20`,
    },
    {
      id: 'out-2',
      outputType: 'FORM_INSPECTION_REPORT',
      description: 'Inspection Report / Certificate of Analysis (COA)',
      channel: 'EMAIL',
      formTemplate: 'QM_COA_EDINBOROUGH_ISO',
      status: 'Completed',
      dispatchTime: '1 (Immediately)',
      recipient: 'qa.release@edinborough.lk',
      createdOn: lot.udMadeOn || `${lot.createdDate} 14:21`,
    },
  ]);

  useEffect(() => {
    setOutputItems([
      {
        id: 'out-1',
        outputType: 'FORM_INSPECTION_REPORT',
        description: 'Inspection Report / Certificate of Analysis (COA)',
        channel: 'PRINT',
        formTemplate: 'QM_COA_EDINBOROUGH_ISO',
        status: 'Completed',
        dispatchTime: '1 (Immediately)',
        recipient: 'LP01 — Padukka QA Laser Printer',
        createdOn: lot.udMadeOn || `${lot.createdDate} 14:20`,
      },
      {
        id: 'out-2',
        outputType: 'FORM_INSPECTION_REPORT',
        description: 'Inspection Report / Certificate of Analysis (COA)',
        channel: 'EMAIL',
        formTemplate: 'QM_COA_EDINBOROUGH_ISO',
        status: 'Completed',
        dispatchTime: '1 (Immediately)',
        recipient: 'qa.release@edinborough.lk',
        createdOn: lot.udMadeOn || `${lot.createdDate} 14:21`,
      },
    ]);
    setSelectedChar(null);
    setOrderModalOpen(false);
    setOutputDialogOpen(false);
  }, [lot]);

  const totalChars = lot.characteristics.length;
  const acceptedChars = lot.characteristics.filter((c) => c.valuation === 'Accepted').length;
  const skippedChars = lot.characteristics.filter((c) => c.valuation === 'Skipped').length;
  const rejectedChars = lot.characteristics.filter((c) => c.valuation === 'Rejected').length;
  const valuatedChars = acceptedChars + rejectedChars;
  const remainingChars = totalChars - valuatedChars;
  const progressPct = totalChars > 0 ? Math.round((valuatedChars / totalChars) * 100) : 0;

  const opTitle =
    lot.operationTitle ||
    (lot.plant === 'PP05' ? '0010 PP 5 Quality Inspection' : '0010 Quality Inspection');

  const stockPostingRows = useMemo(() => {
    const rows: {
      id: string;
      mvt: string;
      mvtText: string;
      docNumber: string;
      postingDate: string;
      stockChange: string;
      qty: number;
      uom: string;
      sloc: string;
    }[] = [];

    const grMvt = lot.grMovementType || (lot.inspType === '05' ? '501' : '101');
    const grDesc = grMvt === '101' ? 'GR goods receipt' : 'GR receipt w/o PO into QI Stock';

    rows.push({
      id: 'sp-gr',
      mvt: grMvt,
      mvtText: grDesc,
      docNumber: lot.grMaterialDoc,
      postingDate: lot.createdDate,
      stockChange: 'To Quality Inspection Stock (X)',
      qty: lot.lotQty,
      uom: lot.uom,
      sloc: lot.storageLocation,
    });

    if (lot.udMade) {
      const sp = lot.stockPostings;
      const udDoc = lot.udMaterialDoc || '4900001405';
      const udDate = (lot.udMadeOn || lot.createdDate).split(' ')[0];
      if (sp.unrestricted > 0) {
        rows.push({
          id: 'sp-321',
          mvt: '321',
          mvtText: 'TF quality to unrestr.',
          docNumber: udDoc,
          postingDate: udDate,
          stockChange: 'QI Stock → Unrestricted-Use Stock',
          qty: sp.unrestricted,
          uom: lot.uom,
          sloc: lot.storageLocation,
        });
      }
      if (sp.sampleConsumption > 0) {
        rows.push({
          id: 'sp-331',
          mvt: '331',
          mvtText: 'Withdrawal for sample from QI',
          docNumber: udDoc,
          postingDate: udDate,
          stockChange: 'QI Stock → Sample Consumption',
          qty: sp.sampleConsumption,
          uom: lot.uom,
          sloc: lot.storageLocation,
        });
      }
      if (sp.scrap > 0) {
        rows.push({
          id: 'sp-553',
          mvt: '553',
          mvtText: 'GI scrapping from QI stock',
          docNumber: udDoc,
          postingDate: udDate,
          stockChange: 'QI Stock → Scrap Expense',
          qty: sp.scrap,
          uom: lot.uom,
          sloc: lot.storageLocation,
        });
      }
      if (sp.blocked > 0) {
        rows.push({
          id: 'sp-350',
          mvt: '350',
          mvtText: 'TF quality to blocked stock',
          docNumber: udDoc,
          postingDate: udDate,
          stockChange: 'QI Stock → Blocked Stock',
          qty: sp.blocked,
          uom: lot.uom,
          sloc: lot.storageLocation,
        });
      }
      if (sp.newMaterial > 0) {
        rows.push({
          id: 'sp-309',
          mvt: '309',
          mvtText: `TF material to material (${sp.newMaterialCode})`,
          docNumber: udDoc,
          postingDate: udDate,
          stockChange: `QI Stock → ${sp.newMaterialCode} / Batch ${sp.newMaterialBatch}`,
          qty: sp.newMaterial,
          uom: lot.uom,
          sloc: lot.storageLocation,
        });
      }
    }

    return rows;
  }, [lot]);

  const sections: AnchorSectionDef[] = useMemo(
    () => [
      { id: 'lot-result', label: `Result (${valuatedChars}/${totalChars})` },
      { id: 'lot-origin', label: 'Origin' },
      { id: 'lot-general', label: 'General' },
      { id: 'lot-ud', label: 'Usage Decision' },
      { id: 'lot-stock', label: `Stock Postings (${stockPostingRows.length})` },
      { id: 'lot-attachments', label: `Attachments (${lot.attachments.length})` },
      { id: 'lot-admin', label: 'Administrative Data' },
    ],
    [valuatedChars, totalChars, stockPostingRows.length, lot.attachments.length]
  );

  const { activeSectionId, stickyHeaderRef, registerSection, scrollToSection } =
    useObjectPageScrollSpy({
      sections,
      resetKey: lot.lotNumber,
    });

  const handleReissueOutput = (channel: 'PRINT' | 'EMAIL') => {
    const newRow: OutputItemRow = {
      id: `out-${Date.now()}`,
      outputType: 'FORM_INSPECTION_REPORT',
      description: 'Inspection Report / Certificate of Analysis (COA)',
      channel,
      formTemplate: 'QM_COA_EDINBOROUGH_ISO',
      status: 'Completed',
      dispatchTime: '1 (Immediately)',
      recipient:
        channel === 'PRINT'
          ? 'LP01 — Padukka QA Laser Printer'
          : 'qa.release@edinborough.lk',
      createdOn: '2026-12-08 16:05',
    };
    setOutputItems((prev) => [newRow, ...prev]);
    onNotify(
      `COA Output (${channel}) Dispatched`,
      `FORM_INSPECTION_REPORT generated for Lot ${lot.lotNumber} (${newRow.recipient}).`
    );
  };

  const docExists = (docNum: string) => materialDocs.some((d) => d.docNumber === docNum);

  return (
    <div className="space-y-5">
      {/* STICKY OBJECT HEADER + TOP-RIGHT ACTIONS + STICKY ANCHOR TAB BAR */}
      <div
        ref={stickyHeaderRef}
        className="sticky -top-6 z-20 -mx-6 px-6 pt-4 pb-0 bg-[#1c2228]/95 backdrop-blur border-b border-[#2e3742] shadow-md"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs text-[#98A6B5]">
              <button
                type="button"
                onClick={onBack}
                className="text-[#4DB1FF] hover:underline flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Manage Inspection Lots (F2343)</span>
              </button>
              <span aria-hidden="true">·</span>
              <span>Plant {lot.plantDisplay || lot.plant}</span>
              <span aria-hidden="true">·</span>
              <span>Origin {lot.inspType}</span>
            </div>
            <h1 className="text-lg font-semibold text-white">
              Inspection Lot {lot.lotNumber} — {lot.materialDesc}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setOutputDialogOpen(true)}
              className="px-3.5 py-2 rounded-md bg-[#0070F2] hover:bg-[#1B80F5] text-white text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Inspection Report (COA)</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenSampleDrawing(lot.lotNumber)}
              className="px-3.5 py-2 rounded-md border border-[#394759] hover:bg-[#242F3D] text-xs font-medium text-[#DCE2E8] flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Beaker className="w-3.5 h-3.5 text-[#4DB1FF]" />
              <span>Print Sample-Drawing Instruction</span>
            </button>
          </div>
        </div>

        {/* Compact Header KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 mt-3.5 pt-3 border-t border-[#25303D]">
          <div>
            <div className="text-[11px] text-[#98A6B5]">Material</div>
            <div className="font-mono-num text-xs font-semibold text-white mt-0.5">
              {lot.materialCode}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#98A6B5]">Batch</div>
            <div className="font-mono-num text-xs font-semibold text-white mt-0.5">
              {lot.batch}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#98A6B5]">Inspection Lot Qty</div>
            <div className="font-mono-num text-xs font-semibold text-white mt-0.5">
              {lot.lotQty.toLocaleString()} {lot.uom}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#98A6B5]">Characteristics</div>
            <div className="font-mono-num text-xs font-semibold text-[#4DB1FF] mt-0.5">
              {valuatedChars}/{totalChars} ({progressPct}%)
              {skippedChars > 0 && (
                <span className="text-[#F5B041] ml-1">· {skippedChars} skipped</span>
              )}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#98A6B5]">System Status</div>
            <div className="font-mono-num text-xs font-semibold text-[#4DB1FF] mt-0.5">
              {lot.systemStatus}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#98A6B5]">Usage Decision</div>
            <div
              className={`text-xs font-semibold mt-0.5 ${
                lot.udMade ? 'text-[#5DC122]' : 'text-[#F5B041]'
              }`}
            >
              {lot.udMade ? `${lot.udCode} Accepted` : 'Open / In Process'}
            </div>
          </div>
        </div>

        <FioriAnchorTabBar
          sections={sections}
          activeSectionId={activeSectionId}
          onSelectSection={scrollToSection}
        />
      </div>

      {/* SECTION 1: RESULT (CLICKABLE OPERATIONS TABLE + CHARACTERISTICS TABLE) */}
      <section
        ref={registerSection('lot-result')}
        className="space-y-4"
      >
        {/* Operations Table (Click row to open #InspectionOperation-display) */}
        <div className="bg-[#1c2228] border border-[#2e3742] rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#2e3742] flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-white">Result — Operations (1)</h2>
              <p className="text-xs text-[#98A6B5] mt-0.5">
                Click the Operation row below to open the dedicated Inspection Operation
                (#InspectionOperation-display) screen
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateRecordResults(lot.lotNumber)}
              className="px-3 py-1.5 rounded bg-[#222C38] hover:bg-[#2C3949] border border-[#394759] text-xs font-medium text-[#4DB1FF]"
            >
              Record Inspection Results →
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-[#161c22] border-b border-[#2e3742] text-[#98A6B5] text-left">
                  <th className="px-5 py-3 font-medium">Operation</th>
                  <th className="px-4 py-3 font-medium">Work Center</th>
                  <th className="px-4 py-3 font-medium text-right">Characteristics</th>
                  <th className="px-4 py-3 font-medium">Progress of Characteristics</th>
                  <th className="px-4 py-3 font-medium text-right">Rejected / Total</th>
                  <th className="px-4 py-3 w-8"></th>
                </tr>
              </thead>
              <tbody>
                <tr
                  onClick={onOpenOperation}
                  className="hover:bg-[#222C38] cursor-pointer transition-colors"
                >
                  <td className="px-5 py-3.5">
                    <div className="font-semibold text-[#4DB1FF] hover:underline">{opTitle}</div>
                    <div className="text-[11px] text-[#8FA3B8]">
                      Control Key QM01 · Click to view Single Results & Specifications
                    </div>
                  </td>
                  <td className="px-4 py-3.5 font-mono-num text-white">
                    {lot.plant === 'PP05' ? 'PP05-QCLAB' : 'QCLAB-01'}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono-num font-semibold text-white">
                    {totalChars}
                  </td>
                  <td className="px-4 py-3.5">
                    <SegmentedProgressPill
                      completed={valuatedChars}
                      remaining={remainingChars}
                      rejected={rejectedChars}
                    />
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono-num">
                    <span
                      className={
                        rejectedChars > 0 ? 'text-[#FF5C77] font-semibold' : 'text-[#5DC122]'
                      }
                    >
                      {rejectedChars}
                    </span>
                    <span className="text-[#6E7E90] mx-1">/</span>
                    <span className="text-white">{totalChars}</span>
                  </td>
                  <td className="px-4 py-3.5 text-[#4DB1FF]">
                    <ChevronRight className="w-4 h-4" />
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Characteristics Summary Table */}
        <div className="bg-[#1c2228] border border-[#2e3742] rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#2e3742] flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-white">
                Inspection Characteristics ({totalChars})
              </h3>
              <p className="text-xs text-[#98A6B5] mt-0.5">
                {valuatedChars}/{totalChars} ({progressPct}%) valuated
                {skippedChars > 0 ? ` · ${skippedChars} skipped (commercial approval)` : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenOperation}
              className="text-xs font-medium text-[#4DB1FF] hover:underline"
            >
              Open Full Operation View ({opTitle}) →
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-[#161c22] border-b border-[#2e3742] text-[#98A6B5] text-left">
                  <th className="px-5 py-3 font-medium">Char.</th>
                  <th className="px-4 py-3 font-medium">Characteristic (MIC)</th>
                  <th className="px-4 py-3 font-medium">Specification Limit</th>
                  <th className="px-4 py-3 font-medium">Observed Result</th>
                  <th className="px-4 py-3 font-medium">Inspected</th>
                  <th className="px-4 py-3 font-medium">Valuation</th>
                  <th className="px-4 py-3 font-medium">Remark</th>
                  <th className="px-4 py-3 w-8"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#25303D]">
                {lot.characteristics.map((ch) => (
                  <tr
                    key={ch.id}
                    onClick={() => setSelectedChar(ch)}
                    className="hover:bg-[#222C38] cursor-pointer transition-colors"
                  >
                    <td className="px-5 py-3 font-mono-num text-[#4DB1FF] font-semibold">
                      {ch.itemNo}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-white">{ch.description}</div>
                      <div className="font-mono-num text-[11px] text-[#8FA3B8]">{ch.micCode}</div>
                    </td>
                    <td className="px-4 py-3 font-mono-num text-[#DCE2E8]">
                      {ch.specText ||
                        (ch.type === 'Quantitative'
                          ? `${ch.lowerLimit?.toFixed(2)} .. ${ch.upperLimit?.toFixed(2)} ${ch.uom || ''}`
                          : `Catalog ${ch.catalogType || '1'} / ${ch.selectedSet || 'RM01'}`)}
                    </td>
                    <td className="px-4 py-3 font-mono-num font-semibold text-white">
                      {ch.valuation === 'Skipped'
                        ? 'Skipped'
                        : ch.measuredValue
                        ? ch.type === 'Quantitative'
                          ? `${ch.measuredValue} ${ch.uom || ''}`
                          : ch.measuredValue
                        : 'Open'}
                    </td>
                    <td className="px-4 py-3 font-mono-num text-[#C8D1DB]">
                      {ch.inspectedCount}/{ch.sampleSize}
                    </td>
                    <td className="px-4 py-3 font-semibold">
                      {ch.valuation === 'Accepted' && (
                        <span className="text-[#5DC122]">✓ Accepted</span>
                      )}
                      {ch.valuation === 'Rejected' && (
                        <span className="text-[#FF5C77]">✗ Rejected</span>
                      )}
                      {ch.valuation === 'Skipped' && (
                        <span className="text-[#F5B041]">Skipped</span>
                      )}
                      {ch.valuation === 'Pending' && (
                        <span className="text-[#98A6B5]">Can Be Processed</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-[#C8D1DB] max-w-[240px] truncate">
                      {ch.remark || '—'}
                    </td>
                    <td className="px-4 py-3 text-[#8FA3B8]">
                      <ChevronRight className="w-4 h-4" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* SECTION 2: ORIGIN */}
      <section
        ref={registerSection('lot-origin')}
        className="bg-[#1c2228] border border-[#2e3742] rounded-lg p-6 space-y-5"
      >
        <h2 className="text-sm font-semibold text-white">
          Origin — Scheduling, Order & Lot Quantities
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
          <div className="space-y-3 bg-[#161c22] border border-[#2e3742] rounded-md p-4">
            <div className="font-semibold text-[#4DB1FF]">Source & Order Reference</div>
            <div>
              <div className="text-[#98A6B5]">Inspection Lot Origin</div>
              <div className="text-sm font-medium text-white mt-0.5">{lot.origin}</div>
            </div>
            {lot.orderNumber && (
              <div>
                <div className="text-[#98A6B5]">Production Order</div>
                <button
                  type="button"
                  onClick={() => setOrderModalOpen(true)}
                  className="font-mono-num text-sm font-semibold text-[#4DB1FF] hover:underline mt-0.5 flex items-center gap-1"
                >
                  <span>{lot.orderNumber}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
            {lot.purchaseOrder && (
              <div>
                <div className="text-[#98A6B5]">Purchasing Document (PO)</div>
                <div className="font-mono-num text-sm font-semibold text-white mt-0.5">
                  {lot.purchaseOrder} / Item 00010
                </div>
              </div>
            )}
            <div>
              <div className="text-[#98A6B5]">Supplier / Production Source</div>
              <div className="text-sm text-white mt-0.5">{lot.supplier}</div>
            </div>
          </div>

          <div className="space-y-3 bg-[#161c22] border border-[#2e3742] rounded-md p-4">
            <div className="font-semibold text-[#4DB1FF]">Scheduling Dates</div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="text-[#98A6B5]">Inspection Start</div>
                <div className="font-mono-num text-sm text-white mt-0.5">{lot.createdDate}</div>
              </div>
              <div>
                <div className="text-[#98A6B5]">End of Inspection</div>
                <div className="font-mono-num text-sm text-white mt-0.5">{lot.dueDate}</div>
              </div>
              <div>
                <div className="text-[#98A6B5]">Date of Manufacture</div>
                <div className="font-mono-num text-sm text-white mt-0.5">{lot.mfgDate}</div>
              </div>
              <div>
                <div className="text-[#98A6B5]">SLED / Expiry Date</div>
                <div className="font-mono-num text-sm text-white mt-0.5">{lot.expiryDate}</div>
              </div>
            </div>
          </div>

          <div className="space-y-3 bg-[#161c22] border border-[#2e3742] rounded-md p-4">
            <div className="font-semibold text-[#4DB1FF]">Lot Quantities</div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="text-[#98A6B5]">Inspection Lot Qty</div>
                <div className="font-mono-num text-sm font-semibold text-white mt-0.5">
                  {lot.lotQty.toLocaleString()} {lot.uom}
                </div>
              </div>
              <div>
                <div className="text-[#98A6B5]">Actual Lot Qty</div>
                <div className="font-mono-num text-sm font-semibold text-white mt-0.5">
                  {lot.lotQty.toLocaleString()} {lot.uom}
                </div>
              </div>
              <div>
                <div className="text-[#98A6B5]">Sample Size</div>
                <div className="font-mono-num text-sm font-semibold text-[#4DB1FF] mt-0.5">
                  {lot.sampleSize} {lot.uom}
                </div>
              </div>
              <div>
                <div className="text-[#98A6B5]">Posted to Stock</div>
                <div className="font-mono-num text-sm font-semibold text-[#5DC122] mt-0.5">
                  {lot.udMade ? `${lot.lotQty.toLocaleString()} ${lot.uom}` : `0 ${lot.uom}`}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: GENERAL */}
      <section
        ref={registerSection('lot-general')}
        className="bg-[#1c2228] border border-[#2e3742] rounded-lg p-6"
      >
        <h2 className="text-sm font-semibold text-white mb-4">
          General — Task List & Plant Assignment
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 text-sm">
          <div>
            <div className="text-xs text-[#98A6B5]">Task List Type</div>
            <div className="font-medium text-white mt-0.5">
              {lot.taskListType || 'Inspection Plan (Q)'}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#98A6B5]">Inspection Plan (Group/Counter)</div>
            <button
              type="button"
              onClick={() => onNavigatePlan(lot.planId)}
              className="font-mono-num font-semibold text-[#4DB1FF] hover:underline mt-0.5"
            >
              Plan {lot.planId} →
            </button>
          </div>
          <div>
            <div className="text-xs text-[#98A6B5]">Sampling Procedure</div>
            <div className="font-mono-num text-white mt-0.5">
              {lot.samplingProcedure || 'Sampling for RM (Z_TEST_1)'}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#98A6B5]">Inspection Type</div>
            <div className="font-mono-num text-white mt-0.5">{lot.inspType}</div>
          </div>
          <div>
            <div className="text-xs text-[#98A6B5]">Plant</div>
            <div className="font-mono-num text-white mt-0.5">{lot.plantDisplay || lot.plant}</div>
          </div>
          <div>
            <div className="text-xs text-[#98A6B5]">Storage Location</div>
            <div className="text-white mt-0.5">{lot.storageLocation}</div>
          </div>
          <div>
            <div className="text-xs text-[#98A6B5]">Material Number</div>
            <div className="font-mono-num text-white mt-0.5">
              {lot.materialCode} ({lot.materialDesc})
            </div>
          </div>
          <div>
            <div className="text-xs text-[#98A6B5]">Batch</div>
            <div className="font-mono-num text-white mt-0.5">{lot.batch}</div>
          </div>
        </div>
      </section>

      {/* SECTION 4: USAGE DECISION */}
      <section
        ref={registerSection('lot-ud')}
        className="bg-[#1c2228] border border-[#2e3742] rounded-lg p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-white">Usage Decision</h2>
          <button
            type="button"
            onClick={() => onNavigateUsageDecision(lot.lotNumber)}
            className="px-3 py-1.5 rounded bg-[#222C38] hover:bg-[#2C3949] border border-[#394759] text-xs font-medium text-[#4DB1FF]"
          >
            Open Usage Decision Workbench →
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 text-sm">
          <div>
            <div className="text-xs text-[#98A6B5]">Usage Decision Code</div>
            <div
              className={`font-semibold mt-0.5 ${
                lot.udMade ? 'text-[#5DC122]' : 'text-[#F5B041]'
              }`}
            >
              {lot.udMade ? `${lot.udCode} — ${lot.udText}` : 'Pending Usage Decision'}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#98A6B5]">Quality Score</div>
            <div className="font-mono-num text-base font-bold text-white mt-0.5">
              {lot.udMade ? lot.udQualityScore : '—'}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#98A6B5]">Catalog / Selected Set</div>
            <div className="font-mono-num text-white mt-0.5">03 / 01 (Plant {lot.plant})</div>
          </div>
          <div>
            <div className="text-xs text-[#98A6B5]">System Status</div>
            <div className="font-mono-num text-[#4DB1FF] font-semibold mt-0.5">
              {lot.systemStatus}
            </div>
          </div>
        </div>

        <div className="p-3.5 rounded-md bg-[#161c22] border border-[#2e3742] text-xs text-[#DCE2E8] leading-relaxed">
          <span className="font-semibold text-[#98A6B5]">QA Disposition Comments: </span>
          {lot.udComments || 'No usage decision comments entered yet.'}
        </div>
      </section>

      {/* SECTION 5: STOCK POSTINGS */}
      <section
        ref={registerSection('lot-stock')}
        className="bg-[#1c2228] border border-[#2e3742] rounded-lg overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-[#2e3742]">
          <h2 className="text-sm font-semibold text-white">
            Stock Postings ({stockPostingRows.length})
          </h2>
          <p className="text-xs text-[#98A6B5] mt-0.5">
            Goods receipt and Usage Decision inventory movements linked to Inspection Lot{' '}
            {lot.lotNumber}
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-[#161c22] border-b border-[#2e3742] text-[#98A6B5] text-left">
                <th className="px-5 py-3 font-medium">Movement Type</th>
                <th className="px-4 py-3 font-medium">Material Document</th>
                <th className="px-4 py-3 font-medium">Posting Date</th>
                <th className="px-4 py-3 font-medium">Stock Transfer Direction</th>
                <th className="px-4 py-3 font-medium">Storage Location</th>
                <th className="px-4 py-3 font-medium text-right">Quantity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#25303D]">
              {stockPostingRows.map((row) => (
                <tr key={row.id} className="hover:bg-[#222C38]">
                  <td className="px-5 py-3">
                    <span className="font-mono-num font-bold text-white">{row.mvt}</span>{' '}
                    <span className="text-[#DCE2E8]">{row.mvtText}</span>
                  </td>
                  <td className="px-4 py-3">
                    {docExists(row.docNumber) ? (
                      <button
                        type="button"
                        onClick={() => onNavigateDoc(row.docNumber)}
                        className="font-mono-num font-semibold text-[#4DB1FF] hover:underline"
                      >
                        {row.docNumber} →
                      </button>
                    ) : (
                      <span className="font-mono-num text-[#DCE2E8]">{row.docNumber}</span>
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono-num text-[#DCE2E8]">{row.postingDate}</td>
                  <td className="px-4 py-3 text-[#C8D1DB]">{row.stockChange}</td>
                  <td className="px-4 py-3 text-[#C8D1DB]">{row.sloc}</td>
                  <td className="px-4 py-3 text-right font-mono-num font-semibold text-white">
                    {row.qty.toLocaleString()} {row.uom}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* SECTION 6: ATTACHMENTS */}
      <section
        ref={registerSection('lot-attachments')}
        className="bg-[#1c2228] border border-[#2e3742] rounded-lg p-6"
      >
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-white">
            Attachments ({lot.attachments.length})
          </h2>
          <button
            type="button"
            onClick={() => onOpenCOA(lot.lotNumber)}
            className="text-xs font-medium text-[#4DB1FF] hover:underline"
          >
            Preview Official COA PDF
          </button>
        </div>

        {lot.attachments.length === 0 ? (
          <div className="py-5 text-center text-xs text-[#98A6B5]">
            No attachments linked to Inspection Lot {lot.lotNumber}.
          </div>
        ) : (
          <div className="divide-y divide-[#25303D]">
            {lot.attachments.map((att, idx) => (
              <div key={idx} className="py-3 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <FileText className="w-4 h-4 text-[#4DB1FF]" />
                  <div>
                    <div className="text-sm font-medium text-white">{att.name}</div>
                    <div className="text-xs text-[#98A6B5]">
                      {att.type} · {att.size} · {att.date}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenCOA(lot.lotNumber)}
                  className="text-xs font-medium text-[#4DB1FF] hover:underline"
                >
                  Open PDF
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* SECTION 7: ADMINISTRATIVE DATA */}
      <section
        ref={registerSection('lot-admin')}
        className="bg-[#1c2228] border border-[#2e3742] rounded-lg p-6 space-y-4"
      >
        <h2 className="text-sm font-semibold text-white">Administrative Data</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-[#161c22] border border-[#2e3742] rounded-md p-4 space-y-3">
            <div className="text-xs font-semibold text-[#4DB1FF]">Inspection Lot</div>
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <div className="text-[#98A6B5]">Created On</div>
                <div className="font-mono-num text-sm text-white mt-0.5">{lot.createdDate}</div>
              </div>
              <div>
                <div className="text-[#98A6B5]">Created By</div>
                <div className="text-sm text-white mt-0.5">
                  {lot.createdBy || 'Saman Wickramasinghe'}
                </div>
              </div>
              <div>
                <div className="text-[#98A6B5]">Changed On</div>
                <div className="font-mono-num text-sm text-white mt-0.5">
                  {lot.changedOn || lot.resultsRecordedOn || lot.createdDate}
                </div>
              </div>
              <div>
                <div className="text-[#98A6B5]">Changed By</div>
                <div className="text-sm text-white mt-0.5">
                  {lot.changedBy || lot.resultsRecordedBy || 'Kasun Jayawardena'}
                </div>
              </div>
            </div>
          </div>

          <div className="bg-[#161c22] border border-[#2e3742] rounded-md p-4 space-y-3">
            <div className="text-xs font-semibold text-[#4DB1FF]">Usage Decision</div>
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <div className="text-[#98A6B5]">Created On</div>
                <div className="font-mono-num text-sm text-white mt-0.5">
                  {lot.udMadeOn || 'Pending'}
                </div>
              </div>
              <div>
                <div className="text-[#98A6B5]">Created By</div>
                <div className="text-sm text-white mt-0.5">{lot.udMadeBy || 'Pending'}</div>
              </div>
              <div>
                <div className="text-[#98A6B5]">Changed On</div>
                <div className="font-mono-num text-sm text-white mt-0.5">
                  {lot.udMadeOn || '—'}
                </div>
              </div>
              <div>
                <div className="text-[#98A6B5]">Changed By</div>
                <div className="text-sm text-white mt-0.5">{lot.udMadeBy || '—'}</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SAP OUTPUT ITEMS DIALOG */}
      {outputDialogOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-[#1c2228] border border-[#2e3742] rounded-lg w-full max-w-4xl shadow-2xl flex flex-col max-h-[86vh] overflow-hidden">
            <div className="px-5 py-4 border-b border-[#2e3742] flex items-center justify-between gap-4 shrink-0">
              <div>
                <h3 className="text-sm font-semibold text-white">
                  Output Items — Inspection Lot {lot.lotNumber}
                </h3>
                <p className="text-xs text-[#98A6B5] mt-0.5">
                  Perfect Business Output Parameter Determination (`FORM_INSPECTION_REPORT`)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOutputDialogOpen(false)}
                className="p-1.5 rounded text-[#98A6B5] hover:text-white hover:bg-[#242F3D]"
                aria-label="Close Output Items dialog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 py-3 bg-[#161c22] border-b border-[#2e3742] flex flex-wrap items-center justify-between gap-2 shrink-0">
              <span className="text-xs text-[#98A6B5]">
                Items (<span className="font-mono-num text-white">{outputItems.length}</span>) ·
                Click <strong className="text-white">Display Document (PDF)</strong> to preview &
                print the Edinborough Certificate of Analysis
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleReissueOutput('PRINT')}
                  className="px-3 py-1.5 rounded bg-[#222C38] hover:bg-[#2C3949] border border-[#394759] text-xs font-medium text-[#DCE2E8] flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-[#4DB1FF]" />
                  <span>Duplicate PRINT</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleReissueOutput('EMAIL')}
                  className="px-3 py-1.5 rounded bg-[#222C38] hover:bg-[#2C3949] border border-[#394759] text-xs font-medium text-[#DCE2E8] flex items-center gap-1.5"
                >
                  <Mail className="w-3.5 h-3.5 text-[#4DB1FF]" />
                  <span>Send EMAIL Output</span>
                </button>
              </div>
            </div>

            <div className="overflow-y-auto overflow-x-auto flex-1">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-[#161c22] border-b border-[#2e3742] text-[#98A6B5] text-left">
                    <th className="px-5 py-3 font-medium">Output Type</th>
                    <th className="px-4 py-3 font-medium">Channel</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Form Template</th>
                    <th className="px-4 py-3 font-medium">Recipient / Device</th>
                    <th className="px-4 py-3 font-medium">Dispatched</th>
                    <th className="px-4 py-3 font-medium text-right">Document</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#25303D]">
                  {outputItems.map((item) => (
                    <tr key={item.id} className="hover:bg-[#222C38]">
                      <td className="px-5 py-3">
                        <div className="font-mono-num font-semibold text-white">
                          {item.outputType}
                        </div>
                        <div className="text-[11px] text-[#98A6B5]">{item.description}</div>
                      </td>
                      <td className="px-4 py-3 font-mono-num font-semibold text-[#4DB1FF]">
                        {item.channel}
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1 font-medium text-[#5DC122]">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{item.status}</span>
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono-num text-[#DCE2E8]">
                        {item.formTemplate}
                      </td>
                      <td className="px-4 py-3 text-[#C8D1DB]">{item.recipient}</td>
                      <td className="px-4 py-3 font-mono-num text-[#98A6B5]">{item.createdOn}</td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setOutputDialogOpen(false);
                            onOpenCOA(lot.lotNumber);
                          }}
                          className="px-3 py-1.5 rounded bg-[#0070F2] hover:bg-[#1B80F5] text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>Display Document (PDF)</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="px-5 py-3 border-t border-[#2e3742] flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => setOutputDialogOpen(false)}
                className="px-4 py-1.5 rounded-md border border-[#394759] text-xs text-[#DCE2E8] hover:bg-[#242F3D]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CHARACTERISTIC QUICK MODAL */}
      {selectedChar && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-[#1c2228] border border-[#2e3742] rounded-lg w-full max-w-lg shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#2e3742] flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-white">
                  Characteristic {selectedChar.itemNo} — {selectedChar.description}
                </h3>
                <p className="text-xs text-[#98A6B5] font-mono-num mt-0.5">
                  MIC: {selectedChar.micCode} · Lot {lot.lotNumber} · Operation{' '}
                  {selectedChar.operationNo}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedChar(null)}
                className="text-[#98A6B5] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 grid grid-cols-2 gap-4 text-xs">
              <div>
                <div className="text-[#98A6B5]">Characteristic Type</div>
                <div className="text-sm text-white mt-0.5">{selectedChar.type}</div>
              </div>
              <div>
                <div className="text-[#98A6B5]">Valuation Status</div>
                <div
                  className={`text-sm font-semibold mt-0.5 ${
                    selectedChar.valuation === 'Accepted'
                      ? 'text-[#5DC122]'
                      : selectedChar.valuation === 'Rejected'
                      ? 'text-[#FF5C77]'
                      : 'text-[#F5B041]'
                  }`}
                >
                  {selectedChar.valuation}
                </div>
              </div>
              <div className="col-span-2">
                <div className="text-[#98A6B5]">Specification Limit</div>
                <div className="font-mono-num text-sm text-white mt-0.5">
                  {selectedChar.specText ||
                    (selectedChar.type === 'Quantitative'
                      ? `${selectedChar.lowerLimit} .. ${selectedChar.upperLimit} ${selectedChar.uom || ''}`
                      : `Catalog ${selectedChar.catalogType || '1'} / ${selectedChar.selectedSet || 'RM01'}`)}
                </div>
              </div>
              <div>
                <div className="text-[#98A6B5]">Recorded Result</div>
                <div className="font-mono-num text-sm font-semibold text-white mt-0.5">
                  {selectedChar.measuredValue || selectedChar.valuation}
                  {selectedChar.type === 'Quantitative' && selectedChar.uom
                    ? ` ${selectedChar.uom}`
                    : ''}
                </div>
              </div>
              <div>
                <div className="text-[#98A6B5]">Inspected / Sample Size</div>
                <div className="font-mono-num text-sm text-white mt-0.5">
                  {selectedChar.inspectedCount} / {selectedChar.sampleSize}
                </div>
              </div>
              <div className="col-span-2">
                <div className="text-[#98A6B5]">Lab Remark</div>
                <div className="text-sm text-[#DCE2E8] mt-0.5">{selectedChar.remark || '—'}</div>
              </div>
            </div>
            <div className="px-5 py-3.5 border-t border-[#2e3742] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedChar(null);
                  onOpenOperation();
                }}
                className="px-3.5 py-1.5 rounded border border-[#394759] text-xs font-medium text-[#4DB1FF] hover:bg-[#242F3D]"
              >
                View Operation Screen
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedChar(null);
                  onNavigateRecordResults(lot.lotNumber);
                }}
                className="px-3.5 py-1.5 rounded bg-[#0070F2] hover:bg-[#1B80F5] text-xs font-medium text-white"
              >
                Edit in Record Results
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PRODUCTION ORDER QUICK VIEW MODAL */}
      {orderModalOpen && lot.orderNumber && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-[#1c2228] border border-[#2e3742] rounded-lg w-full max-w-lg shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#2e3742] flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-white">
                  Production Order {lot.orderNumber} (CO03)
                </h3>
                <p className="text-xs text-[#98A6B5] mt-0.5">
                  Plant {lot.plantDisplay || lot.plant} · Order Type PP01 (Standard Production Order)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOrderModalOpen(false)}
                className="text-[#98A6B5] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 grid grid-cols-2 gap-4 text-xs">
              <div className="col-span-2">
                <div className="text-[#98A6B5]">Header Material</div>
                <div className="text-sm font-semibold text-white mt-0.5">
                  <span className="font-mono-num text-[#4DB1FF]">{lot.materialCode}</span> —{' '}
                  {lot.materialDesc}
                </div>
              </div>
              <div>
                <div className="text-[#98A6B5]">Order Quantity</div>
                <div className="font-mono-num text-sm font-semibold text-white mt-0.5">
                  {lot.lotQty.toLocaleString()} {lot.uom}
                </div>
              </div>
              <div>
                <div className="text-[#98A6B5]">Order Status</div>
                <div className="font-mono-num text-sm font-semibold text-[#5DC122] mt-0.5">
                  REL CNF DLV PRC
                </div>
              </div>
              <div>
                <div className="text-[#98A6B5]">Produced Batch</div>
                <div className="font-mono-num text-sm text-white mt-0.5">{lot.batch}</div>
              </div>
              <div>
                <div className="text-[#98A6B5]">Inspection Lot Generated</div>
                <div className="font-mono-num text-sm text-[#4DB1FF] mt-0.5">{lot.lotNumber}</div>
              </div>
            </div>
            <div className="px-5 py-3.5 border-t border-[#2e3742] flex justify-end">
              <button
                type="button"
                onClick={() => setOrderModalOpen(false)}
                className="px-4 py-1.5 rounded border border-[#394759] text-xs text-[#DCE2E8]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* MAIN APP #9: MANAGE INSPECTION LOTS & COA (#InspectionLot-manage / F2343)  */
/* -------------------------------------------------------------------------- */
export const InspectionLotsScreen: React.FC = () => {
  const {
    lots,
    materialDocs,
    selectedLotId,
    setSelectedLotId,
    openCOAModal,
    openSampleDrawingModal,
    createManualInspectionLot,
    navigateTo,
    setBreadcrumbs,
    pushToast,
  } = useQM();

  const [lotFilter, setLotFilter] = useState('');
  const [originFilter, setOriginFilter] = useState('ALL');
  const [plantFilter, setPlantFilter] = useState('ALL');
  const [materialFilter, setMaterialFilter] = useState('');
  const [batchFilter, setBatchFilter] = useState('');

  // Radio-button row selection in List View
  const [selectedRadioLotNo, setSelectedRadioLotNo] = useState<string>('40000009534');
  // Sub-view for Inspection Operation (#InspectionOperation-display)
  const [operationViewOpen, setOperationViewOpen] = useState(false);

  // Create Inspection Lot Modal (QA01)
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [newMatCode, setNewMatCode] = useState('90000042');
  const [newMatDesc, setNewMatDesc] = useState('PET PREFORM 29G (CLR)');
  const [newPlant, setNewPlant] = useState('PP05');
  const [newOrigin, setNewOrigin] = useState<'01' | '04' | '05' | '89'>('04');
  const [newBatch, setNewBatch] = useState('0000000125');
  const [newQty, setNewQty] = useState(2500);

  const selectedLot = useMemo(
    () => lots.find((l) => l.lotNumber === selectedLotId) ?? null,
    [lots, selectedLotId]
  );

  useEffect(() => {
    setOperationViewOpen(false);
  }, [selectedLotId]);

  useEffect(() => {
    const crumbs: { label: string; onClick?: () => void }[] = [
      {
        label: 'Manage Inspection Lots & COA (F2343)',
        onClick: () => {
          setOperationViewOpen(false);
          setSelectedLotId(null);
        },
      },
    ];
    if (selectedLot) {
      crumbs.push({
        label: `Inspection Lot ${selectedLot.lotNumber}`,
        onClick: () => setOperationViewOpen(false),
      });
      if (operationViewOpen) {
        const opTitle =
          selectedLot.operationTitle ||
          (selectedLot.plant === 'PP05'
            ? '0010 PP 5 Quality Inspection'
            : '0010 Quality Inspection');
        crumbs.push({ label: opTitle });
      }
    }
    setBreadcrumbs(crumbs);
  }, [selectedLot, operationViewOpen, setBreadcrumbs, setSelectedLotId]);

  const filteredLots = useMemo(() => {
    return lots.filter((l) => {
      if (lotFilter && !l.lotNumber.toLowerCase().includes(lotFilter.toLowerCase())) return false;
      if (originFilter !== 'ALL' && l.inspType !== originFilter) return false;
      if (plantFilter !== 'ALL' && l.plant !== plantFilter) return false;
      if (
        materialFilter &&
        !`${l.materialCode} ${l.materialDesc}`
          .toLowerCase()
          .includes(materialFilter.toLowerCase())
      ) {
        return false;
      }
      if (batchFilter && !l.batch.toLowerCase().includes(batchFilter.toLowerCase())) return false;
      return true;
    });
  }, [lots, lotFilter, originFilter, plantFilter, materialFilter, batchFilter]);

  // 1. DEDICATED INSPECTION OPERATION SCREEN (#InspectionOperation-display)
  if (selectedLot && operationViewOpen) {
    return (
      <InspectionOperationScreen
        lot={selectedLot}
        onBackToLot={() => setOperationViewOpen(false)}
        onNavigateRecordResults={(lotNo) =>
          navigateTo({ route: 'record-results', selectedLotId: lotNo })
        }
        onOpenCOA={openCOAModal}
      />
    );
  }

  // 2. INSPECTION LOT OBJECT PAGE
  if (selectedLot) {
    return (
      <InspectionLotObjectPage
        lot={selectedLot}
        materialDocs={materialDocs}
        onBack={() => setSelectedLotId(null)}
        onOpenOperation={() => setOperationViewOpen(true)}
        onOpenCOA={openCOAModal}
        onOpenSampleDrawing={openSampleDrawingModal}
        onNavigatePlan={(planId) =>
          navigateTo({ route: 'inspection-plans', selectedPlanId: planId })
        }
        onNavigateRecordResults={(lotNo) =>
          navigateTo({ route: 'record-results', selectedLotId: lotNo })
        }
        onNavigateUsageDecision={(lotNo) =>
          navigateTo({ route: 'usage-decisions', selectedLotId: lotNo })
        }
        onNavigateDoc={(docNo) =>
          navigateTo({ route: 'material-documents', selectedDocId: docNo })
        }
        onNotify={(title, detail) => pushToast({ type: 'success', title, detail })}
      />
    );
  }

  const radioSelectedLot = lots.find((l) => l.lotNumber === selectedRadioLotNo) ?? null;

  // 3. MANAGE INSPECTION LOTS LIST VIEW (#InspectionLot-manage)
  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs font-mono-num text-[#8FA3B8]">
            Perfect Business QM App F2343 · #InspectionLot-manage
          </div>
          <h1 className="text-xl font-semibold text-white mt-0.5">
            Manage Inspection Lots & COA (Certificate of Analysis)
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setSelectedLotId('40000009534');
              setOperationViewOpen(true);
            }}
            className="px-3.5 py-2 rounded-md border border-[#394759] hover:bg-[#242F3D] text-xs font-medium text-[#4DB1FF] flex items-center gap-1.5 whitespace-nowrap"
          >
            <ClipboardCheck className="w-3.5 h-3.5" />
            <span>Open Op. 0010 (Lot 40000009534)</span>
          </button>
          <button
            type="button"
            onClick={() => setSelectedLotId('10000000001')}
            className="px-3.5 py-2 rounded-md bg-[#0070F2] hover:bg-[#1B80F5] text-white text-xs font-medium flex items-center gap-1.5 whitespace-nowrap"
          >
            <FileCheck2 className="w-3.5 h-3.5" />
            <span>Featured COA Lot 10000000001</span>
          </button>
        </div>
      </div>

      {/* SAP Fiori Filter Bar */}
      <div className="bg-[#1c2228] border border-[#2e3742] rounded-lg p-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4 items-end">
          <div>
            <label className="block text-xs text-[#98A6B5] mb-1.5">Inspection Lot</label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#8FA3B8] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={lotFilter}
                onChange={(e) => setLotFilter(e.target.value)}
                placeholder="e.g. 40000009534"
                className="w-full h-9 pl-8 pr-3 rounded bg-[#12171c] border border-[#324050] font-mono-num text-xs text-white focus:border-[#4DB1FF] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#98A6B5] mb-1.5">Inspection Lot Origin</label>
            <select
              value={originFilter}
              onChange={(e) => setOriginFilter(e.target.value)}
              className="w-full h-9 px-2.5 rounded bg-[#12171c] border border-[#324050] text-xs text-white focus:border-[#4DB1FF] focus:outline-none"
            >
              <option value="ALL">All Origins (01, 04, 05)</option>
              <option value="01">01 — PO Goods Receipt</option>
              <option value="04">04 — Production Goods Receipt</option>
              <option value="05">05 — Other Goods Receipt</option>
            </select>
          </div>

          <div>
            <label className="block text-xs text-[#98A6B5] mb-1.5">Plant</label>
            <select
              value={plantFilter}
              onChange={(e) => setPlantFilter(e.target.value)}
              className="w-full h-9 px-2.5 rounded bg-[#12171c] border border-[#324050] text-xs text-white focus:border-[#4DB1FF] focus:outline-none"
            >
              <option value="ALL">All Plants (PP05 / 1150, 1100)</option>
              <option value="PP05">PP05 / 1150 — PET Blowing & Caps</option>
              <option value="1100">1100 — General Plant - Padukka</option>
              <option value="1200">1200 — Beverage & Sauces</option>
            </select>
          </div>

          <div>
            <label className="block text-xs text-[#98A6B5] mb-1.5">Material</label>
            <input
              type="text"
              value={materialFilter}
              onChange={(e) => setMaterialFilter(e.target.value)}
              placeholder="PET, 90000042, CAN, LDPE..."
              className="w-full h-9 px-3 rounded bg-[#12171c] border border-[#324050] text-xs text-white focus:border-[#4DB1FF] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs text-[#98A6B5] mb-1.5">Batch</label>
            <input
              type="text"
              value={batchFilter}
              onChange={(e) => setBatchFilter(e.target.value)}
              placeholder="e.g. 0000000124"
              className="w-full h-9 px-3 rounded bg-[#12171c] border border-[#324050] font-mono-num text-xs text-white focus:border-[#4DB1FF] focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setLotFilter('');
                setOriginFilter('ALL');
                setPlantFilter('ALL');
                setMaterialFilter('');
                setBatchFilter('');
              }}
              className="h-9 px-3.5 rounded bg-[#222C38] hover:bg-[#2C3949] border border-[#394759] text-xs text-[#DCE2E8]"
            >
              Clear
            </button>
          </div>
        </div>
      </div>

      {/* Inspection Lots Table with SAP Fiori Action Toolbar */}
      <div className="bg-[#1c2228] border border-[#2e3742] rounded-lg overflow-hidden">
        {/* Table Action Toolbar: Create | Record Results | Make Usage Decision | Print COA */}
        <div className="px-5 py-3.5 border-b border-[#2e3742] flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-white">
              Inspection Lots ({filteredLots.length})
            </div>
            <div className="text-xs text-[#98A6B5] mt-0.5">
              {radioSelectedLot ? (
                <>
                  Selected: <strong className="font-mono-num text-[#4DB1FF]">{radioSelectedLot.lotNumber}</strong>{' '}
                  ({radioSelectedLot.materialDesc})
                </>
              ) : (
                'Select a row via radio button to Record Results or Make Usage Decision'
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setCreateModalOpen(true)}
              className="px-3 py-1.5 rounded bg-[#222C38] hover:bg-[#2C3949] border border-[#394759] text-xs font-medium text-white flex items-center gap-1.5 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5 text-[#4DB1FF]" />
              <span>Create</span>
            </button>

            <button
              type="button"
              disabled={!radioSelectedLot}
              onClick={() =>
                radioSelectedLot &&
                navigateTo({
                  route: 'record-results',
                  selectedLotId: radioSelectedLot.lotNumber,
                })
              }
              className="px-3 py-1.5 rounded bg-[#0070F2] hover:bg-[#1B80F5] disabled:opacity-45 disabled:cursor-not-allowed text-xs font-medium text-white flex items-center gap-1.5 whitespace-nowrap"
            >
              <ClipboardCheck className="w-3.5 h-3.5" />
              <span>Record Results</span>
            </button>

            <button
              type="button"
              disabled={!radioSelectedLot}
              onClick={() =>
                radioSelectedLot &&
                navigateTo({
                  route: 'usage-decisions',
                  selectedLotId: radioSelectedLot.lotNumber,
                })
              }
              className="px-3 py-1.5 rounded bg-[#222C38] hover:bg-[#2C3949] disabled:opacity-45 disabled:cursor-not-allowed border border-[#394759] text-xs font-medium text-[#DCE2E8] flex items-center gap-1.5 whitespace-nowrap"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-[#5DC122]" />
              <span>Make Usage Decision</span>
            </button>

            <button
              type="button"
              disabled={!radioSelectedLot}
              onClick={() => radioSelectedLot && openCOAModal(radioSelectedLot.lotNumber)}
              className="px-3 py-1.5 rounded bg-[#222C38] hover:bg-[#2C3949] disabled:opacity-45 disabled:cursor-not-allowed border border-[#394759] text-xs font-medium text-[#4DB1FF] flex items-center gap-1.5 whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>COA</span>
            </button>
          </div>
        </div>

        {/* Exact SAP S/4HANA Columns */}
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-[#161c22] border-b border-[#2e3742] text-[#98A6B5] text-left">
                <th className="pl-4 pr-2 py-3 w-10"></th>
                <th className="px-4 py-3 font-medium">Inspection Lot</th>
                <th className="px-4 py-3 font-medium">Material</th>
                <th className="px-4 py-3 font-medium">Plant</th>
                <th className="px-4 py-3 font-medium text-right">Number of Defects</th>
                <th className="px-4 py-3 font-medium">Batch</th>
                <th className="px-4 py-3 font-medium text-right">Number of Characteristics</th>
                <th className="px-4 py-3 font-medium">Progress of Characteristics</th>
                <th className="px-4 py-3 font-medium text-right">
                  Rejected / Total Characteristics
                </th>
                <th className="px-4 py-3 font-medium">End of Inspection</th>
                <th className="px-3 py-3 w-8"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#25303D]">
              {filteredLots.map((lot) => {
                const total = lot.characteristics.length;
                const valCount = lot.characteristics.filter(
                  (c) => c.valuation === 'Accepted' || c.valuation === 'Rejected'
                ).length;
                const rejectedCount = lot.characteristics.filter(
                  (c) => c.valuation === 'Rejected'
                ).length;
                const pct = total > 0 ? Math.round((valCount / total) * 100) : 0;
                const isRadioSelected = selectedRadioLotNo === lot.lotNumber;

                return (
                  <tr
                    key={lot.lotNumber}
                    onClick={() => setSelectedLotId(lot.lotNumber)}
                    className={`cursor-pointer transition-colors ${
                      isRadioSelected ? 'bg-[#0070F2]/12 hover:bg-[#0070F2]/18' : 'hover:bg-[#222C38]'
                    }`}
                  >
                    {/* Radio Selector */}
                    <td
                      className="pl-4 pr-2 py-3.5"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedRadioLotNo(lot.lotNumber);
                      }}
                    >
                      <input
                        type="radio"
                        name="manage-insp-lot-select"
                        aria-label={`Select Inspection Lot ${lot.lotNumber}`}
                        checked={isRadioSelected}
                        onChange={() => setSelectedRadioLotNo(lot.lotNumber)}
                        className="accent-[#0070F2] cursor-pointer"
                      />
                    </td>

                    {/* Inspection Lot */}
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="font-mono-num font-semibold text-[#4DB1FF]">
                        {lot.lotNumber}
                      </div>
                      <div className="text-[11px] text-[#8FA3B8]">
                        Origin {lot.inspType} · {lot.systemStatus}
                      </div>
                    </td>

                    {/* Material (Name + Code) */}
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-white max-w-[230px] truncate">
                        {lot.materialDesc}
                      </div>
                      <div className="font-mono-num text-[11px] text-[#8FA3B8]">
                        {lot.materialCode}
                      </div>
                    </td>

                    {/* Plant */}
                    <td className="px-4 py-3.5 font-mono-num font-semibold text-white whitespace-nowrap">
                      {lot.plantDisplay || lot.plant}
                    </td>

                    {/* Number of Defects */}
                    <td className="px-4 py-3.5 text-right font-mono-num">
                      <span
                        className={
                          lot.defects.length > 0
                            ? 'text-[#FF5C77] font-semibold'
                            : 'text-[#C8D1DB]'
                        }
                      >
                        {lot.defects.length}
                      </span>
                    </td>

                    {/* Batch */}
                    <td className="px-4 py-3.5 font-mono-num text-[#DCE2E8] whitespace-nowrap">
                      {lot.batch}
                    </td>

                    {/* Number of Characteristics */}
                    <td className="px-4 py-3.5 text-right font-mono-num font-semibold text-white">
                      {total}
                    </td>

                    {/* Progress of Characteristics (Visual Bar + %) */}
                    <td className="px-4 py-3.5 min-w-[165px]">
                      <div className="flex items-center gap-2.5">
                        <div className="flex-1 h-2.5 rounded-sm bg-[#24303E] overflow-hidden border border-[#324050]">
                          <div
                            className={`h-full transition-all ${
                              pct === 100
                                ? rejectedCount > 0
                                  ? 'bg-[#F5B041]'
                                  : 'bg-[#36A41D]'
                                : pct > 0
                                ? 'bg-[#0070F2]'
                                : 'bg-transparent'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="font-mono-num font-semibold text-white w-9 text-right">
                          {pct}%
                        </span>
                      </div>
                    </td>

                    {/* Rejected / Total Characteristics */}
                    <td className="px-4 py-3.5 text-right font-mono-num whitespace-nowrap">
                      <span
                        className={
                          rejectedCount > 0 ? 'text-[#FF5C77] font-semibold' : 'text-[#5DC122]'
                        }
                      >
                        {rejectedCount}
                      </span>
                      <span className="text-[#6E7E90] mx-1">/</span>
                      <span className="text-white">{total}</span>
                    </td>

                    {/* End of Inspection */}
                    <td className="px-4 py-3.5 font-mono-num text-[#DCE2E8] whitespace-nowrap">
                      <div>{lot.dueDate}</div>
                      <div className="text-[11px] text-[#8FA3B8]">{lot.lotEndDateLabel}</div>
                    </td>

                    {/* Drilldown Chevron */}
                    <td className="px-3 py-3.5 text-[#8FA3B8]">
                      <ChevronRight className="w-4 h-4" />
                    </td>
                  </tr>
                );
              })}

              {filteredLots.length === 0 && (
                <tr>
                  <td colSpan={11} className="px-5 py-10 text-center text-xs text-[#98A6B5]">
                    No inspection lots match the current filter criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* CREATE INSPECTION LOT MODAL (QA01) */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-[#1c2228] border border-[#2e3742] rounded-lg w-full max-w-lg shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#2e3742] flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-white">
                  Create Inspection Lot (QA01 / F2343)
                </h3>
                <p className="text-xs text-[#98A6B5] mt-0.5">
                  Create a new inspection lot with automatic task list assignment
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCreateModalOpen(false)}
                className="text-[#98A6B5] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 grid grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block text-[#98A6B5] mb-1">Material Code</label>
                <input
                  type="text"
                  value={newMatCode}
                  onChange={(e) => setNewMatCode(e.target.value)}
                  className="w-full h-9 px-3 rounded bg-[#12171c] border border-[#324050] font-mono-num text-white focus:border-[#4DB1FF] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[#98A6B5] mb-1">Plant</label>
                <select
                  value={newPlant}
                  onChange={(e) => setNewPlant(e.target.value)}
                  className="w-full h-9 px-2.5 rounded bg-[#12171c] border border-[#324050] text-white focus:border-[#4DB1FF] focus:outline-none"
                >
                  <option value="PP05">PP05 / 1150</option>
                  <option value="1100">1100 — Padukka</option>
                  <option value="1200">1200 — Horana</option>
                </select>
              </div>
              <div className="col-span-2">
                <label className="block text-[#98A6B5] mb-1">Material Description</label>
                <input
                  type="text"
                  value={newMatDesc}
                  onChange={(e) => setNewMatDesc(e.target.value)}
                  className="w-full h-9 px-3 rounded bg-[#12171c] border border-[#324050] text-white focus:border-[#4DB1FF] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[#98A6B5] mb-1">Inspection Lot Origin</label>
                <select
                  value={newOrigin}
                  onChange={(e) => setNewOrigin(e.target.value as '01' | '04' | '05' | '89')}
                  className="w-full h-9 px-2.5 rounded bg-[#12171c] border border-[#324050] text-white focus:border-[#4DB1FF] focus:outline-none"
                >
                  <option value="04">04 — Production GR</option>
                  <option value="01">01 — PO GR</option>
                  <option value="05">05 — Other GR</option>
                  <option value="89">89 — Manual Inspection</option>
                </select>
              </div>
              <div>
                <label className="block text-[#98A6B5] mb-1">Batch</label>
                <input
                  type="text"
                  value={newBatch}
                  onChange={(e) => setNewBatch(e.target.value)}
                  className="w-full h-9 px-3 rounded bg-[#12171c] border border-[#324050] font-mono-num text-white focus:border-[#4DB1FF] focus:outline-none"
                />
              </div>
              <div className="col-span-2">
                <label className="block text-[#98A6B5] mb-1">Inspection Lot Quantity (PC)</label>
                <input
                  type="number"
                  min={1}
                  value={newQty}
                  onChange={(e) => setNewQty(Math.max(1, parseInt(e.target.value, 10) || 1))}
                  className="w-full h-9 px-3 rounded bg-[#12171c] border border-[#324050] font-mono-num text-white focus:border-[#4DB1FF] focus:outline-none"
                />
              </div>
            </div>
            <div className="px-5 py-3.5 border-t border-[#2e3742] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreateModalOpen(false)}
                className="px-4 py-1.5 rounded border border-[#394759] text-xs text-[#DCE2E8]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const created = createManualInspectionLot({
                    materialCode: newMatCode.trim() || 'RM000021',
                    materialDesc: newMatDesc.trim() || 'Manual Inspection Material',
                    plant: newPlant,
                    origin: newOrigin,
                    batch: newBatch.trim() || '0000000125',
                    lotQty: newQty,
                    uom: 'PC',
                  });
                  setSelectedRadioLotNo(created);
                  setCreateModalOpen(false);
                }}
                className="px-4 py-1.5 rounded bg-[#0070F2] hover:bg-[#1B80F5] text-xs font-medium text-white"
              >
                Create Lot
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
