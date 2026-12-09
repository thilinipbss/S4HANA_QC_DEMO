import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronRight,
  Copy,
  Edit3,
  FileText,
  Layers,
  Lock,
  Plus,
  Save,
  Search,
  Trash2,
  Unlock,
  X,
} from 'lucide-react';
import {
  AnchorSectionDef,
  FioriAnchorTabBar,
  useObjectPageScrollSpy,
} from '../components/fiori/FioriObjectPage';
import { useQM } from '../context/QMContext';
import { PLANTS } from '../data/initialData';
import {
  InspectionPlan,
  MasterInspectionCharacteristic,
  PlanCharacteristic,
  PlanOperation,
} from '../types/qm';

/* -------------------------------------------------------------------------- */
/* SAP S/4HANA MASTER REFERENCE TABLES (F4 VALUE HELP & DROPDOWNS)            */
/* -------------------------------------------------------------------------- */
const CONTROL_KEY_OPTIONS = [
  { code: 'QM01', label: 'QM01-Insp. operation: Characteristics (QM01)' },
  { code: 'QM02', label: 'QM02-Insp. operation: No Characteristics (QM02)' },
  { code: 'QM03', label: 'QM03-Insp. operation: Confirmation Required (QM03)' },
];

const formatControlKey = (code: string): string => {
  const match = CONTROL_KEY_OPTIONS.find((opt) => opt.code === code);
  return match ? match.label : `${code}-Insp. operation: Characteristics (${code})`;
};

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

const SAP_KEY_DATE = '2026-12-08';

type F4Kind = 'plant' | 'uom' | 'workCenter';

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
                {PLANTS.filter(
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
  planId: string;
  onSave: () => void;
  onCancel: () => void;
}> = ({ planId, onSave, onCancel }) => (
  <div className="sticky bottom-0 z-30 -mx-6 px-6 py-3 bg-[#161c22]/95 backdrop-blur border-t border-[#324050] shadow-[0_-6px_20px_rgba(0,0,0,0.45)] flex flex-wrap items-center justify-between gap-3">
    <div className="flex items-center gap-2.5 text-xs text-[#98A6B5]">
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#0070F2]/20 border border-[#0070F2]/50 text-[#4DB1FF] font-medium">
        Draft Active
      </span>
      <span>
        Editing Inspection Plan <strong className="font-mono-num text-white">{planId}</strong> —
        draft changes are preserved across Plan, Operations, and Characteristics.
      </span>
    </div>
    <div className="flex items-center gap-2.5 shrink-0">
      <button
        type="button"
        onClick={onSave}
        className="px-4 py-1.5 rounded bg-[#0070F2] hover:bg-[#1B80F5] text-white text-xs font-medium flex items-center gap-1.5 transition-colors shadow-sm"
      >
        <Save className="w-3.5 h-3.5" />
        <span>Save</span>
      </button>
      <button
        type="button"
        onClick={onCancel}
        className="px-4 py-1.5 rounded border border-[#394759] hover:bg-[#242F3D] text-xs font-medium text-[#DCE2E8] transition-colors"
      >
        Cancel
      </button>
    </div>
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
/* LEVEL 2: INSPECTION PLAN OBJECT PAGE (STICKY HEADER + ALL 5 SECTIONS)      */
/* -------------------------------------------------------------------------- */
const PlanDetailObjectPage: React.FC<{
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
  const sections: AnchorSectionDef[] = useMemo(
    () => [
      { id: 'plan-general', label: 'General' },
      {
        id: 'plan-material',
        label: `Material Assignment (${currentPlan.materialAssignments.length})`,
      },
      { id: 'plan-operations', label: `Operations (${currentPlan.operations.length})` },
      { id: 'plan-attachments', label: `Attachments (${currentPlan.attachments.length})` },
      { id: 'plan-admin', label: 'Administrative Data' },
    ],
    [
      currentPlan.materialAssignments.length,
      currentPlan.operations.length,
      currentPlan.attachments.length,
    ]
  );

  const { activeSectionId, stickyHeaderRef, registerSection, scrollToSection } =
    useObjectPageScrollSpy({
      sections,
      resetKey: currentPlan.id,
    });

  const [checkedOps, setCheckedOps] = useState<string[]>([]);

  useEffect(() => {
    setCheckedOps((prev) => {
      const next = prev.filter((opNo) => currentPlan.operations.some((o) => o.operationNo === opNo));
      return next.length === prev.length ? prev : next;
    });
  }, [currentPlan.operations]);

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
      description: 'Additional Quality Inspection',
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

  const allOpsChecked =
    currentPlan.operations.length > 0 &&
    checkedOps.length === currentPlan.operations.length;

  const planSlug = `${currentPlan.group}-${currentPlan.groupCounter}`;

  return (
    <div className="space-y-5">
      {/* Sticky Object Page Header + Anchor Tabs */}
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
                onClick={onBack}
                className="text-[#4DB1FF] hover:underline"
              >
                Home
              </button>
              <span aria-hidden="true">/</span>
              <span className="text-[#EAECEE] font-medium">
                Inspection Plan {planSlug}
              </span>
            </nav>
            <div className="flex items-center gap-3">
              <h1 className="text-xl font-semibold text-white">
                {currentPlan.id} — {currentPlan.description}
              </h1>
              {editMode && (
                <span className="px-2 py-0.5 rounded bg-[#0070F2]/20 border border-[#0070F2]/50 text-[11px] font-medium text-[#4DB1FF]">
                  Draft
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs text-[#98A6B5]">
              <span>
                Plant: <strong className="font-mono-num text-white">{currentPlan.plant}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Usage: <strong className="text-white">{currentPlan.usage}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Status: <strong className="text-[#5DC122]">{currentPlan.status}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Key Date: <strong className="font-mono-num text-white">{SAP_KEY_DATE}</strong>
              </span>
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
                <span>{canEdit ? 'Edit' : 'Display Only'}</span>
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

      {/* SECTION 1: GENERAL */}
      <section ref={registerSection('plan-general')} className="space-y-5">
        <div className="bg-[#1c2228] border border-[#2e3742] rounded-lg p-6">
          <h2 className="text-sm font-semibold text-white mb-4">General — Header Data</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div>
              <label className="block text-xs text-[#98A6B5] mb-1">Group / Group Counter</label>
              <div className="font-mono-num text-sm font-medium text-white">
                {currentPlan.group} / {currentPlan.groupCounter}
              </div>
            </div>
            <div>
              <label className="block text-xs text-[#98A6B5] mb-1">Description</label>
              {editMode && draftPlan ? (
                <input
                  type="text"
                  value={draftPlan.description}
                  onChange={(e) => setDraftPlan({ ...draftPlan, description: e.target.value })}
                  className="w-full px-3 py-1.5 rounded bg-[#12171c] border border-[#394759] text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
                />
              ) : (
                <div className="text-sm text-white">{currentPlan.description}</div>
              )}
            </div>
            <div>
              <label className="block text-xs text-[#98A6B5] mb-1">Plant</label>
              <div className="font-mono-num text-sm text-white">
                {currentPlan.plant} (General Plant - Padukka)
              </div>
            </div>
            <div>
              <label className="block text-xs text-[#98A6B5] mb-1">Usage</label>
              {editMode && draftPlan ? (
                <select
                  value={draftPlan.usage}
                  onChange={(e) => setDraftPlan({ ...draftPlan, usage: e.target.value })}
                  className="w-full px-3 py-1.5 rounded bg-[#12171c] border border-[#394759] text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
                >
                  <option value="5 (Goods Receipt)">5 (Goods Receipt)</option>
                  <option value="6 (Production)">6 (Production)</option>
                  <option value="3 (Universal)">3 (Universal)</option>
                </select>
              ) : (
                <div className="text-sm text-white">{currentPlan.usage}</div>
              )}
            </div>
            <div>
              <label className="block text-xs text-[#98A6B5] mb-1">Overall Status</label>
              {editMode && draftPlan ? (
                <select
                  value={draftPlan.status}
                  onChange={(e) => setDraftPlan({ ...draftPlan, status: e.target.value })}
                  className="w-full px-3 py-1.5 rounded bg-[#12171c] border border-[#394759] text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
                >
                  <option value="4 (Released (General))">4 (Released (General))</option>
                  <option value="1 (Created)">1 (Created)</option>
                  <option value="2 (Released for Order)">2 (Released for Order)</option>
                </select>
              ) : (
                <div className="text-sm font-medium text-[#5DC122]">{currentPlan.status}</div>
              )}
            </div>
            <div>
              <label className="block text-xs text-[#98A6B5] mb-1">From Lot Size</label>
              <div className="font-mono-num text-sm text-white">
                {currentPlan.lotSizeFrom.toLocaleString()} {currentPlan.uom}
              </div>
            </div>
            <div>
              <label className="block text-xs text-[#98A6B5] mb-1">To Lot Size</label>
              <div className="font-mono-num text-sm text-white">
                {currentPlan.lotSizeTo.toLocaleString()} {currentPlan.uom}
              </div>
            </div>
            <div>
              <label className="block text-xs text-[#98A6B5] mb-1">Task List Unit of Measure</label>
              <div className="font-mono-num text-sm text-white">{currentPlan.uom}</div>
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-[#2e3742]">
            <h3 className="text-xs font-semibold text-[#C8D1DB] mb-3.5">Quality Management</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div>
                <label className="block text-xs text-[#98A6B5] mb-1">Inspection Points</label>
                <div className="text-sm text-white">{currentPlan.inspPoints}</div>
              </div>
              <div>
                <label className="block text-xs text-[#98A6B5] mb-1">
                  Dynamic Modification Level
                </label>
                <div className="text-sm text-white">{currentPlan.dynModLevel}</div>
              </div>
              <div>
                <label className="block text-xs text-[#98A6B5] mb-1">
                  Dynamic Modification Rule
                </label>
                <div className="text-sm text-white">{currentPlan.dynModRule}</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: MATERIAL ASSIGNMENT */}
      <section
        ref={registerSection('plan-material')}
        className="bg-[#1c2228] border border-[#2e3742] rounded-lg overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-[#2e3742] flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-white">
            Material Assignment ({currentPlan.materialAssignments.length})
          </h2>
          {currentPlan.materialCode === 'RM000021' && (
            <button
              type="button"
              onClick={onOpenMaterialMaster}
              className="text-xs font-medium text-[#4DB1FF] hover:underline"
            >
              Open RM000021 in Material Master (MM02) →
            </button>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#161c22] border-b border-[#2e3742] text-xs text-[#98A6B5] text-left">
                <th className="px-5 py-3 font-medium">Material</th>
                <th className="px-4 py-3 font-medium">Description</th>
                <th className="px-4 py-3 font-medium">Plant</th>
                <th className="px-4 py-3 font-medium">Supplier (Optional)</th>
                <th className="px-4 py-3 font-medium">Customer (Optional)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#25303D]">
              {currentPlan.materialAssignments.map((row, idx) => (
                <tr key={idx} className="hover:bg-[#222C38]">
                  <td className="px-5 py-3.5 font-mono-num font-medium text-[#4DB1FF]">
                    {row.materialCode}
                  </td>
                  <td className="px-4 py-3.5 text-white">{row.materialDesc}</td>
                  <td className="px-4 py-3.5 font-mono-num text-[#DCE2E8]">{row.plant}</td>
                  <td className="px-4 py-3.5 text-[#DCE2E8]">{row.supplier || '—'}</td>
                  <td className="px-4 py-3.5 text-[#DCE2E8]">{row.customer || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* SECTION 3: OPERATIONS (EXACT SAP S/4HANA #InspectionBillOfOperations-manage TABLE) */}
      <section
        ref={registerSection('plan-operations')}
        className="bg-[#1c2228] border border-[#2e3742] rounded-lg overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-[#2e3742] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-white">Operations</h2>
            <p className="text-xs text-[#98A6B5] mt-0.5">
              Items ({currentPlan.operations.length}) · Click the{' '}
              <strong className="text-[#EAECEE]">&gt;</strong> navigation arrow to open Operation
              details and Master Inspection Characteristics
            </p>
          </div>

          {editMode && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleAddOperation}
                className="px-3 py-1.5 rounded border border-[#394759] bg-[#222C38] hover:bg-[#2A3645] text-xs font-medium text-[#EAECEE] flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5 text-[#4DB1FF]" />
                <span>Create</span>
              </button>
              <button
                type="button"
                disabled={checkedOps.length === 0}
                onClick={handleDeleteSelectedOps}
                className="px-3 py-1.5 rounded border border-[#5A2D36] bg-[#361D24] hover:bg-[#49242E] disabled:opacity-40 disabled:cursor-not-allowed text-xs font-medium text-[#FF8CA0] flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            </div>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#161c22] border-b border-[#2e3742] text-xs text-[#98A6B5] text-left">
                <th className="pl-5 pr-2 py-3 w-10">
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
                <th className="px-4 py-3 font-medium whitespace-nowrap">Operations</th>
                <th className="px-4 py-3 font-medium whitespace-nowrap">Control Key</th>
                <th className="px-4 py-3 font-medium whitespace-nowrap">Description</th>
                <th className="px-4 py-3 font-medium whitespace-nowrap">Plant</th>
                <th className="px-4 py-3 font-medium whitespace-nowrap">Base Quantity</th>
                <th className="px-4 py-3 w-12 text-right font-medium" aria-label="Navigation"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#25303D]">
              {currentPlan.operations.map((op) => {
                const opPlant = op.plant ?? currentPlan.plant;
                const isChecked = checkedOps.includes(op.operationNo);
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
                      className="pl-5 pr-2 py-3"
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

                    <td className="px-4 py-3">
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
                      className="px-4 py-3 min-w-[270px]"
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
                          className="w-full h-8 px-2.5 rounded bg-[#12171c] border border-[#394759] text-xs text-white focus:border-[#4DB1FF] focus:outline-none"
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
                      className="px-4 py-3 min-w-[190px]"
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
                          className="w-full h-8 px-2.5 rounded bg-[#12171c] border border-[#394759] text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
                        />
                      ) : (
                        <span className="font-medium text-white">{op.description}</span>
                      )}
                    </td>

                    <td
                      className="px-4 py-3 min-w-[115px]"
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
                            className="w-full h-8 pl-2.5 pr-7 rounded bg-[#12171c] border border-[#394759] font-mono-num text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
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
                      className="px-4 py-3 min-w-[180px]"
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
                            className="w-16 h-8 px-2 rounded bg-[#12171c] border border-[#394759] font-mono-num text-sm text-right text-white focus:border-[#4DB1FF] focus:outline-none"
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
                              className="w-full h-8 pl-2 pr-7 rounded bg-[#12171c] border border-[#394759] font-mono-num text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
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

                    <td className="px-4 py-3 text-right">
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

      {/* SECTION 4: ATTACHMENTS */}
      <section
        ref={registerSection('plan-attachments')}
        className="bg-[#1c2228] border border-[#2e3742] rounded-lg p-6"
      >
        <h2 className="text-sm font-semibold text-white mb-3">
          Attachments — Controlled SOP & Specification Documents ({currentPlan.attachments.length})
        </h2>
        {currentPlan.attachments.length === 0 ? (
          <div className="text-sm text-[#98A6B5] py-5 text-center">
            No attachments linked to Inspection Plan {currentPlan.id}.
          </div>
        ) : (
          <div className="divide-y divide-[#25303D]">
            {currentPlan.attachments.map((att, i) => (
              <div key={i} className="py-3 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <FileText className="w-4 h-4 text-[#4DB1FF]" />
                  <div>
                    <div className="text-sm font-medium text-white">{att.name}</div>
                    <div className="text-xs text-[#98A6B5]">
                      {att.type} · {att.size} · Uploaded by {att.uploadedBy} on {att.date}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* SECTION 5: ADMINISTRATIVE DATA */}
      <section
        ref={registerSection('plan-admin')}
        className="bg-[#1c2228] border border-[#2e3742] rounded-lg p-6"
      >
        <h2 className="text-sm font-semibold text-white mb-4">Administrative Data</h2>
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

      {/* STICKY BOTTOM SAVE / CANCEL FOOTER IN EDIT MODE */}
      {editMode && (
        <StickyEditFooter planId={currentPlan.id} onSave={onSave} onCancel={onCancel} />
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* MAIN SCREEN: MANAGE INSPECTION PLANS                                       */
/* -------------------------------------------------------------------------- */
export const InspectionPlansScreen: React.FC = () => {
  const {
    plans,
    updatePlan,
    plant: globalPlant,
    role,
    selectedPlanId,
    setSelectedPlanId,
    setBreadcrumbs,
    navigateTo,
    pushToast,
  } = useQM();

  // Filter Bar state
  const [filterPlant, setFilterPlant] = useState(globalPlant);
  const [filterGroup, setFilterGroup] = useState('');
  const [filterCounter, setFilterCounter] = useState('');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [filterValidFrom, setFilterValidFrom] = useState('');
  const [filterMaterial, setFilterMaterial] = useState('');

  // Drilldown state
  const [selectedOpNo, setSelectedOpNo] = useState<string | null>(null);
  const [selectedCharId, setSelectedCharId] = useState<string | null>(null);
  const [editMode, setEditMode] = useState(false);

  // Shared SAP F4 Value Help modal
  const [f4Modal, setF4Modal] = useState<F4ModalState | null>(null);

  const selectedPlan = useMemo(
    () => plans.find((p) => p.id === selectedPlanId) ?? null,
    [plans, selectedPlanId]
  );

  // Editable draft copy when Edit Mode is enabled
  const [draftPlan, setDraftPlan] = useState<InspectionPlan | null>(null);

  useEffect(() => {
    setFilterPlant(globalPlant);
  }, [globalPlant]);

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
    return plans.filter((p) => {
      if (filterPlant && p.plant !== filterPlant) return false;
      if (filterGroup && !p.group.toLowerCase().includes(filterGroup.toLowerCase())) return false;
      if (filterCounter && !p.groupCounter.toLowerCase().includes(filterCounter.toLowerCase()))
        return false;
      if (filterStatus !== 'ALL' && !p.status.includes(filterStatus)) return false;
      if (filterValidFrom && p.validFrom < filterValidFrom) return false;
      if (
        filterMaterial &&
        !p.materialCode.toLowerCase().includes(filterMaterial.toLowerCase()) &&
        !p.materialDesc.toLowerCase().includes(filterMaterial.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [
    plans,
    filterPlant,
    filterGroup,
    filterCounter,
    filterStatus,
    filterValidFrom,
    filterMaterial,
  ]);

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

  // LEVEL 1: INSPECTION PLANS LIST VIEW
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-white">Manage Inspection Plans</h1>
          <p className="text-xs text-[#98A6B5] mt-1">
            Fiori App F3788 (#InspectionBillOfOperations-manage) · Maintain quality inspection task
            lists, operations, and master inspection characteristics
          </p>
        </div>
        <button
          type="button"
          onClick={() => setSelectedPlanId('4/1')}
          className="px-4 py-2 rounded-md bg-[#0070F2] hover:bg-[#1B80F5] text-white text-xs font-medium transition-colors whitespace-nowrap"
        >
          Open LDPE Plan 4/1
        </button>
      </div>

      {/* SAP Fiori Filter Bar */}
      <div className="bg-[#1c2228] border border-[#2e3742] rounded-lg p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3.5">
          <div>
            <label className="block text-xs text-[#98A6B5] mb-1">Plant</label>
            <input
              type="text"
              value={filterPlant}
              onChange={(e) => setFilterPlant(e.target.value)}
              placeholder="1100"
              className="w-full h-9 px-3 rounded bg-[#12171c] border border-[#324050] font-mono-num text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs text-[#98A6B5] mb-1">Group</label>
            <input
              type="text"
              value={filterGroup}
              onChange={(e) => setFilterGroup(e.target.value)}
              placeholder="e.g. 4"
              className="w-full h-9 px-3 rounded bg-[#12171c] border border-[#324050] font-mono-num text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs text-[#98A6B5] mb-1">Group Counter</label>
            <input
              type="text"
              value={filterCounter}
              onChange={(e) => setFilterCounter(e.target.value)}
              placeholder="e.g. 1"
              className="w-full h-9 px-3 rounded bg-[#12171c] border border-[#324050] font-mono-num text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs text-[#98A6B5] mb-1">Overall Status</label>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full h-9 px-2.5 rounded bg-[#12171c] border border-[#324050] text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
            >
              <option value="ALL">All Statuses</option>
              <option value="4 (Released">4 (Released (General))</option>
              <option value="1 (Created)">1 (Created)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-[#98A6B5] mb-1">Valid-From Date</label>
            <input
              type="date"
              value={filterValidFrom}
              onChange={(e) => setFilterValidFrom(e.target.value)}
              className="w-full h-9 px-2.5 rounded bg-[#12171c] border border-[#324050] font-mono-num text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs text-[#98A6B5] mb-1">Material</label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#8FA3B8] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={filterMaterial}
                onChange={(e) => setFilterMaterial(e.target.value)}
                placeholder="RM000021 / LDPE"
                className="w-full h-9 pl-8 pr-2.5 rounded bg-[#12171c] border border-[#324050] text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 mt-3 pt-3 border-t border-[#25303D]">
          <button
            type="button"
            onClick={() => {
              setFilterPlant('1100');
              setFilterGroup('');
              setFilterCounter('');
              setFilterStatus('ALL');
              setFilterValidFrom('');
              setFilterMaterial('');
            }}
            className="px-3 py-1.5 rounded text-xs text-[#98A6B5] hover:text-white hover:bg-[#242F3D] flex items-center gap-1"
          >
            <X className="w-3.5 h-3.5" />
            <span>Reset Filters</span>
          </button>
        </div>
      </div>

      {/* Inspection Plans Table */}
      <div className="bg-[#1c2228] border border-[#2e3742] rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#2e3742] flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white">
            Inspection Plans ({filteredPlans.length})
          </h2>
          <span className="text-xs text-[#98A6B5]">
            Click a row to open General, Material Assignment, Operations & Characteristics
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#161c22] border-b border-[#2e3742] text-xs text-[#98A6B5] text-left">
                <th className="px-5 py-3 font-medium">Group / Counter</th>
                <th className="px-4 py-3 font-medium">Inspection Plan Description</th>
                <th className="px-4 py-3 font-medium">Material</th>
                <th className="px-4 py-3 font-medium">Plant</th>
                <th className="px-4 py-3 font-medium">Usage</th>
                <th className="px-4 py-3 font-medium">Overall Status</th>
                <th className="px-4 py-3 font-medium">Valid-From</th>
                <th className="px-4 py-3 w-8"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#25303D]">
              {filteredPlans.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-sm text-[#98A6B5]">
                    No inspection plans match the current filter criteria.
                  </td>
                </tr>
              ) : (
                filteredPlans.map((plan) => (
                  <tr
                    key={plan.id}
                    onClick={() => setSelectedPlanId(plan.id)}
                    className="hover:bg-[#222C38] cursor-pointer transition-colors"
                  >
                    <td className="px-5 py-3.5 font-mono-num font-semibold text-[#4DB1FF]">
                      {plan.id}
                    </td>
                    <td className="px-4 py-3.5 font-medium text-white">{plan.description}</td>
                    <td className="px-4 py-3.5">
                      <span className="font-mono-num text-white">{plan.materialCode}</span>
                      <span className="text-[#98A6B5] ml-1.5 text-xs">({plan.materialDesc})</span>
                    </td>
                    <td className="px-4 py-3.5 font-mono-num text-[#DCE2E8]">{plan.plant}</td>
                    <td className="px-4 py-3.5 text-[#DCE2E8]">{plan.usage}</td>
                    <td className="px-4 py-3.5 text-[#5DC122] font-medium">{plan.status}</td>
                    <td className="px-4 py-3.5 font-mono-num text-[#DCE2E8]">{plan.validFrom}</td>
                    <td className="px-4 py-3.5 text-[#8FA3B8]">
                      <ChevronRight className="w-4 h-4" />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
