import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  FileText,
  GitBranch,
  Landmark,
  Package,
  Printer,
  Warehouse,
} from 'lucide-react';
import {
  AnchorSectionDef,
  FioriAnchorTabBar,
  useObjectPageScrollSpy,
} from '../components/fiori/FioriObjectPage';
import { useQM } from '../context/QMContext';
import { MaterialDocItem, MaterialDocument } from '../types/qm';

const MaterialDocObjectPage: React.FC<{
  currentDoc: MaterialDocument;
  allDocs: MaterialDocument[];
  onSelectDoc: (docNo: string) => void;
  onSelectItem: (itemNo: string) => void;
  onOpenGRN: (docNo: string) => void;
  onNavigateLot: (lotNo: string) => void;
}> = ({
  currentDoc,
  allDocs,
  onSelectDoc,
  onSelectItem,
  onOpenGRN,
  onNavigateLot,
}) => {
  const [selectedFlowNode, setSelectedFlowNode] = useState<string>('doc');

  useEffect(() => {
    setSelectedFlowNode('doc');
  }, [currentDoc.docNumber]);

  const sections: AnchorSectionDef[] = useMemo(
    () => [
      { id: 'doc-general', label: 'General Information' },
      { id: 'doc-items', label: `Items (${currentDoc.items.length})` },
      { id: 'doc-flow', label: 'Process Flow' },
      { id: 'doc-attachments', label: `Attachments (${currentDoc.attachments.length})` },
    ],
    [currentDoc.items.length, currentDoc.attachments.length]
  );

  const { activeSectionId, stickyHeaderRef, registerSection, scrollToSection } =
    useObjectPageScrollSpy({
      sections,
      resetKey: currentDoc.docNumber,
    });

  return (
    <div className="space-y-5">
      {/* Sticky Object Page Header + Document Switcher + Anchor Tabs */}
      <div
        ref={stickyHeaderRef}
        className="sticky -top-6 z-20 -mx-6 px-6 pt-4 pb-0 bg-[#1B232D]/95 backdrop-blur border-b border-[#2A3441] shadow-md"
      >
        {/* Compact Document Switcher Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-3 border-b border-[#25303D]">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            <span className="text-xs text-[#98A6B5] shrink-0">Material Documents:</span>
            {allDocs.map((doc) => {
              const active = doc.docNumber === currentDoc.docNumber;
              return (
                <button
                  key={doc.docNumber}
                  type="button"
                  onClick={() => onSelectDoc(doc.docNumber)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#0070F2] text-white'
                      : 'bg-[#151C24] border border-[#2A3441] text-[#DCE2E8] hover:bg-[#222C38]'
                  }`}
                >
                  <span className="font-mono-num font-semibold">{doc.docNumber}</span>
                  <span className={active ? 'text-blue-100' : 'text-[#98A6B5]'}>
                    · {doc.docType}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => onOpenGRN(currentDoc.docNumber)}
            className="px-3.5 py-1.5 rounded-md bg-[#0070F2] hover:bg-[#1B80F5] text-white text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Preview GRN / Slip PDF ({currentDoc.docNumber})</span>
          </button>
        </div>

        {/* Document Object Title & Metadata */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="text-xs text-[#98A6B5]">
              Material Document {currentDoc.docNumber} / {currentDoc.docYear} · {currentDoc.docType}{' '}
              · Fiori App F1077
            </div>
            <h1 className="text-lg font-semibold text-white mt-0.5">{currentDoc.headerText}</h1>
            <div className="flex flex-wrap items-center gap-4 text-xs text-[#98A6B5] mt-1">
              <span>
                Posting Date:{' '}
                <strong className="font-mono-num text-white">{currentDoc.postingDate}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Reference:{' '}
                <strong className="font-mono-num text-white">{currentDoc.reference}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Plant: <strong className="font-mono-num text-white">{currentDoc.plant}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                FI Accounting Doc:{' '}
                <strong className="font-mono-num text-[#4DB1FF]">
                  {currentDoc.accountingDoc}
                </strong>
              </span>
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
        ref={registerSection('doc-general')}
        className="bg-[#1B232D] border border-[#2A3441] rounded-lg p-6"
      >
        <h2 className="text-sm font-semibold text-white mb-4">General Information</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 text-sm">
          <div>
            <div className="text-xs text-[#98A6B5]">Material Document</div>
            <div className="font-mono-num font-semibold text-white mt-0.5">
              {currentDoc.docNumber} / {currentDoc.docYear}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#98A6B5]">Document Date</div>
            <div className="font-mono-num text-white mt-0.5">{currentDoc.documentDate}</div>
          </div>
          <div>
            <div className="text-xs text-[#98A6B5]">Posting Date</div>
            <div className="font-mono-num text-white mt-0.5">{currentDoc.postingDate}</div>
          </div>
          <div>
            <div className="text-xs text-[#98A6B5]">Entered By</div>
            <div className="text-white mt-0.5">{currentDoc.createdBy}</div>
          </div>
          <div className="sm:col-span-2">
            <div className="text-xs text-[#98A6B5]">Issuing Stock / Origin</div>
            <div className="text-white mt-0.5">{currentDoc.issuingStockLabel}</div>
          </div>
          <div className="sm:col-span-2">
            <div className="text-xs text-[#98A6B5]">Receiving Stock Status</div>
            <div className="text-[#5DC122] font-medium mt-0.5">{currentDoc.receivingStockLabel}</div>
          </div>
        </div>
      </section>

      {/* SECTION 2: ITEMS */}
      <section
        ref={registerSection('doc-items')}
        className="bg-[#1B232D] border border-[#2A3441] rounded-lg overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-[#2A3441] flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-white">
              Items ({currentDoc.items.length})
            </h2>
            <p className="text-xs text-[#98A6B5] mt-0.5">
              Click any line item row to inspect Output Management (GRN PDF) and G/L Accounting
              (Functional Area YB20)
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#151C24] border-b border-[#2A3441] text-xs text-[#98A6B5] text-left">
                <th className="px-5 py-3 font-medium">Item</th>
                <th className="px-4 py-3 font-medium">Mvt Type</th>
                <th className="px-4 py-3 font-medium">Material</th>
                <th className="px-4 py-3 font-medium">Batch</th>
                <th className="px-4 py-3 font-medium">Stock Type</th>
                <th className="px-4 py-3 font-medium">Insp. Lot</th>
                <th className="px-4 py-3 font-medium text-right">Quantity</th>
                <th className="px-4 py-3 font-medium">G/L Account</th>
                <th className="px-4 py-3 w-8"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#25303D]">
              {currentDoc.items.map((item) => (
                <tr
                  key={item.itemNo}
                  onClick={() => onSelectItem(item.itemNo)}
                  className="hover:bg-[#222C38] cursor-pointer transition-colors"
                >
                  <td className="px-5 py-3.5 font-mono-num text-[#4DB1FF] font-semibold">
                    {item.itemNo}
                  </td>
                  <td className="px-4 py-3.5">
                    <span className="font-mono-num font-semibold text-white">
                      {item.movementType}
                    </span>
                    <div className="text-[11px] text-[#98A6B5]">{item.movementDesc}</div>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="font-mono-num text-white">{item.materialCode}</div>
                    <div className="text-xs text-[#98A6B5]">{item.materialDesc}</div>
                  </td>
                  <td className="px-4 py-3.5 font-mono-num text-[#DCE2E8]">{item.batch}</td>
                  <td className="px-4 py-3.5 text-[#DCE2E8]">{item.stockType}</td>
                  <td className="px-4 py-3.5 font-mono-num text-[#4DB1FF]">
                    {item.inspectionLot || '—'}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono-num font-semibold text-white">
                    {item.qty.toLocaleString()} {item.uom}
                  </td>
                  <td className="px-4 py-3.5 font-mono-num text-xs text-[#DCE2E8]">
                    {item.glAccount}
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

      {/* SECTION 3: INTERACTIVE PROCESS FLOW */}
      <section
        ref={registerSection('doc-flow')}
        className="bg-[#1B232D] border border-[#2A3441] rounded-lg p-6 space-y-6"
      >
        <div>
          <h2 className="text-sm font-semibold text-white flex items-center gap-2">
            <GitBranch className="w-4 h-4 text-[#4DB1FF]" />
            <span>Process Flow — End-to-End Document & Inventory Ledger</span>
          </h2>
          <p className="text-xs text-[#98A6B5] mt-1">
            Click any process lane node below to inspect its ledger details or jump to the linked QM
            object
          </p>
        </div>

        {/* 4-Node Horizontal Process Flow Diagram */}
        <div className="grid grid-cols-1 md:grid-cols-7 gap-3 items-center">
          <button
            type="button"
            onClick={() => setSelectedFlowNode('doc')}
            className={`md:col-span-1 text-left p-4 rounded-lg border transition-colors ${
              selectedFlowNode === 'doc'
                ? 'bg-[#0070F2]/18 border-[#4DB1FF]'
                : 'bg-[#151C24] border-[#2A3441] hover:border-[#43566B]'
            }`}
          >
            <div className="flex items-center justify-between text-[#4DB1FF] mb-2">
              <FileText className="w-4 h-4" />
              <span className="text-[11px] font-medium text-[#5DC122]">Posted</span>
            </div>
            <div className="text-xs text-[#98A6B5]">Material Document</div>
            <div className="font-mono-num text-sm font-semibold text-white mt-0.5">
              {currentDoc.docNumber}
            </div>
            <div className="text-[11px] text-[#8FA3B8] mt-1">{currentDoc.docType}</div>
          </button>

          <div className="hidden md:flex justify-center text-[#58687A]">
            <ArrowRight className="w-5 h-5" />
          </div>

          <button
            type="button"
            onClick={() => setSelectedFlowNode('issuing')}
            className={`md:col-span-1 text-left p-4 rounded-lg border transition-colors ${
              selectedFlowNode === 'issuing'
                ? 'bg-[#0070F2]/18 border-[#4DB1FF]'
                : 'bg-[#151C24] border-[#2A3441] hover:border-[#43566B]'
            }`}
          >
            <div className="flex items-center justify-between text-[#F5B041] mb-2">
              <Package className="w-4 h-4" />
              <span className="text-[11px] font-medium text-[#98A6B5]">Source</span>
            </div>
            <div className="text-xs text-[#98A6B5]">Issuing Stock</div>
            <div className="text-xs font-semibold text-white mt-1 leading-snug">
              {currentDoc.issuingStockLabel}
            </div>
          </button>

          <div className="hidden md:flex justify-center text-[#58687A]">
            <ArrowRight className="w-5 h-5" />
          </div>

          <button
            type="button"
            onClick={() => setSelectedFlowNode('receiving')}
            className={`md:col-span-1 text-left p-4 rounded-lg border transition-colors ${
              selectedFlowNode === 'receiving'
                ? 'bg-[#0070F2]/18 border-[#4DB1FF]'
                : 'bg-[#151C24] border-[#2A3441] hover:border-[#43566B]'
            }`}
          >
            <div className="flex items-center justify-between text-[#5DC122] mb-2">
              <Warehouse className="w-4 h-4" />
              <span className="text-[11px] font-medium text-[#5DC122]">Active</span>
            </div>
            <div className="text-xs text-[#98A6B5]">Receiving Stock</div>
            <div className="text-xs font-semibold text-white mt-1 leading-snug">
              {currentDoc.receivingStockLabel}
            </div>
          </button>

          <div className="hidden md:flex justify-center text-[#58687A]">
            <ArrowRight className="w-5 h-5" />
          </div>

          <button
            type="button"
            onClick={() => setSelectedFlowNode('accounting')}
            className={`md:col-span-1 text-left p-4 rounded-lg border transition-colors ${
              selectedFlowNode === 'accounting'
                ? 'bg-[#0070F2]/18 border-[#4DB1FF]'
                : 'bg-[#151C24] border-[#2A3441] hover:border-[#43566B]'
            }`}
          >
            <div className="flex items-center justify-between text-[#4DB1FF] mb-2">
              <Landmark className="w-4 h-4" />
              <span className="text-[11px] font-medium text-[#5DC122]">Cleared</span>
            </div>
            <div className="text-xs text-[#98A6B5]">Accounting Document</div>
            <div className="font-mono-num text-sm font-semibold text-white mt-0.5">
              {currentDoc.accountingDoc}
            </div>
            <div className="text-[11px] text-[#8FA3B8] mt-1">Functional Area YB20</div>
          </button>
        </div>

        {/* Interactive Selected Node Inspector */}
        <div className="bg-[#151C24] border border-[#2A3441] rounded-md p-5">
          {selectedFlowNode === 'doc' && (
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-xs text-[#4DB1FF] font-medium">Material Document Node</div>
                <div className="text-sm font-semibold text-white mt-0.5">
                  {currentDoc.docNumber} — {currentDoc.headerText}
                </div>
                <div className="text-xs text-[#98A6B5] mt-1">
                  Posted on {currentDoc.postingDate} by {currentDoc.createdBy} ·{' '}
                  {currentDoc.items.length} inventory line items
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenGRN(currentDoc.docNumber)}
                className="px-3.5 py-2 rounded-md bg-[#222C38] hover:bg-[#2C3949] border border-[#394759] text-xs font-medium text-[#4DB1FF]"
              >
                Open GRN PDF Preview
              </button>
            </div>
          )}

          {selectedFlowNode === 'issuing' && (
            <div>
              <div className="text-xs text-[#F5B041] font-medium">
                Issuing Stock / Movement Origin
              </div>
              <div className="text-sm font-semibold text-white mt-0.5">
                {currentDoc.issuingStockLabel}
              </div>
              <div className="text-xs text-[#98A6B5] mt-1">
                Movement Type(s):{' '}
                {Array.from(new Set(currentDoc.items.map((i) => i.movementType))).join(', ')} ·
                Reference: {currentDoc.reference}
              </div>
            </div>
          )}

          {selectedFlowNode === 'receiving' && (
            <div className="space-y-3">
              <div>
                <div className="text-xs text-[#5DC122] font-medium">
                  Receiving Stock & Linked QM Lots
                </div>
                <div className="text-sm font-semibold text-white mt-0.5">
                  {currentDoc.receivingStockLabel}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {Array.from(
                  new Set(currentDoc.items.map((i) => i.inspectionLot).filter(Boolean))
                ).map((lotNo) => (
                  <button
                    key={lotNo}
                    type="button"
                    onClick={() => lotNo && onNavigateLot(lotNo)}
                    className="px-3 py-1.5 rounded bg-[#222C38] hover:bg-[#2C3949] border border-[#394759] font-mono-num text-xs text-[#4DB1FF]"
                  >
                    Inspect QM Lot {lotNo} →
                  </button>
                ))}
              </div>
            </div>
          )}

          {selectedFlowNode === 'accounting' && (
            <div className="space-y-2">
              <div className="text-xs text-[#4DB1FF] font-medium">
                FI General Ledger Posting — Document {currentDoc.accountingDoc}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs pt-1">
                {currentDoc.items.map((it) => (
                  <div
                    key={it.itemNo}
                    className="border border-[#2A3441] rounded p-3 bg-[#1B232D]"
                  >
                    <div className="font-mono-num text-white font-semibold">
                      G/L {it.glAccount} (Mvt {it.movementType})
                    </div>
                    <div className="text-[#98A6B5] mt-0.5">{it.glAccountDesc}</div>
                    <div className="mt-1.5 flex justify-between font-mono-num">
                      <span className="text-[#4DB1FF]">{it.functionalArea}</span>
                      <span className="text-white font-semibold">
                        LKR {it.amountLKR.toLocaleString()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* SECTION 4: ATTACHMENTS */}
      <section
        ref={registerSection('doc-attachments')}
        className="bg-[#1B232D] border border-[#2A3441] rounded-lg p-6"
      >
        <h2 className="text-sm font-semibold text-white mb-3">
          Attachments ({currentDoc.attachments.length})
        </h2>
        <div className="divide-y divide-[#25303D]">
          {currentDoc.attachments.map((att, idx) => (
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
                onClick={() => onOpenGRN(currentDoc.docNumber)}
                className="text-xs font-medium text-[#4DB1FF] hover:underline"
              >
                Preview Document
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export const MaterialDocumentsScreen: React.FC = () => {
  const {
    materialDocs,
    selectedDocId,
    setSelectedDocId,
    openGRNModal,
    setBreadcrumbs,
    navigateTo,
    pushToast,
  } = useQM();

  const [selectedItemNo, setSelectedItemNo] = useState<string | null>(null);
  const [outputExpanded, setOutputExpanded] = useState(true);
  const [accountingExpanded, setAccountingExpanded] = useState(true);
  const [ediDispatchedMap, setEdiDispatchedMap] = useState<Record<string, boolean>>({});

  const currentDoc = useMemo(() => {
    if (selectedDocId) {
      const found = materialDocs.find((d) => d.docNumber === selectedDocId);
      if (found) return found;
    }
    return materialDocs[0] ?? null;
  }, [materialDocs, selectedDocId]);

  const selectedItem: MaterialDocItem | null = useMemo(
    () => currentDoc?.items.find((i) => i.itemNo === selectedItemNo) ?? null,
    [currentDoc, selectedItemNo]
  );

  useEffect(() => {
    setSelectedItemNo(null);
  }, [currentDoc?.docNumber]);

  useEffect(() => {
    const crumbs: { label: string; onClick?: () => void }[] = [
      {
        label: 'Material Documents Overview (F1077)',
        onClick: () => setSelectedItemNo(null),
      },
    ];
    if (currentDoc) {
      crumbs.push({
        label: `Material Doc ${currentDoc.docNumber} (${currentDoc.docType})`,
        onClick: () => setSelectedItemNo(null),
      });
    }
    if (selectedItem) {
      crumbs.push({
        label: `Item ${selectedItem.itemNo} (Mvt ${selectedItem.movementType} · ${selectedItem.qty} ${selectedItem.uom})`,
      });
    }
    setBreadcrumbs(crumbs);
  }, [currentDoc, selectedItem, setBreadcrumbs]);

  if (!currentDoc) {
    return (
      <div className="bg-[#1B232D] border border-[#2A3441] rounded-lg p-8 text-center text-sm text-[#98A6B5]">
        No Material Documents available.
      </div>
    );
  }

  // ITEM DRILLDOWN VIEW (Material Document Item 4900001404 2026 0001 — Output Management (2) & Accounting (1))
  if (selectedItem) {
    const ediKey = `${currentDoc.docNumber}-${selectedItem.itemNo}`;
    const isEdiCompleted = !!ediDispatchedMap[ediKey];
    const accountingEventTitle =
      selectedItem.movementType === '501'
        ? 'INVENTORY CHANGE - RECEIPT WITHOUT PO'
        : selectedItem.movementType === '101'
        ? 'INVENTORY CHANGE - GOODS RECEIPT'
        : selectedItem.movementType === '321'
        ? 'INVENTORY CHANGE - QI TO UNRESTRICTED TRANSFER'
        : `INVENTORY CHANGE - MVT ${selectedItem.movementType}`;

    return (
      <div className="space-y-5">
        <div className="sticky -top-6 z-20 -mx-6 px-6 py-4 bg-[#1B232D]/95 backdrop-blur border-b border-[#2A3441] shadow-md">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-xs text-[#98A6B5]">
                <button
                  type="button"
                  onClick={() => setSelectedItemNo(null)}
                  className="text-[#4DB1FF] hover:underline flex items-center gap-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Material Document {currentDoc.docNumber}</span>
                </button>
                <span aria-hidden="true">·</span>
                <span>Line Item {selectedItem.itemNo}</span>
              </div>
              <h1 className="text-xl font-semibold text-white font-mono-num">
                Material Document Item {currentDoc.docNumber} {currentDoc.docYear}{' '}
                {selectedItem.itemNo}
              </h1>
              <div className="flex flex-wrap items-center gap-4 text-xs text-[#98A6B5]">
                <span>
                  Movement:{' '}
                  <strong className="font-mono-num text-white">
                    {selectedItem.movementType} ({selectedItem.movementDesc})
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Material:{' '}
                  <strong className="font-mono-num text-white">
                    {selectedItem.materialCode} ({selectedItem.materialDesc})
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Batch: <strong className="font-mono-num text-white">{selectedItem.batch}</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Quantity:{' '}
                  <strong className="font-mono-num text-[#4DB1FF]">
                    {selectedItem.qty.toLocaleString()} {selectedItem.uom}
                  </strong>
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => openGRNModal(currentDoc.docNumber)}
              className="px-4 py-2 rounded-md bg-[#0070F2] hover:bg-[#1B80F5] text-white text-xs font-medium flex items-center gap-1.5 whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Display GRN PDF ({currentDoc.docNumber})</span>
            </button>
          </div>
        </div>

        {/* Item Inventory & Batch Data */}
        <div className="bg-[#1B232D] border border-[#2A3441] rounded-lg p-6">
          <h2 className="text-sm font-semibold text-white mb-4">Inventory & Stock Assignment</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 text-sm">
            <div>
              <div className="text-xs text-[#98A6B5]">Plant / Storage Location</div>
              <div className="text-white mt-0.5">
                <span className="font-mono-num">{selectedItem.plant}</span> ·{' '}
                {selectedItem.storageLocation}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#98A6B5]">Stock Type</div>
              <div className="text-white font-medium mt-0.5">{selectedItem.stockType}</div>
            </div>
            <div>
              <div className="text-xs text-[#98A6B5]">Linked Inspection Lot</div>
              {selectedItem.inspectionLot ? (
                <button
                  type="button"
                  onClick={() =>
                    navigateTo({
                      route: 'inspection-lots',
                      selectedLotId: selectedItem.inspectionLot,
                    })
                  }
                  className="font-mono-num text-[#4DB1FF] hover:underline font-semibold mt-0.5"
                >
                  {selectedItem.inspectionLot} →
                </button>
              ) : (
                <div className="text-[#98A6B5] mt-0.5">—</div>
              )}
            </div>
            <div>
              <div className="text-xs text-[#98A6B5]">Accounting Document</div>
              <div className="font-mono-num text-white mt-0.5">{currentDoc.accountingDoc}</div>
            </div>
          </div>
        </div>

        {/* Expandable Section 1: Output Management (2) */}
        <div className="bg-[#1B232D] border border-[#2A3441] rounded-lg overflow-hidden">
          <button
            type="button"
            onClick={() => setOutputExpanded((v) => !v)}
            className="w-full px-5 py-3.5 border-b border-[#2A3441] flex items-center justify-between text-left hover:bg-[#222C38] transition-colors"
          >
            <div className="flex items-center gap-2">
              {outputExpanded ? (
                <ChevronDown className="w-4 h-4 text-[#4DB1FF]" />
              ) : (
                <ChevronRight className="w-4 h-4 text-[#98A6B5]" />
              )}
              <h2 className="text-sm font-semibold text-white">Output Management (2)</h2>
            </div>
            <span className="text-xs text-[#98A6B5]">
              EDI ({isEdiCompleted ? 'Completed' : 'In Preparation'}) · PRINT (Completed)
            </span>
          </button>

          {outputExpanded && (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-[#151C24] border-b border-[#2A3441] text-[#98A6B5] text-left">
                    <th className="px-5 py-3 font-medium">Output Type</th>
                    <th className="px-4 py-3 font-medium">Channel</th>
                    <th className="px-4 py-3 font-medium">Form Template</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Dispatch Time</th>
                    <th className="px-4 py-3 font-medium text-right">Action / Document</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#25303D]">
                  {/* Row 1: EDI In Preparation */}
                  <tr className="hover:bg-[#222C38]">
                    <td className="px-5 py-3.5">
                      <div className="font-mono-num font-semibold text-white">GOODS_ISSUE_SLIP</div>
                      <div className="text-[11px] text-[#98A6B5]">
                        Electronic Goods Movement Advice (IDoc)
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-mono-num font-semibold text-[#F5B041]">EDI</td>
                    <td className="px-4 py-3.5 font-mono-num text-[#8FA3B8]">—</td>
                    <td className="px-4 py-3.5">
                      {isEdiCompleted ? (
                        <span className="inline-flex items-center gap-1 font-medium text-[#5DC122]">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Completed</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-medium text-[#F5B041]">
                          <Clock className="w-3.5 h-3.5" />
                          <span>In Preparation</span>
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-[#C8D1DB]">2 (Scheduled Batch Job)</td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        disabled={isEdiCompleted}
                        onClick={() => {
                          setEdiDispatchedMap((prev) => ({ ...prev, [ediKey]: true }));
                          pushToast({
                            type: 'success',
                            title: `EDI Output Dispatched for ${currentDoc.docNumber} / ${selectedItem.itemNo}`,
                            detail: 'GOODS_ISSUE_SLIP EDI transmission marked Completed.',
                          });
                        }}
                        className="px-3 py-1.5 rounded bg-[#222C38] hover:bg-[#2C3949] disabled:opacity-45 border border-[#394759] text-xs font-medium text-[#DCE2E8]"
                      >
                        {isEdiCompleted ? 'EDI Sent' : 'Send Output'}
                      </button>
                    </td>
                  </tr>

                  {/* Row 2: PRINT GOODS_ISSUE_SLIP YY1_GOODSISSUE_COL Completed */}
                  <tr className="hover:bg-[#222C38]">
                    <td className="px-5 py-3.5">
                      <div className="font-mono-num font-semibold text-white">GOODS_ISSUE_SLIP</div>
                      <div className="text-[11px] text-[#98A6B5]">{selectedItem.outputDesc}</div>
                    </td>
                    <td className="px-4 py-3.5 font-mono-num font-semibold text-[#4DB1FF]">PRINT</td>
                    <td className="px-4 py-3.5 font-mono-num font-semibold text-white">
                      YY1_GOODSISSUE_COL
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="inline-flex items-center gap-1 font-medium text-[#5DC122]">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Completed</span>
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-[#C8D1DB]">1 (Immediately)</td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => openGRNModal(currentDoc.docNumber)}
                        className="px-3 py-1.5 rounded bg-[#0070F2] hover:bg-[#1B80F5] text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Display GRN PDF</span>
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Expandable Section 2: Accounting (1) */}
        <div className="bg-[#1B232D] border border-[#2A3441] rounded-lg overflow-hidden">
          <button
            type="button"
            onClick={() => setAccountingExpanded((v) => !v)}
            className="w-full px-5 py-3.5 border-b border-[#2A3441] flex items-center justify-between text-left hover:bg-[#222C38] transition-colors"
          >
            <div className="flex items-center gap-2">
              {accountingExpanded ? (
                <ChevronDown className="w-4 h-4 text-[#4DB1FF]" />
              ) : (
                <ChevronRight className="w-4 h-4 text-[#98A6B5]" />
              )}
              <h2 className="text-sm font-semibold text-white">Accounting (1)</h2>
            </div>
            <span className="font-mono-num text-xs text-[#4DB1FF]">
              FI Doc {currentDoc.accountingDoc} · {selectedItem.functionalArea}
            </span>
          </button>

          {accountingExpanded && (
            <div className="p-5 space-y-4">
              <div className="bg-[#151C24] border border-[#2A3441] rounded-md p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-[#25303D]">
                  <div>
                    <div className="text-[11px] text-[#98A6B5]">Accounting Transaction Event</div>
                    <div className="text-sm font-semibold text-white mt-0.5">
                      {accountingEventTitle}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[11px] text-[#98A6B5]">Functional Area</div>
                    <div className="text-sm font-semibold text-[#4DB1FF] mt-0.5">
                      {selectedItem.functionalArea}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                  <div>
                    <div className="text-[#98A6B5]">G/L Account</div>
                    <div className="font-mono-num text-sm font-semibold text-white mt-0.5">
                      {selectedItem.glAccount}
                    </div>
                    <div className="text-[#8FA3B8] mt-0.5">{selectedItem.glAccountDesc}</div>
                  </div>
                  <div>
                    <div className="text-[#98A6B5]">FI Journal Entry</div>
                    <div className="font-mono-num text-sm font-semibold text-white mt-0.5">
                      {currentDoc.accountingDoc} / {currentDoc.docYear}
                    </div>
                    <div className="text-[#8FA3B8] mt-0.5">Company Code 1100</div>
                  </div>
                  <div>
                    <div className="text-[#98A6B5]">Cost Center</div>
                    <div className="font-mono-num text-sm font-semibold text-white mt-0.5">
                      {selectedItem.costCenter}
                    </div>
                    <div className="text-[#8FA3B8] mt-0.5">Controlling Area A000</div>
                  </div>
                  <div>
                    <div className="text-[#98A6B5]">
                      Amount in Company Code Currency ({selectedItem.debitCredit})
                    </div>
                    <div className="font-mono-num text-sm font-bold text-[#5DC122] mt-0.5">
                      LKR {selectedItem.amountLKR.toLocaleString()}
                    </div>
                    <div className="text-[#8FA3B8] mt-0.5">Posting Key 89 (BSX)</div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <MaterialDocObjectPage
      currentDoc={currentDoc}
      allDocs={materialDocs}
      onSelectDoc={(docNo) => setSelectedDocId(docNo)}
      onSelectItem={(itemNo) => setSelectedItemNo(itemNo)}
      onOpenGRN={(docNo) => openGRNModal(docNo)}
      onNavigateLot={(lotNo) =>
        navigateTo({ route: 'usage-decisions', selectedLotId: lotNo })
      }
    />
  );
};
