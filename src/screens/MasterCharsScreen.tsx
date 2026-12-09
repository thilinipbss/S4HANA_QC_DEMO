import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronRight,
  Edit3,
  Lock,
  Plus,
  Save,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  AnchorSectionDef,
  FioriAnchorTabBar,
  useObjectPageScrollSpy,
} from '../components/fiori/FioriObjectPage';
import { useQM } from '../context/QMContext';
import { PLANTS } from '../data/initialData';
import { MasterInspectionCharacteristic } from '../types/qm';

/* -------------------------------------------------------------------------- */
/* MIC OBJECT PAGE (QS22 / QS23) — STICKY HEADER + ANCHOR TABS + EDIT MODE    */
/* -------------------------------------------------------------------------- */
const MicObjectPage: React.FC<{
  mic: MasterInspectionCharacteristic;
  canEdit: boolean;
  onBack: () => void;
  onSaveMic: (updated: MasterInspectionCharacteristic) => void;
}> = ({ mic, canEdit, onBack, onSaveMic }) => {
  const { catalogSets, samplingProcedures, navigateTo } = useQM();
  const [editMode, setEditMode] = useState(false);
  const [draft, setDraft] = useState<MasterInspectionCharacteristic>(mic);

  useEffect(() => {
    setDraft(JSON.parse(JSON.stringify(mic)));
    setEditMode(false);
  }, [mic]);

  const current = editMode ? draft : mic;

  const sections: AnchorSectionDef[] = useMemo(
    () => [
      { id: 'mic-general', label: 'General' },
      { id: 'mic-indicators', label: 'Control Indicators' },
      {
        id: 'mic-spec',
        label:
          current.type === 'Quantitative' ? 'Quantitative Data' : 'Catalogs / Selected Set',
      },
      { id: 'mic-admin', label: 'Administrative Data' },
    ],
    [current.type]
  );

  const { activeSectionId, stickyHeaderRef, registerSection, scrollToSection } =
    useObjectPageScrollSpy({
      sections,
      resetKey: mic.id,
    });

  const attrCatalogs = useMemo(
    () => catalogSets.filter((c) => c.catalogType === '1'),
    [catalogSets]
  );

  const activeSelectedSet = useMemo(
    () =>
      attrCatalogs.find((c) => c.selectedSet === (current.selectedSet || 'RM01')) ??
      attrCatalogs[0],
    [attrCatalogs, current.selectedSet]
  );

  const handleSave = () => {
    onSaveMic({
      ...draft,
      changedBy: 'CB9980000011',
      changedOn: '2026-12-08',
    });
    setEditMode(false);
  };

  const handleCancel = () => {
    setDraft(JSON.parse(JSON.stringify(mic)));
    setEditMode(false);
  };

  const toggleIndicator = (
    key: keyof MasterInspectionCharacteristic['controlIndicators']
  ) => {
    if (!editMode) return;
    setDraft((prev) => {
      const nextVal = !prev.controlIndicators[key];
      const nextIndicators = { ...prev.controlIndicators, [key]: nextVal };
      if (key === 'quantitative') {
        return {
          ...prev,
          type: nextVal ? 'Quantitative' : 'Qualitative',
          controlIndicators: {
            ...nextIndicators,
            lowerSpecLimit: nextVal ? true : false,
            upperSpecLimit: nextVal ? true : false,
          },
          ...(nextVal
            ? {
                lowerLimit: prev.lowerLimit ?? 0,
                upperLimit: prev.upperLimit ?? 10,
                targetValue: prev.targetValue ?? 5,
                uom: prev.uom || 'PC',
                decimalPlaces: prev.decimalPlaces ?? 2,
              }
            : {
                catalogType: prev.catalogType || '1',
                selectedSet: prev.selectedSet || 'RM01',
                selectedSetPlant: prev.selectedSetPlant || prev.plant,
              }),
        };
      }
      return { ...prev, controlIndicators: nextIndicators };
    });
  };

  const indicatorDefs: {
    key: keyof MasterInspectionCharacteristic['controlIndicators'];
    label: string;
    hint: string;
  }[] = [
    {
      key: 'quantitative',
      label: 'Quantitative Characteristic',
      hint: 'Numeric measurement with tolerance limits (unchecked = Qualitative attribute)',
    },
    {
      key: 'lowerSpecLimit',
      label: 'Lower Spec Limit',
      hint: 'Enforce lower specification boundary during results recording',
    },
    {
      key: 'upperSpecLimit',
      label: 'Upper Spec Limit',
      hint: 'Enforce upper specification boundary during results recording',
    },
    {
      key: 'samplingProcedure',
      label: 'Sampling Procedure',
      hint: 'Calculate inspection sample size from assigned QDV1 procedure',
    },
    {
      key: 'requiredChar',
      label: 'Required Char.',
      hint: 'Must be valuated before Usage Decision can be completed',
    },
    {
      key: 'summarizedRecording',
      label: 'Summarized Recording',
      hint: 'Record mean / summary result instead of individual sample units',
    },
    {
      key: 'singleResults',
      label: 'Single Results Recording',
      hint: 'Allow individual sample unit readings in QE51N / F1685',
    },
    {
      key: 'docuRequired',
      label: 'Docu. Required on Rejection',
      hint: 'Require technician remark / defect note if valuation is Rejected',
    },
  ];

  return (
    <div className="space-y-5">
      {/* Sticky Object Header + Anchor Tabs */}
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
                Master Inspection Characteristics (QS23)
              </button>
              <span aria-hidden="true">/</span>
              <span className="text-[#EAECEE] font-medium font-mono-num">
                {current.micCode} (Plant {current.plant} · Ver. {current.version})
              </span>
            </nav>

            <div className="flex flex-wrap items-baseline gap-3">
              <h1 className="text-2xl font-semibold text-white font-mono-num">
                {current.micCode}
              </h1>
              <span className="text-sm font-medium text-[#C8D1DB]">{current.description}</span>
              <span
                className={`text-xs font-medium px-2 py-0.5 rounded border ${
                  current.status === 'Released'
                    ? 'bg-[#5DC122]/15 border-[#5DC122]/40 text-[#5DC122]'
                    : 'bg-[#F5B041]/15 border-[#F5B041]/40 text-[#F5B041]'
                }`}
              >
                {current.status}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-5 pt-0.5 text-xs text-[#98A6B5]">
              <span>
                Plant: <strong className="font-mono-num text-[#EAECEE]">{current.plant}</strong>
              </span>
              <span>
                Version: <strong className="font-mono-num text-[#EAECEE]">{current.version}</strong>
              </span>
              <span>
                Type:{' '}
                <strong
                  className={
                    current.type === 'Quantitative' ? 'text-[#5DC122]' : 'text-[#4DB1FF]'
                  }
                >
                  {current.type}
                </strong>
              </span>
              <span>
                Sampling Proc.:{' '}
                <strong className="font-mono-num text-[#EAECEE]">
                  {current.samplingProcedure}
                </strong>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!editMode ? (
              <button
                type="button"
                disabled={!canEdit}
                onClick={() => setEditMode(true)}
                className="px-4 py-2 rounded-md bg-[#0070F2] hover:bg-[#1B80F5] disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-medium flex items-center gap-1.5 transition-colors"
              >
                {canEdit ? <Edit3 className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                <span>{canEdit ? 'Edit (QS23)' : 'Display Only'}</span>
              </button>
            ) : (
              <span className="px-3 py-1.5 rounded bg-[#0070F2]/15 border border-[#0070F2]/40 text-xs font-medium text-[#4DB1FF]">
                Editing MIC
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
      <section
        ref={registerSection('mic-general')}
        className="bg-[#1c2228] border border-[#2e3742] rounded-lg p-6"
      >
        <h2 className="text-base font-semibold text-white mb-4">General</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          <div>
            <label className="block text-xs text-[#98A6B5] mb-1.5">Master Insp. Char.</label>
            <div className="h-9 flex items-center font-mono-num text-sm font-semibold text-[#4DB1FF]">
              {current.micCode}
            </div>
          </div>
          <div>
            <label className="block text-xs text-[#98A6B5] mb-1.5">Short Text</label>
            {editMode ? (
              <input
                type="text"
                value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                className="w-full h-9 px-3 rounded bg-[#12171c] border border-[#394759] text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
              />
            ) : (
              <div className="h-9 flex items-center text-sm text-white">{current.description}</div>
            )}
          </div>
          <div>
            <label className="block text-xs text-[#98A6B5] mb-1.5">Plant / Version</label>
            <div className="h-9 flex items-center font-mono-num text-sm text-white">
              {current.plant} / Version {current.version}
            </div>
          </div>
          <div>
            <label className="block text-xs text-[#98A6B5] mb-1.5">Status</label>
            {editMode ? (
              <select
                value={draft.status}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    status: e.target.value as MasterInspectionCharacteristic['status'],
                  })
                }
                className="w-full h-9 px-3 rounded bg-[#12171c] border border-[#394759] text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
              >
                <option value="Released">2 — Released</option>
                <option value="Created">1 — Created</option>
                <option value="Locked">3 — Locked</option>
              </select>
            ) : (
              <div className="h-9 flex items-center text-sm font-medium text-[#5DC122]">
                {current.status === 'Released' ? '2 (Released)' : current.status}
              </div>
            )}
          </div>
          <div>
            <label className="block text-xs text-[#98A6B5] mb-1.5">Sampling Procedure</label>
            {editMode ? (
              <select
                value={draft.samplingProcedure}
                onChange={(e) => setDraft({ ...draft, samplingProcedure: e.target.value })}
                className="w-full h-9 px-3 rounded bg-[#12171c] border border-[#394759] font-mono-num text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
              >
                {samplingProcedures.map((sp) => (
                  <option key={sp.id} value={sp.code}>
                    {sp.code} — {sp.description} ({sp.sampleSize} {sp.uom})
                  </option>
                ))}
              </select>
            ) : (
              <div className="h-9 flex items-center gap-2 text-sm text-white">
                <span className="font-mono-num">{current.samplingProcedure}</span>
                <button
                  type="button"
                  onClick={() => navigateTo({ route: 'catalogs-sampling' })}
                  className="text-xs text-[#4DB1FF] hover:underline"
                >
                  (Open QDV1 →)
                </button>
              </div>
            )}
          </div>
          <div>
            <label className="block text-xs text-[#98A6B5] mb-1.5">Search Field</label>
            {editMode ? (
              <input
                type="text"
                value={draft.searchField}
                onChange={(e) => setDraft({ ...draft, searchField: e.target.value })}
                className="w-full h-9 px-3 rounded bg-[#12171c] border border-[#394759] text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
              />
            ) : (
              <div className="h-9 flex items-center text-sm text-[#DCE2E8]">
                {current.searchField || '—'}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* SECTION 2: CONTROL INDICATORS */}
      <section
        ref={registerSection('mic-indicators')}
        className="bg-[#1c2228] border border-[#2e3742] rounded-lg p-6"
      >
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-semibold text-white">Control Indicators</h2>
            <p className="text-xs text-[#98A6B5] mt-0.5">
              Perfect Business QM Characteristic Control Flags governing QE51N / F1685 results recording
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {indicatorDefs.map((ind) => {
            const checked = current.controlIndicators[ind.key];
            return (
              <label
                key={ind.key}
                className={`p-3.5 rounded-md border flex items-start gap-3 transition-colors ${
                  checked
                    ? 'bg-[#0070F2]/10 border-[#0070F2]/40'
                    : 'bg-[#161c22] border-[#2e3742]'
                } ${editMode ? 'cursor-pointer hover:border-[#4DB1FF]/60' : 'cursor-default'}`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={!editMode}
                  onChange={() => toggleIndicator(ind.key)}
                  className="mt-0.5 w-4 h-4 rounded border-[#46566A] bg-[#12171c] accent-[#0070F2]"
                />
                <div className="min-w-0">
                  <div className="text-sm font-medium text-white flex items-center gap-2">
                    <span>{ind.label}</span>
                    {checked && <Check className="w-3.5 h-3.5 text-[#5DC122]" />}
                  </div>
                  <div className="text-xs text-[#98A6B5] mt-0.5">{ind.hint}</div>
                </div>
              </label>
            );
          })}
        </div>
      </section>

      {/* SECTION 3: QUANTITATIVE DATA OR CATALOGS / SELECTED SET */}
      <section
        ref={registerSection('mic-spec')}
        className="bg-[#1c2228] border border-[#2e3742] rounded-lg p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 className="text-base font-semibold text-white">
            {current.type === 'Quantitative' ? 'Quantitative Data' : 'Catalogs / Selected Set'}
          </h2>
          {current.type === 'Qualitative' && (
            <button
              type="button"
              onClick={() => navigateTo({ route: 'catalogs-sampling' })}
              className="text-xs text-[#4DB1FF] hover:underline"
            >
              Maintain Selected Sets in QS41 / QS51 →
            </button>
          )}
        </div>

        {current.type === 'Quantitative' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
            <div>
              <label className="block text-xs text-[#98A6B5] mb-1.5">Lower Spec Limit</label>
              {editMode ? (
                <input
                  type="number"
                  step="0.01"
                  value={draft.lowerLimit ?? 0}
                  onChange={(e) =>
                    setDraft({ ...draft, lowerLimit: parseFloat(e.target.value) || 0 })
                  }
                  className="w-full h-9 px-3 rounded bg-[#12171c] border border-[#394759] font-mono-num text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
                />
              ) : (
                <div className="font-mono-num text-base font-semibold text-white">
                  {(current.lowerLimit ?? 0).toFixed(current.decimalPlaces ?? 2)} {current.uom}
                </div>
              )}
            </div>
            <div>
              <label className="block text-xs text-[#98A6B5] mb-1.5">Target Value</label>
              {editMode ? (
                <input
                  type="number"
                  step="0.01"
                  value={draft.targetValue ?? 0}
                  onChange={(e) =>
                    setDraft({ ...draft, targetValue: parseFloat(e.target.value) || 0 })
                  }
                  className="w-full h-9 px-3 rounded bg-[#12171c] border border-[#394759] font-mono-num text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
                />
              ) : (
                <div className="font-mono-num text-base font-semibold text-[#4DB1FF]">
                  {(current.targetValue ?? 0).toFixed(current.decimalPlaces ?? 2)} {current.uom}
                </div>
              )}
            </div>
            <div>
              <label className="block text-xs text-[#98A6B5] mb-1.5">Upper Spec Limit</label>
              {editMode ? (
                <input
                  type="number"
                  step="0.01"
                  value={draft.upperLimit ?? 0}
                  onChange={(e) =>
                    setDraft({ ...draft, upperLimit: parseFloat(e.target.value) || 0 })
                  }
                  className="w-full h-9 px-3 rounded bg-[#12171c] border border-[#394759] font-mono-num text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
                />
              ) : (
                <div className="font-mono-num text-base font-semibold text-white">
                  {(current.upperLimit ?? 0).toFixed(current.decimalPlaces ?? 2)} {current.uom}
                </div>
              )}
            </div>
            <div>
              <label className="block text-xs text-[#98A6B5] mb-1.5">Decimal Places</label>
              {editMode ? (
                <input
                  type="number"
                  min={0}
                  max={4}
                  value={draft.decimalPlaces ?? 2}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      decimalPlaces: Math.max(0, Math.min(4, parseInt(e.target.value, 10) || 0)),
                    })
                  }
                  className="w-full h-9 px-3 rounded bg-[#12171c] border border-[#394759] font-mono-num text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
                />
              ) : (
                <div className="font-mono-num text-sm text-white mt-1">
                  {current.decimalPlaces ?? 2}
                </div>
              )}
            </div>
            <div>
              <label className="block text-xs text-[#98A6B5] mb-1.5">Unit of Measure</label>
              {editMode ? (
                <input
                  type="text"
                  value={draft.uom ?? ''}
                  onChange={(e) => setDraft({ ...draft, uom: e.target.value })}
                  className="w-full h-9 px-3 rounded bg-[#12171c] border border-[#394759] font-mono-num text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
                />
              ) : (
                <div className="font-mono-num text-sm text-white mt-1">{current.uom}</div>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div>
                <label className="block text-xs text-[#98A6B5] mb-1.5">Catalog Type</label>
                <div className="h-9 flex items-center font-mono-num text-sm text-white">
                  {current.catalogType || '1'} — Characteristic Attributes
                </div>
              </div>
              <div>
                <label className="block text-xs text-[#98A6B5] mb-1.5">Selected Set</label>
                {editMode ? (
                  <select
                    value={draft.selectedSet || 'RM01'}
                    onChange={(e) => setDraft({ ...draft, selectedSet: e.target.value })}
                    className="w-full h-9 px-3 rounded bg-[#12171c] border border-[#394759] font-mono-num text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
                  >
                    {attrCatalogs.map((c) => (
                      <option key={c.id} value={c.selectedSet}>
                        {c.selectedSet} (Plant {c.plant}) — {c.description}
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="h-9 flex items-center font-mono-num text-sm font-semibold text-[#4DB1FF]">
                    {current.selectedSet || 'RM01'}
                  </div>
                )}
              </div>
              <div>
                <label className="block text-xs text-[#98A6B5] mb-1.5">Selected Set Plant</label>
                <div className="h-9 flex items-center font-mono-num text-sm text-white">
                  {current.selectedSetPlant || current.plant}
                </div>
              </div>
            </div>

            {activeSelectedSet && (
              <div className="border-t border-[#2e3742] pt-4 overflow-x-auto">
                <div className="text-xs font-medium text-[#98A6B5] mb-2.5">
                  Assigned Attribute Codes in Selected Set {activeSelectedSet.selectedSet} (Plant{' '}
                  {activeSelectedSet.plant})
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
                    {activeSelectedSet.codes.map((cd) => (
                      <tr key={cd.id}>
                        <td className="py-2.5 pr-4 font-mono-num font-semibold text-white">
                          {cd.code}
                        </td>
                        <td className="py-2.5 pr-4 text-[#DCE2E8]">{cd.shortText}</td>
                        <td
                          className={`py-2.5 font-medium ${
                            cd.valuationCode === 'A' ? 'text-[#5DC122]' : 'text-[#FF5C77]'
                          }`}
                        >
                          {cd.valuationCode} — {cd.valuationText}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </section>

      {/* SECTION 4: ADMINISTRATIVE DATA */}
      <section
        ref={registerSection('mic-admin')}
        className="bg-[#1c2228] border border-[#2e3742] rounded-lg p-6"
      >
        <h2 className="text-base font-semibold text-white mb-4">Administrative Data</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 text-sm">
          <div>
            <div className="text-xs text-[#98A6B5]">Valid-From Date</div>
            <div className="font-mono-num text-white mt-1">{current.validFrom}</div>
          </div>
          <div>
            <div className="text-xs text-[#98A6B5]">Valid-To Date</div>
            <div className="font-mono-num text-white mt-1">9999-12-31</div>
          </div>
          <div>
            <div className="text-xs text-[#98A6B5]">Created On</div>
            <div className="font-mono-num text-white mt-1">{current.createdOn}</div>
          </div>
          <div>
            <div className="text-xs text-[#98A6B5]">Changed On</div>
            <div className="font-mono-num text-white mt-1">{current.changedOn}</div>
          </div>
          <div>
            <div className="text-xs text-[#98A6B5]">Created By</div>
            <div className="font-mono-num text-white mt-1">{current.createdBy}</div>
          </div>
          <div>
            <div className="text-xs text-[#98A6B5]">Changed By</div>
            <div className="font-mono-num text-white mt-1">{current.changedBy}</div>
          </div>
        </div>
      </section>

      {/* Sticky Bottom Save / Cancel Footer */}
      {editMode && (
        <div className="sticky bottom-0 z-30 -mx-6 px-6 py-3 bg-[#161c22]/95 backdrop-blur border-t border-[#324050] shadow-[0_-6px_20px_rgba(0,0,0,0.45)] flex items-center justify-between gap-3">
          <div className="text-xs text-[#98A6B5]">
            Editing Master Inspection Characteristic{' '}
            <strong className="font-mono-num text-white">{draft.micCode}</strong> (Plant{' '}
            {draft.plant})
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleSave}
              className="px-4 py-1.5 rounded bg-[#0070F2] hover:bg-[#1B80F5] text-white text-xs font-medium flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save</span>
            </button>
            <button
              type="button"
              onClick={handleCancel}
              className="px-4 py-1.5 rounded border border-[#394759] hover:bg-[#242F3D] text-xs text-[#DCE2E8]"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* MAIN SCREEN: MASTER INSPECTION CHARACTERISTICS (QS21 / QS23)               */
/* -------------------------------------------------------------------------- */
export const MasterCharsScreen: React.FC = () => {
  const {
    masterChars,
    addMasterChar,
    updateMasterChar,
    catalogSets,
    samplingProcedures,
    plant: globalPlant,
    role,
    selectedMicId,
    setSelectedMicId,
    setBreadcrumbs,
  } = useQM();

  const [filterSearch, setFilterSearch] = useState('');
  const [filterPlant, setFilterPlant] = useState(globalPlant);
  const [filterType, setFilterType] = useState<'ALL' | 'Quantitative' | 'Qualitative'>('ALL');
  const [filterStatus, setFilterStatus] = useState<'ALL' | 'Released' | 'Created'>('ALL');

  const [createOpen, setCreateOpen] = useState(false);

  // Create MIC modal form state
  const [newCode, setNewCode] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newPlant, setNewPlant] = useState('1100');
  const [newType, setNewType] = useState<'Quantitative' | 'Qualitative'>('Quantitative');
  const [newLower, setNewLower] = useState('0.00');
  const [newTarget, setNewTarget] = useState('5.00');
  const [newUpper, setNewUpper] = useState('10.00');
  const [newUom, setNewUom] = useState('g');
  const [newDecimals, setNewDecimals] = useState('2');
  const [newSelectedSet, setNewSelectedSet] = useState('RM01');
  const [newSampling, setNewSampling] = useState('Z_TEST_1');
  const [newRequired, setNewRequired] = useState(true);
  const [newSummarized, setNewSummarized] = useState(false);

  useEffect(() => {
    setFilterPlant(globalPlant);
  }, [globalPlant]);

  const selectedMic = useMemo(
    () => masterChars.find((m) => m.id === selectedMicId) ?? null,
    [masterChars, selectedMicId]
  );

  useEffect(() => {
    const crumbs: { label: string; onClick?: () => void }[] = [
      {
        label: 'Master Inspection Characteristics (QS21/QS23)',
        onClick: () => setSelectedMicId(null),
      },
    ];
    if (selectedMic) {
      crumbs.push({
        label: `${selectedMic.micCode} (${selectedMic.description})`,
      });
    }
    setBreadcrumbs(crumbs);
  }, [selectedMic, setBreadcrumbs, setSelectedMicId]);

  const filteredMics = useMemo(() => {
    const q = filterSearch.trim().toLowerCase();
    return masterChars.filter((m) => {
      if (filterPlant && m.plant !== filterPlant) return false;
      if (filterType !== 'ALL' && m.type !== filterType) return false;
      if (filterStatus !== 'ALL' && m.status !== filterStatus) return false;
      if (
        q &&
        !m.micCode.toLowerCase().includes(q) &&
        !m.description.toLowerCase().includes(q) &&
        !m.searchField.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [masterChars, filterPlant, filterType, filterStatus, filterSearch]);

  const canEdit = role === 'ALL' || role === 'ENGINEER';

  const attrCatalogs = useMemo(
    () => catalogSets.filter((c) => c.catalogType === '1'),
    [catalogSets]
  );

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedCode = newCode.trim().toUpperCase().replace(/\s+/g, '_');
    if (!cleanedCode || !newDesc.trim()) return;

    const isQuant = newType === 'Quantitative';
    const created: MasterInspectionCharacteristic = {
      id: `mic-${Date.now()}`,
      micCode: cleanedCode,
      description: newDesc.trim(),
      plant: newPlant,
      version: '1',
      type: newType,
      status: 'Released',
      validFrom: '2026-12-08',
      searchField: `${cleanedCode} ${newDesc.trim().toUpperCase()}`,
      samplingProcedure: newSampling,
      ...(isQuant
        ? {
            lowerLimit: parseFloat(newLower) || 0,
            targetValue: parseFloat(newTarget) || 0,
            upperLimit: parseFloat(newUpper) || 10,
            uom: newUom.trim() || 'PC',
            decimalPlaces: Math.max(0, Math.min(4, parseInt(newDecimals, 10) || 2)),
          }
        : {
            catalogType: '1',
            selectedSet: newSelectedSet || 'RM01',
            selectedSetPlant: newPlant,
          }),
      controlIndicators: {
        quantitative: isQuant,
        lowerSpecLimit: isQuant,
        upperSpecLimit: isQuant,
        samplingProcedure: true,
        requiredChar: newRequired,
        summarizedRecording: newSummarized,
        singleResults: !newSummarized,
        docuRequired: true,
      },
      createdBy: 'CB9980000011',
      createdOn: '2026-12-08',
      changedBy: 'CB9980000011',
      changedOn: '2026-12-08',
    };

    addMasterChar(created);
    setCreateOpen(false);
    setNewCode('');
    setNewDesc('');
  };

  if (selectedMic) {
    return (
      <MicObjectPage
        mic={selectedMic}
        canEdit={canEdit}
        onBack={() => setSelectedMicId(null)}
        onSaveMic={updateMasterChar}
      />
    );
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#98A6B5] mb-1">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#4DB1FF]" />
            <span>Perfect Business QM Parameter Master Data · QS21 / QS23</span>
          </div>
          <h1 className="text-xl font-semibold text-white">
            Master Inspection Characteristics (MIC)
          </h1>
          <p className="text-xs text-[#98A6B5] mt-1">
            Define reusable Quantitative tolerances and Qualitative catalog attributes — newly
            created MICs are immediately selectable in Inspection Plans and Record Results.
          </p>
        </div>

        <button
          type="button"
          disabled={!canEdit}
          onClick={() => setCreateOpen(true)}
          className="px-4 py-2 rounded-md bg-[#0070F2] hover:bg-[#1B80F5] disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap"
        >
          {canEdit ? <Plus className="w-4 h-4" /> : <Lock className="w-3.5 h-3.5" />}
          <span>{canEdit ? 'Create MIC (QS21)' : 'Engineer Role Required'}</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-[#1c2228] border border-[#2e3742] rounded-lg p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div>
            <label className="block text-xs text-[#98A6B5] mb-1">Search MIC</label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#8FA3B8] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={filterSearch}
                onChange={(e) => setFilterSearch(e.target.value)}
                placeholder="PH_VALUE, COLOUR, VOLUME..."
                className="w-full h-9 pl-8 pr-2.5 rounded bg-[#12171c] border border-[#324050] text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#98A6B5] mb-1">Plant</label>
            <select
              value={filterPlant}
              onChange={(e) => setFilterPlant(e.target.value)}
              className="w-full h-9 px-2.5 rounded bg-[#12171c] border border-[#324050] font-mono-num text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
            >
              <option value="">All Plants</option>
              {PLANTS.map((pl) => (
                <option key={pl.code} value={pl.code}>
                  {pl.code} — {pl.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-[#98A6B5] mb-1">Characteristic Type</label>
            <select
              value={filterType}
              onChange={(e) =>
                setFilterType(e.target.value as 'ALL' | 'Quantitative' | 'Qualitative')
              }
              className="w-full h-9 px-2.5 rounded bg-[#12171c] border border-[#324050] text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
            >
              <option value="ALL">All Types</option>
              <option value="Quantitative">Quantitative</option>
              <option value="Qualitative">Qualitative</option>
            </select>
          </div>

          <div>
            <label className="block text-xs text-[#98A6B5] mb-1">Status</label>
            <select
              value={filterStatus}
              onChange={(e) =>
                setFilterStatus(e.target.value as 'ALL' | 'Released' | 'Created')
              }
              className="w-full h-9 px-2.5 rounded bg-[#12171c] border border-[#324050] text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
            >
              <option value="ALL">All Statuses</option>
              <option value="Released">Released</option>
              <option value="Created">Created</option>
            </select>
          </div>
        </div>
      </div>

      {/* Scrollable MIC List Table */}
      <div className="bg-[#1c2228] border border-[#2e3742] rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#2e3742] flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-white">
            Master Inspection Characteristics ({filteredMics.length})
          </h2>
          <span className="text-xs text-[#98A6B5]">
            Click any MIC row to inspect or edit Control Indicators, Tolerances, and Catalog Links
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#161c22] border-b border-[#2e3742] text-xs text-[#98A6B5] text-left">
                <th className="px-5 py-3 font-medium">MIC Code</th>
                <th className="px-4 py-3 font-medium">Short Text</th>
                <th className="px-4 py-3 font-medium">Plant</th>
                <th className="px-4 py-3 font-medium">Ver.</th>
                <th className="px-4 py-3 font-medium">Type</th>
                <th className="px-4 py-3 font-medium">Specification / Selected Set</th>
                <th className="px-4 py-3 font-medium">Sampling</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 w-8"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#25303D]">
              {filteredMics.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-5 py-10 text-center text-sm text-[#98A6B5]">
                    No Master Inspection Characteristics match the current filter criteria.
                  </td>
                </tr>
              ) : (
                filteredMics.map((m) => (
                  <tr
                    key={m.id}
                    onClick={() => setSelectedMicId(m.id)}
                    className="hover:bg-[#222C38] cursor-pointer transition-colors"
                  >
                    <td className="px-5 py-3.5 font-mono-num font-semibold text-[#4DB1FF]">
                      {m.micCode}
                    </td>
                    <td className="px-4 py-3.5 font-medium text-white">{m.description}</td>
                    <td className="px-4 py-3.5 font-mono-num text-[#DCE2E8]">{m.plant}</td>
                    <td className="px-4 py-3.5 font-mono-num text-[#DCE2E8]">{m.version}</td>
                    <td className="px-4 py-3.5">
                      {m.type === 'Quantitative' ? (
                        <span className="text-[#5DC122] font-medium">Quantitative</span>
                      ) : (
                        <span className="text-[#4DB1FF] font-medium">Qualitative</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 font-mono-num text-xs text-[#DCE2E8]">
                      {m.type === 'Quantitative'
                        ? `${(m.lowerLimit ?? 0).toFixed(m.decimalPlaces ?? 2)} .. ${(
                            m.upperLimit ?? 0
                          ).toFixed(m.decimalPlaces ?? 2)} ${m.uom ?? ''} (Target ${(
                            m.targetValue ?? 0
                          ).toFixed(m.decimalPlaces ?? 2)})`
                        : `Catalog ${m.catalogType || '1'} · Selected Set ${m.selectedSet || 'RM01'}`}
                    </td>
                    <td className="px-4 py-3.5 font-mono-num text-xs text-[#98A6B5]">
                      {m.samplingProcedure}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`text-xs font-medium ${
                          m.status === 'Released' ? 'text-[#5DC122]' : 'text-[#F5B041]'
                        }`}
                      >
                        {m.status}
                      </span>
                    </td>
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

      {/* MODAL: + CREATE MIC (QS21) */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setCreateOpen(false)}
        >
          <form
            onSubmit={handleCreateSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-[#1c2228] border border-[#324050] rounded-lg shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
          >
            <div className="px-5 py-3.5 bg-[#161c22] border-b border-[#2e3742] flex items-center justify-between shrink-0">
              <div>
                <h3 className="text-sm font-semibold text-white">
                  Create Master Inspection Characteristic (QS21)
                </h3>
                <p className="text-xs text-[#98A6B5] mt-0.5">
                  New parameter will be immediately available in Inspection Plans and Record
                  Inspection Results
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="p-1 rounded text-[#98A6B5] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs text-[#98A6B5] mb-1">
                    MIC Code <span className="text-[#FF5C77]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={newCode}
                    onChange={(e) => setNewCode(e.target.value)}
                    placeholder="e.g. VISCOSITY"
                    className="w-full h-9 px-3 rounded bg-[#12171c] border border-[#394759] font-mono-num text-sm text-white uppercase focus:border-[#4DB1FF] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#98A6B5] mb-1">Plant</label>
                  <select
                    value={newPlant}
                    onChange={(e) => setNewPlant(e.target.value)}
                    className="w-full h-9 px-3 rounded bg-[#12171c] border border-[#394759] font-mono-num text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
                  >
                    {PLANTS.map((pl) => (
                      <option key={pl.code} value={pl.code}>
                        {pl.code}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-[#98A6B5] mb-1">Characteristic Type</label>
                  <select
                    value={newType}
                    onChange={(e) =>
                      setNewType(e.target.value as 'Quantitative' | 'Qualitative')
                    }
                    className="w-full h-9 px-3 rounded bg-[#12171c] border border-[#394759] text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
                  >
                    <option value="Quantitative">Quantitative</option>
                    <option value="Qualitative">Qualitative</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-[#98A6B5] mb-1">
                    Short Text <span className="text-[#FF5C77]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    placeholder="e.g. Dynamic Viscosity (25°C)"
                    className="w-full h-9 px-3 rounded bg-[#12171c] border border-[#394759] text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#98A6B5] mb-1">Sampling Procedure</label>
                  <select
                    value={newSampling}
                    onChange={(e) => setNewSampling(e.target.value)}
                    className="w-full h-9 px-3 rounded bg-[#12171c] border border-[#394759] font-mono-num text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
                  >
                    {samplingProcedures.map((sp) => (
                      <option key={sp.id} value={sp.code}>
                        {sp.code} — {sp.description}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {newType === 'Quantitative' ? (
                <div className="p-4 rounded-md bg-[#161c22] border border-[#2e3742] space-y-3">
                  <div className="text-xs font-semibold text-[#C8D1DB]">Quantitative Limits</div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                    <div>
                      <label className="block text-xs text-[#98A6B5] mb-1">Lower</label>
                      <input
                        type="number"
                        step="0.01"
                        value={newLower}
                        onChange={(e) => setNewLower(e.target.value)}
                        className="w-full h-9 px-2.5 rounded bg-[#12171c] border border-[#394759] font-mono-num text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#98A6B5] mb-1">Target</label>
                      <input
                        type="number"
                        step="0.01"
                        value={newTarget}
                        onChange={(e) => setNewTarget(e.target.value)}
                        className="w-full h-9 px-2.5 rounded bg-[#12171c] border border-[#394759] font-mono-num text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#98A6B5] mb-1">Upper</label>
                      <input
                        type="number"
                        step="0.01"
                        value={newUpper}
                        onChange={(e) => setNewUpper(e.target.value)}
                        className="w-full h-9 px-2.5 rounded bg-[#12171c] border border-[#394759] font-mono-num text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#98A6B5] mb-1">UoM</label>
                      <input
                        type="text"
                        value={newUom}
                        onChange={(e) => setNewUom(e.target.value)}
                        placeholder="g / ml / %"
                        className="w-full h-9 px-2.5 rounded bg-[#12171c] border border-[#394759] font-mono-num text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#98A6B5] mb-1">Decimals</label>
                      <input
                        type="number"
                        min={0}
                        max={4}
                        value={newDecimals}
                        onChange={(e) => setNewDecimals(e.target.value)}
                        className="w-full h-9 px-2.5 rounded bg-[#12171c] border border-[#394759] font-mono-num text-sm text-white"
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-md bg-[#161c22] border border-[#2e3742] space-y-3">
                  <div className="text-xs font-semibold text-[#C8D1DB]">
                    Qualitative Catalog Assignment (Catalog Type 1)
                  </div>
                  <div>
                    <label className="block text-xs text-[#98A6B5] mb-1">Selected Set</label>
                    <select
                      value={newSelectedSet}
                      onChange={(e) => setNewSelectedSet(e.target.value)}
                      className="w-full h-9 px-3 rounded bg-[#12171c] border border-[#394759] font-mono-num text-sm text-white"
                    >
                      {attrCatalogs.map((c) => (
                        <option key={c.id} value={c.selectedSet}>
                          {c.selectedSet} (Plant {c.plant}) — {c.description}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-6 pt-1 text-xs text-[#DCE2E8]">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newRequired}
                    onChange={(e) => setNewRequired(e.target.checked)}
                    className="w-4 h-4 rounded accent-[#0070F2]"
                  />
                  <span>Required Characteristic</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newSummarized}
                    onChange={(e) => setNewSummarized(e.target.checked)}
                    className="w-4 h-4 rounded accent-[#0070F2]"
                  />
                  <span>Summarized Recording</span>
                </label>
              </div>
            </div>

            <div className="px-5 py-3.5 bg-[#161c22] border-t border-[#2e3742] flex justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="px-3.5 py-1.5 rounded border border-[#394759] text-xs text-[#DCE2E8] hover:bg-[#242F3D]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded bg-[#0070F2] hover:bg-[#1B80F5] text-xs font-medium text-white"
              >
                Create & Release MIC
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
