import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Edit3,
  FileText,
  Lock,
  Save,
  Search,
  X,
} from 'lucide-react';
import {
  AnchorSectionDef,
  FioriAnchorTabBar,
  useObjectPageScrollSpy,
} from '../components/fiori/FioriObjectPage';
import { useQM } from '../context/QMContext';
import { InspectionPlan, PlanCharacteristic, PlanOperation } from '../types/qm';

/* -------------------------------------------------------------------------- */
/* LEVEL 4: CHARACTERISTIC OBJECT PAGE (STICKY HEADER + ALL 5 SECTIONS)       */
/* -------------------------------------------------------------------------- */
const CharacteristicObjectPage: React.FC<{
  currentPlan: InspectionPlan;
  selectedOp: PlanOperation;
  selectedChar: PlanCharacteristic;
  editMode: boolean;
  canEdit: boolean;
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

  return (
    <div className="space-y-5">
      {/* Sticky Object Page Header + Anchor Tab Bar */}
      <div
        ref={stickyHeaderRef}
        className="sticky -top-6 z-20 -mx-6 px-6 pt-5 pb-0 bg-[#1B232D]/95 backdrop-blur border-b border-[#2A3441] shadow-md"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs text-[#98A6B5]">
              <button
                type="button"
                onClick={onBack}
                className="text-[#4DB1FF] hover:underline flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Operation {selectedOp.operationNo}</span>
              </button>
              <span aria-hidden="true">·</span>
              <span>Plan {currentPlan.id}</span>
              <span aria-hidden="true">·</span>
              <span>Master Inspection Characteristic</span>
            </div>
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
                <span>{canEdit ? 'Edit Characteristic' : 'Read-Only (Engineer Only)'}</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onSave}
                  className="px-4 py-2 rounded-md bg-[#0070F2] hover:bg-[#1B80F5] text-white text-xs font-medium flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Plan</span>
                </button>
                <button
                  type="button"
                  onClick={onCancel}
                  className="px-3.5 py-2 rounded-md border border-[#394759] hover:bg-[#242F3D] text-xs text-[#DCE2E8] whitespace-nowrap"
                >
                  Cancel
                </button>
              </>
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
        className="bg-[#1B232D] border border-[#2A3441] rounded-lg p-6"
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
                className="w-full px-3 py-1.5 rounded bg-[#12171C] border border-[#394759] text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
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
        className="bg-[#1B232D] border border-[#2A3441] rounded-lg p-6"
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
                  className="w-full px-3 py-1.5 rounded bg-[#12171C] border border-[#394759] font-mono-num text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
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
                  className="w-full px-3 py-1.5 rounded bg-[#12171C] border border-[#394759] font-mono-num text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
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
                  className="w-full px-3 py-1.5 rounded bg-[#12171C] border border-[#394759] font-mono-num text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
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
                  {selectedChar.catalogType} (Characteristic Attributes)
                </div>
              </div>
              <div>
                <label className="block text-xs text-[#98A6B5] mb-1">Selected Set</label>
                <div className="font-mono-num text-sm font-semibold text-[#4DB1FF]">
                  {selectedChar.selectedSet}
                </div>
              </div>
              <div>
                <label className="block text-xs text-[#98A6B5] mb-1">Selected Set Plant</label>
                <div className="font-mono-num text-sm text-white">
                  {selectedChar.selectedSetPlant} (General Plant - Padukka)
                </div>
              </div>
            </div>

            <div className="border-t border-[#2A3441] pt-4 overflow-x-auto">
              <div className="text-xs font-medium text-[#98A6B5] mb-3">
                Allowed Selected Set Codes (RM01)
              </div>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[#2A3441] text-xs text-[#98A6B5] text-left">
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
        className="bg-[#1B232D] border border-[#2A3441] rounded-lg p-6"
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
        className="bg-[#1B232D] border border-[#2A3441] rounded-lg p-6 space-y-3"
      >
        <h2 className="text-sm font-semibold text-white">Dependent Specifications</h2>
        <div className="text-xs text-[#98A6B5]">
          Material- and Supplier-specific specification overrides for Characteristic{' '}
          {selectedChar.itemNo}.
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#2A3441] text-xs text-[#98A6B5] text-left">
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
        className="bg-[#1B232D] border border-[#2A3441] rounded-lg p-6"
      >
        <h2 className="text-sm font-semibold text-white mb-4">Administrative Data</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div>
            <label className="block text-xs text-[#98A6B5] mb-1">Created By</label>
            <div className="text-sm text-white">{selectedChar.createdBy}</div>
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
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* LEVEL 3: OPERATION 0010 OBJECT PAGE (STICKY HEADER + ALL 3 SECTIONS)       */
/* -------------------------------------------------------------------------- */
const OperationObjectPage: React.FC<{
  currentPlan: InspectionPlan;
  selectedOp: PlanOperation;
  onBack: () => void;
  onSelectChar: (charId: string) => void;
}> = ({ currentPlan, selectedOp, onBack, onSelectChar }) => {
  const sections: AnchorSectionDef[] = useMemo(
    () => [
      { id: 'op-overview', label: 'Overview' },
      { id: 'op-uom', label: 'Conversion of Units of Measure' },
      {
        id: 'op-chars',
        label: `Inspection Characteristics (${selectedOp.characteristics.length})`,
      },
    ],
    [selectedOp.characteristics.length]
  );

  const { activeSectionId, stickyHeaderRef, registerSection, scrollToSection } =
    useObjectPageScrollSpy({
      sections,
      resetKey: `${currentPlan.id}-${selectedOp.operationNo}`,
    });

  return (
    <div className="space-y-5">
      {/* Sticky Operation Header + Anchor Tab Bar */}
      <div
        ref={stickyHeaderRef}
        className="sticky -top-6 z-20 -mx-6 px-6 pt-5 pb-0 bg-[#1B232D]/95 backdrop-blur border-b border-[#2A3441] shadow-md"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs text-[#98A6B5]">
              <button
                type="button"
                onClick={onBack}
                className="text-[#4DB1FF] hover:underline flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Plan {currentPlan.id}</span>
              </button>
              <span aria-hidden="true">·</span>
              <span>Operation Details</span>
            </div>
            <h1 className="text-xl font-semibold text-white">
              Operation {selectedOp.operationNo} — {selectedOp.description}
            </h1>
            <div className="flex flex-wrap items-center gap-4 text-xs text-[#98A6B5]">
              <span>
                Control Key: <strong className="font-mono-num text-white">{selectedOp.controlKey}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Work Center: <strong className="text-white">{selectedOp.workCenter}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Base Quantity:{' '}
                <strong className="font-mono-num text-white">
                  {selectedOp.baseQty} {selectedOp.uom}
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

      {/* Section 1: Overview */}
      <section
        ref={registerSection('op-overview')}
        className="bg-[#1B232D] border border-[#2A3441] rounded-lg p-6"
      >
        <h2 className="text-sm font-semibold text-white mb-4">Overview</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 text-sm">
          <div>
            <div className="text-xs text-[#98A6B5]">Operation Number</div>
            <div className="font-mono-num text-white mt-0.5">{selectedOp.operationNo}</div>
          </div>
          <div>
            <div className="text-xs text-[#98A6B5]">Control Key</div>
            <div className="font-mono-num text-white mt-0.5">
              {selectedOp.controlKey} (Inspection Characteristics)
            </div>
          </div>
          <div>
            <div className="text-xs text-[#98A6B5]">Work Center</div>
            <div className="text-white mt-0.5">{selectedOp.workCenter}</div>
          </div>
          <div>
            <div className="text-xs text-[#98A6B5]">Base Quantity</div>
            <div className="font-mono-num text-white mt-0.5">
              {selectedOp.baseQty} {selectedOp.uom}
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Conversion of Units of Measure */}
      <section
        ref={registerSection('op-uom')}
        className="bg-[#1B232D] border border-[#2A3441] rounded-lg p-6"
      >
        <h2 className="text-sm font-semibold text-white mb-4">Conversion of Units of Measure</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 text-sm">
          <div>
            <div className="text-xs text-[#98A6B5]">Conversion Ratio</div>
            <div className="font-mono-num font-semibold text-[#4DB1FF] mt-0.5">
              {selectedOp.headerToOpRatio}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#98A6B5]">Header Unit / Operation Unit</div>
            <div className="font-mono-num text-white mt-0.5">
              1 {currentPlan.uom} = 1 {selectedOp.uom}
            </div>
          </div>
          <div className="text-xs text-[#98A6B5] flex items-center">
            Sample calculation uses header base unit ({currentPlan.uom}) directly with 1:1 operation
            mapping.
          </div>
        </div>
      </section>

      {/* Section 3: Inspection Characteristics Table */}
      <section
        ref={registerSection('op-chars')}
        className="bg-[#1B232D] border border-[#2A3441] rounded-lg overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-[#2A3441] flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-white">
              Inspection Characteristics ({selectedOp.characteristics.length})
            </h2>
            <p className="text-xs text-[#98A6B5] mt-0.5">
              Click any characteristic row to inspect Quantitative Limits, Catalog Selected Sets,
              and Sampling Procedure
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#151C24] border-b border-[#2A3441] text-xs text-[#98A6B5] text-left">
                <th className="px-5 py-3 font-medium">Char.</th>
                <th className="px-4 py-3 font-medium">Master Insp. Char.</th>
                <th className="px-4 py-3 font-medium">Short Text</th>
                <th className="px-4 py-3 font-medium">Type</th>
                <th className="px-4 py-3 font-medium">Specification / Catalog</th>
                <th className="px-4 py-3 font-medium">Sampling Procedure</th>
                <th className="px-4 py-3 w-8"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#25303D]">
              {selectedOp.characteristics.map((ch) => (
                <tr
                  key={ch.id}
                  onClick={() => onSelectChar(ch.id)}
                  className="hover:bg-[#222C38] cursor-pointer transition-colors"
                >
                  <td className="px-5 py-3.5 font-mono-num font-medium text-[#4DB1FF]">
                    {ch.itemNo}
                  </td>
                  <td className="px-4 py-3.5 font-mono-num text-white">{ch.micCode}</td>
                  <td className="px-4 py-3.5 font-medium text-white">{ch.description}</td>
                  <td className="px-4 py-3.5 text-[#DCE2E8]">
                    {ch.type === 'Quantitative' ? (
                      <span className="text-[#5DC122] font-medium">Quantitative ✓</span>
                    ) : (
                      <span className="text-[#4DB1FF] font-medium">Qualitative</span>
                    )}
                  </td>
                  <td className="px-4 py-3.5 font-mono-num text-xs text-[#DCE2E8]">
                    {ch.type === 'Quantitative'
                      ? `Spec ${ch.lowerLimit?.toFixed(2)} .. ${ch.upperLimit?.toFixed(2)} (Target ${ch.targetValue?.toFixed(2)})`
                      : `Catalog ${ch.catalogType} · Selected Set ${ch.selectedSet} (Plant ${ch.selectedSetPlant})`}
                  </td>
                  <td className="px-4 py-3.5 text-[#DCE2E8]">{ch.samplingProcedure}</td>
                  <td className="px-4 py-3.5 text-[#8FA3B8]">
                    <ChevronRight className="w-4 h-4" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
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

  return (
    <div className="space-y-5">
      {/* Sticky Object Page Header + Anchor Tabs */}
      <div
        ref={stickyHeaderRef}
        className="sticky -top-6 z-20 -mx-6 px-6 pt-5 pb-0 bg-[#1B232D]/95 backdrop-blur border-b border-[#2A3441] shadow-md"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs text-[#98A6B5]">
              <button
                type="button"
                onClick={onBack}
                className="text-[#4DB1FF] hover:underline flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>All Inspection Plans</span>
              </button>
              <span aria-hidden="true">·</span>
              <span>
                Group {currentPlan.group} / Counter {currentPlan.groupCounter}
              </span>
            </div>
            <h1 className="text-xl font-semibold text-white">
              {currentPlan.id} — {currentPlan.description}
            </h1>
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
                Valid From:{' '}
                <strong className="font-mono-num text-white">{currentPlan.validFrom}</strong>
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
              <>
                <button
                  type="button"
                  onClick={onSave}
                  className="px-4 py-2 rounded-md bg-[#0070F2] hover:bg-[#1B80F5] text-white text-xs font-medium flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save</span>
                </button>
                <button
                  type="button"
                  onClick={onCancel}
                  className="px-3.5 py-2 rounded-md border border-[#394759] hover:bg-[#242F3D] text-xs text-[#DCE2E8] whitespace-nowrap"
                >
                  Cancel
                </button>
              </>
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
        <div className="bg-[#1B232D] border border-[#2A3441] rounded-lg p-6">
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
                  className="w-full px-3 py-1.5 rounded bg-[#12171C] border border-[#394759] text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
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
                  className="w-full px-3 py-1.5 rounded bg-[#12171C] border border-[#394759] text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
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
                  className="w-full px-3 py-1.5 rounded bg-[#12171C] border border-[#394759] text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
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

          <div className="mt-6 pt-5 border-t border-[#2A3441]">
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
        className="bg-[#1B232D] border border-[#2A3441] rounded-lg overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-[#2A3441] flex flex-wrap items-center justify-between gap-2">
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
              <tr className="bg-[#151C24] border-b border-[#2A3441] text-xs text-[#98A6B5] text-left">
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

      {/* SECTION 3: OPERATIONS */}
      <section
        ref={registerSection('plan-operations')}
        className="bg-[#1B232D] border border-[#2A3441] rounded-lg overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-[#2A3441]">
          <h2 className="text-sm font-semibold text-white">
            Operations ({currentPlan.operations.length})
          </h2>
          <p className="text-xs text-[#98A6B5] mt-0.5">
            Click Operation 0010 to drill into Conversion of Units of Measure and Master Inspection
            Characteristics
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#151C24] border-b border-[#2A3441] text-xs text-[#98A6B5] text-left">
                <th className="px-5 py-3 font-medium">Operation</th>
                <th className="px-4 py-3 font-medium">Control Key</th>
                <th className="px-4 py-3 font-medium">Description</th>
                <th className="px-4 py-3 font-medium">Work Center</th>
                <th className="px-4 py-3 font-medium text-right">Base Quantity</th>
                <th className="px-4 py-3 font-medium text-right">Characteristics</th>
                <th className="px-4 py-3 w-8"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#25303D]">
              {currentPlan.operations.map((op) => (
                <tr
                  key={op.operationNo}
                  onClick={() => onSelectOp(op.operationNo)}
                  className="hover:bg-[#222C38] cursor-pointer transition-colors"
                >
                  <td className="px-5 py-3.5 font-mono-num font-semibold text-[#4DB1FF]">
                    {op.operationNo}
                  </td>
                  <td className="px-4 py-3.5 font-mono-num text-white">{op.controlKey}</td>
                  <td className="px-4 py-3.5 font-medium text-white">{op.description}</td>
                  <td className="px-4 py-3.5 text-[#DCE2E8]">{op.workCenter}</td>
                  <td className="px-4 py-3.5 text-right font-mono-num text-white">
                    {op.baseQty} {op.uom}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono-num text-[#4DB1FF]">
                    {op.characteristics.length} Chars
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

      {/* SECTION 4: ATTACHMENTS */}
      <section
        ref={registerSection('plan-attachments')}
        className="bg-[#1B232D] border border-[#2A3441] rounded-lg p-6"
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
        className="bg-[#1B232D] border border-[#2A3441] rounded-lg p-6"
      >
        <h2 className="text-sm font-semibold text-white mb-4">Administrative Data</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 text-sm">
          <div>
            <div className="text-xs text-[#98A6B5]">Created By</div>
            <div className="text-white font-medium mt-0.5">{currentPlan.createdBy}</div>
          </div>
          <div>
            <div className="text-xs text-[#98A6B5]">Created On</div>
            <div className="font-mono-num text-white mt-0.5">{currentPlan.createdOn}</div>
          </div>
          <div>
            <div className="text-xs text-[#98A6B5]">Last Changed By</div>
            <div className="text-white mt-0.5">{currentPlan.changedBy}</div>
          </div>
          <div>
            <div className="text-xs text-[#98A6B5]">Last Changed On</div>
            <div className="font-mono-num text-white mt-0.5">{currentPlan.changedOn}</div>
          </div>
        </div>
      </section>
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

  // Sync dynamic Fiori breadcrumbs
  useEffect(() => {
    const crumbs: { label: string; onClick?: () => void }[] = [
      {
        label: 'Manage Inspection Plans',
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
        label: `Plan ${selectedPlan.id} (${selectedPlan.description})`,
        onClick: () => {
          setSelectedOpNo(null);
          setSelectedCharId(null);
        },
      });
    }
    if (selectedOp) {
      crumbs.push({
        label: `Operation ${selectedOp.operationNo} (${selectedOp.description})`,
        onClick: () => setSelectedCharId(null),
      });
    }
    if (selectedChar) {
      crumbs.push({
        label: `Characteristic ${selectedChar.itemNo} (${selectedChar.description})`,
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

  const handleSavePlan = () => {
    if (!draftPlan) return;
    updatePlan({
      ...draftPlan,
      changedBy: role === 'ENGINEER' ? 'Chanaka Gunasekera' : 'SAP QM Admin',
      changedOn: '2026-12-08',
    });
    setEditMode(false);
  };

  const handleCancelEdit = () => {
    if (selectedPlan) {
      setDraftPlan(JSON.parse(JSON.stringify(selectedPlan)));
    }
    setEditMode(false);
  };

  const updateDraftChar = (updater: (ch: PlanCharacteristic) => PlanCharacteristic) => {
    if (!draftPlan || !selectedOpNo || !selectedCharId) return;
    setDraftPlan({
      ...draftPlan,
      operations: draftPlan.operations.map((op) => {
        if (op.operationNo !== selectedOpNo) return op;
        return {
          ...op,
          characteristics: op.characteristics.map((ch) =>
            ch.id === selectedCharId ? updater(ch) : ch
          ),
        };
      }),
    });
  };

  // LEVEL 4: CHARACTERISTIC OBJECT PAGE
  if (currentPlan && selectedOp && selectedChar) {
    return (
      <CharacteristicObjectPage
        currentPlan={currentPlan}
        selectedOp={selectedOp}
        selectedChar={selectedChar}
        editMode={editMode}
        canEdit={canEdit}
        onBack={() => setSelectedCharId(null)}
        onEnterEdit={() => setEditMode(true)}
        onSave={handleSavePlan}
        onCancel={handleCancelEdit}
        onUpdateChar={updateDraftChar}
      />
    );
  }

  // LEVEL 3: OPERATION 0010 OBJECT PAGE
  if (currentPlan && selectedOp) {
    return (
      <OperationObjectPage
        currentPlan={currentPlan}
        selectedOp={selectedOp}
        onBack={() => setSelectedOpNo(null)}
        onSelectChar={(id) => setSelectedCharId(id)}
      />
    );
  }

  // LEVEL 2: PLAN DETAIL OBJECT PAGE
  if (currentPlan) {
    return (
      <PlanDetailObjectPage
        currentPlan={currentPlan}
        draftPlan={draftPlan}
        setDraftPlan={setDraftPlan}
        editMode={editMode}
        canEdit={canEdit}
        onBack={() => {
          setSelectedPlanId(null);
          setEditMode(false);
        }}
        onEnterEdit={() => setEditMode(true)}
        onSave={handleSavePlan}
        onCancel={handleCancelEdit}
        onSelectOp={(opNo) => setSelectedOpNo(opNo)}
        onOpenMaterialMaster={() => navigateTo({ route: 'material-master' })}
      />
    );
  }

  // LEVEL 1: INSPECTION PLANS LIST VIEW
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-white">Manage Inspection Plans</h1>
          <p className="text-xs text-[#98A6B5] mt-1">
            Fiori App F3788 · Maintain quality inspection task lists, operations, and master
            inspection characteristics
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
      <div className="bg-[#1B232D] border border-[#2A3441] rounded-lg p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3.5">
          <div>
            <label className="block text-xs text-[#98A6B5] mb-1">Plant</label>
            <input
              type="text"
              value={filterPlant}
              onChange={(e) => setFilterPlant(e.target.value)}
              placeholder="1100"
              className="w-full h-9 px-3 rounded bg-[#12171C] border border-[#324050] font-mono-num text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs text-[#98A6B5] mb-1">Group</label>
            <input
              type="text"
              value={filterGroup}
              onChange={(e) => setFilterGroup(e.target.value)}
              placeholder="e.g. 4"
              className="w-full h-9 px-3 rounded bg-[#12171C] border border-[#324050] font-mono-num text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs text-[#98A6B5] mb-1">Group Counter</label>
            <input
              type="text"
              value={filterCounter}
              onChange={(e) => setFilterCounter(e.target.value)}
              placeholder="e.g. 1"
              className="w-full h-9 px-3 rounded bg-[#12171C] border border-[#324050] font-mono-num text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs text-[#98A6B5] mb-1">Overall Status</label>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full h-9 px-2.5 rounded bg-[#12171C] border border-[#324050] text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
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
              className="w-full h-9 px-2.5 rounded bg-[#12171C] border border-[#324050] font-mono-num text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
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
                className="w-full h-9 pl-8 pr-2.5 rounded bg-[#12171C] border border-[#324050] text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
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
      <div className="bg-[#1B232D] border border-[#2A3441] rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#2A3441] flex items-center justify-between">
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
              <tr className="bg-[#151C24] border-b border-[#2A3441] text-xs text-[#98A6B5] text-left">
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
