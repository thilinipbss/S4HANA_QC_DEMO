import React, { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  FolderOpen,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Send,
  Split,
  Trash2,
} from 'lucide-react';
import { DistributeQtyModal, DistributeRow } from '../components/migo/DistributeQtyModal';
import { StorageLocationModal } from '../components/migo/StorageLocationModal';
import { useQM } from '../context/QMContext';
import { MIGO_OVERVIEW_TREE_DATA, STORAGE_LOCATIONS_1100 } from '../data/initialData';

const MIGO_ACTIONS = [
  'Goods Receipt',
  'Transfer Posting',
  'Return Delivery',
  'Goods Issue',
  'Display',
  'Cancellation',
  'Subsequent Delivery',
  'Place in Storage',
  'Change',
  'Remove from Storage',
] as const;

const MIGO_REFERENCES = [
  { label: 'Other', defaultMvt: '501', mvtDesc: 'Receipt w/o PO' },
  { label: 'Purchase Order', defaultMvt: '101', mvtDesc: 'GR for Purchase Order' },
  { label: 'Order', defaultMvt: '101', mvtDesc: 'GR from Production Order' },
  { label: 'Inbound Delivery', defaultMvt: '101', mvtDesc: 'GR for Inbound Delivery' },
  { label: 'Material Document', defaultMvt: '102', mvtDesc: 'Reversal / Reference Doc' },
  { label: 'Outbound Delivery', defaultMvt: '601', mvtDesc: 'GI for Delivery' },
  { label: 'Reservation', defaultMvt: '201', mvtDesc: 'GI for Cost Center' },
  { label: 'Summarized JIT Call (Kanban)', defaultMvt: '101', mvtDesc: 'Kanban Receipt' },
  { label: 'Transport', defaultMvt: '301', mvtDesc: 'Plant-to-Plant Transfer' },
  { label: 'Transport ID Code', defaultMvt: '301', mvtDesc: 'Transport Reference' },
] as const;

type DetailTab = 'Material' | 'Quantity' | 'Where' | 'Partner' | 'Batch' | 'Account Assignment';

interface MigoLineItem {
  id: string;
  lineNo: number;
  materialCode: string;
  materialDesc: string;
  ok: boolean;
  qty: number;
  uom: string;
  slocCode: string;
  slocDesc: string;
  movementType: string;
  stockType: string;
  batch: string;
  suBatch: boolean;
  mfgDate: string; // '16.11.2026'
  sled: string; // '31.01.2027'
  supplier: string;
  glAccount: string;
  costCenter: string;
  functionalArea: string;
}

export const MigoScreen: React.FC = () => {
  const {
    plant,
    materialDocs,
    simulateMigoPost,
    setBreadcrumbs,
    navigateTo,
    pushToast,
  } = useQM();

  // Collapsible Left My Documents Overview Tree
  const [overviewVisible, setOverviewVisible] = useState(true);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    po: true,
    orders: true,
    kanban: false,
    reservations: false,
    matdocs: true,
  });

  // Top MIGO Action & Reference Dropdowns
  const [action, setAction] = useState<string>('Goods Receipt');
  const [reference, setReference] = useState<string>('Other');
  const [referenceDocNo, setReferenceDocNo] = useState<string>('');
  const [movementType, setMovementType] = useState<string>('501');

  // Header Data
  const [docDate, setDocDate] = useState('08.12.2026');
  const [postingDate, setPostingDate] = useState('08.12.2026');
  const [collectiveSlip, setCollectiveSlip] = useState(true);
  const [materialSlip, setMaterialSlip] = useState('MS-2026-1208');
  const [headerText, setHeaderText] = useState('LDPE Multi-Batch Receipt — Padukka');
  const [grGiSlipNo, setGrGiSlipNo] = useState('GRN-1100-0812');

  // Line Items Grid (starts with Line 1: 1,000 PC LDPE)
  const [lines, setLines] = useState<MigoLineItem[]>([
    {
      id: 'migo-line-1',
      lineNo: 1,
      materialCode: 'RM000021',
      materialDesc: 'LDPE',
      ok: true,
      qty: 1000,
      uom: 'PC',
      slocCode: '1112',
      slocDesc: 'Cool Room',
      movementType: '501',
      stockType: 'Unrestricted-Use',
      batch: '',
      suBatch: false,
      mfgDate: '16.11.2026',
      sled: '31.01.2027',
      supplier: 'SUP-40012 (Lanka PolyPack Industries)',
      glAccount: '13600000',
      costCenter: 'CC-1100-PROD',
      functionalArea: 'Production (YB20)',
    },
  ]);
  const [selectedLineId, setSelectedLineId] = useState<string>('migo-line-1');
  const [detailTab, setDetailTab] = useState<DetailTab>('Where');

  // Modals
  const [slocModalOpen, setSlocModalOpen] = useState(false);
  const [distributeModalOpen, setDistributeModalOpen] = useState(false);

  // Post confirmation
  const [lastPostedResult, setLastPostedResult] = useState<{
    docNumber: string;
    createdLotNumbers: string[];
  } | null>(null);

  const selectedLine = lines.find((l) => l.id === selectedLineId) ?? lines[0];

  useEffect(() => {
    setBreadcrumbs([
      { label: 'Post Goods Movement (MIGO)' },
      { label: `${action} · ${reference} (${movementType})` },
    ]);
  }, [action, reference, movementType, setBreadcrumbs]);

  const handleReferenceChange = (nextRef: string) => {
    setReference(nextRef);
    const meta = MIGO_REFERENCES.find((r) => r.label === nextRef);
    if (meta) {
      setMovementType(meta.defaultMvt);
      setLines((prev) => prev.map((l) => ({ ...l, movementType: meta.defaultMvt })));
    }
    if (nextRef === 'Purchase Order') setReferenceDocNo('4500000492');
    else if (nextRef === 'Order') setReferenceDocNo('1000003');
    else setReferenceDocNo('');
  };

  const updateSelectedLine = (patch: Partial<MigoLineItem>) => {
    if (!selectedLine) return;
    setLines((prev) =>
      prev.map((l) => (l.id === selectedLine.id ? { ...l, ...patch } : l))
    );
  };

  const handleAdoptDistribution = (distRows: DistributeRow[]) => {
    if (!selectedLine) return;
    const baseIdx = lines.findIndex((l) => l.id === selectedLine.id);
    const newSplitItems: MigoLineItem[] = distRows.map((dr, idx) => ({
      ...selectedLine,
      id: `migo-split-${Date.now()}-${idx}`,
      lineNo: idx + 1,
      qty: dr.qty,
      stockType: dr.stockType,
      movementType: dr.movementType,
      slocCode: dr.slocCode,
      slocDesc: dr.slocDesc,
      batch: dr.batch,
      ok: true,
    }));

    const nextLines = [
      ...lines.slice(0, baseIdx),
      ...newSplitItems,
      ...lines.slice(baseIdx + 1),
    ].map((item, idx) => ({ ...item, lineNo: idx + 1 }));

    setLines(nextLines);
    setSelectedLineId(newSplitItems[0].id);
    pushToast({
      type: 'success',
      title: `Quantity distributed into ${distRows.length} batch lines`,
      detail: distRows
        .map((r) => `${r.qty.toLocaleString()} PC (${r.batch || 'Auto-Batch'})`)
        .join(' + '),
    });
  };

  const handleCheckDocument = () => {
    const okLines = lines.filter((l) => l.ok && l.qty > 0);
    if (okLines.length === 0) {
      pushToast({
        type: 'error',
        title: 'Document check failed',
        detail: 'Check the Item OK checkbox on at least one line item with quantity > 0.',
      });
      return;
    }
    pushToast({
      type: 'success',
      title: 'Document is OK (MIGO Check Passed)',
      detail: `${okLines.length} item(s) totaling ${okLines
        .reduce((s, l) => s + l.qty, 0)
        .toLocaleString()} PC ready to post into Plant ${plant} QI Stock.`,
    });
  };

  const handlePost = () => {
    const okLines = lines.filter((l) => l.ok && l.qty > 0);
    if (okLines.length === 0) {
      pushToast({
        type: 'error',
        title: 'Nothing selected to post',
        detail: 'Select OK ☑ on at least one line item before posting.',
      });
      return;
    }

    const mvtForSim: '501' | '101' = movementType === '101' ? '101' : '501';
    const res = simulateMigoPost({
      movementType: mvtForSim,
      materialCode: okLines[0].materialCode,
      materialDesc: okLines[0].materialDesc,
      plant,
      storageLocation: `${okLines[0].slocDesc} (${okLines[0].slocCode})`,
      mfgDate: '2026-11-16',
      sled: '2027-01-31',
      productionOrder: referenceDocNo || '1000003',
      splits: okLines.map((l, idx) => ({
        id: l.id,
        qty: l.qty,
        batch: l.batch || String(1190 + idx).padStart(10, '0'),
        plannedLot: 'Auto-Assigned',
        storageLocation: `${l.slocDesc} (${l.slocCode})`,
        sled: '2027-01-31',
      })),
    });
    setLastPostedResult(res);
  };

  const handleSelectTreeItem = (type: 'po' | 'order' | 'matdoc', id: string) => {
    if (type === 'po') {
      setAction('Goods Receipt');
      handleReferenceChange('Purchase Order');
      setReferenceDocNo(id);
      pushToast({ type: 'info', title: `Loaded Purchase Order ${id} into MIGO` });
    } else if (type === 'order') {
      setAction('Goods Receipt');
      handleReferenceChange('Order');
      setReferenceDocNo(id);
      pushToast({ type: 'info', title: `Loaded Production Order ${id} into MIGO` });
    } else {
      const existing = materialDocs.find((d) => d.docNumber === id);
      if (existing) {
        navigateTo({ route: 'material-documents', selectedDocId: existing.docNumber });
      } else {
        setAction('Display');
        handleReferenceChange('Material Document');
        setReferenceDocNo(id);
        pushToast({ type: 'info', title: `Referenced Material Document ${id}` });
      }
    }
  };

  const toggleGroup = (key: string) =>
    setExpandedGroups((prev) => ({ ...prev, [key]: !prev[key] }));

  const currentRefMeta =
    MIGO_REFERENCES.find((r) => r.label === reference) ?? MIGO_REFERENCES[0];

  const allMatDocNumbers = Array.from(
    new Set([
      ...MIGO_OVERVIEW_TREE_DATA.materialDocuments,
      ...materialDocs.map((d) => d.docNumber),
    ])
  );

  return (
    <div className="space-y-4">
      {/* Main SAP WebGUI MIGO Workspace Frame */}
      <div className="bg-[#1c2228] border border-[#2e3742] rounded-lg overflow-hidden">
        {/* Top MIGO WebGUI Toolbar */}
        <div className="px-4 py-2.5 bg-[#141A21] border-b border-[#2e3742] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setOverviewVisible((v) => !v)}
              className="h-8 px-3 rounded border border-[#394759] hover:bg-[#242F3D] text-xs font-medium text-[#DCE2E8] flex items-center gap-1.5 whitespace-nowrap"
            >
              {overviewVisible ? (
                <PanelLeftClose className="w-3.5 h-3.5 text-[#4DB1FF]" />
              ) : (
                <PanelLeftOpen className="w-3.5 h-3.5 text-[#4DB1FF]" />
              )}
              <span>{overviewVisible ? 'Hide Overview' : 'Show Overview'}</span>
            </button>

            <span className="h-4 w-px bg-[#2e3742]" />

            <button
              type="button"
              onClick={handleCheckDocument}
              className="h-8 px-3 rounded border border-[#394759] hover:bg-[#242F3D] text-xs font-medium text-white flex items-center gap-1.5 whitespace-nowrap"
            >
              <Check className="w-3.5 h-3.5 text-[#5DC122]" />
              <span>Check</span>
            </button>

            <button
              type="button"
              onClick={handlePost}
              className="h-8 px-4 rounded bg-[#0070F2] hover:bg-[#1B80F5] text-white text-xs font-medium flex items-center gap-1.5 whitespace-nowrap"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Post (Simulate)</span>
            </button>
          </div>

          <div className="text-xs text-[#98A6B5] font-mono-num">
            MIGO · Plant {plant} · Mvmt {movementType} ({currentRefMeta.mvtDesc})
          </div>
        </div>

        {/* Body Split: Collapsible Left Overview Tree + Right MIGO Form */}
        <div className="flex flex-col lg:flex-row min-h-[640px]">
          {/* LEFT: Collapsible My Documents Overview Tree */}
          {overviewVisible && (
            <aside className="w-full lg:w-60 bg-[#161c22] border-b lg:border-b-0 lg:border-r border-[#2e3742] p-3 shrink-0 overflow-y-auto">
              <div className="flex items-center gap-2 px-1.5 pb-2.5 mb-2 border-b border-[#25303D]">
                <FolderOpen className="w-4 h-4 text-[#4DB1FF]" />
                <span className="text-xs font-semibold text-white">My Documents</span>
              </div>

              <div className="space-y-1 text-xs">
                {/* Purchase Orders */}
                <div>
                  <button
                    type="button"
                    onClick={() => toggleGroup('po')}
                    className="w-full px-1.5 py-1.5 rounded hover:bg-[#1E2834] flex items-center gap-1.5 text-[#DCE2E8] font-medium"
                  >
                    {expandedGroups.po ? (
                      <ChevronDown className="w-3.5 h-3.5 text-[#8FA3B8]" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 text-[#8FA3B8]" />
                    )}
                    <span>Purchase Orders</span>
                  </button>
                  {expandedGroups.po && (
                    <div className="pl-6 space-y-0.5 mt-0.5">
                      {MIGO_OVERVIEW_TREE_DATA.purchaseOrders.map((po) => (
                        <button
                          key={po}
                          type="button"
                          onClick={() => handleSelectTreeItem('po', po)}
                          className="w-full text-left px-2 py-1 rounded font-mono-num text-[11px] text-[#98A6B5] hover:text-[#4DB1FF] hover:bg-[#1E2834]"
                        >
                          {po}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Orders */}
                <div>
                  <button
                    type="button"
                    onClick={() => toggleGroup('orders')}
                    className="w-full px-1.5 py-1.5 rounded hover:bg-[#1E2834] flex items-center gap-1.5 text-[#DCE2E8] font-medium"
                  >
                    {expandedGroups.orders ? (
                      <ChevronDown className="w-3.5 h-3.5 text-[#8FA3B8]" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 text-[#8FA3B8]" />
                    )}
                    <span>Orders</span>
                  </button>
                  {expandedGroups.orders && (
                    <div className="pl-6 space-y-0.5 mt-0.5">
                      {MIGO_OVERVIEW_TREE_DATA.orders.map((ord) => (
                        <button
                          key={ord}
                          type="button"
                          onClick={() => handleSelectTreeItem('order', ord)}
                          className="w-full text-left px-2 py-1 rounded font-mono-num text-[11px] text-[#98A6B5] hover:text-[#4DB1FF] hover:bg-[#1E2834]"
                        >
                          {ord}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* SumJC (Kanban) */}
                <div>
                  <button
                    type="button"
                    onClick={() => toggleGroup('kanban')}
                    className="w-full px-1.5 py-1.5 rounded hover:bg-[#1E2834] flex items-center gap-1.5 text-[#DCE2E8] font-medium"
                  >
                    {expandedGroups.kanban ? (
                      <ChevronDown className="w-3.5 h-3.5 text-[#8FA3B8]" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 text-[#8FA3B8]" />
                    )}
                    <span>SumJC (Kanban)</span>
                  </button>
                  {expandedGroups.kanban && (
                    <div className="pl-6 space-y-0.5 mt-0.5">
                      {MIGO_OVERVIEW_TREE_DATA.sumJC.map((kb) => (
                        <div
                          key={kb}
                          className="px-2 py-1 font-mono-num text-[11px] text-[#8FA3B8]"
                        >
                          {kb}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Reservations */}
                <div>
                  <button
                    type="button"
                    onClick={() => toggleGroup('reservations')}
                    className="w-full px-1.5 py-1.5 rounded hover:bg-[#1E2834] flex items-center gap-1.5 text-[#DCE2E8] font-medium"
                  >
                    {expandedGroups.reservations ? (
                      <ChevronDown className="w-3.5 h-3.5 text-[#8FA3B8]" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 text-[#8FA3B8]" />
                    )}
                    <span>Reservations</span>
                  </button>
                  {expandedGroups.reservations && (
                    <div className="pl-6 space-y-0.5 mt-0.5">
                      {MIGO_OVERVIEW_TREE_DATA.reservations.map((res) => (
                        <div
                          key={res}
                          className="px-2 py-1 font-mono-num text-[11px] text-[#8FA3B8]"
                        >
                          {res}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Material Documents */}
                <div>
                  <button
                    type="button"
                    onClick={() => toggleGroup('matdocs')}
                    className="w-full px-1.5 py-1.5 rounded hover:bg-[#1E2834] flex items-center gap-1.5 text-[#DCE2E8] font-medium"
                  >
                    {expandedGroups.matdocs ? (
                      <ChevronDown className="w-3.5 h-3.5 text-[#8FA3B8]" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 text-[#8FA3B8]" />
                    )}
                    <span>Material Documents</span>
                  </button>
                  {expandedGroups.matdocs && (
                    <div className="pl-6 space-y-0.5 mt-0.5">
                      {allMatDocNumbers.map((docNo) => (
                        <button
                          key={docNo}
                          type="button"
                          onClick={() => handleSelectTreeItem('matdoc', docNo)}
                          className="w-full text-left px-2 py-1 rounded font-mono-num text-[11px] text-[#98A6B5] hover:text-[#4DB1FF] hover:bg-[#1E2834]"
                        >
                          {docNo}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </aside>
          )}

          {/* RIGHT: Main MIGO Transaction Canvas */}
          <div className="flex-1 min-w-0 flex flex-col divide-y divide-[#2e3742]">
            {/* 1. Top Action & Reference Dropdowns Bar */}
            <div className="px-5 py-3.5 bg-[#161c22] flex flex-wrap items-center gap-3">
              <select
                aria-label="MIGO Action"
                value={action}
                onChange={(e) => setAction(e.target.value)}
                className="h-9 px-3 rounded bg-[#12171c] border border-[#394759] text-xs font-semibold text-white focus:border-[#4DB1FF] focus:outline-none"
              >
                {MIGO_ACTIONS.map((act) => (
                  <option key={act} value={act}>
                    {act}
                  </option>
                ))}
              </select>

              <select
                aria-label="MIGO Reference Document"
                value={reference}
                onChange={(e) => handleReferenceChange(e.target.value)}
                className="h-9 px-3 rounded bg-[#12171c] border border-[#394759] text-xs font-semibold text-white focus:border-[#4DB1FF] focus:outline-none"
              >
                {MIGO_REFERENCES.map((ref) => (
                  <option key={ref.label} value={ref.label}>
                    {ref.label}
                  </option>
                ))}
              </select>

              {reference !== 'Other' ? (
                <input
                  type="text"
                  value={referenceDocNo}
                  onChange={(e) => setReferenceDocNo(e.target.value)}
                  placeholder={`Enter ${reference} No.`}
                  className="w-40 h-9 px-3 rounded bg-[#12171c] border border-[#394759] font-mono-num text-xs text-white focus:border-[#4DB1FF] focus:outline-none"
                />
              ) : (
                <div className="h-9 px-3 rounded bg-[#161c22] border border-[#2e3742] flex items-center gap-2 text-xs text-[#DCE2E8]">
                  <span>{currentRefMeta.mvtDesc}</span>
                </div>
              )}

              <div className="flex items-center gap-2 ml-auto">
                <span className="text-xs text-[#98A6B5]">Mvmt Type</span>
                <input
                  type="text"
                  value={movementType}
                  onChange={(e) => {
                    setMovementType(e.target.value);
                    setLines((prev) => prev.map((l) => ({ ...l, movementType: e.target.value })));
                  }}
                  className="w-16 h-9 px-2.5 rounded bg-[#12171c] border border-[#394759] font-mono-num text-xs font-semibold text-[#4DB1FF] text-center focus:border-[#4DB1FF] focus:outline-none"
                />
              </div>
            </div>

            {/* 2. Header Data Section */}
            <div className="px-5 py-4 bg-[#1c2228]">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-3 text-xs">
                <div className="grid grid-cols-12 items-center gap-2">
                  <label className="col-span-5 text-[#98A6B5]">Document Date</label>
                  <input
                    type="text"
                    value={docDate}
                    onChange={(e) => setDocDate(e.target.value)}
                    className="col-span-7 h-8 px-2.5 rounded bg-[#12171c] border border-[#324050] font-mono-num text-white focus:border-[#4DB1FF] focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-12 items-center gap-2">
                  <label className="col-span-5 text-[#98A6B5]">Posting Date</label>
                  <input
                    type="text"
                    value={postingDate}
                    onChange={(e) => setPostingDate(e.target.value)}
                    className="col-span-7 h-8 px-2.5 rounded bg-[#12171c] border border-[#324050] font-mono-num text-white focus:border-[#4DB1FF] focus:outline-none"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-2 text-[#EAECEE] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={collectiveSlip}
                      onChange={(e) => setCollectiveSlip(e.target.checked)}
                      className="accent-[#0070F2] w-3.5 h-3.5"
                    />
                    <span>Collective Slip</span>
                  </label>
                </div>
                <div className="grid grid-cols-12 items-center gap-2">
                  <label className="col-span-5 text-[#98A6B5]">Material Slip</label>
                  <input
                    type="text"
                    value={materialSlip}
                    onChange={(e) => setMaterialSlip(e.target.value)}
                    className="col-span-7 h-8 px-2.5 rounded bg-[#12171c] border border-[#324050] font-mono-num text-white focus:border-[#4DB1FF] focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-12 items-center gap-2">
                  <label className="col-span-5 text-[#98A6B5]">Doc. Header Text</label>
                  <input
                    type="text"
                    value={headerText}
                    onChange={(e) => setHeaderText(e.target.value)}
                    className="col-span-7 h-8 px-2.5 rounded bg-[#12171c] border border-[#324050] text-white focus:border-[#4DB1FF] focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-12 items-center gap-2">
                  <label className="col-span-5 text-[#98A6B5]">GR/GI Slip No.</label>
                  <input
                    type="text"
                    value={grGiSlipNo}
                    onChange={(e) => setGrGiSlipNo(e.target.value)}
                    className="col-span-7 h-8 px-2.5 rounded bg-[#12171c] border border-[#324050] font-mono-num text-white focus:border-[#4DB1FF] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* 3. Line Item Grid + Distribute Quantity Toolbar */}
            <div className="bg-[#1c2228]">
              <div className="px-5 py-2.5 bg-[#161c22] border-b border-[#2e3742] flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-semibold text-white">
                  Item Overview ({lines.length} {lines.length === 1 ? 'Line' : 'Lines'} · Total{' '}
                  <span className="font-mono-num text-[#4DB1FF]">
                    {lines.reduce((s, l) => s + l.qty, 0).toLocaleString()} PC
                  </span>
                  )
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setDistributeModalOpen(true)}
                    className="h-7 px-3 rounded bg-[#222C38] hover:bg-[#2C3949] border border-[#4DB1FF]/50 text-xs font-medium text-[#4DB1FF] flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Split className="w-3.5 h-3.5" />
                    <span>Distribute Quantity</span>
                  </button>
                  {lines.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        const filtered = lines
                          .filter((l) => l.id !== selectedLine.id)
                          .map((l, idx) => ({ ...l, lineNo: idx + 1 }));
                        setLines(filtered);
                        setSelectedLineId(filtered[0].id);
                      }}
                      className="h-7 px-2.5 rounded border border-[#394759] hover:bg-[#2A1D22] text-xs text-[#98A6B5] hover:text-[#FF5C77] flex items-center gap-1"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Delete Line</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="overflow-x-auto bg-[#12171c]">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-[#161c22] border-b border-[#2e3742] text-[#98A6B5] text-left">
                      <th className="px-4 py-2.5 font-medium w-14">Line</th>
                      <th className="px-3 py-2.5 font-medium">Material Short Text</th>
                      <th className="px-3 py-2.5 font-medium text-center w-14">OK</th>
                      <th className="px-3 py-2.5 font-medium text-right">Qty in UnE</th>
                      <th className="px-3 py-2.5 font-medium">EUn</th>
                      <th className="px-3 py-2.5 font-medium">SLoc</th>
                      <th className="px-3 py-2.5 font-medium">Mvmt</th>
                      <th className="px-3 py-2.5 font-medium">Stock Type</th>
                      <th className="px-3 py-2.5 font-medium">Batch</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#202935]">
                    {lines.map((line) => {
                      const active = line.id === selectedLine?.id;
                      return (
                        <tr
                          key={line.id}
                          onClick={() => setSelectedLineId(line.id)}
                          className={`cursor-pointer transition-colors ${
                            active ? 'bg-[#0070F2]/20' : 'hover:bg-[#1c2228]'
                          }`}
                        >
                          <td className="px-4 py-2.5 font-mono-num font-semibold text-[#4DB1FF]">
                            {line.lineNo}
                          </td>
                          <td className="px-3 py-2.5 text-white font-medium">
                            {line.materialDesc}{' '}
                            <span className="font-mono-num text-[#8FA3B8] ml-1">
                              ({line.materialCode})
                            </span>
                          </td>
                          <td
                            className="px-3 py-2.5 text-center"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <input
                              type="checkbox"
                              checked={line.ok}
                              onChange={(e) =>
                                setLines((prev) =>
                                  prev.map((l) =>
                                    l.id === line.id ? { ...l, ok: e.target.checked } : l
                                  )
                                )
                              }
                              className="accent-[#0070F2] w-3.5 h-3.5 cursor-pointer"
                            />
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono-num font-semibold text-white">
                            {line.qty.toLocaleString()}
                          </td>
                          <td className="px-3 py-2.5 font-mono-num text-[#DCE2E8]">{line.uom}</td>
                          <td className="px-3 py-2.5 text-[#DCE2E8]">
                            {line.slocDesc}{' '}
                            <span className="font-mono-num text-[#8FA3B8]">({line.slocCode})</span>
                          </td>
                          <td className="px-3 py-2.5 font-mono-num font-semibold text-[#4DB1FF]">
                            {line.movementType}
                          </td>
                          <td className="px-3 py-2.5 text-[#DCE2E8]">{line.stockType}</td>
                          <td className="px-3 py-2.5 font-mono-num text-[#98A6B5]">
                            {line.batch || '(Auto)'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* 4. Item Detail Tabs: Material | Quantity | Where | Partner | Batch | Account Assignment */}
            {selectedLine && (
              <div className="bg-[#1c2228] flex-1">
                <div className="px-4 bg-[#161c22] border-b border-[#2e3742] flex items-center justify-between gap-4 overflow-x-auto">
                  <div className="flex items-center gap-1">
                    {(
                      [
                        'Material',
                        'Quantity',
                        'Where',
                        'Partner',
                        'Batch',
                        'Account Assignment',
                      ] as DetailTab[]
                    ).map((tab) => (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setDetailTab(tab)}
                        className={`px-3.5 py-2.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap ${
                          detailTab === tab
                            ? 'border-[#4DB1FF] text-[#4DB1FF] bg-[#1c2228]'
                            : 'border-transparent text-[#98A6B5] hover:text-white'
                        }`}
                      >
                        {tab}
                      </button>
                    ))}
                  </div>
                  <span className="text-[11px] font-mono-num text-[#8FA3B8] shrink-0 hidden sm:inline">
                    Detail Data — Line {String(selectedLine.lineNo).padStart(4, '0')}
                  </span>
                </div>

                <div className="p-5">
                  {detailTab === 'Material' && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 text-xs">
                      <div>
                        <label className="block text-[#98A6B5] mb-1">Material</label>
                        <div className="h-8 px-3 rounded bg-[#161c22] border border-[#2e3742] flex items-center font-mono-num text-white">
                          {selectedLine.materialCode}
                        </div>
                      </div>
                      <div>
                        <label className="block text-[#98A6B5] mb-1">Material Short Text</label>
                        <div className="h-8 px-3 rounded bg-[#161c22] border border-[#2e3742] flex items-center text-white">
                          {selectedLine.materialDesc}
                        </div>
                      </div>
                      <div>
                        <label className="block text-[#98A6B5] mb-1">Material Group</label>
                        <div className="h-8 px-3 rounded bg-[#161c22] border border-[#2e3742] flex items-center font-mono-num text-[#DCE2E8]">
                          PKG-POLY (Food Grade LDPE)
                        </div>
                      </div>
                    </div>
                  )}

                  {detailTab === 'Quantity' && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 text-xs">
                      <div>
                        <label className="block text-[#98A6B5] mb-1">Qty in Unit of Entry</label>
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min={1}
                            value={selectedLine.qty}
                            onChange={(e) =>
                              updateSelectedLine({
                                qty: Math.max(1, parseInt(e.target.value, 10) || 1),
                              })
                            }
                            className="w-32 h-8 px-2.5 rounded bg-[#12171c] border border-[#394759] font-mono-num text-white focus:border-[#4DB1FF] focus:outline-none"
                          />
                          <span className="font-mono-num text-[#98A6B5]">{selectedLine.uom}</span>
                        </div>
                      </div>
                      <div>
                        <label className="block text-[#98A6B5] mb-1">Qty in SKU</label>
                        <div className="h-8 px-3 rounded bg-[#161c22] border border-[#2e3742] flex items-center font-mono-num text-white">
                          {selectedLine.qty.toLocaleString()} {selectedLine.uom}
                        </div>
                      </div>
                      <div className="flex items-end">
                        <button
                          type="button"
                          onClick={() => setDistributeModalOpen(true)}
                          className="h-8 px-3.5 rounded border border-[#4DB1FF]/50 hover:bg-[#242F3D] text-xs font-medium text-[#4DB1FF] flex items-center gap-1.5"
                        >
                          <Split className="w-3.5 h-3.5" />
                          <span>Open Distribute Quantity Modal</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {detailTab === 'Where' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 text-xs">
                      <div>
                        <label className="block text-[#98A6B5] mb-1">Movement Type</label>
                        <div className="h-8 px-3 rounded bg-[#161c22] border border-[#2e3742] flex items-center justify-between">
                          <span className="font-mono-num font-semibold text-[#4DB1FF]">
                            {selectedLine.movementType}
                          </span>
                          <span className="text-[#C8D1DB]">{currentRefMeta.mvtDesc}</span>
                        </div>
                      </div>
                      <div>
                        <label className="block text-[#98A6B5] mb-1">Stock Type</label>
                        <select
                          value={selectedLine.stockType}
                          onChange={(e) => updateSelectedLine({ stockType: e.target.value })}
                          className="w-full h-8 px-2.5 rounded bg-[#12171c] border border-[#394759] text-white focus:border-[#4DB1FF] focus:outline-none"
                        >
                          <option value="Unrestricted-Use">Unrestricted-Use</option>
                          <option value="Quality Inspection">Quality Inspection</option>
                          <option value="Blocked Stock">Blocked Stock</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[#98A6B5] mb-1">Plant</label>
                        <div className="h-8 px-3 rounded bg-[#161c22] border border-[#2e3742] flex items-center font-mono-num text-white">
                          {plant} · General Plant - Padukka
                        </div>
                      </div>

                      {/* Storage Location with F4 Value Help Icon */}
                      <div className="sm:col-span-2">
                        <label className="block text-[#98A6B5] mb-1">
                          Storage Location (Click F4 for Plant 1100 Search & Select — 13 Items)
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={selectedLine.slocCode}
                            onChange={(e) => {
                              const code = e.target.value;
                              const match = STORAGE_LOCATIONS_1100.find((s) => s.sloc === code);
                              updateSelectedLine({
                                slocCode: code,
                                slocDesc: match ? match.description : selectedLine.slocDesc,
                              });
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'F4') {
                                e.preventDefault();
                                setSlocModalOpen(true);
                              }
                            }}
                            className="w-28 h-8 px-2.5 rounded bg-[#12171c] border border-[#394759] font-mono-num text-white focus:border-[#4DB1FF] focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setSlocModalOpen(true)}
                            aria-label="Open Storage Location Value Help"
                            className="h-8 px-2.5 rounded bg-[#222C38] hover:bg-[#2C3949] border border-[#394759] text-[#4DB1FF] flex items-center gap-1 font-medium whitespace-nowrap"
                          >
                            <Search className="w-3.5 h-3.5" />
                            <span>F4</span>
                          </button>
                          <span className="text-white font-medium">{selectedLine.slocDesc}</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {detailTab === 'Partner' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-xs">
                      <div>
                        <label className="block text-[#98A6B5] mb-1">Supplier</label>
                        <div className="h-8 px-3 rounded bg-[#161c22] border border-[#2e3742] flex items-center text-white">
                          {selectedLine.supplier}
                        </div>
                      </div>
                      <div>
                        <label className="block text-[#98A6B5] mb-1">Goods Recipient / Unloading Point</label>
                        <div className="h-8 px-3 rounded bg-[#161c22] border border-[#2e3742] flex items-center text-[#DCE2E8]">
                          Padukka Receiving Bay 02 — QC Quarantine Dock
                        </div>
                      </div>
                    </div>
                  )}

                  {detailTab === 'Batch' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 text-xs">
                      <div>
                        <label className="block text-[#98A6B5] mb-1">
                          Batch (Blank for Auto-Generation)
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={selectedLine.batch}
                            onChange={(e) => updateSelectedLine({ batch: e.target.value })}
                            placeholder="Leave blank for auto-gen"
                            className="flex-1 h-8 px-2.5 rounded bg-[#12171c] border border-[#394759] font-mono-num text-white placeholder-[#68788A] focus:border-[#4DB1FF] focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              pushToast({
                                type: 'info',
                                title: 'Batch Classification (CL03)',
                                detail: `Class 023 · LOBM_VFDAT (SLED: ${selectedLine.sled}) · LOBM_HSDAT (MFD: ${selectedLine.mfgDate})`,
                              })
                            }
                            className="h-8 px-3 rounded border border-[#394759] hover:bg-[#242F3D] text-white whitespace-nowrap"
                          >
                            Classification
                          </button>
                        </div>
                      </div>

                      <div className="flex items-end pb-1">
                        <label className="inline-flex items-center gap-2 text-[#EAECEE] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={selectedLine.suBatch}
                            onChange={(e) => updateSelectedLine({ suBatch: e.target.checked })}
                            className="accent-[#0070F2] w-3.5 h-3.5"
                          />
                          <span>SU Batch (Storage Unit Managed)</span>
                        </label>
                      </div>

                      <div />

                      <div>
                        <label className="block text-[#98A6B5] mb-1">Date of Manufacture</label>
                        <input
                          type="text"
                          value={selectedLine.mfgDate}
                          onChange={(e) => updateSelectedLine({ mfgDate: e.target.value })}
                          className="w-40 h-8 px-2.5 rounded bg-[#12171c] border border-[#394759] font-mono-num text-white focus:border-[#4DB1FF] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-[#98A6B5] mb-1">SLED/BBD</label>
                        <input
                          type="text"
                          value={selectedLine.sled}
                          onChange={(e) => updateSelectedLine({ sled: e.target.value })}
                          className="w-40 h-8 px-2.5 rounded bg-[#12171c] border border-[#394759] font-mono-num text-white focus:border-[#4DB1FF] focus:outline-none"
                        />
                      </div>
                    </div>
                  )}

                  {detailTab === 'Account Assignment' && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 text-xs">
                      <div>
                        <label className="block text-[#98A6B5] mb-1">G/L Account</label>
                        <div className="h-8 px-3 rounded bg-[#161c22] border border-[#2e3742] flex items-center font-mono-num text-white">
                          {selectedLine.glAccount} · Inventory Raw Materials
                        </div>
                      </div>
                      <div>
                        <label className="block text-[#98A6B5] mb-1">Cost Center</label>
                        <div className="h-8 px-3 rounded bg-[#161c22] border border-[#2e3742] flex items-center font-mono-num text-white">
                          {selectedLine.costCenter}
                        </div>
                      </div>
                      <div>
                        <label className="block text-[#98A6B5] mb-1">Functional Area</label>
                        <div className="h-8 px-3 rounded bg-[#161c22] border border-[#2e3742] flex items-center text-[#4DB1FF] font-medium">
                          {selectedLine.functionalArea}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Live Post Confirmation Banner */}
      {lastPostedResult && (
        <div className="bg-[#1c2228] border border-[#3A6B35] rounded-lg p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-[#5DC122] shrink-0 mt-0.5" />
            <div>
              <div className="text-sm font-semibold text-white">
                Material Document {lastPostedResult.docNumber} posted successfully
              </div>
              <div className="text-xs text-[#C8D1DB] mt-0.5">
                Live Inspection Lot(s){' '}
                <span className="font-mono-num text-[#4DB1FF] font-medium">
                  {lastPostedResult.createdLotNumbers.join(', ')}
                </span>{' '}
                created under Document Posting Date 08.12.2026 in the Technician's queue.
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() =>
                navigateTo({
                  route: 'record-results',
                  selectedLotId: lastPostedResult.createdLotNumbers[0],
                })
              }
              className="px-3.5 py-2 rounded-md bg-[#0070F2] hover:bg-[#1B80F5] text-white text-xs font-medium whitespace-nowrap"
            >
              Record Results for Lot {lastPostedResult.createdLotNumbers[0]} →
            </button>
            <button
              type="button"
              onClick={() =>
                navigateTo({
                  route: 'material-documents',
                  selectedDocId: lastPostedResult.docNumber,
                })
              }
              className="px-3.5 py-2 rounded-md border border-[#394759] hover:bg-[#242F3D] text-xs text-white whitespace-nowrap"
            >
              Inspect Material Doc {lastPostedResult.docNumber}
            </button>
          </div>
        </div>
      )}

      {/* STORAGE LOCATION F4 SEARCH & SELECT MODAL (13 ITEMS FOR PLANT 1100) */}
      <StorageLocationModal
        open={slocModalOpen}
        currentSlocCode={selectedLine?.slocCode || '1112'}
        defaultPlant={plant}
        onSelect={(slocCode, slocDesc) =>
          updateSelectedLine({ slocCode, slocDesc })
        }
        onClose={() => setSlocModalOpen(false)}
      />

      {/* DISTRIBUTE QUANTITY MODAL POPUP */}
      {selectedLine && (
        <DistributeQtyModal
          open={distributeModalOpen}
          itemNo={String(selectedLine.lineNo).padStart(4, '0')}
          materialCode={selectedLine.materialCode}
          materialDesc={selectedLine.materialDesc}
          plantCode={plant}
          plantName="General Plant - Padukka"
          targetQty={selectedLine.qty}
          uom={selectedLine.uom}
          defaultMovementType={selectedLine.movementType}
          defaultSlocCode={selectedLine.slocCode}
          defaultSlocDesc={selectedLine.slocDesc}
          onAdopt={handleAdoptDistribution}
          onClose={() => setDistributeModalOpen(false)}
        />
      )}
    </div>
  );
};
