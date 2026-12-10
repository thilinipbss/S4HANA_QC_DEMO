import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Copy,
  Download,
  Edit3,
  Eye,
  FileSpreadsheet,
  FileText,
  Layers,
  Lock,
  Pin,
  Plus,
  Save,
  Search,
  Settings,
  Share2,
  Trash2,
  Unlock,
  Upload,
  X,
} from 'lucide-react';
import {
  AnchorSectionDef,
  FioriAnchorTabBar,
  useObjectPageScrollSpy,
} from '../components/fiori/FioriObjectPage';
import { useQM } from '../context/QMContext';
import {
  InspectionPlan,
  MasterInspectionCharacteristic,
  MaterialAssignmentRow,
  PlanCharacteristic,
  PlanOperation,
} from '../types/qm';

/* -------------------------------------------------------------------------- */
/* SAP S/4HANA MASTER REFERENCE TABLES (F4 VALUE HELP & DROPDOWNS)            */
/* -------------------------------------------------------------------------- */
const CONTROL_KEY_OPTIONS = [
  { code: 'QM01', label: 'QM01-Insp. operation: Characteristics' },
  { code: 'QM02', label: 'QM02-Insp. operation: No Characteristics' },
  { code: 'QM03', label: 'QM03-Insp. operation: Confirmation Required' },
];

const formatControlKey = (code: string): string => {
  const match = CONTROL_KEY_OPTIONS.find((opt) => opt.code === code);
  return match ? match.label : `${code}-Insp. operation: Characteristics`;
};

const ALL_PLANTS_VH = [
  { code: '1100', name: 'General Plant - Padukka' },
  { code: '1110', name: 'R&D & Semi-Finish Plant - Padukka' },
  { code: '1120', name: 'Packaging & Vinegar Plant - Horana' },
  { code: '1140', name: 'Condiments & Paste Plant - Padukka' },
  { code: '1150', name: 'PET Blowing & Closures Plant (PP05)' },
  { code: 'PP05', name: 'PP05 / 1150 — PET Blowing & Caps Plant' },
  { code: '1200', name: 'Beverage & Sauces Plant - Horana' },
];

const UOM_VALUE_HELP = [
  { code: 'PC', desc: 'Piece', iso: 'PCE' },
  { code: 'KG', desc: 'Kilogram', iso: 'KGM' },
  { code: 'G', desc: 'Gram', iso: 'GRM' },
  { code: 'L', desc: 'Liter', iso: 'LTR' },
  { code: 'EA', desc: 'Each', iso: 'EA' },
  { code: 'M', desc: 'Meter', iso: 'MTR' },
];

const WORK_CENTER_VALUE_HELP = [
  { code: 'QCLAB-01', plant: '1100', desc: 'Padukka Central QC Lab', category: '0002 (Quality Lab)' },
  { code: 'QCLAB-02', plant: '1100', desc: 'Padukka Packaging QC Lab', category: '0002 (Quality Lab)' },
  { code: 'QC-MICRO', plant: '1100', desc: 'Microbiology & Analytical Lab', category: '0002 (Quality Lab)' },
  { code: 'QC-PET05', plant: 'PP05', desc: 'PET Blowing & Preform QC Bench', category: '0002 (Quality Lab)' },
];

const INSP_POINT_VALUE_HELP = [
  { code: '000', desc: 'Without Inspection Points' },
  { code: '100', desc: 'Free Inspection Point' },
  { code: '150', desc: 'Sample Management (Physical Samples)' },
  { code: '200', desc: 'Plant Maintenance Inspection Point' },
  { code: '300', desc: 'Production Order Inspection Point' },
];

const SUPPLIER_VALUE_HELP = [
  { code: 'SUP-40012', name: 'Lanka PolyPack Industries', city: 'Colombo' },
  { code: 'SUP-40089', name: 'Pelwatte Agri Refinery', city: 'Buttala' },
  { code: 'SUP-40114', name: 'Dambulla Agro Growers', city: 'Dambulla' },
  { code: 'SUP-40201', name: 'Ceylon Molded Closures', city: 'Ekala' },
  { code: 'SUP-40305', name: 'Jayasinghe Industries', city: 'Homagama' },
];

const CUSTOMER_VALUE_HELP = [
  { code: 'CUS-10001', name: 'Cargills Food City PLC', city: 'Colombo' },
  { code: 'CUS-10008', name: 'Keells Supermarkets', city: 'Colombo' },
  { code: 'CUS-10014', name: 'Arpico Supercentre', city: 'Navinna' },
  { code: 'CUS-10025', name: 'Gulf Foods Export Trading', city: 'Dubai' },
];

const DYN_MOD_RULE_VALUE_HELP = [
  { code: 'ZDM1', desc: 'Normal -> Reduced after 5 OK Lots' },
  { code: 'ZDM2', desc: 'Tightened -> Normal after 3 OK Lots' },
  { code: 'S01', desc: 'Skip-Lot Standard Incoming RM' },
  { code: 'S02', desc: '100% Inspection Critical Packaging' },
];

const USAGE_DROPDOWN_OPTIONS = [
  { code: '5', canonical: '5 (Goods Receipt)', desc: 'Goods Receipt' },
  { code: '1', canonical: '1 (Production)', desc: 'Production' },
  { code: '3', canonical: '3 (Universal)', desc: 'Universal' },
  { code: '6', canonical: '6 (Goods Issue)', desc: 'Goods Issue' },
];

const OVERALL_STATUS_DROPDOWN_OPTIONS = [
  { code: '4', canonical: '4 (Released (General))', desc: 'Released (General)' },
  { code: '1', canonical: '1 (Created)', desc: 'Created' },
  { code: '2', canonical: '2 (Released for Order)', desc: 'Released for Order' },
  { code: '3', canonical: '3 (Released for Costing)', desc: 'Released for Costing' },
];

const DYN_MOD_LEVEL_OPTIONS = [
  '',
  '1 (At Lot Level)',
  '2 (At Inspection Type Level)',
  '3 (At Characteristic Level)',
];

const DYN_MOD_CRITERIA_OPTIONS = [
  '',
  'M (Material / Supplier / Manufacturer)',
  'S (Material / Supplier)',
  'C (Material / Customer)',
];

const SAP_KEY_DATE = '2026-12-08';

type F4Kind =
  | 'plant'
  | 'uom'
  | 'workCenter'
  | 'inspPoint'
  | 'supplier'
  | 'customer'
  | 'dynModRule';

interface F4ModalState {
  kind: F4Kind;
  title: string;
  onSelect: (value: string) => void;
}

/* -------------------------------------------------------------------------- */
/* REUSABLE SAP F4 VALUE-HELP DIALOG                                          */
/* -------------------------------------------------------------------------- */
const F4ValueHelpModal: React.FC<{
  modal: F4ModalState | null;
  onClose: () => void;
}> = ({ modal, onClose }) => {
  const [query, setQuery] = useState('');

  useEffect(() => {
    setQuery('');
  }, [modal]);

  if (!modal) return null;

  const q = query.trim().toLowerCase();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-[#1c2228] border border-[#324050] rounded-lg shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 bg-[#161c22] border-b border-[#2e3742] flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-white">{modal.title}</h3>
            <p className="text-xs text-[#98A6B5] mt-0.5">
              Perfect Business Value Help (F4) — Select a value to apply
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded text-[#98A6B5] hover:text-white hover:bg-[#242F3D]"
            aria-label="Close Value Help"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 border-b border-[#2e3742]">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#8FA3B8] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search code or description..."
              className="w-full h-9 pl-9 pr-3 rounded bg-[#12171c] border border-[#324050] text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
              autoFocus
            />
          </div>
        </div>

        <div className="max-h-72 overflow-y-auto">
          {modal.kind === 'plant' && (
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#161c22] border-b border-[#2e3742] text-xs text-[#98A6B5] text-left">
                  <th className="px-5 py-2.5 font-medium">Plant</th>
                  <th className="px-4 py-2.5 font-medium">Name</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#25303D]">
                {ALL_PLANTS_VH.filter(
                  (p) =>
                    !q ||
                    p.code.toLowerCase().includes(q) ||
                    p.name.toLowerCase().includes(q)
                ).map((p) => (
                  <tr
                    key={p.code}
                    onClick={() => {
                      modal.onSelect(p.code);
                      onClose();
                    }}
                    className="hover:bg-[#222C38] cursor-pointer"
                  >
                    <td className="px-5 py-2.5 font-mono-num font-semibold text-[#4DB1FF]">
                      {p.code}
                    </td>
                    <td className="px-4 py-2.5 text-white">{p.name}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {modal.kind === 'uom' && (
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#161c22] border-b border-[#2e3742] text-xs text-[#98A6B5] text-left">
                  <th className="px-5 py-2.5 font-medium">Unit</th>
                  <th className="px-4 py-2.5 font-medium">Commercial Description</th>
                  <th className="px-4 py-2.5 font-medium">ISO Code</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#25303D]">
                {UOM_VALUE_HELP.filter(
                  (u) =>
                    !q ||
                    u.code.toLowerCase().includes(q) ||
                    u.desc.toLowerCase().includes(q)
                ).map((u) => (
                  <tr
                    key={u.code}
                    onClick={() => {
                      modal.onSelect(u.code);
                      onClose();
                    }}
                    className="hover:bg-[#222C38] cursor-pointer"
                  >
                    <td className="px-5 py-2.5 font-mono-num font-semibold text-[#4DB1FF]">
                      {u.code}
                    </td>
                    <td className="px-4 py-2.5 text-white">{u.desc}</td>
                    <td className="px-4 py-2.5 font-mono-num text-[#98A6B5]">{u.iso}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {modal.kind === 'workCenter' && (
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#161c22] border-b border-[#2e3742] text-xs text-[#98A6B5] text-left">
                  <th className="px-5 py-2.5 font-medium">Work Center</th>
                  <th className="px-4 py-2.5 font-medium">Plant</th>
                  <th className="px-4 py-2.5 font-medium">Description</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#25303D]">
                {WORK_CENTER_VALUE_HELP.filter(
                  (w) =>
                    !q ||
                    w.code.toLowerCase().includes(q) ||
                    w.desc.toLowerCase().includes(q) ||
                    w.plant.toLowerCase().includes(q)
                ).map((w) => (
                  <tr
                    key={w.code}
                    onClick={() => {
                      modal.onSelect(`${w.code} (${w.desc})`);
                      onClose();
                    }}
                    className="hover:bg-[#222C38] cursor-pointer"
                  >
                    <td className="px-5 py-2.5 font-mono-num font-semibold text-[#4DB1FF]">
                      {w.code}
                    </td>
                    <td className="px-4 py-2.5 font-mono-num text-[#DCE2E8]">{w.plant}</td>
                    <td className="px-4 py-2.5 text-white">{w.desc}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {modal.kind === 'inspPoint' && (
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#161c22] border-b border-[#2e3742] text-xs text-[#98A6B5] text-left">
                  <th className="px-5 py-2.5 font-medium">Inspection Point</th>
                  <th className="px-4 py-2.5 font-medium">Description</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#25303D]">
                {INSP_POINT_VALUE_HELP.filter(
                  (ip) =>
                    !q ||
                    ip.code.toLowerCase().includes(q) ||
                    ip.desc.toLowerCase().includes(q)
                ).map((ip) => (
                  <tr
                    key={ip.code}
                    onClick={() => {
                      modal.onSelect(`${ip.code} (${ip.desc})`);
                      onClose();
                    }}
                    className="hover:bg-[#222C38] cursor-pointer"
                  >
                    <td className="px-5 py-2.5 font-mono-num font-semibold text-[#4DB1FF]">
                      {ip.code}
                    </td>
                    <td className="px-4 py-2.5 text-white">{ip.desc}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {modal.kind === 'supplier' && (
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#161c22] border-b border-[#2e3742] text-xs text-[#98A6B5] text-left">
                  <th className="px-5 py-2.5 font-medium">Supplier</th>
                  <th className="px-4 py-2.5 font-medium">Name</th>
                  <th className="px-4 py-2.5 font-medium">City</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#25303D]">
                {SUPPLIER_VALUE_HELP.filter(
                  (s) =>
                    !q ||
                    s.code.toLowerCase().includes(q) ||
                    s.name.toLowerCase().includes(q) ||
                    s.city.toLowerCase().includes(q)
                ).map((s) => (
                  <tr
                    key={s.code}
                    onClick={() => {
                      modal.onSelect(`${s.code} (${s.name})`);
                      onClose();
                    }}
                    className="hover:bg-[#222C38] cursor-pointer"
                  >
                    <td className="px-5 py-2.5 font-mono-num font-semibold text-[#4DB1FF]">
                      {s.code}
                    </td>
                    <td className="px-4 py-2.5 text-white">{s.name}</td>
                    <td className="px-4 py-2.5 text-[#98A6B5]">{s.city}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {modal.kind === 'customer' && (
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#161c22] border-b border-[#2e3742] text-xs text-[#98A6B5] text-left">
                  <th className="px-5 py-2.5 font-medium">Customer</th>
                  <th className="px-4 py-2.5 font-medium">Name</th>
                  <th className="px-4 py-2.5 font-medium">City</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#25303D]">
                {CUSTOMER_VALUE_HELP.filter(
                  (c) =>
                    !q ||
                    c.code.toLowerCase().includes(q) ||
                    c.name.toLowerCase().includes(q) ||
                    c.city.toLowerCase().includes(q)
                ).map((c) => (
                  <tr
                    key={c.code}
                    onClick={() => {
                      modal.onSelect(`${c.code} (${c.name})`);
                      onClose();
                    }}
                    className="hover:bg-[#222C38] cursor-pointer"
                  >
                    <td className="px-5 py-2.5 font-mono-num font-semibold text-[#4DB1FF]">
                      {c.code}
                    </td>
                    <td className="px-4 py-2.5 text-white">{c.name}</td>
                    <td className="px-4 py-2.5 text-[#98A6B5]">{c.city}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {modal.kind === 'dynModRule' && (
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#161c22] border-b border-[#2e3742] text-xs text-[#98A6B5] text-left">
                  <th className="px-5 py-2.5 font-medium">Rule</th>
                  <th className="px-4 py-2.5 font-medium">Description</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#25303D]">
                {DYN_MOD_RULE_VALUE_HELP.filter(
                  (r) =>
                    !q ||
                    r.code.toLowerCase().includes(q) ||
                    r.desc.toLowerCase().includes(q)
                ).map((r) => (
                  <tr
                    key={r.code}
                    onClick={() => {
                      modal.onSelect(r.code);
                      onClose();
                    }}
                    className="hover:bg-[#222C38] cursor-pointer"
                  >
                    <td className="px-5 py-2.5 font-mono-num font-semibold text-[#4DB1FF]">
                      {r.code}
                    </td>
                    <td className="px-4 py-2.5 text-white">{r.desc}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="px-5 py-3 bg-[#161c22] border-t border-[#2e3742] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded border border-[#394759] hover:bg-[#242F3D] text-xs text-[#DCE2E8]"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* REUSABLE SAP FIORI STICKY BOTTOM SAVE / CANCEL FOOTER (EDIT MODE)          */
/* -------------------------------------------------------------------------- */
const StickyEditFooter: React.FC<{
  planId?: string;
  onSave: () => void;
  onCancel: () => void;
}> = ({ onSave, onCancel }) => (
  <div className="sticky bottom-0 z-30 -mx-6 px-6 py-2.5 bg-[#161c22]/95 backdrop-blur border-t border-[#324050] shadow-[0_-6px_20px_rgba(0,0,0,0.45)] flex items-center justify-end gap-3">
    <span className="text-xs text-[#98A6B5] mr-1">Draft saved</span>
    <button
      type="button"
      onClick={onSave}
      className="h-8 px-4 rounded bg-[#0070F2] hover:bg-[#1B80F5] text-white text-xs font-medium flex items-center gap-1.5 transition-colors shadow-sm"
    >
      <span>Save</span>
    </button>
    <button
      type="button"
      onClick={onCancel}
      className="h-8 px-4 rounded border border-[#394759] hover:bg-[#242F3D] text-xs font-medium text-[#DCE2E8] transition-colors"
    >
      Cancel
    </button>
  </div>
);

/* -------------------------------------------------------------------------- */
/* LEVEL 4: CHARACTERISTIC OBJECT PAGE (STICKY HEADER + ALL 5 SECTIONS)       */
/* -------------------------------------------------------------------------- */
const CharacteristicObjectPage: React.FC<{
  currentPlan: InspectionPlan;
  selectedOp: PlanOperation;
  selectedChar: PlanCharacteristic;
  editMode: boolean;
  canEdit: boolean;
  onGoHome: () => void;
  onGoPlan: () => void;
  onBack: () => void;
  onEnterEdit: () => void;
  onSave: () => void;
  onCancel: () => void;
  onUpdateChar: (updater: (ch: PlanCharacteristic) => PlanCharacteristic) => void;
}> = ({
  currentPlan,
  selectedOp,
  selectedChar,
  editMode,
  canEdit,
  onGoHome,
  onGoPlan,
  onBack,
  onEnterEdit,
  onSave,
  onCancel,
  onUpdateChar,
}) => {
  const sections: AnchorSectionDef[] = useMemo(
    () => [
      { id: 'char-general', label: 'General' },
      {
        id: 'char-spec',
        label: selectedChar.type === 'Quantitative' ? 'Quantitative Data' : 'Catalog',
      },
      { id: 'char-sample', label: 'Sample' },
      { id: 'char-dependent', label: 'Dependent Specs' },
      { id: 'char-admin', label: 'Administrative Data' },
    ],
    [selectedChar.type]
  );

  const { activeSectionId, stickyHeaderRef, registerSection, scrollToSection } =
    useObjectPageScrollSpy({
      sections,
      resetKey: selectedChar.id,
    });

  const planSlug = `${currentPlan.group}-${currentPlan.groupCounter}`;

  return (
    <div className="space-y-5">
      {/* Sticky Object Page Header + Anchor Tab Bar */}
      <div
        ref={stickyHeaderRef}
        className="sticky -top-6 z-20 -mx-6 px-6 pt-5 pb-0 bg-[#1c2228]/95 backdrop-blur border-b border-[#2e3742] shadow-md"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <nav
              aria-label="Object Page Breadcrumb"
              className="flex flex-wrap items-center gap-1.5 text-xs text-[#98A6B5]"
            >
              <button
                type="button"
                onClick={onGoHome}
                className="text-[#4DB1FF] hover:underline"
              >
                Home
              </button>
              <span aria-hidden="true">/</span>
              <button
                type="button"
                onClick={onGoPlan}
                className="text-[#4DB1FF] hover:underline"
              >
                Inspection Plan {planSlug}
              </button>
              <span aria-hidden="true">/</span>
              <button
                type="button"
                onClick={onBack}
                className="text-[#4DB1FF] hover:underline"
              >
                Operations {selectedOp.operationNo}
              </button>
              <span aria-hidden="true">/</span>
              <span className="text-[#EAECEE] font-medium">
                Characteristic {selectedChar.itemNo}
              </span>
            </nav>
            <h1 className="text-xl font-semibold text-white">
              {selectedChar.itemNo} — {selectedChar.description} ({selectedChar.micCode})
            </h1>
            <div className="flex flex-wrap items-center gap-4 text-xs text-[#98A6B5]">
              <span>
                Type:{' '}
                <strong className="text-[#EAECEE]">
                  {selectedChar.type} {selectedChar.type === 'Quantitative' ? '✓' : ''}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Sampling Procedure:{' '}
                <strong className="text-[#EAECEE]">{selectedChar.samplingProcedure}</strong>
              </span>
              <span aria-hidden="true">·</span>
              {selectedChar.type === 'Quantitative' ? (
                <span className="font-mono-num">
                  Spec:{' '}
                  <strong className="text-[#5DC122]">
                    {selectedChar.lowerLimit?.toFixed(2)} .. {selectedChar.upperLimit?.toFixed(2)}{' '}
                    {selectedChar.uom}
                  </strong>{' '}
                  (Target {selectedChar.targetValue?.toFixed(2)})
                </span>
              ) : (
                <span className="font-mono-num">
                  Catalog {selectedChar.catalogType} · Selected Set{' '}
                  <strong className="text-[#4DB1FF]">{selectedChar.selectedSet}</strong> (Plant{' '}
                  {selectedChar.selectedSetPlant})
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!editMode ? (
              <button
                type="button"
                disabled={!canEdit}
                onClick={onEnterEdit}
                className="px-4 py-2 rounded-md bg-[#0070F2] hover:bg-[#1B80F5] disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                {canEdit ? <Edit3 className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                <span>{canEdit ? 'Edit' : 'Read-Only (Engineer Only)'}</span>
              </button>
            ) : (
              <span className="px-3 py-1.5 rounded bg-[#0070F2]/15 border border-[#0070F2]/40 text-xs font-medium text-[#4DB1FF]">
                Editing Draft
              </span>
            )}
          </div>
        </div>

        <FioriAnchorTabBar
          sections={sections}
          activeSectionId={activeSectionId}
          onSelectSection={scrollToSection}
        />
      </div>

      {/* Section 1: General */}
      <section
        ref={registerSection('char-general')}
        className="bg-[#1c2228] border border-[#2e3742] rounded-lg p-6"
      >
        <h2 className="text-sm font-semibold text-white mb-4">General</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          <div>
            <label className="block text-xs text-[#98A6B5] mb-1">Inspection Characteristic</label>
            <div className="font-mono-num text-sm text-white">{selectedChar.itemNo}</div>
          </div>
          <div>
            <label className="block text-xs text-[#98A6B5] mb-1">
              Master Inspection Char. (MIC)
            </label>
            <div className="font-mono-num text-sm text-[#4DB1FF]">{selectedChar.micCode}</div>
          </div>
          <div>
            <label className="block text-xs text-[#98A6B5] mb-1">Short Text</label>
            {editMode ? (
              <input
                type="text"
                value={selectedChar.description}
                onChange={(e) => onUpdateChar((c) => ({ ...c, description: e.target.value }))}
                className="w-full px-3 py-1.5 rounded bg-[#12171c] border border-[#394759] text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
              />
            ) : (
              <div className="text-sm text-white">{selectedChar.description}</div>
            )}
          </div>
          <div>
            <label className="block text-xs text-[#98A6B5] mb-1">Characteristic Type</label>
            <div className="text-sm text-white">
              {selectedChar.type} {selectedChar.type === 'Quantitative' ? '✓' : '(Attribute)'}
            </div>
          </div>
          <div>
            <label className="block text-xs text-[#98A6B5] mb-1">Print Control</label>
            <div className="text-sm text-white">{selectedChar.controlIndicators.printControl}</div>
          </div>
          <div>
            <label className="block text-xs text-[#98A6B5] mb-1">Control Indicators</label>
            <div className="space-y-1.5 text-xs text-[#DCE2E8] mt-1">
              <div className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-[#5DC122]" />
                <span>Required Characteristic</span>
              </div>
              <div className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-[#5DC122]" />
                <span>Sampling Procedure Assigned</span>
              </div>
              <div className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-[#5DC122]" />
                <span>Documentation Required on Rejection</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Quantitative Data or Catalog */}
      <section
        ref={registerSection('char-spec')}
        className="bg-[#1c2228] border border-[#2e3742] rounded-lg p-6"
      >
        <h2 className="text-sm font-semibold text-white mb-4">
          {selectedChar.type === 'Quantitative' ? 'Quantitative Data' : 'Catalog & Selected Set'}
        </h2>
        {selectedChar.type === 'Quantitative' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            <div>
              <label className="block text-xs text-[#98A6B5] mb-1">Lower Specification Limit</label>
              {editMode ? (
                <input
                  type="number"
                  step="0.01"
                  value={selectedChar.lowerLimit ?? 0}
                  onChange={(e) =>
                    onUpdateChar((c) => ({ ...c, lowerLimit: parseFloat(e.target.value) || 0 }))
                  }
                  className="w-full px-3 py-1.5 rounded bg-[#12171c] border border-[#394759] font-mono-num text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
                />
              ) : (
                <div className="font-mono-num text-base font-semibold text-white">
                  {selectedChar.lowerLimit?.toFixed(2)} {selectedChar.uom}
                </div>
              )}
            </div>
            <div>
              <label className="block text-xs text-[#98A6B5] mb-1">Target Value</label>
              {editMode ? (
                <input
                  type="number"
                  step="0.01"
                  value={selectedChar.targetValue ?? 0}
                  onChange={(e) =>
                    onUpdateChar((c) => ({ ...c, targetValue: parseFloat(e.target.value) || 0 }))
                  }
                  className="w-full px-3 py-1.5 rounded bg-[#12171c] border border-[#394759] font-mono-num text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
                />
              ) : (
                <div className="font-mono-num text-base font-semibold text-[#4DB1FF]">
                  {selectedChar.targetValue?.toFixed(2)} {selectedChar.uom}
                </div>
              )}
            </div>
            <div>
              <label className="block text-xs text-[#98A6B5] mb-1">Upper Specification Limit</label>
              {editMode ? (
                <input
                  type="number"
                  step="0.01"
                  value={selectedChar.upperLimit ?? 0}
                  onChange={(e) =>
                    onUpdateChar((c) => ({ ...c, upperLimit: parseFloat(e.target.value) || 0 }))
                  }
                  className="w-full px-3 py-1.5 rounded bg-[#12171c] border border-[#394759] font-mono-num text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
                />
              ) : (
                <div className="font-mono-num text-base font-semibold text-white">
                  {selectedChar.upperLimit?.toFixed(2)} {selectedChar.uom}
                </div>
              )}
            </div>
            <div>
              <label className="block text-xs text-[#98A6B5] mb-1">Decimal Places / UoM</label>
              <div className="font-mono-num text-sm text-white">
                {selectedChar.decimalPlaces ?? 2} decimals · {selectedChar.uom}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div>
                <label className="block text-xs text-[#98A6B5] mb-1">Catalog Type</label>
                <div className="font-mono-num text-sm text-white">
                  {selectedChar.catalogType || '1'} (Characteristic Attributes)
                </div>
              </div>
              <div>
                <label className="block text-xs text-[#98A6B5] mb-1">Selected Set</label>
                <div className="font-mono-num text-sm font-semibold text-[#4DB1FF]">
                  {selectedChar.selectedSet || 'RM01'}
                </div>
              </div>
              <div>
                <label className="block text-xs text-[#98A6B5] mb-1">Selected Set Plant</label>
                <div className="font-mono-num text-sm text-white">
                  {selectedChar.selectedSetPlant || currentPlan.plant} (General Plant - Padukka)
                </div>
              </div>
            </div>

            <div className="border-t border-[#2e3742] pt-4 overflow-x-auto">
              <div className="text-xs font-medium text-[#98A6B5] mb-3">
                Allowed Selected Set Codes ({selectedChar.selectedSet || 'RM01'})
              </div>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[#2e3742] text-xs text-[#98A6B5] text-left">
                    <th className="py-2 pr-4 font-medium">Code</th>
                    <th className="py-2 pr-4 font-medium">Short Text</th>
                    <th className="py-2 font-medium">Code Valuation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#232D3A]">
                  <tr>
                    <td className="py-2.5 pr-4 font-mono-num text-white">GOOD</td>
                    <td className="py-2.5 pr-4 text-[#DCE2E8]">
                      Clear / Translucent (Within Visual Standard)
                    </td>
                    <td className="py-2.5 text-[#5DC122] font-medium">✓ Accepted</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 font-mono-num text-white">NA</td>
                    <td className="py-2.5 pr-4 text-[#DCE2E8]">
                      Not Applicable / Sample Unreadable
                    </td>
                    <td className="py-2.5 text-[#FF5C77] font-medium">✗ Rejected</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 font-mono-num text-white">UNSA</td>
                    <td className="py-2.5 pr-4 text-[#DCE2E8]">
                      Unsatisfactory / Off-Tint Discoloration
                    </td>
                    <td className="py-2.5 text-[#FF5C77] font-medium">✗ Rejected</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* Section 3: Sample */}
      <section
        ref={registerSection('char-sample')}
        className="bg-[#1c2228] border border-[#2e3742] rounded-lg p-6"
      >
        <h2 className="text-sm font-semibold text-white mb-4">Sample</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div>
            <label className="block text-xs text-[#98A6B5] mb-1">Sampling Procedure</label>
            <div className="text-sm font-medium text-white">{selectedChar.samplingProcedure}</div>
          </div>
          <div>
            <label className="block text-xs text-[#98A6B5] mb-1">Sampling Type</label>
            <div className="text-sm text-white">100 (Fixed Sample — 2 PC)</div>
          </div>
          <div>
            <label className="block text-xs text-[#98A6B5] mb-1">Valuation Mode</label>
            <div className="text-sm text-white">
              {selectedChar.type === 'Quantitative'
                ? '400 (Mean Value Within Tolerance Range)'
                : '100 (Attributive Inspection — Nonconforming Units)'}
            </div>
          </div>
        </div>
      </section>

      {/* Section 4: Dependent Specs */}
      <section
        ref={registerSection('char-dependent')}
        className="bg-[#1c2228] border border-[#2e3742] rounded-lg p-6 space-y-3"
      >
        <h2 className="text-sm font-semibold text-white">Dependent Specifications</h2>
        <div className="text-xs text-[#98A6B5]">
          Material- and Supplier-specific specification overrides for Characteristic{' '}
          {selectedChar.itemNo}.
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#2e3742] text-xs text-[#98A6B5] text-left">
                <th className="py-2 pr-4 font-medium">Material</th>
                <th className="py-2 pr-4 font-medium">Plant</th>
                <th className="py-2 pr-4 font-medium">Supplier</th>
                <th className="py-2 font-medium">Specification</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="py-2.5 pr-4 font-mono-num text-white">{currentPlan.materialCode}</td>
                <td className="py-2.5 pr-4 font-mono-num text-[#DCE2E8]">{currentPlan.plant}</td>
                <td className="py-2.5 pr-4 text-[#DCE2E8]">
                  SUP-40012 (Lanka PolyPack Industries)
                </td>
                <td className="py-2.5 font-mono-num text-[#DCE2E8]">
                  {selectedChar.type === 'Quantitative'
                    ? `${selectedChar.lowerLimit?.toFixed(2)} .. ${selectedChar.upperLimit?.toFixed(2)} ${selectedChar.uom}`
                    : `Selected Set ${selectedChar.selectedSet}`}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 5: Administrative Data */}
      <section
        ref={registerSection('char-admin')}
        className="bg-[#1c2228] border border-[#2e3742] rounded-lg p-6"
      >
        <h2 className="text-sm font-semibold text-white mb-4">Administrative Data</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div>
            <label className="block text-xs text-[#98A6B5] mb-1">Created By</label>
            <div className="font-mono-num text-sm text-white">CB9980000011</div>
          </div>
          <div>
            <label className="block text-xs text-[#98A6B5] mb-1">Created On</label>
            <div className="font-mono-num text-sm text-white">{selectedChar.createdOn}</div>
          </div>
          <div>
            <label className="block text-xs text-[#98A6B5] mb-1">Change Number</label>
            <div className="font-mono-num text-sm text-[#98A6B5]">Initial Release (ECN-0001)</div>
          </div>
        </div>
      </section>

      {editMode && (
        <StickyEditFooter planId={currentPlan.id} onSave={onSave} onCancel={onCancel} />
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* LEVEL 3: OPERATIONS 0010 OBJECT PAGE (SAP S/4HANA #InspectionBillOfOperations) */
/* -------------------------------------------------------------------------- */
const OperationObjectPage: React.FC<{
  allPlans: InspectionPlan[];
  currentPlan: InspectionPlan;
  selectedOp: PlanOperation;
  editMode: boolean;
  canEdit: boolean;
  onGoHome: () => void;
  onBack: () => void;
  onEnterEdit: () => void;
  onSave: () => void;
  onCancel: () => void;
  onUpdateOp: (updater: (op: PlanOperation) => PlanOperation) => void;
  onSelectChar: (charId: string) => void;
  onOpenF4: (modal: F4ModalState) => void;
  onNotify: (type: 'success' | 'info' | 'warning', title: string, detail?: string) => void;
}> = ({
  allPlans,
  currentPlan,
  selectedOp,
  editMode,
  canEdit,
  onGoHome,
  onBack,
  onEnterEdit,
  onSave,
  onCancel,
  onUpdateOp,
  onSelectChar,
  onOpenF4,
  onNotify,
}) => {
  const { masterChars } = useQM();
  const sections: AnchorSectionDef[] = useMemo(
    () => [
      { id: 'op-general', label: 'General' },
      { id: 'op-characteristics', label: 'Characteristics' },
      { id: 'op-admin', label: 'Administrative Data' },
    ],
    []
  );

  const { activeSectionId, stickyHeaderRef, registerSection, scrollToSection } =
    useObjectPageScrollSpy({
      sections,
      resetKey: `${currentPlan.id}-${selectedOp.operationNo}`,
    });

  // Row selection for Characteristics toolbar
  const [checkedCharIds, setCheckedCharIds] = useState<string[]>([]);
  // Modals: Create Characteristic, Add Master Inspection Characteristic, Copy from Existing Plans
  const [showCreateCharModal, setShowCreateCharModal] = useState(false);
  const [showAddMicModal, setShowAddMicModal] = useState(false);
  const [showCopyPlansModal, setShowCopyPlansModal] = useState(false);

  // Create Characteristic form state
  const [newCharMic, setNewCharMic] = useState('');
  const [newCharDesc, setNewCharDesc] = useState('');
  const [newCharType, setNewCharType] = useState<'Quantitative' | 'Qualitative'>('Quantitative');
  const [newCharLower, setNewCharLower] = useState('0.00');
  const [newCharTarget, setNewCharTarget] = useState('5.00');
  const [newCharUpper, setNewCharUpper] = useState('10.00');
  const [newCharUom, setNewCharUom] = useState('PC');

  useEffect(() => {
    setCheckedCharIds((prev) => {
      const next = prev.filter((id) => selectedOp.characteristics.some((ch) => ch.id === id));
      return next.length === prev.length ? prev : next;
    });
  }, [selectedOp.characteristics]);

  const planSlug = `${currentPlan.group}-${currentPlan.groupCounter}`;
  const opPlant = selectedOp.plant ?? currentPlan.plant;
  const headerRatio = selectedOp.headerRatio ?? 1;
  const opRatio = selectedOp.opRatio ?? 1;

  const allChecked =
    selectedOp.characteristics.length > 0 &&
    checkedCharIds.length === selectedOp.characteristics.length;

  const toggleAllChars = () => {
    if (allChecked) {
      setCheckedCharIds([]);
    } else {
      setCheckedCharIds(selectedOp.characteristics.map((c) => c.id));
    }
  };

  const toggleCharCheck = (id: string) => {
    setCheckedCharIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const nextCharItemNo = () => {
    const maxNo = selectedOp.characteristics.reduce((acc, ch) => {
      const n = parseInt(ch.itemNo, 10);
      return Number.isFinite(n) ? Math.max(acc, n) : acc;
    }, 0);
    return String(maxNo + 10).padStart(4, '0');
  };

  const handleCreateCustomChar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCharDesc.trim()) return;
    const itemNo = nextCharItemNo();
    const micCode =
      newCharMic.trim().toUpperCase().replace(/\s+/g, '_') || `MIC_${itemNo}`;
    const created: PlanCharacteristic = {
      id: `char-${Date.now()}`,
      itemNo,
      micCode,
      description: newCharDesc.trim(),
      type: newCharType,
      version: '1',
      plant: opPlant,
      ...(newCharType === 'Quantitative'
        ? {
            lowerLimit: parseFloat(newCharLower) || 0,
            targetValue: parseFloat(newCharTarget) || 0,
            upperLimit: parseFloat(newCharUpper) || 10,
            uom: newCharUom || 'PC',
            decimalPlaces: 2,
          }
        : {
            catalogType: '1',
            selectedSet: 'RM01',
            selectedSetPlant: opPlant,
          }),
      samplingProcedure: 'Sampling for RM (Z_TEST_1)',
      controlIndicators: {
        requiredChar: true,
        samplingProc: true,
        singleResults: newCharType === 'Quantitative',
        docuRequired: true,
        printControl: 'Print on ISO COA',
      },
      createdBy: 'CB9980000011',
      createdOn: SAP_KEY_DATE,
    };

    onUpdateOp((op) => ({
      ...op,
      characteristics: [...op.characteristics, created],
    }));
    setShowCreateCharModal(false);
    setNewCharMic('');
    setNewCharDesc('');
    onNotify('success', `Characteristic ${itemNo} (${created.description}) created in draft`);
  };

  const handleAddMasterChar = (mic: MasterInspectionCharacteristic) => {
    const itemNo = nextCharItemNo();
    const added: PlanCharacteristic = {
      id: `char-${Date.now()}-${mic.micCode}`,
      itemNo,
      micCode: mic.micCode,
      description: mic.description,
      type: mic.type,
      version: mic.version || '1',
      plant: mic.plant || opPlant,
      ...(mic.type === 'Quantitative'
        ? {
            lowerLimit: mic.lowerLimit,
            targetValue: mic.targetValue,
            upperLimit: mic.upperLimit,
            uom: mic.uom,
            decimalPlaces: mic.decimalPlaces ?? 2,
          }
        : {
            catalogType: mic.catalogType || '1',
            selectedSet: mic.selectedSet || 'RM01',
            selectedSetPlant: mic.selectedSetPlant || mic.plant || opPlant,
          }),
      samplingProcedure: mic.samplingProcedure,
      controlIndicators: {
        requiredChar: mic.controlIndicators.requiredChar,
        samplingProc: mic.controlIndicators.samplingProcedure,
        singleResults: mic.controlIndicators.singleResults,
        docuRequired: mic.controlIndicators.docuRequired,
        printControl: 'Print on ISO COA',
      },
      createdBy: 'CB9980000011',
      createdOn: SAP_KEY_DATE,
    };

    onUpdateOp((op) => ({
      ...op,
      characteristics: [...op.characteristics, added],
    }));
    setShowAddMicModal(false);
    onNotify('success', `Master Characteristic ${mic.micCode} added as item ${itemNo}`);
  };

  const handleUnlockReference = () => {
    if (checkedCharIds.length === 0) {
      onNotify('info', 'Select at least one characteristic row to unlock reference');
      return;
    }
    onUpdateOp((op) => ({
      ...op,
      characteristics: op.characteristics.map((ch) =>
        checkedCharIds.includes(ch.id) ? { ...ch, referenceUnlocked: true } : ch
      ),
    }));
    onNotify(
      'success',
      `Reference unlocked for ${checkedCharIds.length} characteristic(s)`,
      'Local overrides are now permitted in this Inspection Plan draft.'
    );
  };

  const handleDeleteSelectedChars = () => {
    if (checkedCharIds.length === 0) return;
    const count = checkedCharIds.length;
    onUpdateOp((op) => ({
      ...op,
      characteristics: op.characteristics.filter((ch) => !checkedCharIds.includes(ch.id)),
    }));
    setCheckedCharIds([]);
    onNotify('warning', `Removed ${count} characteristic(s) from Operation ${selectedOp.operationNo}`);
  };

  const handleCopyFromPlan = (sourcePlan: InspectionPlan) => {
    const sourceChars = sourcePlan.operations.flatMap((o) => o.characteristics);
    if (sourceChars.length === 0) {
      onNotify('info', `Plan ${sourcePlan.id} has no characteristics to copy`);
      return;
    }
    if (!editMode && canEdit) {
      onEnterEdit();
    }
    let nextNum = selectedOp.characteristics.reduce((acc, ch) => {
      const n = parseInt(ch.itemNo, 10);
      return Number.isFinite(n) ? Math.max(acc, n) : acc;
    }, 0);

    const copied: PlanCharacteristic[] = sourceChars.map((ch, idx) => {
      nextNum += 10;
      return {
        ...ch,
        id: `char-copy-${Date.now()}-${idx}`,
        itemNo: String(nextNum).padStart(4, '0'),
        plant: opPlant,
        version: ch.version ?? '1',
      };
    });

    onUpdateOp((op) => ({
      ...op,
      characteristics: [...op.characteristics, ...copied],
    }));
    setShowCopyPlansModal(false);
    onNotify(
      'success',
      `Copied ${copied.length} characteristic(s) from Plan ${sourcePlan.id}`,
      'Review items in draft and click Save to persist.'
    );
  };

  const otherPlans = allPlans.filter((p) => p.id !== currentPlan.id);

  return (
    <div className="space-y-5">
      {/* Sticky Operation Header + Breadcrumb + Anchor Tab Bar */}
      <div
        ref={stickyHeaderRef}
        className="sticky -top-6 z-20 -mx-6 px-6 pt-5 pb-0 bg-[#1c2228]/95 backdrop-blur border-b border-[#2e3742] shadow-md"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            {/* Exact SAP S/4HANA Breadcrumb: Home / Inspection Plan 4-1 / Operations 0010 */}
            <nav
              aria-label="Object Page Breadcrumb"
              className="flex flex-wrap items-center gap-1.5 text-xs text-[#98A6B5]"
            >
              <button
                type="button"
                onClick={onGoHome}
                className="text-[#4DB1FF] hover:underline"
              >
                Home
              </button>
              <span aria-hidden="true">/</span>
              <button
                type="button"
                onClick={onBack}
                className="text-[#4DB1FF] hover:underline"
              >
                Inspection Plan {planSlug}
              </button>
              <span aria-hidden="true">/</span>
              <span className="text-[#EAECEE] font-medium">
                Operations {selectedOp.operationNo}
              </span>
            </nav>

            {/* Title: 0010 + Subtitle: Quality Inspection */}
            <div className="flex items-baseline gap-3">
              <h1 className="text-2xl font-semibold text-white font-mono-num leading-tight">
                {selectedOp.operationNo}
              </h1>
              <span className="text-sm text-[#C8D1DB] font-medium">{selectedOp.description}</span>
              {editMode && (
                <span className="px-2 py-0.5 rounded bg-[#0070F2]/20 border border-[#0070F2]/50 text-[11px] font-medium text-[#4DB1FF]">
                  Draft
                </span>
              )}
            </div>

            {/* Metadata Header Line: Group/Group Counter: 4/1 | Plant: 1100 | Key Date: 2026-12-08 */}
            <div className="flex flex-wrap items-center gap-5 pt-1 text-xs text-[#98A6B5]">
              <div>
                <span>Group/Group Counter: </span>
                <strong className="font-mono-num text-[#EAECEE]">{currentPlan.id}</strong>
              </div>
              <div>
                <span>Plant: </span>
                <strong className="font-mono-num text-[#EAECEE]">{opPlant}</strong>
              </div>
              <div>
                <span>Key Date: </span>
                <strong className="font-mono-num text-[#EAECEE]">{SAP_KEY_DATE}</strong>
              </div>
            </div>
          </div>

          {/* Top-right Action Buttons: Copy from Existing Plans + Edit (in Display Mode) */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={!canEdit}
              onClick={() => setShowCopyPlansModal(true)}
              className="px-3.5 py-2 rounded-md border border-[#394759] bg-[#222C38] hover:bg-[#2A3645] disabled:opacity-45 disabled:cursor-not-allowed text-xs font-medium text-[#EAECEE] flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Copy className="w-3.5 h-3.5 text-[#4DB1FF]" />
              <span>Copy from Existing Plans</span>
            </button>
            {!editMode && (
              <button
                type="button"
                disabled={!canEdit}
                onClick={onEnterEdit}
                className="px-4 py-2 rounded-md bg-[#0070F2] hover:bg-[#1B80F5] disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                {canEdit ? <Edit3 className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                <span>{canEdit ? 'Edit' : 'Display Only'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Sticky Anchor Tab Bar: General | Characteristics | Administrative Data */}
        <FioriAnchorTabBar
          sections={sections}
          activeSectionId={activeSectionId}
          onSelectSection={scrollToSection}
        />
      </div>

      {/* SECTION 1: GENERAL (Overview, Standard Values, Conversion of Units of Measure) */}
      <section
        ref={registerSection('op-general')}
        className="bg-[#1c2228] border border-[#2e3742] rounded-lg p-6 space-y-6"
      >
        <h2 className="text-base font-semibold text-white">General</h2>

        {/* Sub-group 1A: Overview */}
        <div className="space-y-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#98A6B5] pb-2 border-b border-[#25303D]">
            Overview
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            <div>
              <label className="block text-xs text-[#98A6B5] mb-1.5">Operation ID</label>
              <div className="h-9 flex items-center font-mono-num text-sm font-semibold text-white">
                {selectedOp.operationNo}
              </div>
            </div>

            <div>
              <label className="block text-xs text-[#98A6B5] mb-1.5">
                Control Key:<span className="text-[#FF5C77] ml-0.5">*</span>
              </label>
              {editMode ? (
                <select
                  value={selectedOp.controlKey}
                  onChange={(e) =>
                    onUpdateOp((op) => ({ ...op, controlKey: e.target.value }))
                  }
                  className="w-full h-9 px-3 rounded bg-[#12171c] border border-[#394759] text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
                >
                  {CONTROL_KEY_OPTIONS.map((opt) => (
                    <option key={opt.code} value={opt.code}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="min-h-9 flex items-center text-sm text-white">
                  {formatControlKey(selectedOp.controlKey)}
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs text-[#98A6B5] mb-1.5">Plant</label>
              {editMode ? (
                <div className="relative flex items-center">
                  <input
                    type="text"
                    value={opPlant}
                    onChange={(e) =>
                      onUpdateOp((op) => ({ ...op, plant: e.target.value }))
                    }
                    className="w-full h-9 pl-3 pr-9 rounded bg-[#12171c] border border-[#394759] font-mono-num text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
                  />
                  <button
                    type="button"
                    title="Value Help: Plant (F4)"
                    onClick={() =>
                      onOpenF4({
                        kind: 'plant',
                        title: 'Select: Plant',
                        onSelect: (val) => onUpdateOp((op) => ({ ...op, plant: val })),
                      })
                    }
                    className="absolute right-1.5 p-1 rounded text-[#8FA3B8] hover:text-[#4DB1FF] hover:bg-[#242F3D]"
                  >
                    <Layers className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="h-9 flex items-center font-mono-num text-sm text-white">
                  {opPlant}
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs text-[#98A6B5] mb-1.5">Description</label>
              {editMode ? (
                <input
                  type="text"
                  value={selectedOp.description}
                  onChange={(e) =>
                    onUpdateOp((op) => ({ ...op, description: e.target.value }))
                  }
                  className="w-full h-9 px-3 rounded bg-[#12171c] border border-[#394759] text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
                />
              ) : (
                <div className="h-9 flex items-center text-sm text-white">
                  {selectedOp.description}
                </div>
              )}
            </div>

            <div className="md:col-span-2 lg:col-span-2">
              <label className="block text-xs text-[#98A6B5] mb-1.5">Work Center</label>
              {editMode ? (
                <div className="relative flex items-center max-w-md">
                  <input
                    type="text"
                    value={selectedOp.workCenter}
                    onChange={(e) =>
                      onUpdateOp((op) => ({ ...op, workCenter: e.target.value }))
                    }
                    placeholder="Select or enter Work Center..."
                    className="w-full h-9 pl-3 pr-9 rounded bg-[#12171c] border border-[#394759] text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
                  />
                  <button
                    type="button"
                    title="Value Help: Work Center (F4)"
                    onClick={() =>
                      onOpenF4({
                        kind: 'workCenter',
                        title: 'Select: Work Center',
                        onSelect: (val) => onUpdateOp((op) => ({ ...op, workCenter: val })),
                      })
                    }
                    className="absolute right-1.5 p-1 rounded text-[#8FA3B8] hover:text-[#4DB1FF] hover:bg-[#242F3D]"
                  >
                    <Layers className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="h-9 flex items-center text-sm text-white">
                  {selectedOp.workCenter || '—'}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Sub-group 1B: Standard Values */}
        <div className="space-y-4 pt-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#98A6B5] pb-2 border-b border-[#25303D]">
            Standard Values
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div>
              <label className="block text-xs text-[#98A6B5] mb-1.5">
                Base Quantity:<span className="text-[#FF5C77] ml-0.5">*</span>
              </label>
              {editMode ? (
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    value={selectedOp.baseQty}
                    onChange={(e) =>
                      onUpdateOp((op) => ({
                        ...op,
                        baseQty: Math.max(1, parseFloat(e.target.value) || 1),
                      }))
                    }
                    className="w-28 h-9 px-3 rounded bg-[#12171c] border border-[#394759] font-mono-num text-sm text-right text-white focus:border-[#4DB1FF] focus:outline-none"
                  />
                  <div className="relative flex items-center w-28">
                    <input
                      type="text"
                      value={selectedOp.uom}
                      onChange={(e) =>
                        onUpdateOp((op) => ({ ...op, uom: e.target.value.toUpperCase() }))
                      }
                      className="w-full h-9 pl-3 pr-8 rounded bg-[#12171c] border border-[#394759] font-mono-num text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
                    />
                    <button
                      type="button"
                      title="Value Help: Unit of Measure (F4)"
                      onClick={() =>
                        onOpenF4({
                          kind: 'uom',
                          title: 'Select: Unit of Measure',
                          onSelect: (val) => onUpdateOp((op) => ({ ...op, uom: val })),
                        })
                      }
                      className="absolute right-1 p-1 rounded text-[#8FA3B8] hover:text-[#4DB1FF] hover:bg-[#242F3D]"
                    >
                      <Layers className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="h-9 flex items-center font-mono-num text-sm font-medium text-white">
                  {selectedOp.baseQty} {selectedOp.uom}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Sub-group 1C: Conversion of Units of Measure */}
        <div className="space-y-4 pt-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#98A6B5] pb-2 border-b border-[#25303D]">
            Conversion of Units of Measure
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            <div>
              <label className="block text-xs text-[#98A6B5] mb-1.5">Header</label>
              {editMode ? (
                <input
                  type="number"
                  min={1}
                  value={headerRatio}
                  onChange={(e) => {
                    const val = Math.max(1, parseInt(e.target.value, 10) || 1);
                    onUpdateOp((op) => ({
                      ...op,
                      headerRatio: val,
                      headerToOpRatio: `Header ${val} : Operation ${op.opRatio ?? 1}`,
                    }));
                  }}
                  className="w-32 h-9 px-3 rounded bg-[#12171c] border border-[#394759] font-mono-num text-sm text-right text-white focus:border-[#4DB1FF] focus:outline-none"
                />
              ) : (
                <div className="h-9 flex items-center font-mono-num text-sm text-white">
                  {headerRatio} <span className="text-[#98A6B5] ml-1.5 text-xs">({currentPlan.uom})</span>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs text-[#98A6B5] mb-1.5">Operation</label>
              {editMode ? (
                <input
                  type="number"
                  min={1}
                  value={opRatio}
                  onChange={(e) => {
                    const val = Math.max(1, parseInt(e.target.value, 10) || 1);
                    onUpdateOp((op) => ({
                      ...op,
                      opRatio: val,
                      headerToOpRatio: `Header ${op.headerRatio ?? 1} : Operation ${val}`,
                    }));
                  }}
                  className="w-32 h-9 px-3 rounded bg-[#12171c] border border-[#394759] font-mono-num text-sm text-right text-white focus:border-[#4DB1FF] focus:outline-none"
                />
              ) : (
                <div className="h-9 flex items-center font-mono-num text-sm text-white">
                  {opRatio} <span className="text-[#98A6B5] ml-1.5 text-xs">({selectedOp.uom})</span>
                </div>
              )}
            </div>

            <div className="flex items-end pb-2 text-xs text-[#98A6B5]">
              Ratio:{' '}
              <span className="font-mono-num text-[#4DB1FF] ml-1.5 font-medium">
                {headerRatio} {currentPlan.uom} = {opRatio} {selectedOp.uom}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: CHARACTERISTICS (Items (2)) */}
      <section
        ref={registerSection('op-characteristics')}
        className="bg-[#1c2228] border border-[#2e3742] rounded-lg overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-[#2e3742] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-white">Characteristics</h2>
            <div className="text-xs text-[#98A6B5] mt-0.5">
              Items ({selectedOp.characteristics.length})
            </div>
          </div>

          {/* SAP S/4HANA Toolbar: Create | Add | Unlock Reference | Delete */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!editMode}
              onClick={() => setShowCreateCharModal(true)}
              title={editMode ? 'Create custom inspection characteristic' : 'Switch to Edit mode to create'}
              className="px-3 py-1.5 rounded border border-[#394759] bg-[#222C38] hover:bg-[#2A3645] disabled:opacity-40 disabled:cursor-not-allowed text-xs font-medium text-[#EAECEE] flex items-center gap-1.5 transition-colors"
            >
              <Plus className="w-3.5 h-3.5 text-[#4DB1FF]" />
              <span>Create</span>
            </button>
            <button
              type="button"
              disabled={!editMode}
              onClick={() => setShowAddMicModal(true)}
              title={editMode ? 'Add from Master Inspection Characteristics' : 'Switch to Edit mode to add'}
              className="px-3 py-1.5 rounded border border-[#394759] bg-[#222C38] hover:bg-[#2A3645] disabled:opacity-40 disabled:cursor-not-allowed text-xs font-medium text-[#EAECEE] flex items-center gap-1.5 transition-colors"
            >
              <Plus className="w-3.5 h-3.5 text-[#5DC122]" />
              <span>Add</span>
            </button>
            <button
              type="button"
              disabled={!editMode || checkedCharIds.length === 0}
              onClick={handleUnlockReference}
              title="Unlock Master Inspection Characteristic reference"
              className="px-3 py-1.5 rounded border border-[#394759] bg-[#222C38] hover:bg-[#2A3645] disabled:opacity-40 disabled:cursor-not-allowed text-xs font-medium text-[#EAECEE] flex items-center gap-1.5 transition-colors"
            >
              <Unlock className="w-3.5 h-3.5 text-[#F5A623]" />
              <span>Unlock Reference</span>
            </button>
            <button
              type="button"
              disabled={!editMode || checkedCharIds.length === 0}
              onClick={handleDeleteSelectedChars}
              title="Delete selected characteristics"
              className="px-3 py-1.5 rounded border border-[#5A2D36] bg-[#361D24] hover:bg-[#49242E] disabled:opacity-40 disabled:cursor-not-allowed text-xs font-medium text-[#FF8CA0] flex items-center gap-1.5 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#161c22] border-b border-[#2e3742] text-xs text-[#98A6B5] text-left">
                <th className="pl-5 pr-2 py-3 w-10">
                  <input
                    type="checkbox"
                    checked={allChecked}
                    onChange={toggleAllChars}
                    aria-label="Select all characteristics"
                    className="rounded border-[#46566A] bg-[#12171c] accent-[#0070F2] cursor-pointer"
                  />
                </th>
                <th className="px-4 py-3 font-medium">Inspection Characteristic</th>
                <th className="px-4 py-3 font-medium">Master Inspection Characteristic</th>
                <th className="px-4 py-3 font-medium">Version</th>
                <th className="px-4 py-3 font-medium">Plant</th>
                <th className="px-4 py-3 font-medium text-center">Quantitative</th>
                <th className="px-4 py-3 w-12 text-right font-medium" aria-label="Navigation"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#25303D]">
              {selectedOp.characteristics.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-sm text-[#98A6B5]">
                    No characteristics assigned to Operation {selectedOp.operationNo}. Use{' '}
                    <strong>Create</strong> or <strong>Add</strong> in Edit Mode to assign
                    characteristics.
                  </td>
                </tr>
              ) : (
                selectedOp.characteristics.map((ch) => {
                  const isChecked = checkedCharIds.includes(ch.id);
                  const isQuant = ch.type === 'Quantitative';
                  return (
                    <tr
                      key={ch.id}
                      onClick={() => {
                        if (!editMode) onSelectChar(ch.id);
                      }}
                      className={`hover:bg-[#222C38] transition-colors ${
                        !editMode ? 'cursor-pointer' : ''
                      } ${isChecked ? 'bg-[#0070F2]/10' : ''}`}
                    >
                      <td
                        className="pl-5 pr-2 py-3.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleCharCheck(ch.id)}
                          aria-label={`Select characteristic ${ch.itemNo}`}
                          className="rounded border-[#46566A] bg-[#12171c] accent-[#0070F2] cursor-pointer"
                        />
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono-num font-semibold text-[#4DB1FF]">
                            {ch.itemNo}
                          </span>
                          {editMode && ch.referenceUnlocked ? (
                            <input
                              type="text"
                              value={ch.description}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) =>
                                onUpdateOp((op) => ({
                                  ...op,
                                  characteristics: op.characteristics.map((item) =>
                                    item.id === ch.id
                                      ? { ...item, description: e.target.value }
                                      : item
                                  ),
                                }))
                              }
                              className="h-8 px-2.5 rounded bg-[#12171c] border border-[#394759] text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
                            />
                          ) : (
                            <span className="font-medium text-white">{ch.description}</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <span className="font-mono-num text-[#EAECEE]">{ch.micCode}</span>
                          {ch.referenceUnlocked && (
                            <span className="text-[11px] text-[#F5A623] font-medium">
                              (Ref. Unlocked)
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-mono-num text-[#DCE2E8]">
                        {ch.version ?? '1'}
                      </td>
                      <td className="px-4 py-3.5 font-mono-num text-[#DCE2E8]">
                        {ch.plant ?? opPlant}
                      </td>
                      <td
                        className="px-4 py-3.5 text-center"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          checked={isQuant}
                          disabled={!editMode}
                          onChange={(e) => {
                            const nextQuant = e.target.checked;
                            onUpdateOp((op) => ({
                              ...op,
                              characteristics: op.characteristics.map((item) =>
                                item.id === ch.id
                                  ? {
                                      ...item,
                                      type: nextQuant ? 'Quantitative' : 'Qualitative',
                                      ...(nextQuant && item.lowerLimit === undefined
                                        ? { lowerLimit: 0, targetValue: 5, upperLimit: 10, uom: 'PC' }
                                        : {}),
                                      ...(!nextQuant && !item.selectedSet
                                        ? {
                                            catalogType: '1',
                                            selectedSet: 'RM01',
                                            selectedSetPlant: opPlant,
                                          }
                                        : {}),
                                    }
                                  : item
                              ),
                            }));
                          }}
                          aria-label={`Quantitative indicator for ${ch.description}`}
                          className="w-4 h-4 rounded border-[#46566A] bg-[#12171c] accent-[#0070F2] disabled:opacity-80 cursor-pointer disabled:cursor-default"
                        />
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <button
                          type="button"
                          title="Navigation (Enter)"
                          aria-label={`Navigation (Enter) to Characteristic ${ch.itemNo}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectChar(ch.id);
                          }}
                          className="inline-flex items-center justify-center w-8 h-8 rounded hover:bg-[#2B3747] text-[#8FA3B8] hover:text-[#4DB1FF] transition-colors"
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
      </section>

      {/* SECTION 3: ADMINISTRATIVE DATA */}
      <section
        ref={registerSection('op-admin')}
        className="bg-[#1c2228] border border-[#2e3742] rounded-lg p-6"
      >
        <h2 className="text-base font-semibold text-white mb-4">Administrative Data</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 text-sm">
          <div>
            <div className="text-xs text-[#98A6B5]">Valid-From Date</div>
            <div className="font-mono-num text-white mt-1">
              {currentPlan.validFrom || '2026-07-04'}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#98A6B5]">Valid-To Date</div>
            <div className="font-mono-num text-white mt-1">9999-12-31</div>
          </div>
          <div>
            <div className="text-xs text-[#98A6B5]">Created On</div>
            <div className="font-mono-num text-white mt-1">
              {currentPlan.createdOn || '2026-07-04'}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#98A6B5]">Changed On</div>
            <div className="font-mono-num text-white mt-1">
              {currentPlan.changedOn || '2026-07-04'}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#98A6B5]">Created By</div>
            <div className="font-mono-num text-white mt-1">CB9980000011</div>
          </div>
          <div>
            <div className="text-xs text-[#98A6B5]">Changed By</div>
            <div className="font-mono-num text-white mt-1">CB9980000011</div>
          </div>
        </div>
      </section>

      {/* STICKY BOTTOM SAVE / CANCEL FOOTER IN EDIT MODE */}
      {editMode && (
        <StickyEditFooter planId={currentPlan.id} onSave={onSave} onCancel={onCancel} />
      )}

      {/* MODAL: CREATE CUSTOM CHARACTERISTIC */}
      {showCreateCharModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setShowCreateCharModal(false)}
        >
          <form
            onSubmit={handleCreateCustomChar}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-[#1c2228] border border-[#324050] rounded-lg shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 bg-[#161c22] border-b border-[#2e3742] flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">
                Create Inspection Characteristic (Operation {selectedOp.operationNo})
              </h3>
              <button
                type="button"
                onClick={() => setShowCreateCharModal(false)}
                className="p-1 rounded text-[#98A6B5] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-[#98A6B5] mb-1">
                    Master Inspection Char. Code
                  </label>
                  <input
                    type="text"
                    value={newCharMic}
                    onChange={(e) => setNewCharMic(e.target.value)}
                    placeholder="e.g. MELT_FLOW"
                    className="w-full h-9 px-3 rounded bg-[#12171c] border border-[#394759] font-mono-num text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#98A6B5] mb-1">
                    Characteristic Type
                  </label>
                  <select
                    value={newCharType}
                    onChange={(e) =>
                      setNewCharType(e.target.value as 'Quantitative' | 'Qualitative')
                    }
                    className="w-full h-9 px-3 rounded bg-[#12171c] border border-[#394759] text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
                  >
                    <option value="Quantitative">Quantitative</option>
                    <option value="Qualitative">Qualitative</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs text-[#98A6B5] mb-1">
                  Short Text <span className="text-[#FF5C77]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={newCharDesc}
                  onChange={(e) => setNewCharDesc(e.target.value)}
                  placeholder="e.g. Melt Flow Index (190°C / 2.16kg)"
                  className="w-full h-9 px-3 rounded bg-[#12171c] border border-[#394759] text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
                />
              </div>
              {newCharType === 'Quantitative' && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs text-[#98A6B5] mb-1">Lower Limit</label>
                    <input
                      type="number"
                      step="0.01"
                      value={newCharLower}
                      onChange={(e) => setNewCharLower(e.target.value)}
                      className="w-full h-9 px-2.5 rounded bg-[#12171c] border border-[#394759] font-mono-num text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#98A6B5] mb-1">Target</label>
                    <input
                      type="number"
                      step="0.01"
                      value={newCharTarget}
                      onChange={(e) => setNewCharTarget(e.target.value)}
                      className="w-full h-9 px-2.5 rounded bg-[#12171c] border border-[#394759] font-mono-num text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#98A6B5] mb-1">Upper Limit</label>
                    <input
                      type="number"
                      step="0.01"
                      value={newCharUpper}
                      onChange={(e) => setNewCharUpper(e.target.value)}
                      className="w-full h-9 px-2.5 rounded bg-[#12171c] border border-[#394759] font-mono-num text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#98A6B5] mb-1">UoM</label>
                    <input
                      type="text"
                      value={newCharUom}
                      onChange={(e) => setNewCharUom(e.target.value)}
                      className="w-full h-9 px-2.5 rounded bg-[#12171c] border border-[#394759] font-mono-num text-sm text-white"
                    />
                  </div>
                </div>
              )}
            </div>
            <div className="px-5 py-3 bg-[#161c22] border-t border-[#2e3742] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCreateCharModal(false)}
                className="px-3.5 py-1.5 rounded border border-[#394759] text-xs text-[#DCE2E8] hover:bg-[#242F3D]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded bg-[#0070F2] hover:bg-[#1B80F5] text-xs font-medium text-white"
              >
                Create Characteristic
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: ADD FROM MASTER INSPECTION CHARACTERISTICS */}
      {showAddMicModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setShowAddMicModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-[#1c2228] border border-[#324050] rounded-lg shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 bg-[#161c22] border-b border-[#2e3742] flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-white">
                  Add Master Inspection Characteristic (Plant {opPlant})
                </h3>
                <p className="text-xs text-[#98A6B5] mt-0.5">
                  Click any catalog MIC below to append it to Operation {selectedOp.operationNo}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddMicModal(false)}
                className="p-1 rounded text-[#98A6B5] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-[#161c22] border-b border-[#2e3742] text-xs text-[#98A6B5] text-left">
                    <th className="px-5 py-2.5 font-medium">MIC Code</th>
                    <th className="px-4 py-2.5 font-medium">Description</th>
                    <th className="px-4 py-2.5 font-medium">Type</th>
                    <th className="px-4 py-2.5 font-medium">Specification</th>
                    <th className="px-4 py-2.5 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#25303D]">
                  {masterChars.map((mic) => (
                    <tr key={mic.id} className="hover:bg-[#222C38]">
                      <td className="px-5 py-3 font-mono-num font-semibold text-[#4DB1FF]">
                        {mic.micCode}
                      </td>
                      <td className="px-4 py-3 text-white">{mic.description}</td>
                      <td className="px-4 py-3 text-[#DCE2E8]">{mic.type}</td>
                      <td className="px-4 py-3 font-mono-num text-xs text-[#98A6B5]">
                        {mic.type === 'Quantitative'
                          ? `${mic.lowerLimit} .. ${mic.upperLimit} ${mic.uom}`
                          : `Catalog ${mic.catalogType} · Set ${mic.selectedSet}`}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleAddMasterChar(mic)}
                          className="px-3 py-1 rounded bg-[#0070F2] hover:bg-[#1B80F5] text-xs font-medium text-white"
                        >
                          Add
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-5 py-3 bg-[#161c22] border-t border-[#2e3742] flex justify-end">
              <button
                type="button"
                onClick={() => setShowAddMicModal(false)}
                className="px-3.5 py-1.5 rounded border border-[#394759] text-xs text-[#DCE2E8] hover:bg-[#242F3D]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: COPY FROM EXISTING PLANS */}
      {showCopyPlansModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setShowCopyPlansModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-[#1c2228] border border-[#324050] rounded-lg shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 bg-[#161c22] border-b border-[#2e3742] flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-white">Copy from Existing Plans</h3>
                <p className="text-xs text-[#98A6B5] mt-0.5">
                  Select a reference Inspection Plan to copy its characteristics into Operation{' '}
                  {selectedOp.operationNo}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCopyPlansModal(false)}
                className="p-1 rounded text-[#98A6B5] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-[#161c22] border-b border-[#2e3742] text-xs text-[#98A6B5] text-left">
                    <th className="px-5 py-2.5 font-medium">Group / Counter</th>
                    <th className="px-4 py-2.5 font-medium">Description</th>
                    <th className="px-4 py-2.5 font-medium">Plant</th>
                    <th className="px-4 py-2.5 font-medium text-right">Characteristics</th>
                    <th className="px-4 py-2.5 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#25303D]">
                  {otherPlans.map((p) => {
                    const charCount = p.operations.reduce(
                      (sum, o) => sum + o.characteristics.length,
                      0
                    );
                    return (
                      <tr key={p.id} className="hover:bg-[#222C38]">
                        <td className="px-5 py-3 font-mono-num font-semibold text-[#4DB1FF]">
                          {p.id}
                        </td>
                        <td className="px-4 py-3 text-white">{p.description}</td>
                        <td className="px-4 py-3 font-mono-num text-[#DCE2E8]">{p.plant}</td>
                        <td className="px-4 py-3 text-right font-mono-num text-[#DCE2E8]">
                          {charCount}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleCopyFromPlan(p)}
                            className="px-3 py-1 rounded bg-[#0070F2] hover:bg-[#1B80F5] text-xs font-medium text-white"
                          >
                            Copy Characteristics
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="px-5 py-3 bg-[#161c22] border-t border-[#2e3742] flex justify-end">
              <button
                type="button"
                onClick={() => setShowCopyPlansModal(false)}
                className="px-3.5 py-1.5 rounded border border-[#394759] text-xs text-[#DCE2E8] hover:bg-[#242F3D]"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* LEVEL 2: INSPECTION PLAN OBJECT PAGE (SAP S/4HANA #InspectionBillOfOperations) */
/* -------------------------------------------------------------------------- */
const extractLeadingCode = (value: string): string => {
  const trimmed = (value || '').trim();
  const match = trimmed.match(/^([^\s(]+)/);
  return match ? match[1] : trimmed;
};

const FioriCodeDropdown: React.FC<{
  value: string;
  options: { code: string; canonical: string; desc: string }[];
  onChange: (canonical: string) => void;
  ariaLabel: string;
}> = ({ value, options, onChange, ariaLabel }) => {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const displayCode = extractLeadingCode(value);

  return (
    <div className="relative" ref={wrapRef}>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="w-full h-8 px-2.5 rounded bg-[#12171c] border border-[#3a4654] hover:border-[#4DB1FF]/70 focus:border-[#4DB1FF] focus:outline-none text-xs text-white flex items-center justify-between transition-colors"
      >
        <span className="font-mono-num">{displayCode}</span>
        <ChevronDown className="w-3.5 h-3.5 text-[#8FA3B8] shrink-0" />
      </button>
      {open && (
        <div className="absolute left-0 right-0 mt-1 bg-[#1c2228] border border-[#3a4654] rounded-md shadow-2xl py-1 z-40">
          {options.map((opt) => {
            const selected = opt.code === displayCode || opt.canonical === value;
            return (
              <button
                key={opt.code}
                type="button"
                onClick={() => {
                  onChange(opt.canonical);
                  setOpen(false);
                }}
                className={`w-full px-3 py-1.5 text-left text-xs flex items-center justify-between gap-2 transition-colors ${
                  selected
                    ? 'bg-[#0070F2]/20 text-[#4DB1FF] font-medium'
                    : 'text-[#DCE2E8] hover:bg-[#242d37]'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span className="font-mono-num font-semibold shrink-0">{opt.code}</span>
                  <span className="text-[#98A6B5] truncate">{opt.desc}</span>
                </span>
                {selected && <Check className="w-3.5 h-3.5 text-[#4DB1FF] shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

const PlanDetailObjectPage: React.FC<{
  allPlans: InspectionPlan[];
  currentPlan: InspectionPlan;
  draftPlan: InspectionPlan | null;
  setDraftPlan: React.Dispatch<React.SetStateAction<InspectionPlan | null>>;
  editMode: boolean;
  canEdit: boolean;
  onBack: () => void;
  onEnterEdit: () => void;
  onSave: () => void;
  onCancel: () => void;
  onSelectOp: (opNo: string) => void;
  onOpenMaterialMaster: () => void;
  onOpenF4: (modal: F4ModalState) => void;
  onNotify: (type: 'success' | 'info' | 'warning', title: string, detail?: string) => void;
}> = ({
  allPlans,
  currentPlan,
  draftPlan,
  setDraftPlan,
  editMode,
  canEdit,
  onBack,
  onEnterEdit,
  onSave,
  onCancel,
  onSelectOp,
  onOpenMaterialMaster,
  onOpenF4,
  onNotify,
}) => {
  // Plain SAP Anchor Bar labels — NO item counts
  const sections: AnchorSectionDef[] = useMemo(
    () => [
      { id: 'plan-general', label: 'General' },
      { id: 'plan-material', label: 'Material Assignment' },
      { id: 'plan-operations', label: 'Operations' },
      { id: 'plan-attachments', label: 'Attachments' },
      { id: 'plan-admin', label: 'Administrative Data' },
    ],
    []
  );

  const { activeSectionId, stickyHeaderRef, registerSection, scrollToSection } =
    useObjectPageScrollSpy({
      sections,
      resetKey: currentPlan.id,
    });

  // Object Page header states (Collapse, Pin, Key Date, Share, Copy from Existing Plans)
  const [headerCollapsed, setHeaderCollapsed] = useState(false);
  const [headerPinned, setHeaderPinned] = useState(true);
  const [keyDate, setKeyDate] = useState(SAP_KEY_DATE);
  const [showKeyDateModal, setShowKeyDateModal] = useState(false);
  const [pendingKeyDate, setPendingKeyDate] = useState(SAP_KEY_DATE);
  const [shareOpen, setShareOpen] = useState(false);
  const shareMenuRef = useRef<HTMLDivElement>(null);
  const [showCopyPlansModal, setShowCopyPlansModal] = useState(false);

  // Lot Size To formatted input text (displays "99,999,999")
  const [lotSizeToInput, setLotSizeToInput] = useState<string>(
    currentPlan.lotSizeTo.toLocaleString('en-US')
  );
  useEffect(() => {
    setLotSizeToInput(currentPlan.lotSizeTo.toLocaleString('en-US'));
  }, [currentPlan.id, currentPlan.lotSizeTo, editMode]);

  // Material Assignment selection & modals
  const [checkedMatIdxs, setCheckedMatIdxs] = useState<number[]>([]);
  const [showCreateMatModal, setShowCreateMatModal] = useState(false);
  const [showAddMatModal, setShowAddMatModal] = useState(false);
  const [newMatCode, setNewMatCode] = useState('');
  const [newMatDesc, setNewMatDesc] = useState('');
  const [newMatPlant, setNewMatPlant] = useState(currentPlan.plant);
  const [newMatSupplier, setNewMatSupplier] = useState('');
  const [newMatCustomer, setNewMatCustomer] = useState('');
  const [matCompact, setMatCompact] = useState(false);

  // Operations selection & settings
  const [checkedOps, setCheckedOps] = useState<string[]>([]);
  const [opCompact, setOpCompact] = useState(false);

  // Close Share dropdown on outside click
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (shareMenuRef.current && !shareMenuRef.current.contains(e.target as Node)) {
        setShareOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  useEffect(() => {
    setCheckedOps((prev) => {
      const next = prev.filter((opNo) => currentPlan.operations.some((o) => o.operationNo === opNo));
      return next.length === prev.length ? prev : next;
    });
  }, [currentPlan.operations]);

  useEffect(() => {
    setCheckedMatIdxs((prev) => {
      const next = prev.filter((idx) => idx < currentPlan.materialAssignments.length);
      return next.length === prev.length ? prev : next;
    });
  }, [currentPlan.materialAssignments.length]);

  const updateMaterialRow = (
    rowIdx: number,
    updater: (row: MaterialAssignmentRow) => MaterialAssignmentRow
  ) => {
    setDraftPlan((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        materialAssignments: prev.materialAssignments.map((r, i) =>
          i === rowIdx ? updater(r) : r
        ),
      };
    });
  };

  const handleCreateMaterialSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftPlan || !newMatCode.trim()) return;
    const row: MaterialAssignmentRow = {
      materialCode: newMatCode.trim().toUpperCase(),
      materialDesc: newMatDesc.trim() || newMatCode.trim().toUpperCase(),
      plant: newMatPlant.trim() || draftPlan.plant,
      supplier: newMatSupplier.trim(),
      customer: newMatCustomer.trim(),
    };
    setDraftPlan({
      ...draftPlan,
      materialAssignments: [...draftPlan.materialAssignments, row],
    });
    setShowCreateMatModal(false);
    setNewMatCode('');
    setNewMatDesc('');
    setNewMatSupplier('');
    setNewMatCustomer('');
    onNotify('success', `Material ${row.materialCode} assigned in draft`);
  };

  const handleAddCatalogMaterial = (mat: { code: string; desc: string; plant: string }) => {
    if (!draftPlan) return;
    const exists = draftPlan.materialAssignments.some(
      (m) => m.materialCode === mat.code && m.plant === mat.plant
    );
    if (exists) {
      onNotify('info', `Material ${mat.code} (Plant ${mat.plant}) is already assigned`);
      return;
    }
    setDraftPlan({
      ...draftPlan,
      materialAssignments: [
        ...draftPlan.materialAssignments,
        {
          materialCode: mat.code,
          materialDesc: mat.desc,
          plant: mat.plant,
          supplier: '',
          customer: '',
        },
      ],
    });
    setShowAddMatModal(false);
    onNotify('success', `Material ${mat.code} added to Material Assignment`);
  };

  const handleDeleteSelectedMaterials = () => {
    if (!draftPlan || checkedMatIdxs.length === 0) return;
    const count = checkedMatIdxs.length;
    setDraftPlan({
      ...draftPlan,
      materialAssignments: draftPlan.materialAssignments.filter(
        (_, i) => !checkedMatIdxs.includes(i)
      ),
    });
    setCheckedMatIdxs([]);
    onNotify('warning', `Removed ${count} material assignment(s) from draft`);
  };

  const handleCopySelectedMaterials = () => {
    if (!draftPlan) return;
    if (checkedMatIdxs.length === 0) {
      onNotify('info', 'Select a material assignment row to copy');
      return;
    }
    const clones = checkedMatIdxs
      .map((i) => draftPlan.materialAssignments[i])
      .filter(Boolean)
      .map((row) => ({ ...row }));
    setDraftPlan({
      ...draftPlan,
      materialAssignments: [...draftPlan.materialAssignments, ...clones],
    });
    setCheckedMatIdxs([]);
    onNotify('success', `Copied ${clones.length} material assignment row(s) in draft`);
  };

  const updateOperationField = (
    opNo: string,
    updater: (op: PlanOperation) => PlanOperation
  ) => {
    setDraftPlan((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        operations: prev.operations.map((o) =>
          o.operationNo === opNo ? updater(o) : o
        ),
      };
    });
  };

  const handleAddOperation = () => {
    if (!draftPlan) return;
    const maxNo = draftPlan.operations.reduce((acc, o) => {
      const n = parseInt(o.operationNo, 10);
      return Number.isFinite(n) ? Math.max(acc, n) : acc;
    }, 0);
    const nextOpNo = String(maxNo + 10).padStart(4, '0');
    const newOp: PlanOperation = {
      operationNo: nextOpNo,
      controlKey: 'QM01',
      description: 'Quality Inspection',
      plant: draftPlan.plant,
      workCenter: 'QCLAB-01 (Padukka Central QC Lab)',
      baseQty: 1,
      uom: draftPlan.uom || 'PC',
      headerRatio: 1,
      opRatio: 1,
      headerToOpRatio: 'Header 1 : Operation 1',
      characteristics: [],
    };
    setDraftPlan({
      ...draftPlan,
      operations: [...draftPlan.operations, newOp],
    });
    onNotify('success', `Operation ${nextOpNo} added to Plan ${draftPlan.id} draft`);
  };

  const handleCopySelectedOps = () => {
    if (!draftPlan) return;
    if (checkedOps.length === 0) {
      onNotify('info', 'Select an operation row to copy');
      return;
    }
    let maxNo = draftPlan.operations.reduce((acc, o) => {
      const n = parseInt(o.operationNo, 10);
      return Number.isFinite(n) ? Math.max(acc, n) : acc;
    }, 0);
    const clones: PlanOperation[] = checkedOps
      .map((opNo) => draftPlan.operations.find((o) => o.operationNo === opNo))
      .filter((o): o is PlanOperation => Boolean(o))
      .map((src) => {
        maxNo += 10;
        const clonedOpNo = String(maxNo).padStart(4, '0');
        return {
          ...JSON.parse(JSON.stringify(src)),
          operationNo: clonedOpNo,
        };
      });
    setDraftPlan({
      ...draftPlan,
      operations: [...draftPlan.operations, ...clones],
    });
    setCheckedOps([]);
    onNotify('success', `Copied ${clones.length} operation(s) in draft`);
  };

  const handleDeleteSelectedOps = () => {
    if (!draftPlan || checkedOps.length === 0) return;
    if (draftPlan.operations.length - checkedOps.length < 1) {
      onNotify('warning', 'Inspection Plan must retain at least one operation');
      return;
    }
    const count = checkedOps.length;
    setDraftPlan({
      ...draftPlan,
      operations: draftPlan.operations.filter((o) => !checkedOps.includes(o.operationNo)),
    });
    setCheckedOps([]);
    onNotify('warning', `Deleted ${count} operation(s) from draft`);
  };

  const handleCopyFromExistingPlan = (sourcePlan: InspectionPlan) => {
    if (!draftPlan) return;
    let maxNo = draftPlan.operations.reduce((acc, o) => {
      const n = parseInt(o.operationNo, 10);
      return Number.isFinite(n) ? Math.max(acc, n) : acc;
    }, 0);
    const copiedOps: PlanOperation[] = sourcePlan.operations.map((op) => {
      maxNo += 10;
      return {
        ...JSON.parse(JSON.stringify(op)),
        operationNo: String(maxNo).padStart(4, '0'),
        plant: draftPlan.plant,
      };
    });
    setDraftPlan({
      ...draftPlan,
      operations: [...draftPlan.operations, ...copiedOps],
    });
    setShowCopyPlansModal(false);
    onNotify(
      'success',
      `Copied ${copiedOps.length} operation(s) from Plan ${sourcePlan.id}`,
      'Review items in draft and click Save to persist.'
    );
  };

  const handleUploadAttachment = () => {
    if (!draftPlan) return;
    const nextNum = draftPlan.attachments.length + 1;
    const newAtt = {
      name: `QC-SPEC-${draftPlan.materialCode || draftPlan.group}-Rev0${nextNum}.pdf`,
      type: 'PDF Document',
      size: '340 KB',
      uploadedBy: 'CB9980000011',
      date: keyDate,
    };
    setDraftPlan({
      ...draftPlan,
      attachments: [...draftPlan.attachments, newAtt],
    });
    onNotify('success', `Attached ${newAtt.name} to draft`);
  };

  const catalogMaterials = useMemo(() => {
    const map = new Map<string, { code: string; desc: string; plant: string }>();
    allPlans.forEach((p) => {
      if (p.materialCode && !map.has(p.materialCode)) {
        map.set(p.materialCode, {
          code: p.materialCode,
          desc: p.materialDesc,
          plant: p.plant,
        });
      }
    });
    return Array.from(map.values());
  }, [allPlans]);

  const otherPlans = useMemo(
    () => allPlans.filter((p) => p.id !== currentPlan.id),
    [allPlans, currentPlan.id]
  );

  const allMatsChecked =
    currentPlan.materialAssignments.length > 0 &&
    checkedMatIdxs.length === currentPlan.materialAssignments.length;

  const allOpsChecked =
    currentPlan.operations.length > 0 &&
    checkedOps.length === currentPlan.operations.length;

  const planSlug = `${currentPlan.group}-${currentPlan.groupCounter}`;
  const activeModRuleDisplay = extractLeadingCode(currentPlan.dynModRule);

  return (
    <div className="space-y-5">
      {/* 1. SAP S/4HANA OBJECT PAGE HEADER + COLLAPSE/PIN + ANCHOR BAR */}
      <div
        ref={stickyHeaderRef}
        className={`${
          headerPinned ? 'sticky -top-6 z-20' : 'relative'
        } -mx-6 px-6 pt-4 pb-0 bg-[#1c2228]/95 backdrop-blur border-b border-[#2e3742] shadow-md`}
      >
        {/* Top Row: Breadcrumb + Title ("4/1" + "Group/Group Counter") & Top-Right Actions */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            {/* Breadcrumb: Home / Inspection Plan 4-1 */}
            <nav
              aria-label="Object Page Breadcrumb"
              className="flex flex-wrap items-center gap-1.5 text-xs text-[#98A6B5]"
            >
              <button
                type="button"
                onClick={onBack}
                className="text-[#4DB1FF] hover:underline"
              >
                Home
              </button>
              <span aria-hidden="true">/</span>
              <span className="text-[#EAECEE]">Inspection Plan {planSlug}</span>
            </nav>

            {/* Large bold "4/1" + subtle subtitle "Group/Group Counter" */}
            <div className="pt-0.5">
              <h1 className="text-2xl font-bold text-white font-mono-num leading-tight">
                {currentPlan.id}
              </h1>
              <div className="text-xs text-[#98A6B5] mt-0.5">Group/Group Counter</div>
            </div>
          </div>

          {/* Top-Right Actions */}
          <div className="flex items-center gap-2 shrink-0">
            {editMode ? (
              <>
                <button
                  type="button"
                  onClick={() => setShowCopyPlansModal(true)}
                  className="h-8 px-3 rounded border border-[#3a4654] bg-[#222C38] hover:bg-[#2A3645] text-xs font-medium text-[#EAECEE] transition-colors whitespace-nowrap"
                >
                  Copy from Existing Plans
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPendingKeyDate(keyDate);
                    setShowKeyDateModal(true);
                  }}
                  className="h-8 px-3 rounded border border-[#3a4654] bg-[#222C38] hover:bg-[#2A3645] text-xs font-medium text-[#EAECEE] transition-colors whitespace-nowrap"
                >
                  Change Key Date
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  disabled={!canEdit}
                  onClick={onEnterEdit}
                  className="h-8 px-4 rounded bg-[#0070F2] hover:bg-[#1B80F5] disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  {canEdit ? <Edit3 className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                  <span>{canEdit ? 'Edit' : 'Display Only'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPendingKeyDate(keyDate);
                    setShowKeyDateModal(true);
                  }}
                  className="h-8 px-3 rounded border border-[#3a4654] bg-[#222C38] hover:bg-[#2A3645] text-xs font-medium text-[#EAECEE] transition-colors whitespace-nowrap"
                >
                  Change Key Date
                </button>
              </>
            )}

            {/* Share Icon Button */}
            <div className="relative" ref={shareMenuRef}>
              <button
                type="button"
                onClick={() => setShareOpen((v) => !v)}
                title="Share"
                aria-label="Share Inspection Plan"
                className="h-8 w-8 rounded hover:bg-[#242F3D] text-[#C8D1DB] hover:text-white flex items-center justify-center transition-colors"
              >
                <Share2 className="w-4 h-4" />
              </button>
              {shareOpen && (
                <div className="absolute right-0 mt-1.5 w-48 bg-[#1c2228] border border-[#3a4654] rounded-lg shadow-2xl py-1 z-40 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setShareOpen(false);
                      onNotify(
                        'info',
                        'Link copied',
                        `Inspection Plan ${currentPlan.id} (${currentPlan.description})`
                      );
                    }}
                    className="w-full px-3.5 py-2 text-left text-[#DCE2E8] hover:bg-[#242d37]"
                  >
                    Copy Link
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShareOpen(false);
                      onNotify(
                        'info',
                        'Email draft prepared',
                        `Subject: Inspection Plan ${currentPlan.id} — ${currentPlan.description}`
                      );
                    }}
                    className="w-full px-3.5 py-2 text-left text-[#DCE2E8] hover:bg-[#242d37]"
                  >
                    Send Email
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShareOpen(false);
                      onNotify(
                        'success',
                        'Saved as Tile',
                        `Pinned Inspection Plan ${currentPlan.id} to Perfect Business Home.`
                      );
                    }}
                    className="w-full px-3.5 py-2 text-left text-[#DCE2E8] hover:bg-[#242d37]"
                  >
                    Save as Tile
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Header Metadata Stacked on 3 Crisp Lines on the Left */}
        {!headerCollapsed && (
          <div className="mt-3.5 pb-4 space-y-1 text-xs">
            <div className="text-[#98A6B5]">
              <span>Plant: </span>
              <span className="font-mono-num text-[#EAECEE] font-medium">{currentPlan.plant}</span>
            </div>
            <div className="text-[#98A6B5]">
              <span>Key Date: </span>
              <span className="font-mono-num text-[#EAECEE] font-medium">{keyDate}</span>
            </div>
            <div className="text-[#98A6B5]">
              <span>Inspection Plan Description: </span>
              <span className="text-[#EAECEE] font-medium">{currentPlan.description}</span>
            </div>
          </div>
        )}

        {/* Center Collapse (^) and Pin Circular Icon Buttons Between Header & Anchor Bar */}
        <div className="relative border-t border-[#2e3742] mt-1">
          <div className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center gap-1.5 bg-[#1c2228] px-2">
            <button
              type="button"
              onClick={() => setHeaderCollapsed((v) => !v)}
              title={headerCollapsed ? 'Expand Header' : 'Collapse Header'}
              aria-label={headerCollapsed ? 'Expand Header' : 'Collapse Header'}
              className="h-6 w-6 rounded-full bg-[#1c2228] hover:bg-[#2a3440] border border-[#3a4654] text-[#4DB1FF] flex items-center justify-center shadow transition-colors"
            >
              {headerCollapsed ? (
                <ChevronDown className="w-3.5 h-3.5" />
              ) : (
                <ChevronUp className="w-3.5 h-3.5" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setHeaderPinned((v) => !v)}
              title={headerPinned ? 'Unpin Header' : 'Pin Header'}
              aria-label={headerPinned ? 'Unpin Header' : 'Pin Header'}
              className={`h-6 w-6 rounded-full border flex items-center justify-center shadow transition-colors ${
                headerPinned
                  ? 'bg-[#0070F2]/25 border-[#4DB1FF] text-[#4DB1FF]'
                  : 'bg-[#1c2228] hover:bg-[#2a3440] border-[#3a4654] text-[#8FA3B8]'
              }`}
            >
              <Pin className="w-3 h-3" />
            </button>
          </div>

          {/* Anchor Bar: Plain SAP Labels */}
          <FioriAnchorTabBar
            sections={sections}
            activeSectionId={activeSectionId}
            onSelectSection={scrollToSection}
            hideTopBorder
          />
        </div>
      </div>

      {/* 2. SECTION 1: GENERAL (EXACT 3-COLUMN SAP FIORI FORM + QUALITY MANAGEMENT SUBSECTION) */}
      <section
        ref={registerSection('plan-general')}
        className="bg-[#1c2228] border border-[#2e3742] rounded-lg p-6 space-y-6"
      >
        <h2 className="text-base font-semibold text-white">General</h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-x-8 gap-y-4">
          {/* Column 1: Group, Group Counter, Plant * */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs text-[#98A6B5] mb-1">Group:</label>
              <div className="h-8 flex items-center font-mono-num text-sm text-white">
                {currentPlan.group}
              </div>
            </div>

            <div>
              <label className="block text-xs text-[#98A6B5] mb-1">Group Counter:</label>
              <div className="h-8 flex items-center font-mono-num text-sm text-white">
                {currentPlan.groupCounter}
              </div>
            </div>

            <div>
              <label className="block text-xs text-[#98A6B5] mb-1">
                Plant:{editMode && <span className="text-[#FF5C77] ml-0.5">*</span>}
              </label>
              {editMode && draftPlan ? (
                <div className="relative flex items-center">
                  <input
                    type="text"
                    value={draftPlan.plant}
                    onChange={(e) => setDraftPlan({ ...draftPlan, plant: e.target.value })}
                    className="w-full h-8 pl-2.5 pr-8 rounded bg-[#12171c] border border-[#3a4654] focus:border-[#4DB1FF] focus:outline-none font-mono-num text-xs text-white"
                  />
                  <button
                    type="button"
                    title="Value Help: Plant (F4)"
                    onClick={() =>
                      onOpenF4({
                        kind: 'plant',
                        title: 'Select: Plant',
                        onSelect: (val) =>
                          setDraftPlan((prev) => (prev ? { ...prev, plant: val } : prev)),
                      })
                    }
                    className="absolute right-1 p-1 rounded text-[#8FA3B8] hover:text-[#4DB1FF] hover:bg-[#242F3D]"
                  >
                    <Layers className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="h-8 flex items-center font-mono-num text-sm text-white">
                  {currentPlan.plant}
                </div>
              )}
            </div>
          </div>

          {/* Column 2: Inspection Plan Description, Usage *, Overall Status * */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs text-[#98A6B5] mb-1">
                Inspection Plan Description:
              </label>
              {editMode && draftPlan ? (
                <input
                  type="text"
                  value={draftPlan.description}
                  onChange={(e) => setDraftPlan({ ...draftPlan, description: e.target.value })}
                  className="w-full h-8 px-2.5 rounded bg-[#12171c] border border-[#3a4654] focus:border-[#4DB1FF] focus:outline-none text-xs text-white"
                />
              ) : (
                <div className="h-8 flex items-center text-sm text-white">
                  {currentPlan.description}
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs text-[#98A6B5] mb-1">
                Usage:{editMode && <span className="text-[#FF5C77] ml-0.5">*</span>}
              </label>
              {editMode && draftPlan ? (
                <FioriCodeDropdown
                  ariaLabel="Usage"
                  value={draftPlan.usage}
                  options={USAGE_DROPDOWN_OPTIONS}
                  onChange={(canonical) => setDraftPlan({ ...draftPlan, usage: canonical })}
                />
              ) : (
                <div className="h-8 flex items-center text-sm text-white">
                  {currentPlan.usage}
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs text-[#98A6B5] mb-1">
                Overall Status:{editMode && <span className="text-[#FF5C77] ml-0.5">*</span>}
              </label>
              {editMode && draftPlan ? (
                <FioriCodeDropdown
                  ariaLabel="Overall Status"
                  value={draftPlan.status}
                  options={OVERALL_STATUS_DROPDOWN_OPTIONS}
                  onChange={(canonical) => setDraftPlan({ ...draftPlan, status: canonical })}
                />
              ) : (
                <div className="h-8 flex items-center text-sm font-medium text-[#5DC122]">
                  {currentPlan.status}
                </div>
              )}
            </div>
          </div>

          {/* Column 3: Lot Size From + Unit, Lot Size To * + Unit, Unit of Measure * */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs text-[#98A6B5] mb-1">Lot Size From:</label>
              {editMode && draftPlan ? (
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    value={draftPlan.lotSizeFrom}
                    onChange={(e) =>
                      setDraftPlan({
                        ...draftPlan,
                        lotSizeFrom: Math.max(0, parseInt(e.target.value, 10) || 0),
                      })
                    }
                    className="flex-1 min-w-0 h-8 px-2.5 rounded bg-[#12171c] border border-[#3a4654] focus:border-[#4DB1FF] focus:outline-none font-mono-num text-xs text-right text-white"
                  />
                  <div className="relative flex items-center w-24 shrink-0">
                    <input
                      type="text"
                      value={draftPlan.lotSizeFromUom ?? draftPlan.uom}
                      onChange={(e) =>
                        setDraftPlan({
                          ...draftPlan,
                          lotSizeFromUom: e.target.value.toUpperCase(),
                        })
                      }
                      aria-label="Lot Size From Unit"
                      className="w-full h-8 pl-2.5 pr-7 rounded bg-[#12171c] border border-[#3a4654] focus:border-[#4DB1FF] focus:outline-none font-mono-num text-xs text-white"
                    />
                    <button
                      type="button"
                      title="Value Help: Unit of Measure (F4)"
                      onClick={() =>
                        onOpenF4({
                          kind: 'uom',
                          title: 'Select: Unit of Measure',
                          onSelect: (val) =>
                            setDraftPlan((prev) =>
                              prev ? { ...prev, lotSizeFromUom: val } : prev
                            ),
                        })
                      }
                      className="absolute right-1 p-1 rounded text-[#8FA3B8] hover:text-[#4DB1FF] hover:bg-[#242F3D]"
                    >
                      <Layers className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="h-8 flex items-center font-mono-num text-sm text-white">
                  {currentPlan.lotSizeFrom.toLocaleString('en-US')}{' '}
                  {currentPlan.lotSizeFromUom ?? currentPlan.uom}
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs text-[#98A6B5] mb-1">
                Lot Size To:{editMode && <span className="text-[#FF5C77] ml-0.5">*</span>}
              </label>
              {editMode && draftPlan ? (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={lotSizeToInput}
                    onChange={(e) => {
                      const raw = e.target.value;
                      setLotSizeToInput(raw);
                      const numeric = parseInt(raw.replace(/,/g, ''), 10);
                      if (Number.isFinite(numeric) && numeric >= 0) {
                        setDraftPlan({ ...draftPlan, lotSizeTo: numeric });
                      }
                    }}
                    onBlur={() => {
                      const numeric = parseInt(lotSizeToInput.replace(/,/g, ''), 10);
                      const safeVal = Number.isFinite(numeric) && numeric >= 0 ? numeric : 0;
                      setDraftPlan((prev) => (prev ? { ...prev, lotSizeTo: safeVal } : prev));
                      setLotSizeToInput(safeVal.toLocaleString('en-US'));
                    }}
                    className="flex-1 min-w-0 h-8 px-2.5 rounded bg-[#12171c] border border-[#3a4654] focus:border-[#4DB1FF] focus:outline-none font-mono-num text-xs text-right text-white"
                  />
                  <div className="relative flex items-center w-24 shrink-0">
                    <input
                      type="text"
                      value={draftPlan.lotSizeToUom ?? draftPlan.uom}
                      onChange={(e) =>
                        setDraftPlan({
                          ...draftPlan,
                          lotSizeToUom: e.target.value.toUpperCase(),
                        })
                      }
                      aria-label="Lot Size To Unit"
                      className="w-full h-8 pl-2.5 pr-7 rounded bg-[#12171c] border border-[#3a4654] focus:border-[#4DB1FF] focus:outline-none font-mono-num text-xs text-white"
                    />
                    <button
                      type="button"
                      title="Value Help: Unit of Measure (F4)"
                      onClick={() =>
                        onOpenF4({
                          kind: 'uom',
                          title: 'Select: Unit of Measure',
                          onSelect: (val) =>
                            setDraftPlan((prev) =>
                              prev ? { ...prev, lotSizeToUom: val } : prev
                            ),
                        })
                      }
                      className="absolute right-1 p-1 rounded text-[#8FA3B8] hover:text-[#4DB1FF] hover:bg-[#242F3D]"
                    >
                      <Layers className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="h-8 flex items-center font-mono-num text-sm text-white">
                  {currentPlan.lotSizeTo.toLocaleString('en-US')}{' '}
                  {currentPlan.lotSizeToUom ?? currentPlan.uom}
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs text-[#98A6B5] mb-1">
                Unit of Measure:{editMode && <span className="text-[#FF5C77] ml-0.5">*</span>}
              </label>
              {editMode && draftPlan ? (
                <div className="relative flex items-center">
                  <input
                    type="text"
                    value={draftPlan.uom}
                    onChange={(e) => {
                      const val = e.target.value.toUpperCase();
                      setDraftPlan({
                        ...draftPlan,
                        uom: val,
                        lotSizeFromUom: val,
                        lotSizeToUom: val,
                      });
                    }}
                    className="w-full h-8 pl-2.5 pr-8 rounded bg-[#12171c] border border-[#3a4654] focus:border-[#4DB1FF] focus:outline-none font-mono-num text-xs text-white"
                  />
                  <button
                    type="button"
                    title="Value Help: Unit of Measure (F4)"
                    onClick={() =>
                      onOpenF4({
                        kind: 'uom',
                        title: 'Select: Unit of Measure',
                        onSelect: (val) =>
                          setDraftPlan((prev) =>
                            prev
                              ? { ...prev, uom: val, lotSizeFromUom: val, lotSizeToUom: val }
                              : prev
                          ),
                      })
                    }
                    className="absolute right-1 p-1 rounded text-[#8FA3B8] hover:text-[#4DB1FF] hover:bg-[#242F3D]"
                  >
                    <Layers className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="h-8 flex items-center font-mono-num text-sm text-white">
                  {currentPlan.uom}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 3. QUALITY MANAGEMENT SUBSECTION (ALL EDITABLE INPUTS IN EDIT MODE) */}
        <div className="pt-5 border-t border-[#2e3742]">
          <h3 className="text-sm font-semibold text-white mb-4">Quality Management</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-x-8 gap-y-4">
            {/* Col 1: Inspection Point (editable input + F4) & Dynamic Modification Criteria below */}
            <div className="space-y-4">
              <div>
                <label className="block text-xs text-[#98A6B5] mb-1">Inspection Point:</label>
                {editMode && draftPlan ? (
                  <div className="relative flex items-center">
                    <input
                      type="text"
                      value={draftPlan.inspPoints}
                      onChange={(e) => setDraftPlan({ ...draftPlan, inspPoints: e.target.value })}
                      className="w-full h-8 pl-2.5 pr-8 rounded bg-[#12171c] border border-[#3a4654] focus:border-[#4DB1FF] focus:outline-none text-xs text-white"
                    />
                    <button
                      type="button"
                      title="Value Help: Inspection Point (F4)"
                      onClick={() =>
                        onOpenF4({
                          kind: 'inspPoint',
                          title: 'Select: Inspection Point',
                          onSelect: (val) =>
                            setDraftPlan((prev) => (prev ? { ...prev, inspPoints: val } : prev)),
                        })
                      }
                      className="absolute right-1 p-1 rounded text-[#8FA3B8] hover:text-[#4DB1FF] hover:bg-[#242F3D]"
                    >
                      <Layers className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="h-8 flex items-center text-sm text-white">
                    {currentPlan.inspPoints || '—'}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs text-[#98A6B5] mb-1">
                  Dynamic Modification Criteria:
                </label>
                {editMode && draftPlan ? (
                  <select
                    value={draftPlan.dynModCriteria ?? ''}
                    onChange={(e) =>
                      setDraftPlan({ ...draftPlan, dynModCriteria: e.target.value })
                    }
                    className="w-full h-8 px-2.5 rounded bg-[#12171c] border border-[#3a4654] focus:border-[#4DB1FF] focus:outline-none text-xs text-white"
                  >
                    {DYN_MOD_CRITERIA_OPTIONS.map((opt) => (
                      <option key={opt || 'empty'} value={opt}>
                        {opt || ''}
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="h-8 flex items-center text-sm text-white">
                    {currentPlan.dynModCriteria || '—'}
                  </div>
                )}
              </div>
            </div>

            {/* Col 2: Dynamic Modification Level (editable dropdown) */}
            <div>
              <label className="block text-xs text-[#98A6B5] mb-1">
                Dynamic Modification Level:
              </label>
              {editMode && draftPlan ? (
                <select
                  value={draftPlan.dynModLevel}
                  onChange={(e) => setDraftPlan({ ...draftPlan, dynModLevel: e.target.value })}
                  className="w-full h-8 px-2.5 rounded bg-[#12171c] border border-[#3a4654] focus:border-[#4DB1FF] focus:outline-none text-xs text-white"
                >
                  {DYN_MOD_LEVEL_OPTIONS.map((opt) => (
                    <option key={opt || 'empty'} value={opt}>
                      {opt || ''}
                    </option>
                  ))}
                  {draftPlan.dynModLevel &&
                    !DYN_MOD_LEVEL_OPTIONS.includes(draftPlan.dynModLevel) && (
                      <option value={draftPlan.dynModLevel}>{draftPlan.dynModLevel}</option>
                    )}
                </select>
              ) : (
                <div className="h-8 flex items-center text-sm text-white">
                  {currentPlan.dynModLevel || '—'}
                </div>
              )}
            </div>

            {/* Col 3: Modification Rule (editable input e.g. ZDM1) */}
            <div>
              <label className="block text-xs text-[#98A6B5] mb-1">Modification Rule:</label>
              {editMode && draftPlan ? (
                <div className="relative flex items-center">
                  <input
                    type="text"
                    value={activeModRuleDisplay}
                    onChange={(e) =>
                      setDraftPlan({ ...draftPlan, dynModRule: e.target.value.toUpperCase() })
                    }
                    placeholder="ZDM1"
                    className="w-full h-8 pl-2.5 pr-8 rounded bg-[#12171c] border border-[#3a4654] focus:border-[#4DB1FF] focus:outline-none font-mono-num text-xs text-white"
                  />
                  <button
                    type="button"
                    title="Value Help: Modification Rule (F4)"
                    onClick={() =>
                      onOpenF4({
                        kind: 'dynModRule',
                        title: 'Select: Dynamic Modification Rule',
                        onSelect: (val) =>
                          setDraftPlan((prev) => (prev ? { ...prev, dynModRule: val } : prev)),
                      })
                    }
                    className="absolute right-1 p-1 rounded text-[#8FA3B8] hover:text-[#4DB1FF] hover:bg-[#242F3D]"
                  >
                    <Layers className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="h-8 flex items-center text-sm text-white">
                  {currentPlan.dynModRule || '—'}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 4. SECTION 2: MATERIAL ASSIGNMENT */}
      <section
        ref={registerSection('plan-material')}
        className="bg-[#1c2228] border border-[#2e3742] rounded-lg overflow-hidden"
      >
        <div className="px-5 pt-4 pb-2 flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-white">Material Assignment</h2>
          {!editMode && currentPlan.materialCode === 'RM000021' && (
            <button
              type="button"
              onClick={onOpenMaterialMaster}
              className="text-xs font-medium text-[#4DB1FF] hover:underline"
            >
              Open RM000021 in Material Master (MM02) →
            </button>
          )}
        </div>

        {/* Material Assignment Toolbar: Items (1) | Create, Add, Delete, Copy, Settings */}
        <div className="px-5 py-2.5 border-b border-[#2e3742] flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs font-semibold text-[#EAECEE]">
            Items ({currentPlan.materialAssignments.length})
          </div>

          <div className="flex items-center gap-1.5">
            {editMode && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setNewMatPlant(draftPlan?.plant || currentPlan.plant);
                    setShowCreateMatModal(true);
                  }}
                  className="h-7 px-3 rounded border border-[#3a4654] bg-[#222C38] hover:bg-[#2A3645] text-xs font-medium text-[#EAECEE] transition-colors"
                >
                  Create
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddMatModal(true)}
                  className="h-7 px-3 rounded border border-[#3a4654] bg-[#222C38] hover:bg-[#2A3645] text-xs font-medium text-[#EAECEE] transition-colors"
                >
                  Add
                </button>
                <button
                  type="button"
                  disabled={checkedMatIdxs.length === 0}
                  onClick={handleDeleteSelectedMaterials}
                  className="h-7 px-3 rounded border border-[#3a4654] bg-[#222C38] hover:bg-[#49242E] hover:border-[#5A2D36] hover:text-[#FF8CA0] disabled:opacity-40 disabled:cursor-not-allowed text-xs font-medium text-[#EAECEE] transition-colors"
                >
                  Delete
                </button>
                <span className="h-4 w-px bg-[#2e3742] mx-1" aria-hidden="true" />
                <button
                  type="button"
                  onClick={handleCopySelectedMaterials}
                  title="Copy Selected Row"
                  aria-label="Copy Material Assignment"
                  className="h-7 w-7 rounded hover:bg-[#242F3D] text-[#C8D1DB] hover:text-white flex items-center justify-center transition-colors"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => setMatCompact((v) => !v)}
              title={matCompact ? 'Switch to Cozy Row Density' : 'Switch to Compact Row Density'}
              aria-label="Material Assignment Settings"
              className={`h-7 w-7 rounded flex items-center justify-center transition-colors ${
                matCompact
                  ? 'bg-[#0070F2]/20 text-[#4DB1FF]'
                  : 'hover:bg-[#242F3D] text-[#C8D1DB] hover:text-white'
              }`}
            >
              <Settings className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#161c22] border-b border-[#2e3742] text-xs text-[#98A6B5] text-left">
                <th className="pl-5 pr-2 py-2.5 w-10">
                  <input
                    type="checkbox"
                    checked={allMatsChecked}
                    onChange={() =>
                      setCheckedMatIdxs(
                        allMatsChecked
                          ? []
                          : currentPlan.materialAssignments.map((_, idx) => idx)
                      )
                    }
                    aria-label="Select all material assignments"
                    className="rounded border-[#46566A] bg-[#12171c] accent-[#0070F2] cursor-pointer"
                  />
                </th>
                <th className="px-4 py-2.5 font-medium whitespace-nowrap">Material</th>
                <th className="px-4 py-2.5 font-medium whitespace-nowrap">Material Description</th>
                <th className="px-4 py-2.5 font-medium whitespace-nowrap">Plant</th>
                <th className="px-4 py-2.5 font-medium whitespace-nowrap">Supplier</th>
                <th className="px-4 py-2.5 font-medium whitespace-nowrap">Customer</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#25303D]">
              {currentPlan.materialAssignments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-6 text-center text-xs text-[#98A6B5]">
                    No material assignments found.
                  </td>
                </tr>
              ) : (
                currentPlan.materialAssignments.map((row, idx) => {
                  const isChecked = checkedMatIdxs.includes(idx);
                  const cellPad = matCompact ? 'py-2' : 'py-3';
                  return (
                    <tr
                      key={`${row.materialCode}-${idx}`}
                      className={`hover:bg-[#222C38] transition-colors ${
                        isChecked ? 'bg-[#0070F2]/10' : ''
                      }`}
                    >
                      <td className={`pl-5 pr-2 ${cellPad}`}>
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() =>
                            setCheckedMatIdxs((prev) =>
                              prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx]
                            )
                          }
                          aria-label={`Select material ${row.materialCode}`}
                          className="rounded border-[#46566A] bg-[#12171c] accent-[#0070F2] cursor-pointer"
                        />
                      </td>
                      <td className={`px-4 ${cellPad} font-mono-num font-medium text-[#4DB1FF] whitespace-nowrap`}>
                        {row.materialCode === 'RM000021' ? (
                          <button
                            type="button"
                            onClick={onOpenMaterialMaster}
                            className="hover:underline"
                          >
                            {row.materialCode}
                          </button>
                        ) : (
                          row.materialCode
                        )}
                      </td>
                      <td className={`px-4 ${cellPad} text-white`}>{row.materialDesc}</td>
                      <td className={`px-4 ${cellPad} font-mono-num text-[#DCE2E8]`}>
                        {row.plant}
                      </td>
                      <td className={`px-4 ${cellPad} min-w-[200px]`}>
                        {editMode ? (
                          <div className="relative flex items-center">
                            <input
                              type="text"
                              value={row.supplier}
                              onChange={(e) =>
                                updateMaterialRow(idx, (r) => ({ ...r, supplier: e.target.value }))
                              }
                              className="w-full h-8 pl-2.5 pr-7 rounded bg-[#12171c] border border-[#3a4654] focus:border-[#4DB1FF] focus:outline-none text-xs text-white"
                            />
                            <button
                              type="button"
                              title="Value Help: Supplier (F4)"
                              onClick={() =>
                                onOpenF4({
                                  kind: 'supplier',
                                  title: 'Select: Supplier',
                                  onSelect: (val) =>
                                    updateMaterialRow(idx, (r) => ({ ...r, supplier: val })),
                                })
                              }
                              className="absolute right-1 p-1 rounded text-[#8FA3B8] hover:text-[#4DB1FF] hover:bg-[#242F3D]"
                            >
                              <Layers className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <span className="text-[#DCE2E8]">{row.supplier || '—'}</span>
                        )}
                      </td>
                      <td className={`px-4 ${cellPad} min-w-[200px]`}>
                        {editMode ? (
                          <div className="relative flex items-center">
                            <input
                              type="text"
                              value={row.customer}
                              onChange={(e) =>
                                updateMaterialRow(idx, (r) => ({ ...r, customer: e.target.value }))
                              }
                              className="w-full h-8 pl-2.5 pr-7 rounded bg-[#12171c] border border-[#3a4654] focus:border-[#4DB1FF] focus:outline-none text-xs text-white"
                            />
                            <button
                              type="button"
                              title="Value Help: Customer (F4)"
                              onClick={() =>
                                onOpenF4({
                                  kind: 'customer',
                                  title: 'Select: Customer',
                                  onSelect: (val) =>
                                    updateMaterialRow(idx, (r) => ({ ...r, customer: val })),
                                })
                              }
                              className="absolute right-1 p-1 rounded text-[#8FA3B8] hover:text-[#4DB1FF] hover:bg-[#242F3D]"
                            >
                              <Layers className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <span className="text-[#DCE2E8]">{row.customer || '—'}</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* 5. SECTION 3: OPERATIONS (EXACT SAP S/4HANA #InspectionBillOfOperations-manage TABLE) */}
      <section
        ref={registerSection('plan-operations')}
        className="bg-[#1c2228] border border-[#2e3742] rounded-lg overflow-hidden"
      >
        <div className="px-5 pt-4 pb-2">
          <h2 className="text-base font-semibold text-white">Operations</h2>
        </div>

        {/* Operations Toolbar: Items (1) | Create, Delete, Copy, Settings */}
        <div className="px-5 py-2.5 border-b border-[#2e3742] flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs font-semibold text-[#EAECEE]">
            Items ({currentPlan.operations.length})
          </div>

          <div className="flex items-center gap-1.5">
            {editMode && (
              <>
                <button
                  type="button"
                  onClick={handleAddOperation}
                  className="h-7 px-3 rounded border border-[#3a4654] bg-[#222C38] hover:bg-[#2A3645] text-xs font-medium text-[#EAECEE] transition-colors"
                >
                  Create
                </button>
                <button
                  type="button"
                  disabled={checkedOps.length === 0}
                  onClick={handleDeleteSelectedOps}
                  className="h-7 px-3 rounded border border-[#3a4654] bg-[#222C38] hover:bg-[#49242E] hover:border-[#5A2D36] hover:text-[#FF8CA0] disabled:opacity-40 disabled:cursor-not-allowed text-xs font-medium text-[#EAECEE] transition-colors"
                >
                  Delete
                </button>
                <span className="h-4 w-px bg-[#2e3742] mx-1" aria-hidden="true" />
                <button
                  type="button"
                  onClick={handleCopySelectedOps}
                  title="Copy Selected Operation"
                  aria-label="Copy Operation"
                  className="h-7 w-7 rounded hover:bg-[#242F3D] text-[#C8D1DB] hover:text-white flex items-center justify-center transition-colors"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => setOpCompact((v) => !v)}
              title={opCompact ? 'Switch to Cozy Row Density' : 'Switch to Compact Row Density'}
              aria-label="Operations Table Settings"
              className={`h-7 w-7 rounded flex items-center justify-center transition-colors ${
                opCompact
                  ? 'bg-[#0070F2]/20 text-[#4DB1FF]'
                  : 'hover:bg-[#242F3D] text-[#C8D1DB] hover:text-white'
              }`}
            >
              <Settings className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#161c22] border-b border-[#2e3742] text-xs text-[#98A6B5] text-left">
                <th className="pl-5 pr-2 py-2.5 w-10">
                  <input
                    type="checkbox"
                    checked={allOpsChecked}
                    onChange={() =>
                      setCheckedOps(
                        allOpsChecked
                          ? []
                          : currentPlan.operations.map((o) => o.operationNo)
                      )
                    }
                    aria-label="Select all operations"
                    className="rounded border-[#46566A] bg-[#12171c] accent-[#0070F2] cursor-pointer"
                  />
                </th>
                <th className="px-4 py-2.5 font-medium whitespace-nowrap">Operations</th>
                <th className="px-4 py-2.5 font-medium whitespace-nowrap">Control Key</th>
                <th className="px-4 py-2.5 font-medium whitespace-nowrap">Description</th>
                <th className="px-4 py-2.5 font-medium whitespace-nowrap">Plant</th>
                <th className="px-4 py-2.5 font-medium whitespace-nowrap">Base Quantity</th>
                <th className="px-4 py-2.5 w-12 text-right font-medium" aria-label="Navigation"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#25303D]">
              {currentPlan.operations.map((op) => {
                const opPlant = op.plant ?? currentPlan.plant;
                const isChecked = checkedOps.includes(op.operationNo);
                const cellPad = opCompact ? 'py-2' : 'py-3';
                return (
                  <tr
                    key={op.operationNo}
                    onClick={() => {
                      if (!editMode) onSelectOp(op.operationNo);
                    }}
                    className={`hover:bg-[#222C38] transition-colors ${
                      !editMode ? 'cursor-pointer' : ''
                    } ${isChecked ? 'bg-[#0070F2]/10' : ''}`}
                  >
                    <td
                      className={`pl-5 pr-2 ${cellPad}`}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() =>
                          setCheckedOps((prev) =>
                            prev.includes(op.operationNo)
                              ? prev.filter((x) => x !== op.operationNo)
                              : [...prev, op.operationNo]
                          )
                        }
                        aria-label={`Select operation ${op.operationNo}`}
                        className="rounded border-[#46566A] bg-[#12171c] accent-[#0070F2] cursor-pointer"
                      />
                    </td>

                    <td className={`px-4 ${cellPad}`}>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectOp(op.operationNo);
                        }}
                        className="font-mono-num font-semibold text-[#4DB1FF] hover:underline"
                      >
                        {op.operationNo}
                      </button>
                    </td>

                    <td
                      className={`px-4 ${cellPad} min-w-[260px]`}
                      onClick={(e) => editMode && e.stopPropagation()}
                    >
                      {editMode ? (
                        <select
                          value={op.controlKey}
                          onChange={(e) =>
                            updateOperationField(op.operationNo, (prevOp) => ({
                              ...prevOp,
                              controlKey: e.target.value,
                            }))
                          }
                          className="w-full h-8 px-2.5 rounded bg-[#12171c] border border-[#3a4654] text-xs text-white focus:border-[#4DB1FF] focus:outline-none"
                        >
                          {CONTROL_KEY_OPTIONS.map((opt) => (
                            <option key={opt.code} value={opt.code}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="text-[#EAECEE]">
                          {formatControlKey(op.controlKey)}
                        </span>
                      )}
                    </td>

                    <td
                      className={`px-4 ${cellPad} min-w-[190px]`}
                      onClick={(e) => editMode && e.stopPropagation()}
                    >
                      {editMode ? (
                        <input
                          type="text"
                          value={op.description}
                          onChange={(e) =>
                            updateOperationField(op.operationNo, (prevOp) => ({
                              ...prevOp,
                              description: e.target.value,
                            }))
                          }
                          className="w-full h-8 px-2.5 rounded bg-[#12171c] border border-[#3a4654] text-xs text-white focus:border-[#4DB1FF] focus:outline-none"
                        />
                      ) : (
                        <span className="font-medium text-white">{op.description}</span>
                      )}
                    </td>

                    <td
                      className={`px-4 ${cellPad} min-w-[115px]`}
                      onClick={(e) => editMode && e.stopPropagation()}
                    >
                      {editMode ? (
                        <div className="relative flex items-center w-24">
                          <input
                            type="text"
                            value={opPlant}
                            onChange={(e) =>
                              updateOperationField(op.operationNo, (prevOp) => ({
                                ...prevOp,
                                plant: e.target.value,
                              }))
                            }
                            className="w-full h-8 pl-2.5 pr-7 rounded bg-[#12171c] border border-[#3a4654] font-mono-num text-xs text-white focus:border-[#4DB1FF] focus:outline-none"
                          />
                          <button
                            type="button"
                            title="Value Help: Plant (F4)"
                            onClick={() =>
                              onOpenF4({
                                kind: 'plant',
                                title: 'Select: Plant',
                                onSelect: (val) =>
                                  updateOperationField(op.operationNo, (prevOp) => ({
                                    ...prevOp,
                                    plant: val,
                                  })),
                              })
                            }
                            className="absolute right-1 p-1 rounded text-[#8FA3B8] hover:text-[#4DB1FF] hover:bg-[#242F3D]"
                          >
                            <Layers className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <span className="font-mono-num text-[#DCE2E8]">{opPlant}</span>
                      )}
                    </td>

                    <td
                      className={`px-4 ${cellPad} min-w-[180px]`}
                      onClick={(e) => editMode && e.stopPropagation()}
                    >
                      {editMode ? (
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            min={1}
                            value={op.baseQty}
                            onChange={(e) =>
                              updateOperationField(op.operationNo, (prevOp) => ({
                                ...prevOp,
                                baseQty: Math.max(1, parseFloat(e.target.value) || 1),
                              }))
                            }
                            className="w-16 h-8 px-2 rounded bg-[#12171c] border border-[#3a4654] font-mono-num text-xs text-right text-white focus:border-[#4DB1FF] focus:outline-none"
                          />
                          <div className="relative flex items-center w-20">
                            <input
                              type="text"
                              value={op.uom}
                              onChange={(e) =>
                                updateOperationField(op.operationNo, (prevOp) => ({
                                  ...prevOp,
                                  uom: e.target.value.toUpperCase(),
                                }))
                              }
                              className="w-full h-8 pl-2 pr-7 rounded bg-[#12171c] border border-[#3a4654] font-mono-num text-xs text-white focus:border-[#4DB1FF] focus:outline-none"
                            />
                            <button
                              type="button"
                              title="Value Help: Unit of Measure (F4)"
                              onClick={() =>
                                onOpenF4({
                                  kind: 'uom',
                                  title: 'Select: Unit of Measure',
                                  onSelect: (val) =>
                                    updateOperationField(op.operationNo, (prevOp) => ({
                                      ...prevOp,
                                      uom: val,
                                    })),
                                })
                              }
                              className="absolute right-1 p-1 rounded text-[#8FA3B8] hover:text-[#4DB1FF] hover:bg-[#242F3D]"
                            >
                              <Layers className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <span className="font-mono-num text-white">
                          {op.baseQty} {op.uom}
                        </span>
                      )}
                    </td>

                    <td className={`px-4 ${cellPad} text-right`}>
                      <button
                        type="button"
                        title="Navigation (Enter)"
                        aria-label={`Navigation (Enter) to Operation ${op.operationNo}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectOp(op.operationNo);
                        }}
                        className="inline-flex items-center justify-center w-8 h-8 rounded hover:bg-[#2B3747] text-[#8FA3B8] hover:text-[#4DB1FF] transition-colors"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* 6. SECTION 4: ATTACHMENTS */}
      <section
        ref={registerSection('plan-attachments')}
        className="bg-[#1c2228] border border-[#2e3742] rounded-lg overflow-hidden"
      >
        <div className="px-5 pt-4 pb-2 flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-white">Attachments</h2>
          {editMode && (
            <button
              type="button"
              onClick={handleUploadAttachment}
              className="h-7 px-3 rounded border border-[#3a4654] bg-[#222C38] hover:bg-[#2A3645] text-xs font-medium text-[#EAECEE] inline-flex items-center gap-1.5 transition-colors"
            >
              <Upload className="w-3.5 h-3.5 text-[#4DB1FF]" />
              <span>Upload</span>
            </button>
          )}
        </div>
        <div className="px-5 py-2 border-b border-[#2e3742] text-xs font-semibold text-[#EAECEE]">
          Attachments ({currentPlan.attachments.length})
        </div>
        <div className="p-5">
          {currentPlan.attachments.length === 0 ? (
            <div className="text-xs text-[#98A6B5] py-4 text-center">
              No attachments linked to Inspection Plan {currentPlan.id}.
            </div>
          ) : (
            <div className="divide-y divide-[#25303D]">
              {currentPlan.attachments.map((att, i) => (
                <div key={i} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <FileText className="w-4 h-4 text-[#4DB1FF] shrink-0" />
                    <div>
                      <div className="text-sm font-medium text-white">{att.name}</div>
                      <div className="text-xs text-[#98A6B5]">
                        {att.type} · {att.size} · Uploaded by {att.uploadedBy} on {att.date}
                      </div>
                    </div>
                  </div>
                  {editMode && draftPlan && (
                    <button
                      type="button"
                      title="Remove Attachment"
                      onClick={() =>
                        setDraftPlan({
                          ...draftPlan,
                          attachments: draftPlan.attachments.filter((_, idx) => idx !== i),
                        })
                      }
                      className="p-1.5 rounded hover:bg-[#361D24] text-[#8FA3B8] hover:text-[#FF8CA0] transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* SECTION 5: ADMINISTRATIVE DATA */}
      <section
        ref={registerSection('plan-admin')}
        className="bg-[#1c2228] border border-[#2e3742] rounded-lg p-6"
      >
        <h2 className="text-base font-semibold text-white mb-4">Administrative Data</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 text-sm">
          <div>
            <div className="text-xs text-[#98A6B5]">Valid-From Date</div>
            <div className="font-mono-num text-white mt-0.5">{currentPlan.validFrom}</div>
          </div>
          <div>
            <div className="text-xs text-[#98A6B5]">Valid-To Date</div>
            <div className="font-mono-num text-white mt-0.5">9999-12-31</div>
          </div>
          <div>
            <div className="text-xs text-[#98A6B5]">Created On</div>
            <div className="font-mono-num text-white mt-0.5">{currentPlan.createdOn}</div>
          </div>
          <div>
            <div className="text-xs text-[#98A6B5]">Changed On</div>
            <div className="font-mono-num text-white mt-0.5">{currentPlan.changedOn}</div>
          </div>
          <div>
            <div className="text-xs text-[#98A6B5]">Created By</div>
            <div className="font-mono-num text-white mt-0.5">CB9980000011</div>
          </div>
          <div>
            <div className="text-xs text-[#98A6B5]">Changed By</div>
            <div className="font-mono-num text-white mt-0.5">CB9980000011</div>
          </div>
        </div>
      </section>

      {/* 7. STICKY BOTTOM SAVE / CANCEL FOOTER IN EDIT MODE */}
      {editMode && (
        <StickyEditFooter planId={currentPlan.id} onSave={onSave} onCancel={onCancel} />
      )}

      {/* MODAL: CHANGE KEY DATE */}
      {showKeyDateModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setShowKeyDateModal(false)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (pendingKeyDate) {
                setKeyDate(pendingKeyDate);
                onNotify('info', `Key Date updated to ${pendingKeyDate}`);
              }
              setShowKeyDateModal(false);
            }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-[#1c2228] border border-[#324050] rounded-lg shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 bg-[#161c22] border-b border-[#2e3742] flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">Change Key Date</h3>
              <button
                type="button"
                onClick={() => setShowKeyDateModal(false)}
                className="p-1 rounded text-[#98A6B5] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3">
              <label className="block text-xs text-[#98A6B5]">
                Key Date:<span className="text-[#FF5C77] ml-0.5">*</span>
              </label>
              <input
                type="date"
                required
                value={pendingKeyDate}
                onChange={(e) => setPendingKeyDate(e.target.value)}
                className="w-full h-9 px-3 rounded bg-[#12171c] border border-[#3a4654] focus:border-[#4DB1FF] focus:outline-none font-mono-num text-sm text-white"
              />
            </div>
            <div className="px-5 py-3 bg-[#161c22] border-t border-[#2e3742] flex justify-end gap-2">
              <button
                type="submit"
                className="h-8 px-4 rounded bg-[#0070F2] hover:bg-[#1B80F5] text-xs font-medium text-white"
              >
                OK
              </button>
              <button
                type="button"
                onClick={() => setShowKeyDateModal(false)}
                className="h-8 px-3.5 rounded border border-[#394759] hover:bg-[#242F3D] text-xs text-[#DCE2E8]"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: COPY FROM EXISTING PLANS */}
      {showCopyPlansModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setShowCopyPlansModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-[#1c2228] border border-[#324050] rounded-lg shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 bg-[#161c22] border-b border-[#2e3742] flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-white">Copy from Existing Plans</h3>
                <p className="text-xs text-[#98A6B5] mt-0.5">
                  Select a reference Inspection Plan to copy operations into Plan {currentPlan.id}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCopyPlansModal(false)}
                className="p-1 rounded text-[#98A6B5] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-[#161c22] border-b border-[#2e3742] text-xs text-[#98A6B5] text-left">
                    <th className="px-5 py-2.5 font-medium">Group/Group Counter</th>
                    <th className="px-4 py-2.5 font-medium">Description</th>
                    <th className="px-4 py-2.5 font-medium">Plant</th>
                    <th className="px-4 py-2.5 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#25303D]">
                  {otherPlans.map((p) => (
                    <tr key={p.id} className="hover:bg-[#222C38]">
                      <td className="px-5 py-2.5 font-mono-num font-semibold text-[#4DB1FF]">
                        {p.id}
                      </td>
                      <td className="px-4 py-2.5 text-white">{p.description}</td>
                      <td className="px-4 py-2.5 font-mono-num text-[#DCE2E8]">{p.plant}</td>
                      <td className="px-4 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleCopyFromExistingPlan(p)}
                          className="h-7 px-3 rounded bg-[#0070F2] hover:bg-[#1B80F5] text-xs font-medium text-white"
                        >
                          Copy
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-5 py-3 bg-[#161c22] border-t border-[#2e3742] flex justify-end">
              <button
                type="button"
                onClick={() => setShowCopyPlansModal(false)}
                className="h-8 px-3.5 rounded border border-[#394759] hover:bg-[#242F3D] text-xs text-[#DCE2E8]"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: CREATE MATERIAL ASSIGNMENT */}
      {showCreateMatModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setShowCreateMatModal(false)}
        >
          <form
            onSubmit={handleCreateMaterialSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[#1c2228] border border-[#324050] rounded-lg shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 bg-[#161c22] border-b border-[#2e3742] flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">Create Material Assignment</h3>
              <button
                type="button"
                onClick={() => setShowCreateMatModal(false)}
                className="p-1 rounded text-[#98A6B5] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#98A6B5] mb-1">
                    Material:<span className="text-[#FF5C77] ml-0.5">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={newMatCode}
                    onChange={(e) => setNewMatCode(e.target.value)}
                    placeholder="e.g. RM000099"
                    className="w-full h-8 px-2.5 rounded bg-[#12171c] border border-[#3a4654] font-mono-num text-xs text-white focus:border-[#4DB1FF] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#98A6B5] mb-1">Plant:</label>
                  <input
                    type="text"
                    value={newMatPlant}
                    onChange={(e) => setNewMatPlant(e.target.value)}
                    className="w-full h-8 px-2.5 rounded bg-[#12171c] border border-[#3a4654] font-mono-num text-xs text-white focus:border-[#4DB1FF] focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-[#98A6B5] mb-1">Material Description:</label>
                <input
                  type="text"
                  value={newMatDesc}
                  onChange={(e) => setNewMatDesc(e.target.value)}
                  placeholder="e.g. HDPE Natural Granules"
                  className="w-full h-8 px-2.5 rounded bg-[#12171c] border border-[#3a4654] text-xs text-white focus:border-[#4DB1FF] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#98A6B5] mb-1">Supplier:</label>
                  <input
                    type="text"
                    value={newMatSupplier}
                    onChange={(e) => setNewMatSupplier(e.target.value)}
                    placeholder="Optional"
                    className="w-full h-8 px-2.5 rounded bg-[#12171c] border border-[#3a4654] text-xs text-white focus:border-[#4DB1FF] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#98A6B5] mb-1">Customer:</label>
                  <input
                    type="text"
                    value={newMatCustomer}
                    onChange={(e) => setNewMatCustomer(e.target.value)}
                    placeholder="Optional"
                    className="w-full h-8 px-2.5 rounded bg-[#12171c] border border-[#3a4654] text-xs text-white focus:border-[#4DB1FF] focus:outline-none"
                  />
                </div>
              </div>
            </div>
            <div className="px-5 py-3 bg-[#161c22] border-t border-[#2e3742] flex justify-end gap-2">
              <button
                type="submit"
                className="h-8 px-4 rounded bg-[#0070F2] hover:bg-[#1B80F5] text-xs font-medium text-white"
              >
                Create
              </button>
              <button
                type="button"
                onClick={() => setShowCreateMatModal(false)}
                className="h-8 px-3.5 rounded border border-[#394759] hover:bg-[#242F3D] text-xs text-[#DCE2E8]"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: ADD EXISTING MATERIAL */}
      {showAddMatModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setShowAddMatModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl bg-[#1c2228] border border-[#324050] rounded-lg shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 bg-[#161c22] border-b border-[#2e3742] flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-white">Add Material Assignment</h3>
                <p className="text-xs text-[#98A6B5] mt-0.5">
                  Select a material from the master catalog to link to Plan {currentPlan.id}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddMatModal(false)}
                className="p-1 rounded text-[#98A6B5] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-72 overflow-y-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-[#161c22] border-b border-[#2e3742] text-xs text-[#98A6B5] text-left">
                    <th className="px-5 py-2.5 font-medium">Material</th>
                    <th className="px-4 py-2.5 font-medium">Material Description</th>
                    <th className="px-4 py-2.5 font-medium">Plant</th>
                    <th className="px-4 py-2.5 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#25303D]">
                  {catalogMaterials.map((m) => (
                    <tr key={m.code} className="hover:bg-[#222C38]">
                      <td className="px-5 py-2.5 font-mono-num font-semibold text-[#4DB1FF]">
                        {m.code}
                      </td>
                      <td className="px-4 py-2.5 text-white">{m.desc}</td>
                      <td className="px-4 py-2.5 font-mono-num text-[#DCE2E8]">{m.plant}</td>
                      <td className="px-4 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleAddCatalogMaterial(m)}
                          className="h-7 px-3 rounded bg-[#0070F2] hover:bg-[#1B80F5] text-xs font-medium text-white"
                        >
                          Add
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-5 py-3 bg-[#161c22] border-t border-[#2e3742] flex justify-end">
              <button
                type="button"
                onClick={() => setShowAddMatModal(false)}
                className="h-8 px-3.5 rounded border border-[#394759] hover:bg-[#242F3D] text-xs text-[#DCE2E8]"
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
/* LEVEL 1 LIST REPORT CONSTANTS & HELPERS                                    */
/* -------------------------------------------------------------------------- */
const LIST_PLANTS_VH = [
  { code: '1100', name: 'General Plant - Padukka' },
  { code: '1110', name: 'R&D & Semi-Finish Plant - Padukka' },
  { code: '1120', name: 'Packaging & Vinegar Plant - Horana' },
  { code: '1140', name: 'Condiments & Paste Plant - Padukka' },
  { code: '1150', name: 'PET Blowing & Closures Plant (PP05)' },
  { code: 'PP05', name: 'PP05 / 1150 — PET Blowing & Caps Plant' },
  { code: '1200', name: 'Beverage & Sauces Plant - Horana' },
];

type PlanFilterKey =
  | 'search'
  | 'plant'
  | 'group'
  | 'groupCounter'
  | 'status'
  | 'validFrom'
  | 'material';

interface PlanListFilterValues {
  search: string;
  plant: string;
  group: string;
  groupCounter: string;
  status: string;
  validFrom: string;
  material: string;
}

const EMPTY_LIST_FILTERS: PlanListFilterValues = {
  search: '',
  plant: '',
  group: '',
  groupCounter: '',
  status: 'ALL',
  validFrom: '',
  material: '',
};

const ALL_PLAN_FILTER_DEFS: { key: PlanFilterKey; label: string }[] = [
  { key: 'search', label: 'Search' },
  { key: 'plant', label: 'Plant' },
  { key: 'group', label: 'Group' },
  { key: 'groupCounter', label: 'Group Counter' },
  { key: 'status', label: 'Overall Status' },
  { key: 'validFrom', label: 'Valid-From Date' },
  { key: 'material', label: 'Material' },
];

type VariantId = 'Standard' | 'Plant1100GR' | 'Plant1150Pkg' | 'ProductionOnly';

const PLAN_VARIANTS: { id: VariantId; label: string; filters: PlanListFilterValues }[] = [
  { id: 'Standard', label: 'Standard', filters: EMPTY_LIST_FILTERS },
  {
    id: 'Plant1100GR',
    label: 'Plant 1100 — Released Plans',
    filters: { ...EMPTY_LIST_FILTERS, plant: '1100', status: '4 (Released' },
  },
  {
    id: 'Plant1150Pkg',
    label: 'Plant 1150 — PET & Closures',
    filters: { ...EMPTY_LIST_FILTERS, plant: '1150' },
  },
  {
    id: 'ProductionOnly',
    label: 'Plant 1110 / 1140 — Semi-Fin & Paste',
    filters: { ...EMPTY_LIST_FILTERS, plant: '1140' },
  },
];

type ListVHKind = 'plant' | 'group' | 'groupCounter' | 'material';

/* -------------------------------------------------------------------------- */
/* MAIN SCREEN: MANAGE INSPECTION PLANS                                       */
/* -------------------------------------------------------------------------- */
export const InspectionPlansScreen: React.FC = () => {
  const {
    plans,
    addPlan,
    updatePlan,
    deletePlan,
    role,
    selectedPlanId,
    setSelectedPlanId,
    setBreadcrumbs,
    navigateTo,
    pushToast,
  } = useQM();

  // Variant & Filter Bar state (S/4HANA Standard starts with blank filters so all 26 plans show)
  const [activeVariant, setActiveVariant] = useState<VariantId>('Standard');
  const [variantMenuOpen, setVariantMenuOpen] = useState(false);
  const [shareMenuOpen, setShareMenuOpen] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [filterCollapsed, setFilterCollapsed] = useState(false);
  const [headerPinned, setHeaderPinned] = useState(true);

  const [stagedFilters, setStagedFilters] = useState<PlanListFilterValues>(EMPTY_LIST_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState<PlanListFilterValues>(EMPTY_LIST_FILTERS);
  const [visibleFilters, setVisibleFilters] = useState<PlanFilterKey[]>(
    ALL_PLAN_FILTER_DEFS.map((f) => f.key)
  );
  const [adaptFiltersOpen, setAdaptFiltersOpen] = useState(false);

  // List Report Selection & Toolbar Modals
  const [radioSelectedPlanId, setRadioSelectedPlanId] = useState<string | null>(null);
  const [listVhKind, setListVhKind] = useState<ListVHKind | null>(null);
  const [listVhSearch, setListVhSearch] = useState('');
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [previewModalPlan, setPreviewModalPlan] = useState<InspectionPlan | null>(null);
  const [deleteConfirmPlan, setDeleteConfirmPlan] = useState<InspectionPlan | null>(null);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [sortBy, setSortBy] = useState<'default' | 'groupDesc' | 'groupAsc' | 'descAsc' | 'plantAsc' | 'validDesc'>('default');
  const [compactRows, setCompactRows] = useState(false);

  // Create Plan form state
  const [newPlanGroup, setNewPlanGroup] = useState('29');
  const [newPlanCounter, setNewPlanCounter] = useState('1');
  const [newPlanDesc, setNewPlanDesc] = useState('');
  const [newPlanPlant, setNewPlanPlant] = useState('1100');
  const [newPlanUsage, setNewPlanUsage] = useState<'5 (Goods Receipt)' | '1 (Production)'>('5 (Goods Receipt)');
  const [newPlanStatus, setNewPlanStatus] = useState('4 (Released (General))');
  const [newPlanValidFrom, setNewPlanValidFrom] = useState('2026-12-10');
  const [newPlanMaterialCode, setNewPlanMaterialCode] = useState('');
  const [newPlanMaterialDesc, setNewPlanMaterialDesc] = useState('');

  // Outside click refs for menus
  const variantRef = useRef<HTMLDivElement>(null);
  const shareRef = useRef<HTMLDivElement>(null);
  const exportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      const t = e.target as Node;
      if (variantRef.current && !variantRef.current.contains(t)) setVariantMenuOpen(false);
      if (shareRef.current && !shareRef.current.contains(t)) setShareMenuOpen(false);
      if (exportRef.current && !exportRef.current.contains(t)) setExportMenuOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  // Drilldown state
  const [selectedOpNo, setSelectedOpNo] = useState<string | null>(null);
  const [selectedCharId, setSelectedCharId] = useState<string | null>(null);
  const [editMode, setEditMode] = useState(false);

  // Shared SAP F4 Value Help modal (for Object Pages)
  const [f4Modal, setF4Modal] = useState<F4ModalState | null>(null);

  const selectedPlan = useMemo(
    () => plans.find((p) => p.id === selectedPlanId) ?? null,
    [plans, selectedPlanId]
  );

  const radioSelectedPlan = useMemo(
    () => plans.find((p) => p.id === radioSelectedPlanId) ?? null,
    [plans, radioSelectedPlanId]
  );

  // Editable draft copy when Edit Mode is enabled
  const [draftPlan, setDraftPlan] = useState<InspectionPlan | null>(null);

  useEffect(() => {
    if (selectedPlan) {
      setDraftPlan(JSON.parse(JSON.stringify(selectedPlan)));
    } else {
      setDraftPlan(null);
      setSelectedOpNo(null);
      setSelectedCharId(null);
      setEditMode(false);
    }
  }, [selectedPlan]);

  const currentPlan = editMode && draftPlan ? draftPlan : selectedPlan;
  const selectedOp: PlanOperation | null = useMemo(
    () => currentPlan?.operations.find((o) => o.operationNo === selectedOpNo) ?? null,
    [currentPlan, selectedOpNo]
  );
  const selectedChar: PlanCharacteristic | null = useMemo(
    () => selectedOp?.characteristics.find((c) => c.id === selectedCharId) ?? null,
    [selectedOp, selectedCharId]
  );

  const handleGoHome = () => {
    setSelectedPlanId(null);
    setSelectedOpNo(null);
    setSelectedCharId(null);
    setEditMode(false);
  };

  // Sync dynamic Fiori shell breadcrumbs
  useEffect(() => {
    const crumbs: { label: string; onClick?: () => void }[] = [
      {
        label: selectedPlan ? 'Home' : 'Manage Inspection Plans',
        onClick: () => {
          setSelectedPlanId(null);
          setSelectedOpNo(null);
          setSelectedCharId(null);
          setEditMode(false);
        },
      },
    ];
    if (selectedPlan) {
      crumbs.push({
        label: `Inspection Plan ${selectedPlan.group}-${selectedPlan.groupCounter}`,
        onClick: () => {
          setSelectedOpNo(null);
          setSelectedCharId(null);
        },
      });
    }
    if (selectedOp) {
      crumbs.push({
        label: `Operations ${selectedOp.operationNo}`,
        onClick: () => setSelectedCharId(null),
      });
    }
    if (selectedChar) {
      crumbs.push({
        label: `Characteristic ${selectedChar.itemNo}`,
      });
    }
    setBreadcrumbs(crumbs);
  }, [selectedPlan, selectedOp, selectedChar, setBreadcrumbs, setSelectedPlanId]);

  const filteredPlans = useMemo(() => {
    const f = appliedFilters;
    const base = plans.filter((p) => {
      const q = f.search.trim().toLowerCase();
      if (q) {
        const hay =
          `${p.id} ${p.description} ${p.plant} ${p.usage} ${p.status} ${p.materialCode} ${p.materialDesc} ${p.validFrom}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (f.plant.trim() && !p.plant.toLowerCase().includes(f.plant.trim().toLowerCase())) {
        return false;
      }
      if (f.group.trim() && p.group.toLowerCase() !== f.group.trim().toLowerCase() && !p.group.toLowerCase().includes(f.group.trim().toLowerCase())) {
        return false;
      }
      if (
        f.groupCounter.trim() &&
        !p.groupCounter.toLowerCase().includes(f.groupCounter.trim().toLowerCase())
      ) {
        return false;
      }
      if (f.status !== 'ALL' && !p.status.includes(f.status)) return false;
      if (f.validFrom && p.validFrom < f.validFrom) return false;
      if (f.material.trim()) {
        const mq = f.material.trim().toLowerCase();
        const matchHeader =
          p.materialCode.toLowerCase().includes(mq) ||
          p.materialDesc.toLowerCase().includes(mq);
        const matchAssign = p.materialAssignments.some(
          (ma) =>
            ma.materialCode.toLowerCase().includes(mq) ||
            ma.materialDesc.toLowerCase().includes(mq)
        );
        if (!matchHeader && !matchAssign) return false;
      }
      return true;
    });

    if (sortBy === 'default') return base;
    const sorted = [...base];
    if (sortBy === 'groupDesc') {
      sorted.sort((a, b) => Number(b.group) - Number(a.group) || Number(b.groupCounter) - Number(a.groupCounter));
    } else if (sortBy === 'groupAsc') {
      sorted.sort((a, b) => Number(a.group) - Number(b.group) || Number(a.groupCounter) - Number(b.groupCounter));
    } else if (sortBy === 'descAsc') {
      sorted.sort((a, b) => a.description.localeCompare(b.description));
    } else if (sortBy === 'plantAsc') {
      sorted.sort((a, b) => a.plant.localeCompare(b.plant) || Number(b.group) - Number(a.group));
    } else if (sortBy === 'validDesc') {
      sorted.sort((a, b) => b.validFrom.localeCompare(a.validFrom));
    }
    return sorted;
  }, [plans, appliedFilters, sortBy]);

  const canEdit = role === 'ALL' || role === 'ENGINEER';

  const handleEnterEdit = () => {
    if (!canEdit) return;
    if (!draftPlan && selectedPlan) {
      setDraftPlan(JSON.parse(JSON.stringify(selectedPlan)));
    }
    setEditMode(true);
  };

  const handleSavePlan = () => {
    if (!draftPlan) return;
    updatePlan({
      ...draftPlan,
      changedBy: 'CB9980000011',
      changedOn: SAP_KEY_DATE,
    });
    setEditMode(false);
  };

  const handleCancelEdit = () => {
    if (selectedPlan) {
      setDraftPlan(JSON.parse(JSON.stringify(selectedPlan)));
    }
    setEditMode(false);
    pushToast({
      type: 'info',
      title: 'Draft changes discarded',
      detail: `Restored Inspection Plan ${selectedPlan?.id ?? ''} to last saved state.`,
    });
  };

  const updateDraftOp = (updater: (op: PlanOperation) => PlanOperation) => {
    setDraftPlan((prev) => {
      if (!prev || !selectedOpNo) return prev;
      return {
        ...prev,
        operations: prev.operations.map((op) =>
          op.operationNo === selectedOpNo ? updater(op) : op
        ),
      };
    });
  };

  const updateDraftChar = (updater: (ch: PlanCharacteristic) => PlanCharacteristic) => {
    setDraftPlan((prev) => {
      if (!prev || !selectedOpNo || !selectedCharId) return prev;
      return {
        ...prev,
        operations: prev.operations.map((op) => {
          if (op.operationNo !== selectedOpNo) return op;
          return {
            ...op,
            characteristics: op.characteristics.map((ch) =>
              ch.id === selectedCharId ? updater(ch) : ch
            ),
          };
        }),
      };
    });
  };

  const notify = (type: 'success' | 'info' | 'warning', title: string, detail?: string) => {
    pushToast({ type, title, detail });
  };

  // List Report Handlers
  const handleRunGo = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setAppliedFilters({ ...stagedFilters });
  };

  const handleSelectVariant = (v: (typeof PLAN_VARIANTS)[number]) => {
    setActiveVariant(v.id);
    setStagedFilters({ ...v.filters });
    setAppliedFilters({ ...v.filters });
    setVariantMenuOpen(false);
  };

  const handleOpenCreateModal = () => {
    if (!canEdit) {
      pushToast({
        type: 'warning',
        title: 'Read-only role',
        detail: 'Switch to Quality Engineer or All Roles to create Inspection Plans.',
      });
      return;
    }
    const maxGrp = plans.reduce((acc, p) => Math.max(acc, parseInt(p.group, 10) || 0), 28);
    setNewPlanGroup(String(maxGrp + 1));
    setNewPlanCounter('1');
    setNewPlanDesc('');
    setNewPlanPlant('1100');
    setNewPlanUsage('5 (Goods Receipt)');
    setNewPlanStatus('4 (Released (General))');
    setNewPlanValidFrom('2026-12-10');
    setNewPlanMaterialCode('');
    setNewPlanMaterialDesc('');
    setCreateModalOpen(true);
  };

  const handleCreatePlanSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const grp = newPlanGroup.trim();
    const ctr = newPlanCounter.trim() || '1';
    const desc = newPlanDesc.trim();
    if (!grp || !desc) return;
    const planId = `${grp}/${ctr}`;
    if (plans.some((p) => p.id === planId)) {
      pushToast({
        type: 'warning',
        title: `Inspection Plan ${planId} already exists`,
        detail: 'Choose a unique Group / Group Counter combination.',
      });
      return;
    }
    const matCode = newPlanMaterialCode.trim().toUpperCase() || `MAT-${grp.padStart(4, '0')}`;
    const matDesc = newPlanMaterialDesc.trim() || desc;
    const created: InspectionPlan = {
      id: planId,
      group: grp,
      groupCounter: ctr,
      description: desc,
      plant: newPlanPlant,
      usage: newPlanUsage,
      status: newPlanStatus,
      validFrom: newPlanValidFrom,
      lotSizeFrom: 0,
      lotSizeTo: 99999999,
      uom: 'PC',
      inspPoints: '000 (Without Inspection Points)',
      dynModLevel: '1 (At Lot Level)',
      dynModRule: 'ZDM1 (Normal -> Reduced after 5 OK Lots)',
      materialCode: matCode,
      materialDesc: matDesc,
      materialAssignments: [
        {
          materialCode: matCode,
          materialDesc: matDesc,
          plant: newPlanPlant,
          supplier: '',
          customer: '',
        },
      ],
      operations: [
        {
          operationNo: '0010',
          controlKey: 'QM01',
          description: 'Quality Inspection',
          plant: newPlanPlant,
          workCenter: `QCLAB-${newPlanPlant.slice(-2)} (Plant ${newPlanPlant} QC Lab)`,
          baseQty: 1,
          uom: 'PC',
          headerToOpRatio: 'Header 1 : Operation 1',
          characteristics: [
            {
              id: `char-new-${Date.now()}-10`,
              itemNo: '0010',
              micCode: 'PH_VALUE',
              description: 'pH Value',
              type: 'Quantitative',
              lowerLimit: 5.0,
              upperLimit: 8.0,
              targetValue: 6.5,
              uom: 'pH',
              decimalPlaces: 2,
              samplingProcedure: 'Sampling for RM (Z_TEST_1)',
              controlIndicators: {
                requiredChar: true,
                samplingProc: true,
                singleResults: true,
                docuRequired: true,
                printControl: 'Print on ISO COA',
              },
              createdBy: 'CB9980000011',
              createdOn: newPlanValidFrom,
              version: '1',
              plant: newPlanPlant,
            },
          ],
        },
      ],
      attachments: [],
      createdBy: 'CB9980000011',
      createdOn: newPlanValidFrom,
      changedBy: 'CB9980000011',
      changedOn: newPlanValidFrom,
    };
    addPlan(created);
    setRadioSelectedPlanId(created.id);
    setCreateModalOpen(false);
  };

  const handleCopySelectedPlan = () => {
    if (!radioSelectedPlan) return;
    if (!canEdit) {
      pushToast({
        type: 'warning',
        title: 'Read-only role',
        detail: 'Switch to Quality Engineer or All Roles to copy Inspection Plans.',
      });
      return;
    }
    const existingCountersForGroup = plans
      .filter((p) => p.group === radioSelectedPlan.group)
      .map((p) => parseInt(p.groupCounter, 10) || 1);
    const nextCounter = String(Math.max(...existingCountersForGroup, 1) + 1);
    const nextId = `${radioSelectedPlan.group}/${nextCounter}`;
    const clone: InspectionPlan = {
      ...JSON.parse(JSON.stringify(radioSelectedPlan)),
      id: nextId,
      groupCounter: nextCounter,
      description: `${radioSelectedPlan.description} (Copy)`,
      validFrom: '2026-12-10',
      createdOn: '2026-12-10',
      changedOn: '2026-12-10',
    };
    addPlan(clone);
    setRadioSelectedPlanId(clone.id);
  };

  const handleConfirmDelete = () => {
    if (!deleteConfirmPlan) return;
    const deletedId = deleteConfirmPlan.id;
    deletePlan(deletedId);
    if (radioSelectedPlanId === deletedId) {
      setRadioSelectedPlanId(null);
    }
    setDeleteConfirmPlan(null);
  };

  const handleExportSpreadsheet = (format: 'csv' | 'tsv') => {
    const sep = format === 'csv' ? ',' : '\t';
    const headers = [
      'Group/Group Counter',
      'Inspection Plan Description',
      'Overall Status',
      'Plant',
      'Usage',
      'Valid-From Date',
    ];
    const rows = filteredPlans.map((p) => [
      p.id,
      `"${p.description.replace(/"/g, '""')}"`,
      `"${p.status}"`,
      p.plant,
      `"${p.usage}"`,
      p.validFrom,
    ]);
    const content = [headers.join(sep), ...rows.map((r) => r.join(sep))].join('\n');
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Inspection_Plans_${filteredPlans.length}.${format === 'csv' ? 'csv' : 'xls'}`;
    a.click();
    URL.revokeObjectURL(url);
    setExportMenuOpen(false);
    pushToast({
      type: 'success',
      title: `Exported ${filteredPlans.length} Inspection Plans`,
      detail: `Downloaded spreadsheet (${format.toUpperCase()}) for current view.`,
    });
  };

  // Unique values for List Report Value Help dialogs
  const uniqueGroups = useMemo(() => {
    const map = new Map<string, { group: string; sampleDesc: string; plant: string }>();
    plans.forEach((p) => {
      if (!map.has(p.group)) {
        map.set(p.group, { group: p.group, sampleDesc: p.description, plant: p.plant });
      }
    });
    return Array.from(map.values());
  }, [plans]);

  const uniqueCounters = useMemo(() => {
    return Array.from(new Set(plans.map((p) => p.groupCounter))).sort();
  }, [plans]);

  const uniqueMaterials = useMemo(() => {
    const map = new Map<string, { code: string; desc: string; plant: string; planId: string }>();
    plans.forEach((p) => {
      if (!map.has(p.materialCode)) {
        map.set(p.materialCode, {
          code: p.materialCode,
          desc: p.materialDesc,
          plant: p.plant,
          planId: p.id,
        });
      }
    });
    return Array.from(map.values());
  }, [plans]);

  // LEVEL 4: CHARACTERISTIC OBJECT PAGE
  if (currentPlan && selectedOp && selectedChar) {
    return (
      <>
        <CharacteristicObjectPage
          currentPlan={currentPlan}
          selectedOp={selectedOp}
          selectedChar={selectedChar}
          editMode={editMode}
          canEdit={canEdit}
          onGoHome={handleGoHome}
          onGoPlan={() => {
            setSelectedCharId(null);
            setSelectedOpNo(null);
          }}
          onBack={() => setSelectedCharId(null)}
          onEnterEdit={handleEnterEdit}
          onSave={handleSavePlan}
          onCancel={handleCancelEdit}
          onUpdateChar={updateDraftChar}
        />
        <F4ValueHelpModal modal={f4Modal} onClose={() => setF4Modal(null)} />
      </>
    );
  }

  // LEVEL 3: OPERATIONS 0010 OBJECT PAGE
  if (currentPlan && selectedOp) {
    return (
      <>
        <OperationObjectPage
          allPlans={plans}
          currentPlan={currentPlan}
          selectedOp={selectedOp}
          editMode={editMode}
          canEdit={canEdit}
          onGoHome={handleGoHome}
          onBack={() => setSelectedOpNo(null)}
          onEnterEdit={handleEnterEdit}
          onSave={handleSavePlan}
          onCancel={handleCancelEdit}
          onUpdateOp={updateDraftOp}
          onSelectChar={(id) => setSelectedCharId(id)}
          onOpenF4={setF4Modal}
          onNotify={notify}
        />
        <F4ValueHelpModal modal={f4Modal} onClose={() => setF4Modal(null)} />
      </>
    );
  }

  // LEVEL 2: PLAN DETAIL OBJECT PAGE
  if (currentPlan) {
    return (
      <>
        <PlanDetailObjectPage
          allPlans={plans}
          currentPlan={currentPlan}
          draftPlan={draftPlan}
          setDraftPlan={setDraftPlan}
          editMode={editMode}
          canEdit={canEdit}
          onBack={handleGoHome}
          onEnterEdit={handleEnterEdit}
          onSave={handleSavePlan}
          onCancel={handleCancelEdit}
          onSelectOp={(opNo) => setSelectedOpNo(opNo)}
          onOpenMaterialMaster={() => navigateTo({ route: 'material-master' })}
          onOpenF4={setF4Modal}
          onNotify={notify}
        />
        <F4ValueHelpModal modal={f4Modal} onClose={() => setF4Modal(null)} />
      </>
    );
  }

  const currentVariantMeta =
    PLAN_VARIANTS.find((v) => v.id === activeVariant) ?? PLAN_VARIANTS[0];

  const activeFilterCount = Object.entries(appliedFilters).filter(
    ([k, v]) => (k === 'status' ? v !== 'ALL' : v.trim() !== '')
  ).length;

  // LEVEL 1: SAP S/4HANA LIST REPORT VIEW (#InspectionBillOfOperations-manage)
  return (
    <div className="space-y-0">
      {/* Sticky/Pinnable SAP Fiori List Report Header + 2-Row Filter Bar */}
      <div
        className={`${
          headerPinned ? 'sticky -top-6 z-20' : 'relative'
        } -mx-6 px-6 pt-3 pb-0 bg-[#1c2228] border-b border-[#2e3742] shadow-sm`}
      >
        {/* 1. VARIANT HEADER BAR: Standard ∨ (Left) & Share/Export Icon (Right) */}
        <div className="flex items-center justify-between gap-3 pb-3">
          <div className="relative" ref={variantRef}>
            <button
              type="button"
              onClick={() => setVariantMenuOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 text-lg font-semibold text-white hover:text-[#4DB1FF] transition-colors focus:outline-none"
            >
              <span>{currentVariantMeta.label}</span>
              <ChevronDown className="w-4 h-4 text-[#4DB1FF]" />
            </button>

            {variantMenuOpen && (
              <div className="absolute left-0 mt-1.5 w-72 bg-[#1c2228] border border-[#3a4654] rounded-lg shadow-2xl py-1.5 z-40">
                <div className="px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#8FA3B8] border-b border-[#2e3742]">
                  My Views
                </div>
                {PLAN_VARIANTS.map((v) => {
                  const selected = v.id === activeVariant;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => handleSelectVariant(v)}
                      className={`w-full px-3.5 py-2 text-left text-xs flex items-center justify-between transition-colors ${
                        selected
                          ? 'bg-[#0070F2]/20 text-[#4DB1FF] font-medium'
                          : 'text-[#DCE2E8] hover:bg-[#242d37]'
                      }`}
                    >
                      <span>{v.label}</span>
                      {selected && <Check className="w-3.5 h-3.5 text-[#4DB1FF]" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Share Icon Button */}
          <div className="relative" ref={shareRef}>
            <button
              type="button"
              onClick={() => setShareMenuOpen((v) => !v)}
              title="Share"
              aria-label="Share View"
              className="h-8 w-8 rounded hover:bg-[#242d37] text-[#C8D1DB] hover:text-white flex items-center justify-center transition-colors"
            >
              <Share2 className="w-4 h-4" />
            </button>
            {shareMenuOpen && (
              <div className="absolute right-0 mt-1.5 w-52 bg-[#1c2228] border border-[#3a4654] rounded-lg shadow-2xl py-1 z-40 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setShareMenuOpen(false);
                    pushToast({
                      type: 'info',
                      title: 'View link copied',
                      detail: 'Manage Inspection Plans (#InspectionBillOfOperations-manage)',
                    });
                  }}
                  className="w-full px-3.5 py-2 text-left text-[#DCE2E8] hover:bg-[#242d37]"
                >
                  Copy Link
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShareMenuOpen(false);
                    handleExportSpreadsheet('csv');
                  }}
                  className="w-full px-3.5 py-2 text-left text-[#DCE2E8] hover:bg-[#242d37]"
                >
                  Export Current View (CSV)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShareMenuOpen(false);
                    pushToast({
                      type: 'success',
                      title: 'Saved as Launchpad Tile',
                      detail: `Pinned "${currentVariantMeta.label}" view to Perfect Business Home.`,
                    });
                  }}
                  className="w-full px-3.5 py-2 text-left text-[#DCE2E8] hover:bg-[#242d37]"
                >
                  Save as Tile
                </button>
              </div>
            )}
          </div>
        </div>

        {/* 2. EXACT 2-ROW SAP FIORI FILTER BAR */}
        {!filterCollapsed && (
          <form onSubmit={handleRunGo} className="pb-4 space-y-3">
            {/* Row 1: Search | Plant: | Group: | Group Counter: | Overall Status: | Valid-From Date: */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
              {visibleFilters.includes('search') && (
                <div>
                  <label className="block text-[11px] text-[#98A6B5] mb-1">Search</label>
                  <div className="relative">
                    <input
                      type="text"
                      value={stagedFilters.search}
                      onChange={(e) =>
                        setStagedFilters((p) => ({ ...p, search: e.target.value }))
                      }
                      placeholder="Search"
                      className="w-full h-8 pl-2.5 pr-8 rounded bg-[#12171c] border border-[#3a4654] focus:border-[#4DB1FF] focus:outline-none text-xs text-white placeholder-[#6D7E91]"
                    />
                    <Search className="w-3.5 h-3.5 text-[#8FA3B8] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>
              )}

              {visibleFilters.includes('plant') && (
                <div>
                  <label className="block text-[11px] text-[#98A6B5] mb-1">Plant:</label>
                  <div className="relative flex items-center">
                    <input
                      type="text"
                      value={stagedFilters.plant}
                      onChange={(e) =>
                        setStagedFilters((p) => ({ ...p, plant: e.target.value }))
                      }
                      placeholder=""
                      className="w-full h-8 pl-2.5 pr-8 rounded bg-[#12171c] border border-[#3a4654] focus:border-[#4DB1FF] focus:outline-none font-mono-num text-xs text-white"
                    />
                    <button
                      type="button"
                      title="Value Help: Plant (F4)"
                      onClick={() => {
                        setListVhSearch('');
                        setListVhKind('plant');
                      }}
                      className="absolute right-1 p-1 rounded text-[#8FA3B8] hover:text-[#4DB1FF] hover:bg-[#232b34]"
                    >
                      <Layers className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {visibleFilters.includes('group') && (
                <div>
                  <label className="block text-[11px] text-[#98A6B5] mb-1">Group:</label>
                  <div className="relative flex items-center">
                    <input
                      type="text"
                      value={stagedFilters.group}
                      onChange={(e) =>
                        setStagedFilters((p) => ({ ...p, group: e.target.value }))
                      }
                      placeholder=""
                      className="w-full h-8 pl-2.5 pr-8 rounded bg-[#12171c] border border-[#3a4654] focus:border-[#4DB1FF] focus:outline-none font-mono-num text-xs text-white"
                    />
                    <button
                      type="button"
                      title="Value Help: Group (F4)"
                      onClick={() => {
                        setListVhSearch('');
                        setListVhKind('group');
                      }}
                      className="absolute right-1 p-1 rounded text-[#8FA3B8] hover:text-[#4DB1FF] hover:bg-[#232b34]"
                    >
                      <Layers className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {visibleFilters.includes('groupCounter') && (
                <div>
                  <label className="block text-[11px] text-[#98A6B5] mb-1">Group Counter:</label>
                  <div className="relative flex items-center">
                    <input
                      type="text"
                      value={stagedFilters.groupCounter}
                      onChange={(e) =>
                        setStagedFilters((p) => ({ ...p, groupCounter: e.target.value }))
                      }
                      placeholder=""
                      className="w-full h-8 pl-2.5 pr-8 rounded bg-[#12171c] border border-[#3a4654] focus:border-[#4DB1FF] focus:outline-none font-mono-num text-xs text-white"
                    />
                    <button
                      type="button"
                      title="Value Help: Group Counter (F4)"
                      onClick={() => {
                        setListVhSearch('');
                        setListVhKind('groupCounter');
                      }}
                      className="absolute right-1 p-1 rounded text-[#8FA3B8] hover:text-[#4DB1FF] hover:bg-[#232b34]"
                    >
                      <Layers className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {visibleFilters.includes('status') && (
                <div>
                  <label className="block text-[11px] text-[#98A6B5] mb-1">Overall Status:</label>
                  <select
                    value={stagedFilters.status}
                    onChange={(e) =>
                      setStagedFilters((p) => ({ ...p, status: e.target.value }))
                    }
                    className="w-full h-8 px-2 rounded bg-[#12171c] border border-[#3a4654] focus:border-[#4DB1FF] focus:outline-none text-xs text-white"
                  >
                    <option value="ALL">All</option>
                    <option value="4 (Released">4 (Released (General))</option>
                    <option value="1 (Created)">1 (Created)</option>
                  </select>
                </div>
              )}

              {visibleFilters.includes('validFrom') && (
                <div>
                  <label className="block text-[11px] text-[#98A6B5] mb-1">Valid-From Date:</label>
                  <div className="relative flex items-center">
                    <input
                      type="date"
                      value={stagedFilters.validFrom}
                      onChange={(e) =>
                        setStagedFilters((p) => ({ ...p, validFrom: e.target.value }))
                      }
                      className="w-full h-8 pl-2.5 pr-7 rounded bg-[#12171c] border border-[#3a4654] focus:border-[#4DB1FF] focus:outline-none font-mono-num text-xs text-white"
                    />
                    <Calendar className="w-3.5 h-3.5 text-[#8FA3B8] absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>
              )}
            </div>

            {/* Row 2: Material: (left) | Go (blue primary) + Adapt Filters (link) on the right */}
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="w-full sm:w-64">
                {visibleFilters.includes('material') && (
                  <>
                    <label className="block text-[11px] text-[#98A6B5] mb-1">Material:</label>
                    <div className="relative flex items-center">
                      <input
                        type="text"
                        value={stagedFilters.material}
                        onChange={(e) =>
                          setStagedFilters((p) => ({ ...p, material: e.target.value }))
                        }
                        placeholder=""
                        className="w-full h-8 pl-2.5 pr-8 rounded bg-[#12171c] border border-[#3a4654] focus:border-[#4DB1FF] focus:outline-none text-xs text-white"
                      />
                      <button
                        type="button"
                        title="Value Help: Material (F4)"
                        onClick={() => {
                          setListVhSearch('');
                          setListVhKind('material');
                        }}
                        className="absolute right-1 p-1 rounded text-[#8FA3B8] hover:text-[#4DB1FF] hover:bg-[#232b34]"
                      >
                        <Layers className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </>
                )}
              </div>

              <div className="flex items-center gap-3 ml-auto">
                <button
                  type="submit"
                  className="h-8 px-4 rounded bg-[#0070F2] hover:bg-[#1B80F5] text-white text-xs font-medium transition-colors"
                >
                  Go
                </button>
                <button
                  type="button"
                  onClick={() => setAdaptFiltersOpen(true)}
                  className="h-8 px-1.5 text-xs font-medium text-[#4DB1FF] hover:underline transition-colors"
                >
                  Adapt Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Center Divider with Circular Collapse (^) and Pin (📌) Icon Buttons */}
        <div className="relative h-0 flex items-center justify-center">
          <div className="flex items-center gap-1.5 translate-y-1/2 bg-[#12171c] px-1.5 rounded-full">
            <button
              type="button"
              onClick={() => setFilterCollapsed((v) => !v)}
              title={filterCollapsed ? 'Expand Filter Bar' : 'Collapse Filter Bar'}
              aria-label={filterCollapsed ? 'Expand Filter Bar' : 'Collapse Filter Bar'}
              className="h-6 w-6 rounded-full bg-[#1c2228] hover:bg-[#2a3440] border border-[#3a4654] text-[#4DB1FF] flex items-center justify-center shadow transition-colors"
            >
              {filterCollapsed ? (
                <ChevronDown className="w-3.5 h-3.5" />
              ) : (
                <ChevronUp className="w-3.5 h-3.5" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setHeaderPinned((v) => !v)}
              title={headerPinned ? 'Unpin Header' : 'Pin Header'}
              aria-label={headerPinned ? 'Unpin Header' : 'Pin Header'}
              className={`h-6 w-6 rounded-full border flex items-center justify-center shadow transition-colors ${
                headerPinned
                  ? 'bg-[#0070F2]/25 border-[#4DB1FF] text-[#4DB1FF]'
                  : 'bg-[#1c2228] hover:bg-[#2a3440] border-[#3a4654] text-[#98A6B5]'
              }`}
            >
              <Pin className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>

      {/* 3. INSPECTION PLANS TABLE + EXACT SAP TOOLBAR */}
      <div className="pt-5">
        <div className="bg-[#1c2228] border border-[#2e3742] rounded-lg overflow-hidden shadow-md">
          {/* Table Header & Exact SAP Toolbar */}
          <div className="px-4 py-2.5 bg-[#1c2228] border-b border-[#2e3742] flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-white">
              Inspection Plans ({filteredPlans.length})
            </h2>

            <div className="flex flex-wrap items-center gap-1.5">
              {/* Text Action Buttons: Create | Copy | Show Preview | Delete */}
              <button
                type="button"
                onClick={handleOpenCreateModal}
                className="h-8 px-3 rounded border border-[#3a4654] bg-[#232b34] hover:bg-[#2c3642] text-xs font-medium text-[#EAECEE] hover:text-white transition-colors"
              >
                Create
              </button>
              <button
                type="button"
                disabled={!radioSelectedPlan}
                onClick={handleCopySelectedPlan}
                className="h-8 px-3 rounded border border-transparent hover:border-[#3a4654] hover:bg-[#232b34] disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:border-transparent disabled:cursor-not-allowed text-xs font-medium text-[#C8D1DB] hover:text-white transition-colors"
              >
                Copy
              </button>
              <button
                type="button"
                disabled={!radioSelectedPlan}
                onClick={() => radioSelectedPlan && setPreviewModalPlan(radioSelectedPlan)}
                className="h-8 px-3 rounded border border-transparent hover:border-[#3a4654] hover:bg-[#232b34] disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:border-transparent disabled:cursor-not-allowed text-xs font-medium text-[#C8D1DB] hover:text-white transition-colors"
              >
                Show Preview
              </button>
              <button
                type="button"
                disabled={!radioSelectedPlan}
                onClick={() => {
                  if (!radioSelectedPlan) return;
                  if (!canEdit) {
                    pushToast({
                      type: 'warning',
                      title: 'Read-only role',
                      detail: 'Switch to Quality Engineer or All Roles to delete Inspection Plans.',
                    });
                    return;
                  }
                  setDeleteConfirmPlan(radioSelectedPlan);
                }}
                className="h-8 px-3 rounded border border-transparent hover:border-[#5a2d36] hover:bg-[#3a1f26] disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:border-transparent disabled:cursor-not-allowed text-xs font-medium text-[#C8D1DB] hover:text-[#FF7A90] transition-colors"
              >
                Delete
              </button>

              <span className="h-5 w-px bg-[#2e3742] mx-1" />

              {/* 3 Right-Side SAP Icon Buttons: Copy | Settings ⚙ | Export to Spreadsheet ∨ */}
              <button
                type="button"
                disabled={!radioSelectedPlan}
                onClick={handleCopySelectedPlan}
                title="Copy Selected Inspection Plan"
                aria-label="Copy Selected Inspection Plan"
                className="h-8 w-8 rounded hover:bg-[#242d37] disabled:opacity-35 disabled:cursor-not-allowed text-[#C8D1DB] hover:text-white flex items-center justify-center transition-colors"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setSettingsModalOpen(true)}
                title="Settings"
                aria-label="Table Settings"
                className="h-8 w-8 rounded hover:bg-[#242d37] text-[#C8D1DB] hover:text-white flex items-center justify-center transition-colors"
              >
                <Settings className="w-3.5 h-3.5" />
              </button>

              <div className="relative" ref={exportRef}>
                <button
                  type="button"
                  onClick={() => setExportMenuOpen((v) => !v)}
                  title="Export to Spreadsheet"
                  aria-label="Export to Spreadsheet"
                  className="h-8 px-2 rounded hover:bg-[#242d37] text-[#C8D1DB] hover:text-white inline-flex items-center gap-1 transition-colors"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <ChevronDown className="w-3 h-3 text-[#8FA3B8]" />
                </button>
                {exportMenuOpen && (
                  <div className="absolute right-0 mt-1.5 w-48 bg-[#1c2228] border border-[#3a4654] rounded-lg shadow-2xl py-1 z-40 text-xs">
                    <button
                      type="button"
                      onClick={() => handleExportSpreadsheet('csv')}
                      className="w-full px-3.5 py-2 text-left text-[#DCE2E8] hover:bg-[#242d37] flex items-center gap-2"
                    >
                      <Download className="w-3.5 h-3.5 text-[#4DB1FF]" />
                      <span>Export (.csv)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExportSpreadsheet('tsv')}
                      className="w-full px-3.5 py-2 text-left text-[#DCE2E8] hover:bg-[#242d37] flex items-center gap-2"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5 text-[#4DB1FF]" />
                      <span>Export As... (.xls)</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 4. EXACT 6 COLUMNS + RADIO SELECTION + RIGHT CHEVRON (>) */}
          <div className="overflow-x-auto overflow-y-auto max-h-[calc(100vh-320px)] min-h-[380px]">
            <table className="w-full text-sm border-collapse">
              <thead className="sticky top-0 z-10 bg-[#161c22] border-b border-[#2e3742]">
                <tr className="text-xs text-[#98A6B5] text-left">
                  <th className="w-11 px-3 py-2.5 text-center" aria-label="Select Row" />
                  <th className="px-3 py-2.5 font-medium whitespace-nowrap">
                    Group/Group Counter
                  </th>
                  <th className="px-4 py-2.5 font-medium whitespace-nowrap">
                    Inspection Plan Description
                  </th>
                  <th className="px-4 py-2.5 font-medium whitespace-nowrap">Overall Status</th>
                  <th className="px-4 py-2.5 font-medium whitespace-nowrap">Plant</th>
                  <th className="px-4 py-2.5 font-medium whitespace-nowrap">Usage</th>
                  <th className="px-4 py-2.5 font-medium whitespace-nowrap">Valid-From Date</th>
                  <th className="w-10 px-3 py-2.5" aria-label="Navigate" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[#25303D]">
                {filteredPlans.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-5 py-12 text-center text-sm text-[#98A6B5]">
                      No inspection plans match the current filter criteria.
                    </td>
                  </tr>
                ) : (
                  filteredPlans.map((plan) => {
                    const isRadioSelected = radioSelectedPlanId === plan.id;
                    const cellPad = compactRows ? 'py-2' : 'py-3';
                    return (
                      <tr
                        key={plan.id}
                        onClick={() => setSelectedPlanId(plan.id)}
                        className={`cursor-pointer transition-colors ${
                          isRadioSelected
                            ? 'bg-[#0070F2]/16 outline outline-1 -outline-offset-1 outline-[#4DB1FF]'
                            : 'hover:bg-[#222C38]'
                        }`}
                      >
                        {/* Far-left Radio Button (○) */}
                        <td
                          className={`px-3 ${cellPad} text-center`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setRadioSelectedPlanId((prev) =>
                              prev === plan.id ? null : plan.id
                            );
                          }}
                        >
                          <input
                            type="radio"
                            name="inspection-plan-row-select"
                            checked={isRadioSelected}
                            onChange={() => setRadioSelectedPlanId(plan.id)}
                            aria-label={`Select Inspection Plan ${plan.id}`}
                            className="w-4 h-4 accent-[#4DB1FF] cursor-pointer align-middle"
                          />
                        </td>

                        {/* 1. Group/Group Counter */}
                        <td
                          className={`px-3 ${cellPad} font-mono-num font-semibold text-white whitespace-nowrap`}
                        >
                          {plan.id}
                        </td>

                        {/* 2. Inspection Plan Description */}
                        <td className={`px-4 ${cellPad} font-medium text-[#EAECEE]`}>
                          {plan.description}
                        </td>

                        {/* 3. Overall Status */}
                        <td className={`px-4 ${cellPad} text-[#DCE2E8] whitespace-nowrap`}>
                          {plan.status}
                        </td>

                        {/* 4. Plant */}
                        <td
                          className={`px-4 ${cellPad} font-mono-num text-[#DCE2E8] whitespace-nowrap`}
                        >
                          {plan.plant}
                        </td>

                        {/* 5. Usage */}
                        <td className={`px-4 ${cellPad} text-[#DCE2E8] whitespace-nowrap`}>
                          {plan.usage}
                        </td>

                        {/* 6. Valid-From Date */}
                        <td
                          className={`px-4 ${cellPad} font-mono-num text-[#DCE2E8] whitespace-nowrap`}
                        >
                          {plan.validFrom}
                        </td>

                        {/* 7. Far-right Chevron > */}
                        <td className={`px-3 ${cellPad} text-right`}>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedPlanId(plan.id);
                            }}
                            title={`Open Inspection Plan ${plan.id}`}
                            aria-label={`Open Inspection Plan ${plan.id}`}
                            className="inline-flex items-center justify-center w-7 h-7 rounded hover:bg-[#2B3747] text-[#8FA3B8] hover:text-[#4DB1FF] transition-colors"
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
      </div>

      {/* =================================================================== */}
      {/* MODAL A: LIST REPORT VALUE HELP (PLANT / GROUP / COUNTER / MATERIAL) */}
      {/* =================================================================== */}
      {listVhKind && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setListVhKind(null)}
        >
          <div
            className="w-full max-w-xl bg-[#1c2228] border border-[#3a4654] rounded-lg shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3 bg-[#161c22] border-b border-[#2e3742] flex items-center justify-between">
              <div className="text-sm font-semibold text-white">
                Select:{' '}
                {listVhKind === 'plant'
                  ? 'Plant'
                  : listVhKind === 'group'
                  ? 'Group'
                  : listVhKind === 'groupCounter'
                  ? 'Group Counter'
                  : 'Material'}
              </div>
              <button
                type="button"
                onClick={() => setListVhKind(null)}
                className="text-[#98A6B5] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 border-b border-[#2e3742]">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#8FA3B8] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={listVhSearch}
                  onChange={(e) => setListVhSearch(e.target.value)}
                  placeholder="Search value..."
                  autoFocus
                  className="w-full h-8 pl-8 pr-3 rounded bg-[#12171c] border border-[#3a4654] focus:border-[#4DB1FF] focus:outline-none text-xs text-white"
                />
              </div>
            </div>
            <div className="max-h-72 overflow-y-auto">
              {listVhKind === 'plant' && (
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#161c22] text-[#98A6B5] border-b border-[#2e3742]">
                    <tr>
                      <th className="px-4 py-2">Plant</th>
                      <th className="px-4 py-2">Plant Name</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#252e38]">
                    {LIST_PLANTS_VH.filter(
                      (p) =>
                        !listVhSearch.trim() ||
                        p.code.toLowerCase().includes(listVhSearch.toLowerCase()) ||
                        p.name.toLowerCase().includes(listVhSearch.toLowerCase())
                    ).map((p) => (
                      <tr
                        key={p.code}
                        onClick={() => {
                          setStagedFilters((prev) => ({ ...prev, plant: p.code }));
                          setListVhKind(null);
                        }}
                        className="hover:bg-[#0070F2]/20 cursor-pointer"
                      >
                        <td className="px-4 py-2 font-mono-num font-semibold text-[#4DB1FF]">
                          {p.code}
                        </td>
                        <td className="px-4 py-2 text-white">{p.name}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              {listVhKind === 'group' && (
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#161c22] text-[#98A6B5] border-b border-[#2e3742]">
                    <tr>
                      <th className="px-4 py-2">Group</th>
                      <th className="px-4 py-2">Description</th>
                      <th className="px-4 py-2">Plant</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#252e38]">
                    {uniqueGroups
                      .filter(
                        (g) =>
                          !listVhSearch.trim() ||
                          g.group.toLowerCase().includes(listVhSearch.toLowerCase()) ||
                          g.sampleDesc.toLowerCase().includes(listVhSearch.toLowerCase())
                      )
                      .map((g) => (
                        <tr
                          key={g.group}
                          onClick={() => {
                            setStagedFilters((prev) => ({ ...prev, group: g.group }));
                            setListVhKind(null);
                          }}
                          className="hover:bg-[#0070F2]/20 cursor-pointer"
                        >
                          <td className="px-4 py-2 font-mono-num font-semibold text-[#4DB1FF]">
                            {g.group}
                          </td>
                          <td className="px-4 py-2 text-white">{g.sampleDesc}</td>
                          <td className="px-4 py-2 font-mono-num text-[#C8D1DB]">{g.plant}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              )}

              {listVhKind === 'groupCounter' && (
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#161c22] text-[#98A6B5] border-b border-[#2e3742]">
                    <tr>
                      <th className="px-4 py-2">Group Counter</th>
                      <th className="px-4 py-2">Description</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#252e38]">
                    {uniqueCounters
                      .filter((c) => !listVhSearch.trim() || c.includes(listVhSearch.trim()))
                      .map((c) => (
                        <tr
                          key={c}
                          onClick={() => {
                            setStagedFilters((prev) => ({ ...prev, groupCounter: c }));
                            setListVhKind(null);
                          }}
                          className="hover:bg-[#0070F2]/20 cursor-pointer"
                        >
                          <td className="px-4 py-2 font-mono-num font-semibold text-[#4DB1FF]">
                            {c}
                          </td>
                          <td className="px-4 py-2 text-white">Task List Group Counter {c}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              )}

              {listVhKind === 'material' && (
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#161c22] text-[#98A6B5] border-b border-[#2e3742]">
                    <tr>
                      <th className="px-4 py-2">Material</th>
                      <th className="px-4 py-2">Material Description</th>
                      <th className="px-4 py-2">Plant</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#252e38]">
                    {uniqueMaterials
                      .filter(
                        (m) =>
                          !listVhSearch.trim() ||
                          m.code.toLowerCase().includes(listVhSearch.toLowerCase()) ||
                          m.desc.toLowerCase().includes(listVhSearch.toLowerCase())
                      )
                      .map((m) => (
                        <tr
                          key={m.code}
                          onClick={() => {
                            setStagedFilters((prev) => ({ ...prev, material: m.code }));
                            setListVhKind(null);
                          }}
                          className="hover:bg-[#0070F2]/20 cursor-pointer"
                        >
                          <td className="px-4 py-2 font-mono-num font-semibold text-[#4DB1FF]">
                            {m.code}
                          </td>
                          <td className="px-4 py-2 text-white">{m.desc}</td>
                          <td className="px-4 py-2 font-mono-num text-[#C8D1DB]">{m.plant}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              )}
            </div>
            <div className="px-4 py-2.5 bg-[#161c22] border-t border-[#2e3742] flex justify-between">
              <button
                type="button"
                onClick={() => {
                  setStagedFilters((prev) => ({ ...prev, [listVhKind]: '' }));
                  setListVhKind(null);
                }}
                className="text-xs text-[#4DB1FF] hover:underline"
              >
                Clear Field
              </button>
              <button
                type="button"
                onClick={() => setListVhKind(null)}
                className="px-3.5 py-1.5 rounded bg-[#232b34] border border-[#3a4654] text-xs text-white"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL B: ADAPT FILTERS                                              */}
      {/* =================================================================== */}
      {adaptFiltersOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setAdaptFiltersOpen(false)}
        >
          <div
            className="w-full max-w-md bg-[#1c2228] border border-[#3a4654] rounded-lg shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3 bg-[#161c22] border-b border-[#2e3742] flex items-center justify-between">
              <div className="text-sm font-semibold text-white">Adapt Filters</div>
              <button
                type="button"
                onClick={() => setAdaptFiltersOpen(false)}
                className="text-[#98A6B5] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 divide-y divide-[#252e38]">
              {ALL_PLAN_FILTER_DEFS.map((def) => {
                const checked = visibleFilters.includes(def.key);
                return (
                  <label
                    key={def.key}
                    className="flex items-center justify-between py-2.5 text-xs text-[#DCE2E8] cursor-pointer hover:text-white"
                  >
                    <span>{def.label}</span>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setVisibleFilters((prev) =>
                          prev.includes(def.key)
                            ? prev.filter((k) => k !== def.key)
                            : [...prev, def.key]
                        )
                      }
                      className="accent-[#4DB1FF]"
                    />
                  </label>
                );
              })}
            </div>
            <div className="px-4 py-3 bg-[#161c22] border-t border-[#2e3742] flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  setVisibleFilters(ALL_PLAN_FILTER_DEFS.map((f) => f.key));
                  setStagedFilters(EMPTY_LIST_FILTERS);
                  setAppliedFilters(EMPTY_LIST_FILTERS);
                }}
                className="text-xs text-[#4DB1FF] hover:underline"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => {
                  setAdaptFiltersOpen(false);
                  setAppliedFilters({ ...stagedFilters });
                }}
                className="px-4 py-1.5 rounded bg-[#0070F2] hover:bg-[#1B80F5] text-white text-xs font-medium"
              >
                Go
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL C: CREATE INSPECTION PLAN                                     */}
      {/* =================================================================== */}
      {createModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setCreateModalOpen(false)}
        >
          <form
            onSubmit={handleCreatePlanSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-[#1c2228] border border-[#3a4654] rounded-lg shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3 bg-[#161c22] border-b border-[#2e3742] flex items-center justify-between">
              <div className="text-sm font-semibold text-white">Create Inspection Plan</div>
              <button
                type="button"
                onClick={() => setCreateModalOpen(false)}
                className="text-[#98A6B5] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3.5 text-xs">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[#C8D1DB] mb-1">
                    Group <span className="text-[#FF5C77]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={newPlanGroup}
                    onChange={(e) => setNewPlanGroup(e.target.value)}
                    className="w-full h-8 px-2.5 rounded bg-[#12171c] border border-[#3a4654] font-mono-num text-white"
                  />
                </div>
                <div>
                  <label className="block text-[#C8D1DB] mb-1">
                    Group Counter <span className="text-[#FF5C77]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={newPlanCounter}
                    onChange={(e) => setNewPlanCounter(e.target.value)}
                    className="w-full h-8 px-2.5 rounded bg-[#12171c] border border-[#3a4654] font-mono-num text-white"
                  />
                </div>
                <div>
                  <label className="block text-[#C8D1DB] mb-1">Plant</label>
                  <select
                    value={newPlanPlant}
                    onChange={(e) => setNewPlanPlant(e.target.value)}
                    className="w-full h-8 px-2 rounded bg-[#12171c] border border-[#3a4654] font-mono-num text-white"
                  >
                    {LIST_PLANTS_VH.slice(0, 5).map((pl) => (
                      <option key={pl.code} value={pl.code}>
                        {pl.code}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-[#C8D1DB] mb-1">
                  Inspection Plan Description <span className="text-[#FF5C77]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={newPlanDesc}
                  onChange={(e) => setNewPlanDesc(e.target.value)}
                  placeholder="e.g. EDIN CHILLI SAUCE 400G BOTTLE"
                  className="w-full h-8 px-2.5 rounded bg-[#12171c] border border-[#3a4654] text-white"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[#C8D1DB] mb-1">Usage</label>
                  <select
                    value={newPlanUsage}
                    onChange={(e) =>
                      setNewPlanUsage(
                        e.target.value as '5 (Goods Receipt)' | '1 (Production)'
                      )
                    }
                    className="w-full h-8 px-2 rounded bg-[#12171c] border border-[#3a4654] text-white"
                  >
                    <option value="5 (Goods Receipt)">5 (Goods Receipt)</option>
                    <option value="1 (Production)">1 (Production)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[#C8D1DB] mb-1">Overall Status</label>
                  <select
                    value={newPlanStatus}
                    onChange={(e) => setNewPlanStatus(e.target.value)}
                    className="w-full h-8 px-2 rounded bg-[#12171c] border border-[#3a4654] text-white"
                  >
                    <option value="4 (Released (General))">4 (Released (General))</option>
                    <option value="1 (Created)">1 (Created)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[#C8D1DB] mb-1">Valid-From Date</label>
                  <input
                    type="date"
                    value={newPlanValidFrom}
                    onChange={(e) => setNewPlanValidFrom(e.target.value)}
                    className="w-full h-8 px-2 rounded bg-[#12171c] border border-[#3a4654] font-mono-num text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 pt-1 border-t border-[#252e38]">
                <div>
                  <label className="block text-[#C8D1DB] mb-1">Assigned Material Code</label>
                  <input
                    type="text"
                    value={newPlanMaterialCode}
                    onChange={(e) => setNewPlanMaterialCode(e.target.value)}
                    placeholder="e.g. FG000510"
                    className="w-full h-8 px-2.5 rounded bg-[#12171c] border border-[#3a4654] font-mono-num text-white"
                  />
                </div>
                <div>
                  <label className="block text-[#C8D1DB] mb-1">Material Description</label>
                  <input
                    type="text"
                    value={newPlanMaterialDesc}
                    onChange={(e) => setNewPlanMaterialDesc(e.target.value)}
                    placeholder="Optional material short text"
                    className="w-full h-8 px-2.5 rounded bg-[#12171c] border border-[#3a4654] text-white"
                  />
                </div>
              </div>
            </div>
            <div className="px-5 py-3 bg-[#161c22] border-t border-[#2e3742] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreateModalOpen(false)}
                className="px-3.5 py-1.5 rounded bg-[#232b34] border border-[#3a4654] text-xs text-[#DCE2E8]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded bg-[#0070F2] hover:bg-[#1B80F5] text-white text-xs font-medium"
              >
                Create
              </button>
            </div>
          </form>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL D: SHOW PREVIEW                                               */}
      {/* =================================================================== */}
      {previewModalPlan && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setPreviewModalPlan(null)}
        >
          <div
            className="w-full max-w-2xl bg-[#1c2228] border border-[#3a4654] rounded-lg shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 bg-[#161c22] border-b border-[#2e3742] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Eye className="w-4 h-4 text-[#4DB1FF]" />
                <span className="text-sm font-semibold text-white">
                  Inspection Plan Preview — {previewModalPlan.id} ({previewModalPlan.description})
                </span>
              </div>
              <button
                type="button"
                onClick={() => setPreviewModalPlan(null)}
                className="text-[#98A6B5] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-[#161c22] border border-[#2e3742] rounded p-3.5">
                <div>
                  <div className="text-[#8FA3B8]">Group/Group Counter</div>
                  <div className="font-mono-num text-white font-semibold mt-0.5">
                    {previewModalPlan.id}
                  </div>
                </div>
                <div>
                  <div className="text-[#8FA3B8]">Plant</div>
                  <div className="font-mono-num text-white mt-0.5">{previewModalPlan.plant}</div>
                </div>
                <div>
                  <div className="text-[#8FA3B8]">Usage</div>
                  <div className="text-white mt-0.5">{previewModalPlan.usage}</div>
                </div>
                <div>
                  <div className="text-[#8FA3B8]">Overall Status</div>
                  <div className="text-[#5DC122] font-medium mt-0.5">{previewModalPlan.status}</div>
                </div>
                <div>
                  <div className="text-[#8FA3B8]">Valid-From Date</div>
                  <div className="font-mono-num text-white mt-0.5">
                    {previewModalPlan.validFrom}
                  </div>
                </div>
                <div>
                  <div className="text-[#8FA3B8]">Assigned Material</div>
                  <div className="font-mono-num text-[#4DB1FF] mt-0.5">
                    {previewModalPlan.materialCode}
                  </div>
                </div>
              </div>

              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#98A6B5] mb-2">
                  Operations &amp; Inspection Characteristics (
                  {previewModalPlan.operations.reduce((s, o) => s + o.characteristics.length, 0)})
                </div>
                <div className="border border-[#2e3742] rounded overflow-hidden">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-[#161c22] text-[#98A6B5] border-b border-[#2e3742]">
                      <tr>
                        <th className="px-3 py-2">Op.</th>
                        <th className="px-3 py-2">Char.</th>
                        <th className="px-3 py-2">MIC / Description</th>
                        <th className="px-3 py-2">Spec / Catalog</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#252e38]">
                      {previewModalPlan.operations.flatMap((op) =>
                        op.characteristics.map((ch) => (
                          <tr key={ch.id}>
                            <td className="px-3 py-2 font-mono-num text-[#C8D1DB]">
                              {op.operationNo}
                            </td>
                            <td className="px-3 py-2 font-mono-num text-[#C8D1DB]">{ch.itemNo}</td>
                            <td className="px-3 py-2 text-white">
                              <span className="font-mono-num text-[#4DB1FF] mr-1.5">
                                {ch.micCode}
                              </span>
                              <span>{ch.description}</span>
                            </td>
                            <td className="px-3 py-2 font-mono-num text-[#DCE2E8]">
                              {ch.type === 'Quantitative'
                                ? `${ch.lowerLimit} .. ${ch.upperLimit} ${ch.uom || ''}`
                                : `Set ${ch.selectedSet || 'RM01'}`}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
            <div className="px-5 py-3 bg-[#161c22] border-t border-[#2e3742] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPreviewModalPlan(null)}
                className="px-3.5 py-1.5 rounded bg-[#232b34] border border-[#3a4654] text-xs text-[#DCE2E8]"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = previewModalPlan.id;
                  setPreviewModalPlan(null);
                  setSelectedPlanId(id);
                }}
                className="px-4 py-1.5 rounded bg-[#0070F2] hover:bg-[#1B80F5] text-white text-xs font-medium"
              >
                Open Full Object Page
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL E: DELETE CONFIRMATION                                        */}
      {/* =================================================================== */}
      {deleteConfirmPlan && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setDeleteConfirmPlan(null)}
        >
          <div
            className="w-full max-w-md bg-[#1c2228] border border-[#5a2d36] rounded-lg shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3 bg-[#24161a] border-b border-[#5a2d36] flex items-center justify-between">
              <div className="text-sm font-semibold text-[#FF7A90]">Delete Inspection Plan</div>
              <button
                type="button"
                onClick={() => setDeleteConfirmPlan(null)}
                className="text-[#98A6B5] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 text-xs text-[#DCE2E8] leading-relaxed">
              Delete Inspection Plan{' '}
              <strong className="font-mono-num text-white">{deleteConfirmPlan.id}</strong> (
              <strong className="text-white">{deleteConfirmPlan.description}</strong>, Plant{' '}
              <span className="font-mono-num">{deleteConfirmPlan.plant}</span>)?
            </div>
            <div className="px-5 py-3 bg-[#161c22] border-t border-[#2e3742] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmPlan(null)}
                className="px-3.5 py-1.5 rounded bg-[#232b34] border border-[#3a4654] text-xs text-[#DCE2E8]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-1.5 rounded bg-[#C9364F] hover:bg-[#DE435D] text-white text-xs font-medium"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL F: TABLE VIEW SETTINGS (⚙)                                    */}
      {/* =================================================================== */}
      {settingsModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setSettingsModalOpen(false)}
        >
          <div
            className="w-full max-w-md bg-[#1c2228] border border-[#3a4654] rounded-lg shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3 bg-[#161c22] border-b border-[#2e3742] flex items-center justify-between">
              <div className="text-sm font-semibold text-white">View Settings</div>
              <button
                type="button"
                onClick={() => setSettingsModalOpen(false)}
                className="text-[#98A6B5] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs">
              <div>
                <label className="block text-[#98A6B5] mb-1.5">Sort Order</label>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                  className="w-full h-8 px-2.5 rounded bg-[#12171c] border border-[#3a4654] text-white"
                >
                  <option value="default">Standard SAP Order (28/1 → 1/1)</option>
                  <option value="groupDesc">Group / Counter (Descending)</option>
                  <option value="groupAsc">Group / Counter (Ascending)</option>
                  <option value="descAsc">Inspection Plan Description (A → Z)</option>
                  <option value="plantAsc">Plant (Ascending)</option>
                  <option value="validDesc">Valid-From Date (Newest First)</option>
                </select>
              </div>
              <label className="flex items-center justify-between pt-2 border-t border-[#252e38] cursor-pointer">
                <span className="text-[#DCE2E8]">Compact Row Density</span>
                <input
                  type="checkbox"
                  checked={compactRows}
                  onChange={(e) => setCompactRows(e.target.checked)}
                  className="accent-[#4DB1FF]"
                />
              </label>
            </div>
            <div className="px-5 py-3 bg-[#161c22] border-t border-[#2e3742] flex justify-end">
              <button
                type="button"
                onClick={() => setSettingsModalOpen(false)}
                className="px-4 py-1.5 rounded bg-[#0070F2] hover:bg-[#1B80F5] text-white text-xs font-medium"
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
