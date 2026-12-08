import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Edit3,
  Layers,
  Lock,
  Plus,
  RotateCcw,
  Save,
  Search,
  X,
  XCircle,
} from 'lucide-react';
import { useQM } from '../context/QMContext';
import {
  COLOUR_CATALOG_CODES,
  MASTER_INSPECTION_CHARS_CATALOG,
} from '../data/initialData';
import { InspectionLot, RecordedCharacteristic } from '../types/qm';

type ResultsViewTab = 'lots' | 'operations' | 'mics';
type CharFilterMode =
  | 'ALL'
  | 'OPEN'
  | 'VALUATED'
  | 'ACCEPTED'
  | 'REJECTED'
  | 'REQUIRED'
  | 'ADHOC';

function getCharBreakdown(lot: InspectionLot) {
  let open = 0;
  let rejected = 0;
  let accepted = 0;
  let skipped = 0;
  lot.characteristics.forEach((c) => {
    if (c.valuation === 'Accepted') accepted += 1;
    else if (c.valuation === 'Rejected') rejected += 1;
    else if (c.valuation === 'Skipped') skipped += 1;
    else open += 1;
  });
  return { open, rejected, accepted, skipped, total: lot.characteristics.length };
}

const CharProgressMiniBar: React.FC<{ lot: InspectionLot }> = ({ lot }) => {
  const { open, rejected, accepted, skipped, total } = getCharBreakdown(lot);
  const safeTotal = Math.max(total, 1);

  return (
    <div className="min-w-[160px]" title={`Open: ${open} · Rejected: ${rejected} · Accepted: ${accepted} · Skipped: ${skipped}`}>
      {/* 4-segment mini bar */}
      <div className="h-2 w-full bg-[#12171C] rounded-sm overflow-hidden flex border border-[#2A3441]">
        {accepted > 0 && (
          <div
            style={{ width: `${(accepted / safeTotal) * 100}%` }}
            className="bg-[#5DC122] h-full"
          />
        )}
        {rejected > 0 && (
          <div
            style={{ width: `${(rejected / safeTotal) * 100}%` }}
            className="bg-[#FF5C77] h-full"
          />
        )}
        {open > 0 && (
          <div
            style={{ width: `${(open / safeTotal) * 100}%` }}
            className="bg-[#4DB1FF] h-full"
          />
        )}
        {skipped > 0 && (
          <div
            style={{ width: `${(skipped / safeTotal) * 100}%` }}
            className="bg-[#7B8B9C] h-full"
          />
        )}
      </div>

      {/* Crisp tabular micro-counters */}
      <div className="mt-1 flex items-center gap-2 font-mono-num text-[10px]">
        <span className="text-[#4DB1FF]">O:{open}</span>
        <span className="text-[#FF5C77]">R:{rejected}</span>
        <span className="text-[#5DC122]">A:{accepted}</span>
        <span className="text-[#8FA3B8]">S:{skipped}</span>
      </div>
    </div>
  );
};

export const RecordResultsScreen: React.FC = () => {
  const {
    lots,
    plant: globalPlant,
    role,
    setRole,
    selectedLotId,
    setSelectedLotId,
    recordFilterPreset,
    setRecordFilterPreset,
    saveLotResults,
    addAdHocCharacteristic,
    addLotDefect,
    setBreadcrumbs,
    navigateTo,
    pushToast,
  } = useQM();

  // 3 Fiori View Tabs: Inspection Lots | Operations | Master Inspection Characteristics
  const [viewTab, setViewTab] = useState<ResultsViewTab>('lots');

  // Full 10-Field Fiori Filter Bar
  const [filterSearch, setFilterSearch] = useState('');
  const [filterLotNo, setFilterLotNo] = useState('');
  const [filterPlant, setFilterPlant] = useState(globalPlant);
  const [filterOrigin, setFilterOrigin] = useState('ALL');
  const [filterMaterial, setFilterMaterial] = useState('');
  const [filterEndDate, setFilterEndDate] = useState('ALL');
  const [filterRecordingStatus, setFilterRecordingStatus] = useState('ALL');
  const [filterCharStatus, setFilterCharStatus] = useState('ALL');
  const [filterOrder, setFilterOrder] = useState('');
  const [filterPO, setFilterPO] = useState('');

  // Multi-select & Skipped toggle
  const [checkedLots, setCheckedLots] = useState<string[]>([]);
  const [showSkippedOnly, setShowSkippedOnly] = useState(false);

  // Detail View state
  const [editMode, setEditMode] = useState(false);
  const [draftChars, setDraftChars] = useState<RecordedCharacteristic[]>([]);
  const [selectedCharRowId, setSelectedCharRowId] = useState<string | null>(null);
  const [charFilterMode, setCharFilterMode] = useState<CharFilterMode>('ALL');
  const [createDefectMenuOpen, setCreateDefectMenuOpen] = useState(false);
  const [createDefectModalOpen, setCreateDefectModalOpen] = useState(false);
  const [defectScopeLabel, setDefectScopeLabel] = useState<'CHAR' | 'LOT'>('CHAR');
  const [defectCodeGroup, setDefectCodeGroup] = useState('RM01');
  const [defectCode, setDefectCode] = useState('UNSA');
  const [defectDesc, setDefectDesc] = useState('');
  const [defectSeverity, setDefectSeverity] = useState<'Minor' | 'Major' | 'Critical'>('Minor');
  const [defectCount, setDefectCount] = useState(1);

  const [drilldownCharId, setDrilldownCharId] = useState<string | null>(null);
  const [codeModalCharId, setCodeModalCharId] = useState<string | null>(null);
  const [addCharModalOpen, setAddCharModalOpen] = useState(false);
  const [newMicCode, setNewMicCode] = useState(MASTER_INSPECTION_CHARS_CATALOG[0].micCode);
  const [newCharOp, setNewCharOp] = useState('0010');
  const [newCharPlant, setNewCharPlant] = useState('1100');
  const [newCharVersion, setNewCharVersion] = useState('000001');

  const defectMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (defectMenuRef.current && !defectMenuRef.current.contains(e.target as Node)) {
        setCreateDefectMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    setFilterPlant(globalPlant);
  }, [globalPlant]);

  // Apply filter preset coming from Technician Overview 3-bar chart
  useEffect(() => {
    if (recordFilterPreset === 'OVERDUE') {
      setFilterEndDate('Overdue');
      setFilterRecordingStatus('OPEN');
    } else if (recordFilterPreset === 'TODAY') {
      setFilterEndDate('Today');
      setFilterRecordingStatus('OPEN');
    } else if (recordFilterPreset === 'UPCOMING') {
      setFilterEndDate('Upcoming');
      setFilterRecordingStatus('OPEN');
    } else if (recordFilterPreset === 'OPEN') {
      setFilterEndDate('ALL');
      setFilterRecordingStatus('OPEN');
    }
  }, [recordFilterPreset]);

  const selectedLot = useMemo(
    () => lots.find((l) => l.lotNumber === selectedLotId) ?? null,
    [lots, selectedLotId]
  );

  useEffect(() => {
    if (selectedLot) {
      setDraftChars(JSON.parse(JSON.stringify(selectedLot.characteristics)));
      setSelectedCharRowId(selectedLot.characteristics[0]?.id ?? null);
      setCharFilterMode('ALL');
      setDrilldownCharId(null);
      if (selectedLot.resultsStatus !== 'Completed' && (role === 'ALL' || role === 'TECHNICIAN')) {
        setEditMode(true);
      } else {
        setEditMode(false);
      }
    } else {
      setEditMode(false);
      setSelectedCharRowId(null);
      setDrilldownCharId(null);
    }
  }, [selectedLot, role]);

  useEffect(() => {
    const crumbs: { label: string; onClick?: () => void }[] = [
      {
        label: 'Record Inspection Results (F1685 / QE51N)',
        onClick: () => setSelectedLotId(null),
      },
    ];
    if (selectedLot) {
      crumbs.push({
        label: `Inspection Lot ${selectedLot.lotNumber} (${selectedLot.materialCode} · Batch ${selectedLot.batch})`,
      });
    }
    setBreadcrumbs(crumbs);
  }, [selectedLot, setBreadcrumbs, setSelectedLotId]);

  const canRecord = role === 'ALL' || role === 'TECHNICIAN';

  const filteredLots = useMemo(() => {
    return lots.filter((l) => {
      if (filterSearch.trim()) {
        const q = filterSearch.trim().toLowerCase();
        const hit =
          l.lotNumber.toLowerCase().includes(q) ||
          l.materialCode.toLowerCase().includes(q) ||
          l.materialDesc.toLowerCase().includes(q) ||
          l.batch.toLowerCase().includes(q) ||
          l.postingDateDisplay.toLowerCase().includes(q);
        if (!hit) return false;
      }
      if (filterLotNo && !l.lotNumber.includes(filterLotNo.trim())) return false;
      if (filterPlant && l.plant !== filterPlant.trim()) return false;
      if (filterOrigin !== 'ALL' && l.inspType !== filterOrigin) return false;
      if (
        filterMaterial &&
        !l.materialCode.toLowerCase().includes(filterMaterial.toLowerCase()) &&
        !l.materialDesc.toLowerCase().includes(filterMaterial.toLowerCase())
      ) {
        return false;
      }
      if (filterEndDate !== 'ALL' && l.scheduleBucket !== filterEndDate) return false;
      if (filterRecordingStatus === 'OPEN' && l.resultsStatus === 'Completed') return false;
      if (
        (filterRecordingStatus === 'Not Started' ||
          filterRecordingStatus === 'In Process' ||
          filterRecordingStatus === 'Completed') &&
        l.resultsStatus !== filterRecordingStatus
      ) {
        return false;
      }
      if (filterCharStatus !== 'ALL') {
        const bd = getCharBreakdown(l);
        if (filterCharStatus === 'Open' && bd.open === 0) return false;
        if (filterCharStatus === 'Rejected' && bd.rejected === 0) return false;
        if (filterCharStatus === 'Accepted' && bd.accepted === 0) return false;
        if (filterCharStatus === 'Skipped' && bd.skipped === 0) return false;
      }
      if (filterOrder && !(l.orderNumber || '').includes(filterOrder.trim())) return false;
      if (filterPO && !(l.purchaseOrder || '').includes(filterPO.trim())) return false;
      if (showSkippedOnly && getCharBreakdown(l).skipped === 0) return false;
      return true;
    });
  }, [
    lots,
    filterSearch,
    filterLotNo,
    filterPlant,
    filterOrigin,
    filterMaterial,
    filterEndDate,
    filterRecordingStatus,
    filterCharStatus,
    filterOrder,
    filterPO,
    showSkippedOnly,
  ]);

  // Group filtered lots by Document Posting Date (newest first)
  const groupedByPostingDate = useMemo(() => {
    const groups: { dateLabel: string; sortKey: string; items: InspectionLot[] }[] = [];
    const map = new Map<string, { dateLabel: string; sortKey: string; items: InspectionLot[] }>();

    filteredLots.forEach((lot) => {
      const key = lot.postingDateDisplay || '08.12.2026';
      if (!map.has(key)) {
        const entry = { dateLabel: key, sortKey: lot.createdDate, items: [] as InspectionLot[] };
        map.set(key, entry);
        groups.push(entry);
      }
      map.get(key)!.items.push(lot);
    });

    groups.sort((a, b) => b.sortKey.localeCompare(a.sortKey));
    return groups;
  }, [filteredLots]);

  // Flattened Master Inspection Characteristics view rows
  const micRows = useMemo(() => {
    const out: { lot: InspectionLot; ch: RecordedCharacteristic }[] = [];
    filteredLots.forEach((lot) => {
      lot.characteristics.forEach((ch) => {
        if (showSkippedOnly && ch.valuation !== 'Skipped') return;
        out.push({ lot, ch });
      });
    });
    return out;
  }, [filteredLots, showSkippedOnly]);

  const handleResetFilters = () => {
    setFilterSearch('');
    setFilterLotNo('');
    setFilterPlant(globalPlant);
    setFilterOrigin('ALL');
    setFilterMaterial('');
    setFilterEndDate('ALL');
    setFilterRecordingStatus('ALL');
    setFilterCharStatus('ALL');
    setFilterOrder('');
    setFilterPO('');
    setShowSkippedOnly(false);
    setRecordFilterPreset('ALL');
  };

  const toggleCheckLot = (lotNo: string) => {
    setCheckedLots((prev) =>
      prev.includes(lotNo) ? prev.filter((x) => x !== lotNo) : [...prev, lotNo]
    );
  };

  const handleRecordMultiple = () => {
    if (checkedLots.length === 0) {
      pushToast({
        type: 'info',
        title: 'Select inspection lots first',
        detail: 'Check one or more inspection lot checkboxes to launch multi-lot results recording.',
      });
      return;
    }
    const firstLot = checkedLots[0];
    pushToast({
      type: 'info',
      title: `Recording batch queue (${checkedLots.length} lots selected)`,
      detail: `Opened Lot ${firstLot} first. Complete and save to continue through your selection.`,
    });
    setSelectedLotId(firstLot);
  };

  const handleQuantitativeChange = (charId: string, rawVal: string) => {
    setDraftChars((prev) =>
      prev.map((ch) => {
        if (ch.id !== charId) return ch;
        const trimmed = rawVal.trim();
        if (!trimmed) {
          return { ...ch, measuredValue: '', valuation: 'Pending', inspectedCount: 0 };
        }
        const num = parseFloat(trimmed);
        if (isNaN(num)) {
          return { ...ch, measuredValue: rawVal, valuation: 'Pending' };
        }
        const lo = ch.lowerLimit ?? -Infinity;
        const hi = ch.upperLimit ?? Infinity;
        const inSpec = num >= lo && num <= hi;
        return {
          ...ch,
          measuredValue: rawVal,
          valuation: inSpec ? 'Accepted' : 'Rejected',
          inspectedCount: ch.sampleSize,
        };
      })
    );
  };

  const handleSelectQualitativeCode = (code: string) => {
    if (!codeModalCharId) return;
    const found = COLOUR_CATALOG_CODES.find((c) => c.code === code);
    setDraftChars((prev) =>
      prev.map((ch) => {
        if (ch.id !== codeModalCharId) return ch;
        return {
          ...ch,
          measuredValue: code,
          codeText: found?.shortText || '',
          valuation: found?.valuation || 'Rejected',
          inspectedCount: ch.sampleSize,
        };
      })
    );
    setCodeModalCharId(null);
  };

  const handleRemarkChange = (charId: string, remark: string) => {
    setDraftChars((prev) =>
      prev.map((ch) => (ch.id === charId ? { ...ch, remark } : ch))
    );
  };

  const handleSaveResults = () => {
    if (!selectedLot) return;
    saveLotResults(selectedLot.lotNumber, draftChars);
    setEditMode(false);
  };

  const handleConfirmAddCharacteristic = () => {
    if (!selectedLot) return;
    const template =
      MASTER_INSPECTION_CHARS_CATALOG.find((m) => m.micCode === newMicCode) ??
      MASTER_INSPECTION_CHARS_CATALOG[0];

    const newCharPayload: Omit<RecordedCharacteristic, 'id' | 'itemNo'> = {
      operationNo: newCharOp,
      micCode: template.micCode,
      description: template.description,
      type: template.type,
      lowerLimit: template.type === 'Quantitative' ? template.lowerLimit : undefined,
      upperLimit: template.type === 'Quantitative' ? template.upperLimit : undefined,
      targetValue: template.type === 'Quantitative' ? template.targetValue : undefined,
      uom: template.type === 'Quantitative' ? template.uom : undefined,
      catalogType: template.type === 'Qualitative' ? template.catalogType : undefined,
      selectedSet: template.type === 'Qualitative' ? template.selectedSet : undefined,
      measuredValue: '',
      codeText: '',
      valuation: 'Pending',
      inspectedCount: 0,
      sampleSize: selectedLot.sampleSize,
      remark: `Ad-hoc test added (Plant ${newCharPlant} · Ver ${newCharVersion})`,
      isAdHoc: true,
    };

    addAdHocCharacteristic(selectedLot.lotNumber, newCharPayload);
    setDraftChars((prev) => [
      ...prev,
      {
        ...newCharPayload,
        id: `${selectedLot.lotNumber}-adhoc-local-${Date.now()}`,
        itemNo: String((prev.length + 1) * 10).padStart(4, '0'),
      },
    ]);
    setEditMode(true);
    setAddCharModalOpen(false);
  };

  // DETAIL VIEW: SAP FIORI RECORD INSPECTION RESULTS (INSPECTION OBJECT / INSPECTION CHARACTERISTICS)
  if (selectedLot) {
    const activeRows = editMode ? draftChars : selectedLot.characteristics;

    const visibleCharRows = activeRows.filter((ch) => {
      if (charFilterMode === 'OPEN') return ch.valuation === 'Pending';
      if (charFilterMode === 'VALUATED')
        return ch.valuation === 'Accepted' || ch.valuation === 'Rejected';
      if (charFilterMode === 'ACCEPTED') return ch.valuation === 'Accepted';
      if (charFilterMode === 'REJECTED') return ch.valuation === 'Rejected';
      if (charFilterMode === 'REQUIRED') return !ch.isAdHoc;
      if (charFilterMode === 'ADHOC') return Boolean(ch.isAdHoc);
      return true;
    });

    const selectedCharRow =
      activeRows.find((c) => c.id === selectedCharRowId) ?? activeRows[0] ?? null;
    const drilldownChar =
      activeRows.find((c) => c.id === drilldownCharId) ?? null;

    const valuatedCount = activeRows.filter(
      (c) => c.valuation === 'Accepted' || c.valuation === 'Rejected' || c.valuation === 'Skipped'
    ).length;

    const getResultDetails = (ch: RecordedCharacteristic) => {
      let above = 0;
      let below = 0;
      let nonconf = 0;
      if (ch.type === 'Quantitative' && ch.measuredValue.trim() !== '') {
        const num = parseFloat(ch.measuredValue);
        if (!isNaN(num)) {
          if (ch.upperLimit !== undefined && num > ch.upperLimit) {
            above = 1;
            nonconf = 1;
          }
          if (ch.lowerLimit !== undefined && num < ch.lowerLimit) {
            below = 1;
            nonconf = 1;
          }
        }
      } else if (ch.valuation === 'Rejected') {
        nonconf = 1;
      }
      return { above, below, inspected: ch.inspectedCount, nonconf };
    };

    const openCreateDefectDialog = (scope: 'CHAR' | 'LOT') => {
      setDefectScopeLabel(scope);
      setCreateDefectMenuOpen(false);
      if (scope === 'CHAR' && selectedCharRow) {
        setDefectCodeGroup(selectedCharRow.selectedSet || 'QM01');
        setDefectCode(selectedCharRow.type === 'Qualitative' ? 'UNSA' : 'OOS');
        setDefectDesc(
          `${selectedCharRow.description} (${selectedCharRow.micCode}) non-conformance on Lot ${selectedLot.lotNumber}`
        );
      } else {
        setDefectCodeGroup('QM01');
        setDefectCode('PKG_DMG');
        setDefectDesc(`General visual/packaging defect on Lot ${selectedLot.lotNumber}`);
      }
      setDefectSeverity('Minor');
      setDefectCount(1);
      setCreateDefectModalOpen(true);
    };

    const handleConfirmCreateDefect = () => {
      addLotDefect(selectedLot.lotNumber, {
        codeGroup: defectCodeGroup,
        defectCode,
        description: defectDesc.trim() || `${defectCodeGroup}/${defectCode} defect`,
        severity: defectSeverity,
        defectCount: Math.max(1, defectCount),
        characteristicItemNo:
          defectScopeLabel === 'CHAR' ? selectedCharRow?.itemNo : undefined,
        detectedBy:
          role === 'ENGINEER' ? 'Chanaka Gunasekera' : 'Kasun Jayawardena',
      });
      setCreateDefectModalOpen(false);
    };

    return (
      <div className="space-y-5 pb-20">
        {!canRecord && (
          <div className="bg-[#1B232D] border border-[#6E4D1B] rounded-lg px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs text-[#F5B041]">
              <Lock className="w-4 h-4 shrink-0" />
              <span>
                <strong>Segregation of Duties (SoD):</strong> Lab results recording is restricted to
                the <strong>Quality Technician</strong> role (Auth Object Q_CHAR_PRC / QE51N).
                Currently viewing as Quality Engineer.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setRole('TECHNICIAN')}
              className="px-3 py-1.5 rounded bg-[#263240] hover:bg-[#314052] text-xs font-medium text-[#4DB1FF] whitespace-nowrap"
            >
              Switch to Quality Technician
            </button>
          </div>
        )}

        {/* Sticky Inspection Object Header */}
        <div className="sticky -top-6 z-20 -mx-6 px-6 py-4 bg-[#1B232D]/95 backdrop-blur border-b border-[#2A3441] shadow-md">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-xs text-[#98A6B5]">
                <button
                  type="button"
                  onClick={() => setSelectedLotId(null)}
                  className="text-[#4DB1FF] hover:underline flex items-center gap-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Inspection Lots</span>
                </button>
                <span aria-hidden="true">·</span>
                <span>Posting Date {selectedLot.postingDateDisplay}</span>
                <span aria-hidden="true">·</span>
                <span>Operation 0010 (Quality Inspection)</span>
              </div>
              <h1 className="text-xl font-semibold text-white">
                Inspection Lot {selectedLot.lotNumber} — {selectedLot.materialCode} (
                {selectedLot.materialDesc})
              </h1>
              <div className="flex flex-wrap items-center gap-4 text-xs text-[#98A6B5]">
                <span>
                  Batch: <strong className="font-mono-num text-white">{selectedLot.batch}</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Lot Qty:{' '}
                  <strong className="font-mono-num text-white">
                    {selectedLot.lotQty.toLocaleString()} {selectedLot.uom}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Sample Size:{' '}
                  <strong className="font-mono-num text-white">
                    {selectedLot.sampleSize} * 1.00 {selectedLot.uom}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Defects:{' '}
                  <strong
                    className={`font-mono-num ${
                      selectedLot.defects.length > 0 ? 'text-[#FF5C77]' : 'text-[#5DC122]'
                    }`}
                  >
                    {selectedLot.defects.length}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Lot End Date: <strong className="text-white">{selectedLot.lotEndDateLabel}</strong>
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {selectedLot.resultsStatus === 'Completed' && (
                <button
                  type="button"
                  onClick={() =>
                    navigateTo({
                      route: 'usage-decisions',
                      selectedLotId: selectedLot.lotNumber,
                    })
                  }
                  className="px-3.5 py-2 rounded-md border border-[#394759] hover:bg-[#242F3D] text-xs font-medium text-[#4DB1FF] whitespace-nowrap"
                >
                  Open in Usage Decision →
                </button>
              )}

              {!editMode && (
                <button
                  type="button"
                  disabled={!canRecord || selectedLot.udMade}
                  onClick={() => setEditMode(true)}
                  className="px-4 py-2 rounded-md bg-[#0070F2] hover:bg-[#1B80F5] disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-medium flex items-center gap-1.5 whitespace-nowrap"
                >
                  {canRecord ? <Edit3 className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                  <span>{selectedLot.udMade ? 'Locked (UD Posted)' : 'Edit Results'}</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Characteristics Results Table — SAP Fiori Inspection Object / Inspection Characteristics */}
        <div className="bg-[#1B232D] border border-[#2A3441] rounded-lg overflow-hidden">
          {/* SAP Table Toolbar: All Characteristics ▾ | Add Characteristic | Create Defect ▾ */}
          <div className="px-5 py-3.5 border-b border-[#2A3441] bg-[#151C24] flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-sm font-semibold text-white">
                Inspection Characteristics ({visibleCharRows.length})
              </h2>

              <select
                value={charFilterMode}
                onChange={(e) => setCharFilterMode(e.target.value as CharFilterMode)}
                aria-label="Filter Inspection Characteristics"
                className="h-8 px-2.5 rounded bg-[#12171C] border border-[#324050] text-xs font-medium text-[#EAECEE] focus:border-[#4DB1FF] focus:outline-none"
              >
                <option value="ALL">All Characteristics ({activeRows.length})</option>
                <option value="OPEN">
                  Open ({activeRows.filter((c) => c.valuation === 'Pending').length})
                </option>
                <option value="VALUATED">
                  Valuated (
                  {
                    activeRows.filter(
                      (c) => c.valuation === 'Accepted' || c.valuation === 'Rejected'
                    ).length
                  }
                  )
                </option>
                <option value="ACCEPTED">
                  Accepted ({activeRows.filter((c) => c.valuation === 'Accepted').length})
                </option>
                <option value="REJECTED">
                  Rejected ({activeRows.filter((c) => c.valuation === 'Rejected').length})
                </option>
                <option value="REQUIRED">Required Characteristics</option>
                <option value="ADHOC">Ad-Hoc Characteristics</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!canRecord || selectedLot.udMade}
                onClick={() => setAddCharModalOpen(true)}
                className="h-8 px-3 rounded border border-[#394759] hover:bg-[#242F3D] disabled:opacity-45 disabled:cursor-not-allowed text-xs font-medium text-[#4DB1FF] flex items-center gap-1.5 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Characteristic</span>
              </button>

              {/* Create Defect ▾ Split Dropdown */}
              <div className="relative" ref={defectMenuRef}>
                <button
                  type="button"
                  disabled={!canRecord}
                  onClick={() => setCreateDefectMenuOpen((v) => !v)}
                  className="h-8 px-3 rounded border border-[#394759] hover:bg-[#242F3D] disabled:opacity-45 disabled:cursor-not-allowed text-xs font-medium text-[#F5B041] flex items-center gap-1.5 whitespace-nowrap"
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Create Defect</span>
                  <ChevronDown className="w-3.5 h-3.5 text-[#98A6B5]" />
                </button>

                {createDefectMenuOpen && (
                  <div className="absolute right-0 mt-1.5 w-64 bg-[#1B232D] border border-[#394759] rounded-md shadow-2xl py-1 z-30">
                    <button
                      type="button"
                      onClick={() => openCreateDefectDialog('CHAR')}
                      className="w-full px-3.5 py-2 text-left text-xs text-white hover:bg-[#242F3D]"
                    >
                      <div className="font-medium">For Selected Characteristic</div>
                      <div className="text-[11px] text-[#8FA3B8] mt-0.5 truncate">
                        {selectedCharRow
                          ? `${selectedCharRow.itemNo} — ${selectedCharRow.description}`
                          : 'Select a characteristic row'}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => openCreateDefectDialog('LOT')}
                      className="w-full px-3.5 py-2 text-left text-xs text-white hover:bg-[#242F3D] border-t border-[#25303D]"
                    >
                      <div className="font-medium">General Defect for Inspection Lot</div>
                      <div className="text-[11px] text-[#8FA3B8] mt-0.5">
                        Lot {selectedLot.lotNumber} (Header-level defect)
                      </div>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Full Horizontal Scrollable SAP Fiori Table */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1280px] text-xs">
              <thead>
                <tr className="bg-[#171F28] border-b border-[#2A3441] text-[11px] text-[#98A6B5] text-left">
                  <th className="px-4 py-3 font-medium">Inspection Object</th>
                  <th className="px-3 py-3 font-medium">Material</th>
                  <th className="px-3 py-3 font-medium">Plant</th>
                  <th className="px-3 py-3 font-medium">Specifications</th>
                  <th className="px-3 py-3 font-medium">Inspection Result</th>
                  <th className="px-3 py-3 font-medium">Result Details</th>
                  <th className="px-3 py-3 font-medium">Status / Valuation</th>
                  <th className="px-3 py-3 font-medium">Remark</th>
                  <th className="px-3 py-3 font-medium">Batch</th>
                  <th className="px-3 py-3 w-8"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#25303D]">
                {visibleCharRows.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="px-5 py-8 text-center text-xs text-[#98A6B5]">
                      No characteristics match the selected filter.
                    </td>
                  </tr>
                ) : (
                  visibleCharRows.map((ch) => {
                    const isRowSelected = selectedCharRow?.id === ch.id;
                    const details = getResultDetails(ch);
                    const isValuated =
                      ch.valuation === 'Accepted' || ch.valuation === 'Rejected';

                    return (
                      <tr
                        key={ch.id}
                        className={`align-top transition-colors ${
                          isRowSelected ? 'bg-[#0070F2]/8' : 'hover:bg-[#222C38]/45'
                        }`}
                      >
                        {/* 1. Inspection Object: Radio + Clickable MIC Name + Lot + Operation */}
                        <td className="px-4 py-3.5 min-w-[230px]">
                          <div className="flex items-start gap-2.5">
                            <input
                              type="radio"
                              name="selected-char-row"
                              checked={isRowSelected}
                              onChange={() => setSelectedCharRowId(ch.id)}
                              aria-label={`Select ${ch.description}`}
                              className="mt-1 accent-[#0070F2] cursor-pointer shrink-0"
                            />
                            <div className="min-w-0 space-y-0.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedCharRowId(ch.id);
                                  setDrilldownCharId(ch.id);
                                }}
                                className="text-left text-sm font-semibold text-[#4DB1FF] hover:underline leading-snug"
                              >
                                {ch.description} ({ch.itemNo})
                              </button>
                              {ch.isAdHoc && (
                                <span className="ml-1.5 text-[10px] text-[#F5B041]">Ad-hoc</span>
                              )}
                              <div className="text-[11px] text-[#C8D1DB]">
                                Inspection Lot:{' '}
                                <span className="font-mono-num text-white">
                                  {selectedLot.lotNumber}
                                </span>
                              </div>
                              <div className="text-[11px] text-[#8FA3B8]">
                                Operation: Quality Inspection ({ch.operationNo})
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* 2. Material */}
                        <td className="px-3 py-3.5 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => navigateTo({ route: 'material-master' })}
                            className="font-mono-num font-semibold text-[#4DB1FF] hover:underline block text-left"
                          >
                            {selectedLot.materialCode}
                          </button>
                          <div className="text-[#C8D1DB] mt-0.5">{selectedLot.materialDesc}</div>
                        </td>

                        {/* 3. Plant */}
                        <td className="px-3 py-3.5 whitespace-nowrap">
                          <div className="font-mono-num text-white font-medium">
                            {selectedLot.plant}
                          </div>
                          <div className="text-[11px] text-[#8FA3B8]">Padukka</div>
                        </td>

                        {/* 4. Specifications (3 SAP structured lines) */}
                        <td className="px-3 py-3.5 min-w-[215px] space-y-0.5">
                          <div className="text-[#EAECEE]">
                            <span className="text-[#8FA3B8]">Specifications: </span>
                            <span className="font-mono-num font-medium">
                              {ch.type === 'Quantitative'
                                ? `${ch.lowerLimit?.toFixed(2)} .. ${ch.upperLimit?.toFixed(2)} ${ch.uom || ''}`
                                : `Catalog ${ch.catalogType} / ${ch.selectedSet}`}
                            </span>
                          </div>
                          <div className="text-[#C8D1DB]">
                            <span className="text-[#8FA3B8]">Inspect: </span>
                            <span className="font-mono-num">
                              {ch.sampleSize} * 1.00 {selectedLot.uom}
                            </span>
                          </div>
                          <div className="text-[11px] text-[#8FA3B8]">
                            Properties: Summarized Result /{' '}
                            {ch.isAdHoc ? 'Ad-hoc Characteristic' : 'Required Characteristic'}
                          </div>
                        </td>

                        {/* 5. Inspection Result */}
                        <td className="px-3 py-3.5 whitespace-nowrap">
                          {ch.type === 'Quantitative' ? (
                            editMode ? (
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="number"
                                  step="0.01"
                                  value={ch.measuredValue}
                                  onFocus={() => setSelectedCharRowId(ch.id)}
                                  onChange={(e) => handleQuantitativeChange(ch.id, e.target.value)}
                                  placeholder={`${ch.targetValue?.toFixed(2) ?? '6.50'}`}
                                  className="w-24 h-8 px-2.5 rounded bg-[#12171C] border border-[#394759] font-mono-num text-xs text-white focus:border-[#4DB1FF] focus:outline-none"
                                />
                                <span className="text-[11px] text-[#98A6B5]">{ch.uom}</span>
                              </div>
                            ) : (
                              <span className="font-mono-num text-sm text-white font-semibold">
                                {ch.measuredValue ? `${ch.measuredValue} ${ch.uom || ''}` : '—'}
                              </span>
                            )
                          ) : editMode ? (
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                readOnly
                                value={ch.measuredValue}
                                onClick={() => {
                                  setSelectedCharRowId(ch.id);
                                  setCodeModalCharId(ch.id);
                                }}
                                placeholder="Select Code..."
                                className="w-24 h-8 px-2.5 rounded bg-[#12171C] border border-[#394759] font-mono-num text-xs text-white cursor-pointer focus:border-[#4DB1FF] focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedCharRowId(ch.id);
                                  setCodeModalCharId(ch.id);
                                }}
                                aria-label="Open Select Code Popup"
                                className="h-8 w-8 rounded bg-[#222C38] hover:bg-[#2C3949] border border-[#394759] flex items-center justify-center text-[#4DB1FF]"
                              >
                                <Search className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <div>
                              <span className="font-mono-num text-sm text-white font-semibold">
                                {ch.measuredValue || '—'}
                              </span>
                              {ch.codeText && (
                                <div className="text-[11px] text-[#8FA3B8] max-w-[140px] truncate">
                                  {ch.codeText}
                                </div>
                              )}
                            </div>
                          )}
                        </td>

                        {/* 6. Result Details (No. Above / Below & Inspected / Nonconf.) */}
                        <td className="px-3 py-3.5 whitespace-nowrap font-mono-num text-[11px] space-y-1">
                          <div>
                            <span className="text-[#8FA3B8]">No. Above / Below: </span>
                            <span
                              className={
                                details.above > 0 || details.below > 0
                                  ? 'text-[#FF5C77] font-semibold'
                                  : 'text-[#DCE2E8]'
                              }
                            >
                              {details.above} / {details.below}
                            </span>
                          </div>
                          <div>
                            <span className="text-[#8FA3B8]">Inspected / Nonconf.: </span>
                            <span
                              className={
                                details.nonconf > 0
                                  ? 'text-[#FF5C77] font-semibold'
                                  : 'text-[#DCE2E8]'
                              }
                            >
                              {details.inspected} / {details.nonconf}
                            </span>
                          </div>
                        </td>

                        {/* 7. Status / Valuation (Valuated + green ✓ / red ✗) */}
                        <td className="px-3 py-3.5 whitespace-nowrap">
                          <div className="text-[11px] text-[#98A6B5]">
                            {isValuated
                              ? 'Valuated'
                              : ch.valuation === 'Skipped'
                              ? 'Skipped'
                              : 'Open'}
                          </div>
                          <div className="mt-0.5">
                            {ch.valuation === 'Accepted' && (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#5DC122]">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>✓ Accepted</span>
                              </span>
                            )}
                            {ch.valuation === 'Rejected' && (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#FF5C77]">
                                <XCircle className="w-3.5 h-3.5" />
                                <span>✗ Rejected</span>
                              </span>
                            )}
                            {ch.valuation === 'Skipped' && (
                              <span className="text-xs text-[#8FA3B8]">Skipped</span>
                            )}
                            {ch.valuation === 'Pending' && (
                              <span className="text-xs text-[#4DB1FF]">Not Valuated</span>
                            )}
                          </div>
                        </td>

                        {/* 8. Editable Remark input box */}
                        <td className="px-3 py-3.5 min-w-[175px]">
                          <input
                            type="text"
                            disabled={!editMode}
                            value={ch.remark}
                            onFocus={() => setSelectedCharRowId(ch.id)}
                            onChange={(e) => handleRemarkChange(ch.id, e.target.value)}
                            placeholder={editMode ? 'Enter remark...' : '—'}
                            className="w-full h-8 px-2.5 rounded bg-[#12171C] border border-[#324050] disabled:bg-[#151C24] disabled:border-[#26313E] disabled:text-[#98A6B5] text-xs text-white focus:border-[#4DB1FF] focus:outline-none"
                          />
                        </td>

                        {/* 9. Batch */}
                        <td className="px-3 py-3.5 font-mono-num text-[#DCE2E8] whitespace-nowrap">
                          {selectedLot.batch}
                        </td>

                        {/* 10. > Drilldown Chevron */}
                        <td className="px-3 py-3.5 text-center">
                          <button
                            type="button"
                            onClick={() => setDrilldownCharId(ch.id)}
                            aria-label={`Inspect details for ${ch.description}`}
                            className="h-7 w-7 rounded hover:bg-[#2A3543] flex items-center justify-center text-[#98A6B5] hover:text-white"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Sticky Bottom Footer (Save / Cancel) */}
        <div className="sticky bottom-0 z-20 -mx-6 px-6 py-3 bg-[#1A2129]/95 backdrop-blur border-t border-[#2A3441] shadow-2xl flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-xs text-[#98A6B5]">
            <span>
              Progress:{' '}
              <strong className="font-mono-num text-white">
                {valuatedCount} / {activeRows.length}
              </strong>{' '}
              Characteristics Valuated
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Mode:{' '}
              <strong className={editMode ? 'text-[#4DB1FF]' : 'text-[#98A6B5]'}>
                {editMode ? 'Edit Mode Active' : 'Display Mode'}
              </strong>
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                if (editMode) {
                  setDraftChars(JSON.parse(JSON.stringify(selectedLot.characteristics)));
                  setEditMode(false);
                } else {
                  setSelectedLotId(null);
                }
              }}
              className="px-4 py-2 rounded-md border border-[#394759] hover:bg-[#242F3D] text-xs font-medium text-[#DCE2E8]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!canRecord || selectedLot.udMade || !editMode}
              onClick={handleSaveResults}
              className="px-5 py-2 rounded-md bg-[#0070F2] hover:bg-[#1B80F5] disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-medium flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save</span>
            </button>
          </div>
        </div>

        {/* CHARACTERISTIC DRILLDOWN MODAL (Triggered by > Chevron or MIC Name) */}
        {drilldownChar && (
          <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
            <div className="bg-[#1B232D] border border-[#394759] rounded-lg w-full max-w-xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
              <div className="px-5 py-4 border-b border-[#2A3441] flex items-center justify-between shrink-0">
                <div>
                  <h2 className="text-sm font-semibold text-white">
                    {drilldownChar.itemNo} — {drilldownChar.description} ({drilldownChar.micCode})
                  </h2>
                  <p className="text-xs text-[#98A6B5] mt-0.5">
                    Inspection Lot {selectedLot.lotNumber} · Operation {drilldownChar.operationNo} ·
                    Batch {selectedLot.batch}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDrilldownCharId(null)}
                  className="p-1 text-[#98A6B5] hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-5 space-y-4 overflow-y-auto text-xs">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="text-[#98A6B5]">Characteristic Type</div>
                    <div className="text-white font-medium mt-0.5">{drilldownChar.type}</div>
                  </div>
                  <div>
                    <div className="text-[#98A6B5]">Sampling Scope</div>
                    <div className="font-mono-num text-white mt-0.5">
                      {drilldownChar.sampleSize} * 1.00 {selectedLot.uom} (Z_TEST_1)
                    </div>
                  </div>
                  <div>
                    <div className="text-[#98A6B5]">Specification / Catalog</div>
                    <div className="font-mono-num text-[#4DB1FF] mt-0.5">
                      {drilldownChar.type === 'Quantitative'
                        ? `${drilldownChar.lowerLimit?.toFixed(2)} .. ${drilldownChar.upperLimit?.toFixed(2)} ${drilldownChar.uom || ''} (Target ${drilldownChar.targetValue?.toFixed(2)})`
                        : `Catalog ${drilldownChar.catalogType} · Selected Set ${drilldownChar.selectedSet}`}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#98A6B5]">Current Valuation</div>
                    <div className="font-semibold text-white mt-0.5">
                      {drilldownChar.valuation} ({drilldownChar.measuredValue || 'Unrecorded'})
                    </div>
                  </div>
                </div>

                <div className="border-t border-[#25303D] pt-3">
                  <div className="text-[#98A6B5] mb-1">Properties & Control Indicators</div>
                  <div className="text-[#DCE2E8]">
                    Summarized Result · Required Characteristic · Print on ISO COA · Valuation Mode
                    Automatic
                  </div>
                </div>

                <div className="border-t border-[#25303D] pt-3">
                  <div className="text-[#98A6B5] mb-1">Recorded Lab Remark</div>
                  <div className="p-3 rounded bg-[#151C24] border border-[#2A3441] text-[#DCE2E8]">
                    {drilldownChar.remark || 'No remark recorded yet.'}
                  </div>
                </div>
              </div>
              <div className="px-5 py-3 border-t border-[#2A3441] flex justify-end gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCharRowId(drilldownChar.id);
                    setDrilldownCharId(null);
                    openCreateDefectDialog('CHAR');
                  }}
                  disabled={!canRecord}
                  className="px-3.5 py-1.5 rounded border border-[#394759] hover:bg-[#242F3D] text-xs font-medium text-[#F5B041] disabled:opacity-45"
                >
                  Create Defect for Characteristic
                </button>
                <button
                  type="button"
                  onClick={() => setDrilldownCharId(null)}
                  className="px-4 py-1.5 rounded bg-[#0070F2] hover:bg-[#1B80F5] text-xs font-medium text-white"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* CREATE DEFECT MODAL */}
        {createDefectModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
            <div className="bg-[#1B232D] border border-[#394759] rounded-lg w-full max-w-lg max-h-[88vh] flex flex-col shadow-2xl overflow-hidden">
              <div className="px-5 py-4 border-b border-[#2A3441] flex items-center justify-between shrink-0">
                <div>
                  <h2 className="text-sm font-semibold text-white">Create Defect</h2>
                  <p className="text-xs text-[#98A6B5] mt-0.5">
                    Inspection Lot {selectedLot.lotNumber} ·{' '}
                    {defectScopeLabel === 'CHAR' && selectedCharRow
                      ? `Characteristic ${selectedCharRow.itemNo} (${selectedCharRow.description})`
                      : 'General Lot Defect'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCreateDefectModalOpen(false)}
                  className="p-1 text-[#98A6B5] hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-4 overflow-y-auto text-xs">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[#98A6B5] mb-1">Code Group</label>
                    <select
                      value={defectCodeGroup}
                      onChange={(e) => setDefectCodeGroup(e.target.value)}
                      className="w-full h-9 px-2.5 rounded bg-[#12171C] border border-[#394759] text-white focus:border-[#4DB1FF] focus:outline-none"
                    >
                      <option value="RM01">RM01 — Raw Material Visual / Polymer</option>
                      <option value="QM01">QM01 — Chemical / pH Tolerance</option>
                      <option value="SUG1">SUG1 — Sugar Purity & ICUMSA</option>
                      <option value="PKG1">PKG1 — Packaging & Roll Integrity</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[#98A6B5] mb-1">Defect Code</label>
                    <select
                      value={defectCode}
                      onChange={(e) => setDefectCode(e.target.value)}
                      className="w-full h-9 px-2.5 rounded bg-[#12171C] border border-[#394759] font-mono-num text-white focus:border-[#4DB1FF] focus:outline-none"
                    >
                      <option value="UNSA">UNSA — Off-Tint / Visual Discoloration</option>
                      <option value="OOS">OOS — Out of Quantitative Spec</option>
                      <option value="PKG_DMG">PKG_DMG — Outer Roll Crease / Tear</option>
                      <option value="CONTAM">CONTAM — Foreign Particle / Contamination</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[#98A6B5] mb-1">Defect Class / Severity</label>
                    <select
                      value={defectSeverity}
                      onChange={(e) =>
                        setDefectSeverity(e.target.value as 'Minor' | 'Major' | 'Critical')
                      }
                      className="w-full h-9 px-2.5 rounded bg-[#12171C] border border-[#394759] text-white focus:border-[#4DB1FF] focus:outline-none"
                    >
                      <option value="Minor">Minor Defect (Class C)</option>
                      <option value="Major">Major Defect (Class B)</option>
                      <option value="Critical">Critical Defect (Class A)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[#98A6B5] mb-1">Number of Defects</label>
                    <input
                      type="number"
                      min={1}
                      value={defectCount}
                      onChange={(e) => setDefectCount(parseInt(e.target.value, 10) || 1)}
                      className="w-full h-9 px-3 rounded bg-[#12171C] border border-[#394759] font-mono-num text-white focus:border-[#4DB1FF] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[#98A6B5] mb-1">Defect Description</label>
                  <textarea
                    rows={3}
                    value={defectDesc}
                    onChange={(e) => setDefectDesc(e.target.value)}
                    placeholder="Describe defect details, affected roll/sample location, and immediate containment..."
                    className="w-full p-3 rounded bg-[#12171C] border border-[#394759] text-white focus:border-[#4DB1FF] focus:outline-none"
                  />
                </div>
              </div>

              <div className="px-5 py-3.5 border-t border-[#2A3441] flex justify-end gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setCreateDefectModalOpen(false)}
                  className="px-3.5 py-2 rounded-md border border-[#394759] text-xs text-[#DCE2E8]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmCreateDefect}
                  className="px-4 py-2 rounded-md bg-[#0070F2] hover:bg-[#1B80F5] text-white text-xs font-medium"
                >
                  Save Defect
                </button>
              </div>
            </div>
          </div>
        )}

        {/* SELECT: CODE POPUP MODAL */}
        {codeModalCharId && (
          <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
            <div className="bg-[#1B232D] border border-[#394759] rounded-lg w-full max-w-xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
              <div className="px-5 py-4 border-b border-[#2A3441] flex items-center justify-between shrink-0">
                <div>
                  <h2 className="text-sm font-semibold text-white">Select: Code</h2>
                  <p className="text-xs text-[#98A6B5] mt-0.5">
                    Catalog Type 1 · Selected Set RM01 (Plant 1100)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCodeModalCharId(null)}
                  className="p-1 text-[#98A6B5] hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-4 overflow-y-auto overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-[#151C24] border-b border-[#2A3441] text-xs text-[#98A6B5] text-left">
                      <th className="px-4 py-2.5 font-medium">Code</th>
                      <th className="px-4 py-2.5 font-medium">Description</th>
                      <th className="px-4 py-2.5 font-medium">Valuation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#25303D]">
                    {COLOUR_CATALOG_CODES.map((item) => (
                      <tr
                        key={item.code}
                        onClick={() => handleSelectQualitativeCode(item.code)}
                        className="hover:bg-[#0070F2]/20 cursor-pointer transition-colors"
                      >
                        <td className="px-4 py-3 font-mono-num font-semibold text-[#4DB1FF]">
                          {item.code}
                        </td>
                        <td className="px-4 py-3 text-white">{item.shortText}</td>
                        <td className="px-4 py-3 font-medium">
                          {item.valuation === 'Accepted' ? (
                            <span className="text-[#5DC122]">✓ Accepted</span>
                          ) : (
                            <span className="text-[#FF5C77]">✗ Rejected</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ADD CHARACTERISTIC POPUP MODAL */}
        {addCharModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
            <div className="bg-[#1B232D] border border-[#394759] rounded-lg w-full max-w-lg max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
              <div className="px-5 py-4 border-b border-[#2A3441] flex items-center justify-between shrink-0">
                <div>
                  <h2 className="text-sm font-semibold text-white">Add Characteristic</h2>
                  <p className="text-xs text-[#98A6B5] mt-0.5">
                    Add an ad-hoc Master Inspection Characteristic to this inspection lot
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAddCharModalOpen(false)}
                  className="p-1 text-[#98A6B5] hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-5 space-y-4 overflow-y-auto">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-[#98A6B5] mb-1">Inspection Lot</label>
                    <input
                      type="text"
                      readOnly
                      value={selectedLot.lotNumber}
                      className="w-full h-9 px-3 rounded bg-[#151C24] border border-[#2E3A48] font-mono-num text-sm text-[#98A6B5]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#98A6B5] mb-1">Operation</label>
                    <input
                      type="text"
                      value={newCharOp}
                      onChange={(e) => setNewCharOp(e.target.value)}
                      className="w-full h-9 px-3 rounded bg-[#12171C] border border-[#394759] font-mono-num text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-[#98A6B5] mb-1">
                    Master Inspection Characteristic
                  </label>
                  <select
                    value={newMicCode}
                    onChange={(e) => setNewMicCode(e.target.value)}
                    className="w-full h-9 px-3 rounded bg-[#12171C] border border-[#394759] text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
                  >
                    {MASTER_INSPECTION_CHARS_CATALOG.map((m) => (
                      <option key={m.micCode} value={m.micCode}>
                        {m.micCode} — {m.description} ({m.type})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-[#98A6B5] mb-1">Plant</label>
                    <input
                      type="text"
                      value={newCharPlant}
                      onChange={(e) => setNewCharPlant(e.target.value)}
                      className="w-full h-9 px-3 rounded bg-[#12171C] border border-[#394759] font-mono-num text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#98A6B5] mb-1">Version</label>
                    <input
                      type="text"
                      value={newCharVersion}
                      onChange={(e) => setNewCharVersion(e.target.value)}
                      className="w-full h-9 px-3 rounded bg-[#12171C] border border-[#394759] font-mono-num text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
                    />
                  </div>
                </div>
              </div>
              <div className="px-5 py-3.5 border-t border-[#2A3441] flex justify-end gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setAddCharModalOpen(false)}
                  className="px-3.5 py-2 rounded-md border border-[#394759] text-xs text-[#DCE2E8]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmAddCharacteristic}
                  className="px-4 py-2 rounded-md bg-[#0070F2] hover:bg-[#1B80F5] text-white text-xs font-medium"
                >
                  Add Characteristic Row
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // LIST VIEW: SAP FIORI RECORD INSPECTION RESULTS (3 TABS + 10-FIELD FILTER BAR + POSTING DATE GROUPING)
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-white">Record Inspection Results</h1>
          <p className="text-xs text-[#98A6B5] mt-1">
            Fiori App F1685 / QE51N · Grouped by Document Posting Date with live characteristic progress breakdown
          </p>
        </div>
        <button
          type="button"
          onClick={() => setSelectedLotId('50000000251')}
          className="px-4 py-2 rounded-md bg-[#0070F2] hover:bg-[#1B80F5] text-white text-xs font-medium transition-colors whitespace-nowrap"
        >
          Open Lot 50000000251 (Not Started)
        </button>
      </div>

      {/* Full 10-Field SAP Fiori Filter Bar */}
      <div className="bg-[#1B232D] border border-[#2A3441] rounded-lg p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 text-xs">
          {/* 1. Search */}
          <div>
            <label className="block text-[#98A6B5] mb-1">Search</label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#8FA3B8] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={filterSearch}
                onChange={(e) => setFilterSearch(e.target.value)}
                placeholder="Lot, Batch, Material..."
                className="w-full h-8 pl-8 pr-2.5 rounded bg-[#12171C] border border-[#324050] text-white focus:border-[#4DB1FF] focus:outline-none"
              />
            </div>
          </div>

          {/* 2. Inspection Lot */}
          <div>
            <label className="block text-[#98A6B5] mb-1">Inspection Lot</label>
            <input
              type="text"
              value={filterLotNo}
              onChange={(e) => setFilterLotNo(e.target.value)}
              placeholder="e.g. 50000000251"
              className="w-full h-8 px-2.5 rounded bg-[#12171C] border border-[#324050] font-mono-num text-white focus:border-[#4DB1FF] focus:outline-none"
            />
          </div>

          {/* 3. Plant */}
          <div>
            <label className="block text-[#98A6B5] mb-1">Plant</label>
            <input
              type="text"
              value={filterPlant}
              onChange={(e) => setFilterPlant(e.target.value)}
              className="w-full h-8 px-2.5 rounded bg-[#12171C] border border-[#324050] font-mono-num text-white focus:border-[#4DB1FF] focus:outline-none"
            />
          </div>

          {/* 4. Inspection Lot Origin */}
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

          {/* 5. Material */}
          <div>
            <label className="block text-[#98A6B5] mb-1">Material</label>
            <input
              type="text"
              value={filterMaterial}
              onChange={(e) => setFilterMaterial(e.target.value)}
              placeholder="RM000021 / LDPE / SUGAR"
              className="w-full h-8 px-2.5 rounded bg-[#12171C] border border-[#324050] text-white focus:border-[#4DB1FF] focus:outline-none"
            />
          </div>

          {/* 6. Inspection Lot End Date */}
          <div>
            <label className="block text-[#98A6B5] mb-1">Inspection Lot End Date</label>
            <select
              value={filterEndDate}
              onChange={(e) => {
                setFilterEndDate(e.target.value);
                setRecordFilterPreset('ALL');
              }}
              className="w-full h-8 px-2 rounded bg-[#12171C] border border-[#324050] text-white focus:border-[#4DB1FF] focus:outline-none"
            >
              <option value="ALL">All End Dates</option>
              <option value="Overdue">Overdue (Past Due)</option>
              <option value="Today">Today (08.12.2026)</option>
              <option value="Upcoming">Upcoming</option>
            </select>
          </div>

          {/* 7. Results Recording Status */}
          <div>
            <label className="block text-[#98A6B5] mb-1">Results Recording Status</label>
            <select
              value={filterRecordingStatus}
              onChange={(e) => {
                setFilterRecordingStatus(e.target.value);
                setRecordFilterPreset('ALL');
              }}
              className="w-full h-8 px-2 rounded bg-[#12171C] border border-[#324050] text-white focus:border-[#4DB1FF] focus:outline-none"
            >
              <option value="ALL">All Statuses</option>
              <option value="OPEN">All Open (Not Started / In Process)</option>
              <option value="Not Started">Not Started</option>
              <option value="In Process">In Process</option>
              <option value="Completed">Completed</option>
            </select>
          </div>

          {/* 8. Characteristic Status */}
          <div>
            <label className="block text-[#98A6B5] mb-1">Characteristic Status</label>
            <select
              value={filterCharStatus}
              onChange={(e) => setFilterCharStatus(e.target.value)}
              className="w-full h-8 px-2 rounded bg-[#12171C] border border-[#324050] text-white focus:border-[#4DB1FF] focus:outline-none"
            >
              <option value="ALL">All Characteristic States</option>
              <option value="Open">Has Open</option>
              <option value="Rejected">Has Rejected</option>
              <option value="Accepted">Has Accepted</option>
              <option value="Skipped">Has Skipped</option>
            </select>
          </div>

          {/* 9. Order */}
          <div>
            <label className="block text-[#98A6B5] mb-1">Order</label>
            <input
              type="text"
              value={filterOrder}
              onChange={(e) => setFilterOrder(e.target.value)}
              placeholder="e.g. 1000003"
              className="w-full h-8 px-2.5 rounded bg-[#12171C] border border-[#324050] font-mono-num text-white focus:border-[#4DB1FF] focus:outline-none"
            />
          </div>

          {/* 10. Purchase Order */}
          <div>
            <label className="block text-[#98A6B5] mb-1">Purchase Order</label>
            <input
              type="text"
              value={filterPO}
              onChange={(e) => setFilterPO(e.target.value)}
              placeholder="e.g. 4500000492"
              className="w-full h-8 px-2.5 rounded bg-[#12171C] border border-[#324050] font-mono-num text-white focus:border-[#4DB1FF] focus:outline-none"
            />
          </div>
        </div>

        <div className="pt-2.5 border-t border-[#25303D] flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="text-[#98A6B5] flex items-center gap-3">
            <span>
              Legend: <strong className="text-[#4DB1FF]">O</strong> Open ·{' '}
              <strong className="text-[#FF5C77]">R</strong> Rejected ·{' '}
              <strong className="text-[#5DC122]">A</strong> Accepted ·{' '}
              <strong className="text-[#8FA3B8]">S</strong> Skipped
            </span>
          </div>
          <button
            type="button"
            onClick={handleResetFilters}
            className="px-3 py-1.5 rounded border border-[#324050] hover:bg-[#242F3D] text-[#DCE2E8] flex items-center gap-1.5"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset Filters</span>
          </button>
        </div>
      </div>

      {/* 3 Fiori View Tabs + Action Toolbar (Record Multiple Results / Skipped Toggle) */}
      <div className="bg-[#1B232D] border border-[#2A3441] rounded-lg overflow-hidden">
        <div className="px-5 pt-3 bg-[#151C24] border-b border-[#2A3441] flex flex-wrap items-center justify-between gap-3">
          {/* 3 View Tabs */}
          <div className="flex items-center gap-6 overflow-x-auto">
            {[
              { id: 'lots' as ResultsViewTab, label: `Inspection Lots (${filteredLots.length})` },
              { id: 'operations' as ResultsViewTab, label: `Operations (${filteredLots.length})` },
              {
                id: 'mics' as ResultsViewTab,
                label: `Master Inspection Characteristics (${micRows.length})`,
              },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setViewTab(t.id)}
                className={`pb-3 text-xs font-medium border-b-2 transition-colors whitespace-nowrap ${
                  viewTab === t.id
                    ? 'border-[#4DB1FF] text-[#4DB1FF]'
                    : 'border-transparent text-[#98A6B5] hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Table Action Controls: Record Multiple Results & Skipped Toggle */}
          <div className="flex items-center gap-2 pb-2.5">
            <button
              type="button"
              onClick={handleRecordMultiple}
              className="h-8 px-3 rounded border border-[#394759] hover:bg-[#242F3D] text-xs font-medium text-white flex items-center gap-1.5 whitespace-nowrap"
            >
              <Layers className="w-3.5 h-3.5 text-[#4DB1FF]" />
              <span>
                Record Multiple Results{checkedLots.length > 0 ? ` (${checkedLots.length})` : ''}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowSkippedOnly((v) => !v)}
              className={`h-8 px-3 rounded border text-xs font-medium transition-colors whitespace-nowrap ${
                showSkippedOnly
                  ? 'bg-[#0070F2]/20 border-[#4DB1FF] text-[#4DB1FF]'
                  : 'border-[#394759] hover:bg-[#242F3D] text-[#98A6B5] hover:text-white'
              }`}
            >
              Skipped {showSkippedOnly ? '✓' : ''}
            </button>
          </div>
        </div>

        {/* TAB 1: INSPECTION LOTS (GROUPED BY DOCUMENT POSTING DATE) */}
        {viewTab === 'lots' && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#171F28] border-b border-[#2A3441] text-xs text-[#98A6B5] text-left">
                  <th className="px-4 py-3 w-10 text-center">
                    <input
                      type="checkbox"
                      aria-label="Select all lots"
                      checked={
                        filteredLots.length > 0 && checkedLots.length === filteredLots.length
                      }
                      onChange={(e) =>
                        setCheckedLots(
                          e.target.checked ? filteredLots.map((l) => l.lotNumber) : []
                        )
                      }
                      className="accent-[#0070F2] w-3.5 h-3.5"
                    />
                  </th>
                  <th className="px-4 py-3 font-medium">Inspection Lot</th>
                  <th className="px-4 py-3 font-medium">Material</th>
                  <th className="px-4 py-3 font-medium">Batch</th>
                  <th className="px-4 py-3 font-medium">Results Status</th>
                  <th className="px-4 py-3 font-medium">Progress of Characteristics</th>
                  <th className="px-4 py-3 font-medium">Lot End Date</th>
                  <th className="px-4 py-3 font-medium text-right">Lot Qty</th>
                  <th className="px-4 py-3 w-8"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#25303D]">
                {groupedByPostingDate.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-5 py-10 text-center text-sm text-[#98A6B5]">
                      No inspection lots match your active filters.
                    </td>
                  </tr>
                ) : (
                  groupedByPostingDate.map((group) => (
                    <React.Fragment key={group.dateLabel}>
                      {/* SAP Group Header Row: Document Posting Date */}
                      <tr className="bg-[#141A21] border-y border-[#2A3441]">
                        <td colSpan={9} className="px-4 py-2 text-xs font-semibold text-[#DCE2E8]">
                          Document Posting Date:{' '}
                          <span className="font-mono-num text-[#4DB1FF]">{group.dateLabel}</span>{' '}
                          <span className="text-[#8FA3B8] font-normal">
                            ({group.items.length} {group.items.length === 1 ? 'Lot' : 'Lots'})
                          </span>
                        </td>
                      </tr>

                      {group.items.map((lot) => {
                        const isChecked = checkedLots.includes(lot.lotNumber);
                        return (
                          <tr
                            key={lot.lotNumber}
                            onClick={() => setSelectedLotId(lot.lotNumber)}
                            className="hover:bg-[#222C38] cursor-pointer transition-colors"
                          >
                            <td
                              className="px-4 py-3.5 text-center"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => toggleCheckLot(lot.lotNumber)}
                                className="accent-[#0070F2] w-3.5 h-3.5 cursor-pointer"
                              />
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="font-mono-num font-semibold text-[#4DB1FF]">
                                {lot.lotNumber}
                              </div>
                              <div className="text-[11px] text-[#8FA3B8]">
                                Origin {lot.inspType} · Plant {lot.plant}
                              </div>
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="font-medium text-white">{lot.materialDesc}</div>
                              <div className="font-mono-num text-xs text-[#98A6B5]">
                                {lot.materialCode}
                              </div>
                            </td>
                            <td className="px-4 py-3.5 font-mono-num text-[#DCE2E8]">
                              {lot.batch}
                            </td>
                            <td className="px-4 py-3.5 text-xs font-medium">
                              {lot.resultsStatus === 'Completed' ? (
                                <span className="text-[#5DC122]">Completed</span>
                              ) : lot.resultsStatus === 'In Process' ? (
                                <span className="text-[#F5B041]">In Process</span>
                              ) : (
                                <span className="text-[#4DB1FF]">Not Started</span>
                              )}
                            </td>
                            <td className="px-4 py-3.5">
                              <CharProgressMiniBar lot={lot} />
                            </td>
                            <td className="px-4 py-3.5 whitespace-nowrap text-xs">
                              <span
                                className={
                                  lot.scheduleBucket === 'Overdue'
                                    ? 'text-[#FF5C77] font-medium'
                                    : lot.scheduleBucket === 'Today'
                                    ? 'text-[#F5B041] font-medium'
                                    : 'text-[#4DB1FF] font-medium'
                                }
                              >
                                {lot.lotEndDateLabel}
                              </span>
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
        )}

        {/* TAB 2: OPERATIONS VIEW */}
        {viewTab === 'operations' && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#171F28] border-b border-[#2A3441] text-xs text-[#98A6B5] text-left">
                  <th className="px-5 py-3 font-medium">Inspection Lot</th>
                  <th className="px-4 py-3 font-medium">Operation</th>
                  <th className="px-4 py-3 font-medium">Work Center</th>
                  <th className="px-4 py-3 font-medium">Material / Batch</th>
                  <th className="px-4 py-3 font-medium">Posting Date</th>
                  <th className="px-4 py-3 font-medium">Progress of Characteristics</th>
                  <th className="px-4 py-3 font-medium">Lot End Date</th>
                  <th className="px-4 py-3 w-8"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#25303D]">
                {filteredLots.map((lot) => (
                  <tr
                    key={lot.lotNumber}
                    onClick={() => setSelectedLotId(lot.lotNumber)}
                    className="hover:bg-[#222C38] cursor-pointer transition-colors"
                  >
                    <td className="px-5 py-3.5 font-mono-num font-semibold text-[#4DB1FF]">
                      {lot.lotNumber}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="font-mono-num text-white font-medium">0010</span>
                      <span className="text-xs text-[#98A6B5] ml-2">Quality Inspection</span>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#DCE2E8]">
                      QCLAB-01 (Padukka Central QC Lab)
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <span className="text-white font-medium">{lot.materialDesc}</span>{' '}
                      <span className="font-mono-num text-[#98A6B5]">
                        ({lot.materialCode} · {lot.batch})
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-mono-num text-xs text-[#DCE2E8]">
                      {lot.postingDateDisplay}
                    </td>
                    <td className="px-4 py-3.5">
                      <CharProgressMiniBar lot={lot} />
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#DCE2E8]">{lot.lotEndDateLabel}</td>
                    <td className="px-4 py-3.5 text-[#8FA3B8]">
                      <ChevronRight className="w-4 h-4" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 3: MASTER INSPECTION CHARACTERISTICS VIEW */}
        {viewTab === 'mics' && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#171F28] border-b border-[#2A3441] text-xs text-[#98A6B5] text-left">
                  <th className="px-5 py-3 font-medium">MIC Code</th>
                  <th className="px-4 py-3 font-medium">Characteristic</th>
                  <th className="px-4 py-3 font-medium">Inspection Lot</th>
                  <th className="px-4 py-3 font-medium">Material / Batch</th>
                  <th className="px-4 py-3 font-medium">Specification</th>
                  <th className="px-4 py-3 font-medium">Recorded Result</th>
                  <th className="px-4 py-3 font-medium">Valuation</th>
                  <th className="px-4 py-3 w-8"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#25303D]">
                {micRows.map(({ lot, ch }) => (
                  <tr
                    key={`${lot.lotNumber}-${ch.id}`}
                    onClick={() => setSelectedLotId(lot.lotNumber)}
                    className="hover:bg-[#222C38] cursor-pointer transition-colors"
                  >
                    <td className="px-5 py-3.5 font-mono-num font-semibold text-[#4DB1FF]">
                      {ch.micCode}
                    </td>
                    <td className="px-4 py-3.5 text-white font-medium">{ch.description}</td>
                    <td className="px-4 py-3.5 font-mono-num text-[#DCE2E8]">
                      {lot.lotNumber} <span className="text-[#8FA3B8]">/ {ch.operationNo}</span>
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <span className="text-white">{lot.materialDesc}</span>{' '}
                      <span className="font-mono-num text-[#98A6B5]">({lot.batch})</span>
                    </td>
                    <td className="px-4 py-3.5 font-mono-num text-xs text-[#DCE2E8]">
                      {ch.type === 'Quantitative'
                        ? `${ch.lowerLimit?.toFixed(2)} .. ${ch.upperLimit?.toFixed(2)} ${ch.uom || ''}`
                        : `Catalog ${ch.catalogType} / ${ch.selectedSet}`}
                    </td>
                    <td className="px-4 py-3.5 font-mono-num text-xs text-white">
                      {ch.measuredValue
                        ? ch.type === 'Quantitative'
                          ? `${ch.measuredValue} ${ch.uom || ''}`
                          : ch.measuredValue
                        : '—'}
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium">
                      {ch.valuation === 'Accepted' && (
                        <span className="text-[#5DC122]">✓ Accepted</span>
                      )}
                      {ch.valuation === 'Rejected' && (
                        <span className="text-[#FF5C77]">✗ Rejected</span>
                      )}
                      {ch.valuation === 'Skipped' && (
                        <span className="text-[#98A6B5]">Skipped</span>
                      )}
                      {ch.valuation === 'Pending' && (
                        <span className="text-[#4DB1FF]">Open</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-[#8FA3B8]">
                      <ChevronRight className="w-4 h-4" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
