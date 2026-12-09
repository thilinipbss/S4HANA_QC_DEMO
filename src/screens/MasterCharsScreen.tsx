import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Edit3,
  ExternalLink,
  Filter,
  Lock,
  Maximize2,
  Minimize2,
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

function fmtDate(iso?: string) {
  if (!iso) return '04.07.2026';
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}.${parts[1]}.${parts[0]}`;
}

function getPlantDisplay(code: string) {
  const found = PLANTS.find((p) => p.code === code);
  return found ? `${found.name} (${found.code})` : code;
}

type FilterKey =
  | 'search'
  | 'micCode'
  | 'micText'
  | 'version'
  | 'plant'
  | 'searchField'
  | 'status'
  | 'charType'
  | 'copyModel'
  | 'validFrom'
  | 'selectedSet';

const ALL_FILTER_DEFS: { key: FilterKey; label: string }[] = [
  { key: 'search', label: 'Search' },
  { key: 'micCode', label: 'Master Inspection Characteristic' },
  { key: 'micText', label: 'Master Characteristic Text' },
  { key: 'version', label: 'Version' },
  { key: 'plant', label: 'Plant' },
  { key: 'searchField', label: 'Search Field' },
  { key: 'status', label: 'Status' },
  { key: 'charType', label: 'Characteristic Type' },
  { key: 'copyModel', label: 'Copy Model/Reference' },
  { key: 'validFrom', label: 'Valid From' },
  { key: 'selectedSet', label: 'Selected Set of Characteristic Attribute' },
];

interface FilterValues {
  search: string;
  micCode: string;
  micText: string;
  version: string;
  plant: string;
  searchField: string;
  status: string;
  charType: string;
  copyModel: string;
  validFrom: string;
  selectedSet: string;
}

const DEFAULT_FILTERS: FilterValues = {
  search: '',
  micCode: '',
  micText: '',
  version: '',
  plant: '1100',
  searchField: '',
  status: 'ALL',
  charType: 'ALL',
  copyModel: 'ALL',
  validFrom: '',
  selectedSet: '',
};

/* -------------------------------------------------------------------------- */
/* RIGHT FCL PANE — MASTER INSPECTION CHARACTERISTIC OBJECT PAGE (UI5)        */
/* -------------------------------------------------------------------------- */
const MicFclObjectPage: React.FC<{
  mic: MasterInspectionCharacteristic;
  canEdit: boolean;
  isFullScreen: boolean;
  onToggleFullScreen: () => void;
  onClose: () => void;
  onSaveMic: (updated: MasterInspectionCharacteristic) => void;
}> = ({ mic, canEdit, isFullScreen, onToggleFullScreen, onClose, onSaveMic }) => {
  const { catalogSets, samplingProcedures, navigateTo } = useQM();
  const [editMode, setEditMode] = useState(false);
  const [displayMore, setDisplayMore] = useState(false);
  const [draft, setDraft] = useState<MasterInspectionCharacteristic>(() =>
    JSON.parse(JSON.stringify(mic))
  );

  useEffect(() => {
    setDraft(JSON.parse(JSON.stringify(mic)));
    setEditMode(false);
  }, [mic]);

  const current = editMode ? draft : mic;

  const sections: AnchorSectionDef[] = useMemo(() => {
    const base: AnchorSectionDef[] = [];
    if (current.type === 'Quantitative') {
      base.push({ id: 'mic-quant', label: 'Quantitative Data' });
    }
    base.push(
      { id: 'mic-general', label: 'General Information' },
      { id: 'mic-methods', label: 'Methods' },
      { id: 'mic-catalogs', label: 'Catalogs' },
      { id: 'mic-defects', label: 'Defect Codes for Rejection' },
      { id: 'mic-indicators', label: 'Control Indicators' },
      { id: 'mic-classification', label: 'Classification' },
      { id: 'mic-timeline', label: 'Timeline' },
      { id: 'mic-admin', label: 'Administrative Data' }
    );
    return base;
  }, [current.type]);

  const { activeSectionId, stickyHeaderRef, registerSection, scrollToSection } =
    useObjectPageScrollSpy({
      sections,
      scrollContainerId: 'mic-fcl-object-scroll',
      resetKey: `${mic.id}-${isFullScreen ? 'full' : 'split'}`,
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

  const linkedSamplingProc = useMemo(
    () => samplingProcedures.find((s) => s.code === current.samplingProcedure),
    [samplingProcedures, current.samplingProcedure]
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
            lowerSpecLimit: nextVal,
            upperSpecLimit: nextVal,
          },
          ...(nextVal
            ? {
                lowerLimit: prev.lowerLimit ?? 0,
                upperLimit: prev.upperLimit ?? 10,
                targetValue: prev.targetValue ?? 5,
                uom: prev.uom || 'pH',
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

  const copyModelLabel = current.copyModelRef || 'Incomplete Copy Model';

  return (
    <div
      id="mic-fcl-object-scroll"
      className="h-full overflow-y-auto bg-[#12171c] flex flex-col relative"
    >
      {/* Sticky Object Page Header + Anchor Tab Bar */}
      <div
        ref={stickyHeaderRef}
        className="sticky top-0 z-20 bg-[#1c2228] border-b border-[#2e3742] px-5 pt-4 pb-0 shadow-md"
      >
        {/* Top Header Row: Title + Actions + FCL Controls */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-lg font-semibold text-white font-mono-num tracking-tight">
                {current.micCode}
              </h2>
              <span className="text-xs px-2 py-0.5 rounded bg-[#153528] text-[#36D399] border border-[#245943] font-medium">
                {current.status}
              </span>
              {editMode && (
                <span className="text-[11px] px-2 py-0.5 rounded bg-[#0070F2]/20 text-[#4db1ff] border border-[#4db1ff]/40 font-medium">
                  Editing Draft
                </span>
              )}
            </div>
            <div className="text-sm text-[#C8D1DB] mt-0.5">{current.description}</div>
          </div>

          {/* Action Toolbar + FCL Full Screen / Close */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {editMode ? (
              <>
                <button
                  type="button"
                  onClick={handleSave}
                  className="px-3 py-1.5 rounded bg-[#0070F2] hover:bg-[#1B80F5] text-white text-xs font-medium inline-flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save</span>
                </button>
                <button
                  type="button"
                  onClick={handleCancel}
                  className="px-3 py-1.5 rounded bg-[#232b34] hover:bg-[#2c3642] border border-[#3a4654] text-xs text-[#DCE2E8]"
                >
                  Cancel
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  disabled={!canEdit}
                  onClick={() => setEditMode(true)}
                  className="px-3 py-1.5 rounded bg-[#0070F2] hover:bg-[#1B80F5] disabled:opacity-45 text-white text-xs font-medium inline-flex items-center gap-1.5"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDisplayMore((v) => !v)}
                  className="px-3 py-1.5 rounded bg-[#232b34] hover:bg-[#2c3642] border border-[#3a4654] text-xs text-[#DCE2E8] inline-flex items-center gap-1"
                >
                  <span>{displayMore ? 'Display Less' : 'Display More'}</span>
                  {displayMore ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>
              </>
            )}

            <span className="h-5 w-px bg-[#2e3742] mx-0.5" />

            <button
              type="button"
              onClick={onToggleFullScreen}
              title={isFullScreen ? 'Exit Full Screen' : 'Full Screen'}
              aria-label={isFullScreen ? 'Exit Full Screen' : 'Full Screen'}
              className="h-8 w-8 rounded bg-[#232b34] hover:bg-[#2c3642] border border-[#3a4654] text-[#C8D1DB] hover:text-white flex items-center justify-center transition-colors"
            >
              {isFullScreen ? (
                <Minimize2 className="w-3.5 h-3.5" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5" />
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              title="Close Object Page"
              aria-label="Close Object Page"
              className="h-8 w-8 rounded bg-[#232b34] hover:bg-[#2c3642] border border-[#3a4654] text-[#C8D1DB] hover:text-white flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Sticky Header Key-Value Metadata Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3 mt-4 text-xs">
          <div>
            <div className="text-[11px] text-[#8FA3B8]">Plant</div>
            <div className="text-white font-medium mt-0.5 truncate">
              {getPlantDisplay(current.plant)}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#8FA3B8]">Version</div>
            <div className="font-mono-num text-white font-medium mt-0.5">{current.version}</div>
          </div>
          <div>
            <div className="text-[11px] text-[#8FA3B8]">Search Field</div>
            <div className="font-mono-num text-[#DCE2E8] mt-0.5 truncate">
              {current.searchField || '—'}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#8FA3B8]">Characteristic Type</div>
            <div className="text-[#4db1ff] font-medium mt-0.5">{current.type}</div>
          </div>
          <div>
            <div className="text-[11px] text-[#8FA3B8]">Status</div>
            <div className="text-[#36D399] font-medium mt-0.5">{current.status}</div>
          </div>
          <div>
            <div className="text-[11px] text-[#8FA3B8]">Copy Model/Reference</div>
            <div className="text-[#DCE2E8] mt-0.5 truncate">{copyModelLabel}</div>
          </div>
        </div>

        {/* Optional Expanded Display More Strip */}
        {displayMore && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3 pt-3 border-t border-[#26303a] text-xs">
            <div>
              <div className="text-[11px] text-[#8FA3B8]">Valid From</div>
              <div className="font-mono-num text-white mt-0.5">{fmtDate(current.validFrom)}</div>
            </div>
            <div>
              <div className="text-[11px] text-[#8FA3B8]">Sampling Procedure</div>
              <button
                type="button"
                onClick={() => navigateTo({ route: 'sampling-procedures' })}
                className="text-[#4db1ff] hover:underline font-mono-num mt-0.5 inline-flex items-center gap-1"
              >
                <span>{current.samplingProcedure}</span>
                <ExternalLink className="w-3 h-3" />
              </button>
            </div>
            <div>
              <div className="text-[11px] text-[#8FA3B8]">Selected Set</div>
              <div className="font-mono-num text-white mt-0.5">
                {current.selectedSet
                  ? `${current.selectedSet} (Plant ${current.selectedSetPlant || current.plant})`
                  : '—'}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#8FA3B8]">Inspection Plan Usage</div>
              <button
                type="button"
                onClick={() => navigateTo({ route: 'inspection-plans', selectedPlanId: '4/1' })}
                className="text-[#4db1ff] hover:underline mt-0.5 inline-flex items-center gap-1"
              >
                <span>Plan 4/1 · Op 0010</span>
                <ExternalLink className="w-3 h-3" />
              </button>
            </div>
          </div>
        )}

        {/* Sticky Anchor Tab Bar */}
        <FioriAnchorTabBar
          sections={sections}
          activeSectionId={activeSectionId}
          onSelectSection={scrollToSection}
        />
      </div>

      {/* Continuously Scrollable Stacked Object Page Sections */}
      <div className="p-5 space-y-5 pb-16">
        {/* 1. QUANTITATIVE DATA (Quantitative MICs only) */}
        {current.type === 'Quantitative' && (
          <section
            ref={registerSection('mic-quant')}
            className="bg-[#1c2228] border border-[#2e3742] rounded-lg p-5 space-y-4"
          >
            <h3 className="text-sm font-semibold text-white border-b border-[#2e3742] pb-2">
              Quantitative Data
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="block text-[#8FA3B8] mb-1">Unit of Measurement</label>
                {editMode ? (
                  <input
                    type="text"
                    value={draft.uom || ''}
                    onChange={(e) => setDraft({ ...draft, uom: e.target.value })}
                    className="w-full h-8 px-2.5 rounded bg-[#12171c] border border-[#3a4654] text-white"
                  />
                ) : (
                  <div className="text-white font-mono-num font-medium">{current.uom || '—'}</div>
                )}
              </div>
              <div>
                <label className="block text-[#8FA3B8] mb-1">Decimal Places</label>
                {editMode ? (
                  <input
                    type="number"
                    min={0}
                    max={6}
                    value={draft.decimalPlaces ?? 2}
                    onChange={(e) =>
                      setDraft({ ...draft, decimalPlaces: parseInt(e.target.value, 10) || 0 })
                    }
                    className="w-full h-8 px-2.5 rounded bg-[#12171c] border border-[#3a4654] font-mono-num text-white"
                  />
                ) : (
                  <div className="text-white font-mono-num font-medium">
                    {current.decimalPlaces ?? 2}
                  </div>
                )}
              </div>
              <div>
                <label className="block text-[#8FA3B8] mb-1">Target Value</label>
                {editMode ? (
                  <input
                    type="number"
                    step="0.01"
                    value={draft.targetValue ?? ''}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        targetValue: e.target.value === '' ? undefined : Number(e.target.value),
                      })
                    }
                    className="w-full h-8 px-2.5 rounded bg-[#12171c] border border-[#3a4654] font-mono-num text-white"
                  />
                ) : (
                  <div className="text-white font-mono-num font-medium">
                    {current.targetValue !== undefined
                      ? `${current.targetValue} ${current.uom || ''}`
                      : '—'}
                  </div>
                )}
              </div>
              <div>
                <label className="block text-[#8FA3B8] mb-1">Lower Specification Limit</label>
                {editMode ? (
                  <input
                    type="number"
                    step="0.01"
                    value={draft.lowerLimit ?? ''}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        lowerLimit: e.target.value === '' ? undefined : Number(e.target.value),
                      })
                    }
                    className="w-full h-8 px-2.5 rounded bg-[#12171c] border border-[#3a4654] font-mono-num text-white"
                  />
                ) : (
                  <div className="text-[#4db1ff] font-mono-num font-semibold">
                    {current.lowerLimit !== undefined
                      ? `${current.lowerLimit} ${current.uom || ''}`
                      : '—'}
                  </div>
                )}
              </div>
              <div>
                <label className="block text-[#8FA3B8] mb-1">Upper Specification Limit</label>
                {editMode ? (
                  <input
                    type="number"
                    step="0.01"
                    value={draft.upperLimit ?? ''}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        upperLimit: e.target.value === '' ? undefined : Number(e.target.value),
                      })
                    }
                    className="w-full h-8 px-2.5 rounded bg-[#12171c] border border-[#3a4654] font-mono-num text-white"
                  />
                ) : (
                  <div className="text-[#4db1ff] font-mono-num font-semibold">
                    {current.upperLimit !== undefined
                      ? `${current.upperLimit} ${current.uom || ''}`
                      : '—'}
                  </div>
                )}
              </div>
              <div>
                <label className="block text-[#8FA3B8] mb-1">Plausibility Limits</label>
                <div className="text-[#98A6B5] font-mono-num">Not Maintained</div>
              </div>
            </div>
          </section>
        )}

        {/* 2. GENERAL INFORMATION */}
        <section
          ref={registerSection('mic-general')}
          className="bg-[#1c2228] border border-[#2e3742] rounded-lg p-5 space-y-4"
        >
          <h3 className="text-sm font-semibold text-white border-b border-[#2e3742] pb-2">
            General Information
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block text-[#8FA3B8] mb-1">Master Inspection Characteristic</label>
              <div className="font-mono-num text-white font-semibold">{current.micCode}</div>
            </div>
            <div>
              <label className="block text-[#8FA3B8] mb-1">Short Text</label>
              {editMode ? (
                <input
                  type="text"
                  value={draft.description}
                  onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                  className="w-full h-8 px-2.5 rounded bg-[#12171c] border border-[#3a4654] text-white"
                />
              ) : (
                <div className="text-white">{current.description}</div>
              )}
            </div>
            <div>
              <label className="block text-[#8FA3B8] mb-1">Plant</label>
              <div className="text-white">{getPlantDisplay(current.plant)}</div>
            </div>
            <div>
              <label className="block text-[#8FA3B8] mb-1">Search Field</label>
              {editMode ? (
                <input
                  type="text"
                  value={draft.searchField}
                  onChange={(e) => setDraft({ ...draft, searchField: e.target.value })}
                  className="w-full h-8 px-2.5 rounded bg-[#12171c] border border-[#3a4654] text-white"
                />
              ) : (
                <div className="font-mono-num text-[#DCE2E8]">{current.searchField}</div>
              )}
            </div>
            <div>
              <label className="block text-[#8FA3B8] mb-1">Valid From</label>
              {editMode ? (
                <input
                  type="date"
                  value={draft.validFrom}
                  onChange={(e) => setDraft({ ...draft, validFrom: e.target.value })}
                  className="w-full h-8 px-2.5 rounded bg-[#12171c] border border-[#3a4654] text-white"
                />
              ) : (
                <div className="font-mono-num text-white">{fmtDate(current.validFrom)}</div>
              )}
            </div>
            <div>
              <label className="block text-[#8FA3B8] mb-1">Status</label>
              {editMode ? (
                <select
                  value={draft.status}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      status: e.target.value as MasterInspectionCharacteristic['status'],
                    })
                  }
                  className="w-full h-8 px-2.5 rounded bg-[#12171c] border border-[#3a4654] text-white"
                >
                  <option value="Released">Released</option>
                  <option value="Created">Created</option>
                  <option value="Locked">Locked</option>
                </select>
              ) : (
                <div className="text-[#36D399] font-medium">{current.status}</div>
              )}
            </div>
            <div>
              <label className="block text-[#8FA3B8] mb-1">Copy Model/Reference</label>
              {editMode ? (
                <select
                  value={draft.copyModelRef || 'Incomplete Copy Model'}
                  onChange={(e) => setDraft({ ...draft, copyModelRef: e.target.value })}
                  className="w-full h-8 px-2.5 rounded bg-[#12171c] border border-[#3a4654] text-white"
                >
                  <option value="Incomplete Copy Model">Incomplete Copy Model</option>
                  <option value="Complete Copy Model">Complete Copy Model</option>
                  <option value="Reference Characteristic">Reference Characteristic</option>
                </select>
              ) : (
                <div className="text-[#DCE2E8]">{copyModelLabel}</div>
              )}
            </div>
            <div>
              <label className="block text-[#8FA3B8] mb-1">Sampling Procedure</label>
              {editMode ? (
                <select
                  value={draft.samplingProcedure}
                  onChange={(e) => setDraft({ ...draft, samplingProcedure: e.target.value })}
                  className="w-full h-8 px-2.5 rounded bg-[#12171c] border border-[#3a4654] text-white font-mono-num"
                >
                  {samplingProcedures.map((sp) => (
                    <option key={sp.id} value={sp.code}>
                      {sp.code} — {sp.description}
                    </option>
                  ))}
                </select>
              ) : (
                <button
                  type="button"
                  onClick={() => navigateTo({ route: 'sampling-procedures' })}
                  className="text-[#4db1ff] hover:underline font-mono-num inline-flex items-center gap-1"
                >
                  <span>
                    {current.samplingProcedure}
                    {linkedSamplingProc ? ` (${linkedSamplingProc.description})` : ''}
                  </span>
                  <ExternalLink className="w-3 h-3" />
                </button>
              )}
            </div>
            <div>
              <label className="block text-[#8FA3B8] mb-1">Info Field 1 / Lab Standard</label>
              <div className="text-[#C8D1DB]">ISO 9001 / PBSS QC Lab Standard</div>
            </div>
          </div>
        </section>

        {/* 3. METHODS */}
        <section
          ref={registerSection('mic-methods')}
          className="bg-[#1c2228] border border-[#2e3742] rounded-lg p-5 space-y-3"
        >
          <div className="flex items-center justify-between border-b border-[#2e3742] pb-2">
            <h3 className="text-sm font-semibold text-white">Inspection Methods (1)</h3>
            <span className="text-[11px] text-[#8FA3B8]">Plant {current.plant}</span>
          </div>
          <div className="overflow-x-auto border border-[#2e3742] rounded">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#161c22] border-b border-[#2e3742] text-[#98A6B5]">
                  <th className="py-2 px-3">Inspection Method</th>
                  <th className="py-2 px-3">Version</th>
                  <th className="py-2 px-3">Short Text</th>
                  <th className="py-2 px-3">Plant</th>
                  <th className="py-2 px-3">Status</th>
                </tr>
              </thead>
              <tbody>
                <tr className="bg-[#1c2228]">
                  <td className="py-2.5 px-3 font-mono-num text-[#4db1ff] font-medium">
                    {current.type === 'Quantitative' ? 'METH_LAB_QNT' : 'METH_VIS_QLT'}
                  </td>
                  <td className="py-2.5 px-3 font-mono-num text-white">000001</td>
                  <td className="py-2.5 px-3 text-white">
                    {current.type === 'Quantitative'
                      ? `Calibrated Lab Instrument Method — ${current.description}`
                      : `Standard Visual / Organoleptic Panel Check — ${current.description}`}
                  </td>
                  <td className="py-2.5 px-3 font-mono-num text-[#DCE2E8]">{current.plant}</td>
                  <td className="py-2.5 px-3 text-[#36D399]">Released</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* 4. CATALOGS */}
        <section
          ref={registerSection('mic-catalogs')}
          className="bg-[#1c2228] border border-[#2e3742] rounded-lg p-5 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-[#2e3742] pb-2">
            <h3 className="text-sm font-semibold text-white">Catalogs</h3>
            <button
              type="button"
              onClick={() => navigateTo({ route: 'edit-selected-sets' })}
              className="text-xs text-[#4db1ff] hover:underline inline-flex items-center gap-1"
            >
              <span>Open Edit Selected Sets (QS51)</span>
              <ExternalLink className="w-3 h-3" />
            </button>
          </div>

          {current.type === 'Qualitative' ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div>
                  <div className="text-[#8FA3B8] mb-1">Catalog Type</div>
                  <div className="text-white font-mono-num">
                    {current.catalogType || '1'} (Characteristic Attributes)
                  </div>
                </div>
                <div>
                  <div className="text-[#8FA3B8] mb-1">Selected Set</div>
                  {editMode ? (
                    <select
                      value={draft.selectedSet || 'RM01'}
                      onChange={(e) => setDraft({ ...draft, selectedSet: e.target.value })}
                      className="w-full h-8 px-2.5 rounded bg-[#12171c] border border-[#3a4654] text-white font-mono-num"
                    >
                      {attrCatalogs.map((cs) => (
                        <option key={cs.id} value={cs.selectedSet}>
                          {cs.selectedSet} — {cs.description}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div className="text-[#4db1ff] font-mono-num font-semibold">
                      {current.selectedSet || 'RM01'}
                    </div>
                  )}
                </div>
                <div>
                  <div className="text-[#8FA3B8] mb-1">Selected Set Plant</div>
                  <div className="text-white font-mono-num">
                    {getPlantDisplay(current.selectedSetPlant || current.plant)}
                  </div>
                </div>
              </div>

              {activeSelectedSet && (
                <div className="overflow-x-auto border border-[#2e3742] rounded">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#161c22] border-b border-[#2e3742] text-[#98A6B5]">
                        <th className="py-2 px-3">Code Group</th>
                        <th className="py-2 px-3">Code</th>
                        <th className="py-2 px-3">Short Text</th>
                        <th className="py-2 px-3">Code Valuation</th>
                        <th className="py-2 px-3">Defect Class</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#252e38]">
                      {activeSelectedSet.codes.map((c) => (
                        <tr key={c.id} className="bg-[#1c2228]">
                          <td className="py-2 px-3 font-mono-num text-[#DCE2E8]">
                            {c.codeGroup || activeSelectedSet.codeGroup || '0010'}
                          </td>
                          <td className="py-2 px-3 font-mono-num font-semibold text-[#4db1ff]">
                            {c.code}
                          </td>
                          <td className="py-2 px-3 text-white">{c.shortText}</td>
                          <td className="py-2 px-3">
                            <span
                              className={`text-xs font-medium ${
                                c.valuationCode === 'A' ? 'text-[#36D399]' : 'text-[#FF5C77]'
                              }`}
                            >
                              {c.valuationCode === 'A' ? 'Accepted (OK)' : 'Rejected (not OK)'}
                            </span>
                          </td>
                          <td className="py-2 px-3 text-[#C8D1DB]">{c.defectClass || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : (
            <div className="text-xs text-[#98A6B5] bg-[#161c22] border border-[#2e3742] rounded p-3.5">
              No Characteristic Attribute catalog assigned — this is a{' '}
              <strong className="text-white">Quantitative</strong> Master Inspection Characteristic
              evaluated against numeric specification limits ({current.lowerLimit}..
              {current.upperLimit} {current.uom}).
            </div>
          )}
        </section>

        {/* 5. DEFECT CODES FOR REJECTION */}
        <section
          ref={registerSection('mic-defects')}
          className="bg-[#1c2228] border border-[#2e3742] rounded-lg p-5 space-y-3"
        >
          <h3 className="text-sm font-semibold text-white border-b border-[#2e3742] pb-2">
            Defect Codes for Rejection
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="bg-[#161c22] border border-[#2e3742] rounded p-3">
              <div className="text-[#8FA3B8]">General Rejection Code Group</div>
              <div className="font-mono-num text-white mt-1">
                {current.type === 'Quantitative' ? 'QM-OOS (Out of Tolerance)' : '0010 (Attr. Rejection)'}
              </div>
            </div>
            <div className="bg-[#161c22] border border-[#2e3742] rounded p-3">
              <div className="text-[#8FA3B8]">Upper Limit Rejection Code</div>
              <div className="font-mono-num text-white mt-1">
                {current.type === 'Quantitative' ? 'OOS-HIGH (Above USL)' : 'Not Applicable'}
              </div>
            </div>
            <div className="bg-[#161c22] border border-[#2e3742] rounded p-3">
              <div className="text-[#8FA3B8]">Lower Limit Rejection Code</div>
              <div className="font-mono-num text-white mt-1">
                {current.type === 'Quantitative' ? 'OOS-LOW (Below LSL)' : 'Not Applicable'}
              </div>
            </div>
          </div>
        </section>

        {/* 6. CONTROL INDICATORS */}
        <section
          ref={registerSection('mic-indicators')}
          className="bg-[#1c2228] border border-[#2e3742] rounded-lg p-5 space-y-4"
        >
          <h3 className="text-sm font-semibold text-white border-b border-[#2e3742] pb-2">
            Control Indicators
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            {(
              [
                ['quantitative', 'Quantitative Characteristic'],
                ['lowerSpecLimit', 'Lower Specification Limit'],
                ['upperSpecLimit', 'Upper Specification Limit'],
                ['samplingProcedure', 'Sampling Procedure'],
                ['requiredChar', 'Required Characteristic'],
                ['summarizedRecording', 'Summarized Recording'],
                ['singleResults', 'Record Single Results'],
                ['docuRequired', 'Documentation Required'],
              ] as [keyof MasterInspectionCharacteristic['controlIndicators'], string][]
            ).map(([key, label]) => {
              const checked = current.controlIndicators[key];
              return (
                <button
                  key={key}
                  type="button"
                  disabled={!editMode}
                  onClick={() => toggleIndicator(key)}
                  className={`p-3 rounded-md border text-left flex items-center gap-2.5 transition-colors ${
                    checked
                      ? 'bg-[#0070F2]/12 border-[#4db1ff]/50 text-white'
                      : 'bg-[#161c22] border-[#2e3742] text-[#8FA3B8]'
                  } ${editMode ? 'cursor-pointer hover:border-[#4db1ff]' : 'cursor-default'}`}
                >
                  <span
                    className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                      checked
                        ? 'bg-[#0070F2] border-[#4db1ff] text-white'
                        : 'bg-[#12171c] border-[#4a5968]'
                    }`}
                  >
                    {checked && <Check className="w-3 h-3" />}
                  </span>
                  <span className="leading-snug">{label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* 7. CLASSIFICATION */}
        <section
          ref={registerSection('mic-classification')}
          className="bg-[#1c2228] border border-[#2e3742] rounded-lg p-5 space-y-3"
        >
          <h3 className="text-sm font-semibold text-white border-b border-[#2e3742] pb-2">
            Classification
          </h3>
          <div className="text-xs text-[#98A6B5] bg-[#161c22] border border-[#2e3742] rounded p-3.5 flex items-center justify-between">
            <span>Class Type 023 / Batch Characteristic Link</span>
            <span className="font-mono-num text-[#DCE2E8]">
              Not Assigned (Standard QM Characteristic)
            </span>
          </div>
        </section>

        {/* 8. TIMELINE */}
        <section
          ref={registerSection('mic-timeline')}
          className="bg-[#1c2228] border border-[#2e3742] rounded-lg p-5 space-y-3"
        >
          <h3 className="text-sm font-semibold text-white border-b border-[#2e3742] pb-2">
            Timeline
          </h3>
          <div className="space-y-2.5 text-xs">
            <div className="flex items-start gap-3 p-3 rounded bg-[#161c22] border border-[#2e3742]">
              <span className="w-2.5 h-2.5 rounded-full bg-[#36D399] mt-1 shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="text-white font-medium">
                  Version {current.version} Released (Active)
                </div>
                <div className="text-[#98A6B5] mt-0.5">
                  Valid From <span className="font-mono-num text-[#DCE2E8]">{fmtDate(current.validFrom)}</span>{' '}
                  to <span className="font-mono-num text-[#DCE2E8]">31.12.9999</span> · Plant{' '}
                  {current.plant}
                </div>
              </div>
              <span className="font-mono-num text-[11px] text-[#8FA3B8] shrink-0">
                {current.changedBy}
              </span>
            </div>
            <div className="flex items-start gap-3 p-3 rounded bg-[#161c22] border border-[#2e3742]">
              <span className="w-2.5 h-2.5 rounded-full bg-[#4db1ff] mt-1 shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="text-white font-medium">Characteristic Created</div>
                <div className="text-[#98A6B5] mt-0.5">
                  Initial master record created on{' '}
                  <span className="font-mono-num text-[#DCE2E8]">{fmtDate(current.createdOn)}</span>
                </div>
              </div>
              <span className="font-mono-num text-[11px] text-[#8FA3B8] shrink-0">
                {current.createdBy}
              </span>
            </div>
          </div>
        </section>

        {/* 9. ADMINISTRATIVE DATA */}
        <section
          ref={registerSection('mic-admin')}
          className="bg-[#1c2228] border border-[#2e3742] rounded-lg p-5 space-y-4"
        >
          <h3 className="text-sm font-semibold text-white border-b border-[#2e3742] pb-2">
            Administrative Data
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            <div>
              <div className="text-[#8FA3B8]">Created By</div>
              <div className="font-mono-num text-white mt-0.5">{current.createdBy}</div>
            </div>
            <div>
              <div className="text-[#8FA3B8]">Created On</div>
              <div className="font-mono-num text-white mt-0.5">{fmtDate(current.createdOn)}</div>
            </div>
            <div>
              <div className="text-[#8FA3B8]">Changed By</div>
              <div className="font-mono-num text-white mt-0.5">{current.changedBy}</div>
            </div>
            <div>
              <div className="text-[#8FA3B8]">Changed On</div>
              <div className="font-mono-num text-white mt-0.5">{fmtDate(current.changedOn)}</div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* MAIN SCREEN: DISPLAY MASTER INSPECTION CHARACTERISTICS (UI5 FCL)           */
/* -------------------------------------------------------------------------- */
export const MasterCharsScreen: React.FC = () => {
  const {
    masterChars,
    addMasterChar,
    updateMasterChar,
    samplingProcedures,
    catalogSets,
    selectedMicId,
    setSelectedMicId,
    role,
    navigateTo,
    setBreadcrumbs,
  } = useQM();

  const canEdit = role === 'ALL' || role === 'ENGINEER';

  // FCL & Filter Bar State
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [filterBarOpen, setFilterBarOpen] = useState(true);
  const [stagedFilters, setStagedFilters] = useState<FilterValues>(DEFAULT_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState<FilterValues>(DEFAULT_FILTERS);
  const [visibleFilterKeys, setVisibleFilterKeys] = useState<FilterKey[]>(
    ALL_FILTER_DEFS.map((f) => f.key)
  );
  const [adaptModalOpen, setAdaptModalOpen] = useState(false);

  // Create MIC Modal State
  const [createOpen, setCreateOpen] = useState(false);
  const [newCode, setNewCode] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newType, setNewType] = useState<'Quantitative' | 'Qualitative'>('Quantitative');
  const [newPlant, setNewPlant] = useState('1100');
  const [newSearchField, setNewSearchField] = useState('');
  const [newLower, setNewLower] = useState('0');
  const [newUpper, setNewUpper] = useState('10');
  const [newTarget, setNewTarget] = useState('5');
  const [newUom, setNewUom] = useState('pH');
  const [newSamplingProc, setNewSamplingProc] = useState('Z_TEST_1');
  const [newSelectedSet, setNewSelectedSet] = useState('RM01');

  const selectedMic = useMemo(
    () => masterChars.find((m) => m.id === selectedMicId) ?? null,
    [masterChars, selectedMicId]
  );

  useEffect(() => {
    if (!selectedMic) setIsFullScreen(false);
  }, [selectedMic]);

  useEffect(() => {
    const crumbs: { label: string; onClick?: () => void }[] = [
      { label: 'Perfect Business', onClick: () => navigateTo({ route: 'launchpad' }) },
      {
        label: 'Master Inspection Characteristic',
        onClick: () => {
          setSelectedMicId(null);
          setIsFullScreen(false);
        },
      },
    ];
    if (selectedMic) {
      crumbs.push({ label: `${selectedMic.micCode} (${selectedMic.description})` });
    }
    setBreadcrumbs(crumbs);
  }, [selectedMic, navigateTo, setBreadcrumbs, setSelectedMicId]);

  const filteredMics = useMemo(() => {
    const f = appliedFilters;
    return masterChars.filter((m) => {
      const q = f.search.trim().toLowerCase();
      if (q) {
        const hay =
          `${m.micCode} ${m.description} ${m.plant} ${m.searchField} ${m.samplingProcedure} ${m.selectedSet || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (
        f.micCode.trim() &&
        !m.micCode.toLowerCase().includes(f.micCode.trim().toLowerCase())
      ) {
        return false;
      }
      if (
        f.micText.trim() &&
        !m.description.toLowerCase().includes(f.micText.trim().toLowerCase())
      ) {
        return false;
      }
      if (f.version.trim() && m.version !== f.version.trim()) return false;
      if (f.plant !== 'ALL' && m.plant !== f.plant) return false;
      if (
        f.searchField.trim() &&
        !m.searchField.toLowerCase().includes(f.searchField.trim().toLowerCase())
      ) {
        return false;
      }
      if (f.status !== 'ALL' && m.status !== f.status) return false;
      if (f.charType !== 'ALL' && m.type !== f.charType) return false;
      if (
        f.copyModel !== 'ALL' &&
        (m.copyModelRef || 'Incomplete Copy Model') !== f.copyModel
      ) {
        return false;
      }
      if (f.validFrom && m.validFrom < f.validFrom) return false;
      if (
        f.selectedSet.trim() &&
        !(m.selectedSet || '').toLowerCase().includes(f.selectedSet.trim().toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [masterChars, appliedFilters]);

  const handleGo = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setAppliedFilters({ ...stagedFilters });
  };

  const handleResetFilters = () => {
    setStagedFilters(DEFAULT_FILTERS);
    setAppliedFilters(DEFAULT_FILTERS);
  };

  const handleCreateMic = (e: React.FormEvent) => {
    e.preventDefault();
    const code = newCode.trim().toUpperCase();
    if (!code) return;
    const isQuant = newType === 'Quantitative';
    const created: MasterInspectionCharacteristic = {
      id: `mic-${Date.now()}`,
      micCode: code,
      description: newDesc.trim() || code,
      plant: newPlant,
      version: '1',
      type: newType,
      status: 'Released',
      validFrom: '2026-12-08',
      searchField: newSearchField.trim().toUpperCase() || code,
      samplingProcedure: newSamplingProc,
      copyModelRef: 'Incomplete Copy Model',
      ...(isQuant
        ? {
            lowerLimit: Number(newLower),
            upperLimit: Number(newUpper),
            targetValue: Number(newTarget),
            uom: newUom || 'PC',
            decimalPlaces: 2,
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
        requiredChar: true,
        summarizedRecording: !isQuant,
        singleResults: isQuant,
        docuRequired: true,
      },
      createdBy: 'CB9980000011',
      createdOn: '2026-12-08',
      changedBy: 'CB9980000011',
      changedOn: '2026-12-08',
    };
    addMasterChar(created);
    setSelectedMicId(created.id);
    setCreateOpen(false);
    setNewCode('');
    setNewDesc('');
    setNewSearchField('');
  };

  const attrCatalogs = useMemo(
    () => catalogSets.filter((c) => c.catalogType === '1'),
    [catalogSets]
  );

  const showMasterPane = !selectedMic || !isFullScreen;

  return (
    <div className="space-y-3">
      {/* Read-only notice for Quality Technician */}
      {!canEdit && (
        <div className="flex items-center gap-2.5 px-4 py-2 rounded-lg bg-[#221c12] border border-[#594422] text-xs text-[#F5C56B]">
          <Lock className="w-4 h-4 shrink-0" />
          <span>
            Quality Technician role has Display-only access to Master Inspection Characteristics
            (QS23). Switch to <strong>Quality Engineer</strong> or <strong>All Roles</strong> to
            edit or create MICs.
          </span>
        </div>
      )}

      {/* Fiori UI5 Flexible Column Layout (FCL) Container */}
      <div
        className={`flex flex-col lg:flex-row border border-[#2e3742] rounded-lg overflow-hidden bg-[#12171c] shadow-xl ${
          selectedMic ? 'h-[calc(100vh-148px)] min-h-[620px]' : 'min-h-[620px]'
        }`}
      >
        {/* ================================================================= */}
        {/* LEFT FCL COLUMN: 11-FIELD FILTER BAR + MASTER LIST TABLE          */}
        {/* ================================================================= */}
        {showMasterPane && (
          <div
            className={`flex flex-col min-w-0 bg-[#161c22] ${
              selectedMic
                ? 'w-full lg:w-[40%] xl:w-[38%] lg:border-r border-b lg:border-b-0 border-[#2e3742] h-1/2 lg:h-full'
                : 'w-full'
            }`}
          >
            {/* Fiori UI5 App Sub-Header */}
            <div className="px-4 py-3 bg-[#1c2228] border-b border-[#2e3742] flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <SlidersHorizontal className="w-4 h-4 text-[#4db1ff] shrink-0" />
                <div className="min-w-0">
                  <h1 className="text-sm font-semibold text-white truncate">
                    Master Inspection Characteristic
                  </h1>
                  <div className="text-[11px] text-[#8FA3B8] font-mono-num truncate">
                    #InspectionSpecification-display?sap-ui-tech-hint=UI5
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setFilterBarOpen((v) => !v)}
                className="px-2.5 py-1 rounded bg-[#232b34] hover:bg-[#2c3642] border border-[#3a4654] text-[11px] text-[#DCE2E8] inline-flex items-center gap-1"
              >
                <Filter className="w-3 h-3 text-[#4db1ff]" />
                <span>{filterBarOpen ? 'Hide Filter Bar' : 'Show Filter Bar'}</span>
              </button>
            </div>

            {/* 11-Field SAP Fiori Filter Bar */}
            {filterBarOpen && (
              <form
                onSubmit={handleGo}
                className="p-4 bg-[#192028] border-b border-[#2e3742] space-y-3 shrink-0 overflow-y-auto max-h-[300px]"
              >
                <div
                  className={`grid gap-2.5 ${
                    selectedMic
                      ? 'grid-cols-1 sm:grid-cols-2'
                      : 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4'
                  }`}
                >
                  {visibleFilterKeys.includes('search') && (
                    <div>
                      <label className="block text-[11px] text-[#98A6B5] mb-1">Search</label>
                      <div className="relative">
                        <input
                          type="text"
                          value={stagedFilters.search}
                          onChange={(e) =>
                            setStagedFilters((p) => ({ ...p, search: e.target.value }))
                          }
                          placeholder="Search..."
                          className="w-full h-8 pl-2.5 pr-7 rounded bg-[#12171c] border border-[#3a4654] focus:border-[#4db1ff] focus:outline-none text-xs text-white"
                        />
                        <Search className="w-3.5 h-3.5 text-[#8FA3B8] absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>
                  )}

                  {visibleFilterKeys.includes('micCode') && (
                    <div>
                      <label className="block text-[11px] text-[#98A6B5] mb-1">
                        Master Inspection Characteristic
                      </label>
                      <input
                        type="text"
                        value={stagedFilters.micCode}
                        onChange={(e) =>
                          setStagedFilters((p) => ({ ...p, micCode: e.target.value }))
                        }
                        placeholder="e.g. PH_VALUE"
                        className="w-full h-8 px-2.5 rounded bg-[#12171c] border border-[#3a4654] focus:border-[#4db1ff] focus:outline-none text-xs font-mono-num text-white"
                      />
                    </div>
                  )}

                  {visibleFilterKeys.includes('micText') && (
                    <div>
                      <label className="block text-[11px] text-[#98A6B5] mb-1">
                        Master Characteristic Text
                      </label>
                      <input
                        type="text"
                        value={stagedFilters.micText}
                        onChange={(e) =>
                          setStagedFilters((p) => ({ ...p, micText: e.target.value }))
                        }
                        placeholder="e.g. pH Value"
                        className="w-full h-8 px-2.5 rounded bg-[#12171c] border border-[#3a4654] focus:border-[#4db1ff] focus:outline-none text-xs text-white"
                      />
                    </div>
                  )}

                  {visibleFilterKeys.includes('version') && (
                    <div>
                      <label className="block text-[11px] text-[#98A6B5] mb-1">Version</label>
                      <input
                        type="text"
                        value={stagedFilters.version}
                        onChange={(e) =>
                          setStagedFilters((p) => ({ ...p, version: e.target.value }))
                        }
                        placeholder="e.g. 1"
                        className="w-full h-8 px-2.5 rounded bg-[#12171c] border border-[#3a4654] focus:border-[#4db1ff] focus:outline-none text-xs font-mono-num text-white"
                      />
                    </div>
                  )}

                  {visibleFilterKeys.includes('plant') && (
                    <div>
                      <label className="block text-[11px] text-[#98A6B5] mb-1">Plant</label>
                      <select
                        value={stagedFilters.plant}
                        onChange={(e) =>
                          setStagedFilters((p) => ({ ...p, plant: e.target.value }))
                        }
                        className="w-full h-8 px-2 rounded bg-[#12171c] border border-[#3a4654] focus:border-[#4db1ff] focus:outline-none text-xs text-white"
                      >
                        <option value="ALL">All Plants</option>
                        {PLANTS.map((pl) => (
                          <option key={pl.code} value={pl.code}>
                            {pl.name} ({pl.code})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {visibleFilterKeys.includes('searchField') && (
                    <div>
                      <label className="block text-[11px] text-[#98A6B5] mb-1">Search Field</label>
                      <input
                        type="text"
                        value={stagedFilters.searchField}
                        onChange={(e) =>
                          setStagedFilters((p) => ({ ...p, searchField: e.target.value }))
                        }
                        placeholder="e.g. PH ACIDITY"
                        className="w-full h-8 px-2.5 rounded bg-[#12171c] border border-[#3a4654] focus:border-[#4db1ff] focus:outline-none text-xs text-white"
                      />
                    </div>
                  )}

                  {visibleFilterKeys.includes('status') && (
                    <div>
                      <label className="block text-[11px] text-[#98A6B5] mb-1">Status</label>
                      <select
                        value={stagedFilters.status}
                        onChange={(e) =>
                          setStagedFilters((p) => ({ ...p, status: e.target.value }))
                        }
                        className="w-full h-8 px-2 rounded bg-[#12171c] border border-[#3a4654] focus:border-[#4db1ff] focus:outline-none text-xs text-white"
                      >
                        <option value="ALL">All Statuses</option>
                        <option value="Released">Released</option>
                        <option value="Created">Created</option>
                        <option value="Locked">Locked</option>
                      </select>
                    </div>
                  )}

                  {visibleFilterKeys.includes('charType') && (
                    <div>
                      <label className="block text-[11px] text-[#98A6B5] mb-1">
                        Characteristic Type
                      </label>
                      <select
                        value={stagedFilters.charType}
                        onChange={(e) =>
                          setStagedFilters((p) => ({ ...p, charType: e.target.value }))
                        }
                        className="w-full h-8 px-2 rounded bg-[#12171c] border border-[#3a4654] focus:border-[#4db1ff] focus:outline-none text-xs text-white"
                      >
                        <option value="ALL">All Types</option>
                        <option value="Quantitative">Quantitative</option>
                        <option value="Qualitative">Qualitative</option>
                      </select>
                    </div>
                  )}

                  {visibleFilterKeys.includes('copyModel') && (
                    <div>
                      <label className="block text-[11px] text-[#98A6B5] mb-1">
                        Copy Model/Reference
                      </label>
                      <select
                        value={stagedFilters.copyModel}
                        onChange={(e) =>
                          setStagedFilters((p) => ({ ...p, copyModel: e.target.value }))
                        }
                        className="w-full h-8 px-2 rounded bg-[#12171c] border border-[#3a4654] focus:border-[#4db1ff] focus:outline-none text-xs text-white"
                      >
                        <option value="ALL">All</option>
                        <option value="Incomplete Copy Model">Incomplete Copy Model</option>
                        <option value="Complete Copy Model">Complete Copy Model</option>
                        <option value="Reference Characteristic">Reference Characteristic</option>
                      </select>
                    </div>
                  )}

                  {visibleFilterKeys.includes('validFrom') && (
                    <div>
                      <label className="block text-[11px] text-[#98A6B5] mb-1">Valid From</label>
                      <input
                        type="date"
                        value={stagedFilters.validFrom}
                        onChange={(e) =>
                          setStagedFilters((p) => ({ ...p, validFrom: e.target.value }))
                        }
                        className="w-full h-8 px-2.5 rounded bg-[#12171c] border border-[#3a4654] focus:border-[#4db1ff] focus:outline-none text-xs text-white"
                      />
                    </div>
                  )}

                  {visibleFilterKeys.includes('selectedSet') && (
                    <div>
                      <label className="block text-[11px] text-[#98A6B5] mb-1">
                        Selected Set of Characteristic Attribute
                      </label>
                      <input
                        type="text"
                        value={stagedFilters.selectedSet}
                        onChange={(e) =>
                          setStagedFilters((p) => ({ ...p, selectedSet: e.target.value }))
                        }
                        placeholder="e.g. RM01"
                        className="w-full h-8 px-2.5 rounded bg-[#12171c] border border-[#3a4654] focus:border-[#4db1ff] focus:outline-none text-xs font-mono-num text-white"
                      />
                    </div>
                  )}
                </div>

                {/* Filter Bar Footer Buttons: Go & Adapt Filters */}
                <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="px-3 py-1.5 rounded bg-[#232b34] hover:bg-[#2c3642] border border-[#3a4654] text-xs text-[#C8D1DB]"
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdaptModalOpen(true)}
                    className="px-3 py-1.5 rounded bg-[#232b34] hover:bg-[#2c3642] border border-[#3a4654] text-xs font-medium text-[#DCE2E8]"
                  >
                    Adapt Filters ({visibleFilterKeys.length})
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 rounded bg-[#0070F2] hover:bg-[#1B80F5] text-white text-xs font-medium"
                  >
                    Go
                  </button>
                </div>
              </form>
            )}

            {/* List Table Toolbar */}
            <div className="px-4 py-2.5 bg-[#1c2228] border-b border-[#2e3742] flex items-center justify-between gap-2 shrink-0">
              <div className="text-xs font-semibold text-white">
                Master Inspection Characteristics ({filteredMics.length})
              </div>
              {canEdit && (
                <button
                  type="button"
                  onClick={() => setCreateOpen(true)}
                  className="px-2.5 py-1 rounded bg-[#232b34] hover:bg-[#0070F2] border border-[#3a4654] hover:border-[#0070F2] text-xs font-medium text-white inline-flex items-center gap-1 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create MIC (QS21)</span>
                </button>
              )}
            </div>

            {/* Scrollable List Table */}
            <div className="flex-1 overflow-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="sticky top-0 z-10 bg-[#181f26] border-b border-[#2e3742] text-[#98A6B5]">
                  <tr>
                    <th className="py-2.5 px-3.5 font-medium">Master Inspection Characteristic</th>
                    <th className="py-2.5 px-2.5 font-medium">Version</th>
                    <th className="py-2.5 px-2.5 font-medium">Plant</th>
                    {!selectedMic && (
                      <>
                        <th className="py-2.5 px-2.5 font-medium">Valid From</th>
                        <th className="py-2.5 px-2.5 font-medium">Search Field</th>
                      </>
                    )}
                    <th className="py-2.5 px-2.5 w-8" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#252e38]">
                  {filteredMics.length === 0 ? (
                    <tr>
                      <td
                        colSpan={selectedMic ? 4 : 6}
                        className="py-10 text-center text-[#8FA3B8]"
                      >
                        No Master Inspection Characteristics match your current filter criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredMics.map((m) => {
                      const active = m.id === selectedMic?.id;
                      return (
                        <tr
                          key={m.id}
                          onClick={() => setSelectedMicId(m.id)}
                          className={`cursor-pointer transition-colors ${
                            active
                              ? 'bg-[#0070F2]/20 border-l-2 border-l-[#4db1ff]'
                              : 'hover:bg-[#1f2730]'
                          }`}
                        >
                          <td className="py-2.5 px-3.5">
                            <div className="font-semibold text-white">{m.description}</div>
                            <div className="font-mono-num text-[11px] text-[#4db1ff] mt-0.5">
                              {m.micCode}
                            </div>
                          </td>
                          <td className="py-2.5 px-2.5 font-mono-num text-[#DCE2E8]">
                            {m.version}
                          </td>
                          <td className="py-2.5 px-2.5 text-[#C8D1DB]">
                            {selectedMic ? m.plant : getPlantDisplay(m.plant)}
                          </td>
                          {!selectedMic && (
                            <>
                              <td className="py-2.5 px-2.5 font-mono-num text-[#DCE2E8]">
                                {fmtDate(m.validFrom)}
                              </td>
                              <td className="py-2.5 px-2.5 font-mono-num text-[#98A6B5]">
                                {m.searchField}
                              </td>
                            </>
                          )}
                          <td className="py-2.5 px-2.5 text-right">
                            <ChevronRight
                              className={`w-4 h-4 inline-block ${
                                active ? 'text-[#4db1ff]' : 'text-[#687A8D]'
                              }`}
                            />
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* RIGHT FCL COLUMN: EXPANDABLE SCROLLABLE OBJECT PAGE               */}
        {/* ================================================================= */}
        {selectedMic && (
          <div
            className={`min-w-0 min-h-0 flex flex-col ${
              isFullScreen ? 'w-full h-full' : 'w-full lg:w-[60%] xl:w-[62%] h-1/2 lg:h-full'
            }`}
          >
            <MicFclObjectPage
              mic={selectedMic}
              canEdit={canEdit}
              isFullScreen={isFullScreen}
              onToggleFullScreen={() => setIsFullScreen((v) => !v)}
              onClose={() => {
                setSelectedMicId(null);
                setIsFullScreen(false);
              }}
              onSaveMic={updateMasterChar}
            />
          </div>
        )}
      </div>

      {/* =================================================================== */}
      {/* ADAPT FILTERS MODAL                                                 */}
      {/* =================================================================== */}
      {adaptModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#1c2228] border border-[#3a4654] rounded-lg shadow-2xl overflow-hidden">
            <div className="px-4 py-3 bg-[#161c22] border-b border-[#2e3742] flex items-center justify-between">
              <div className="text-sm font-semibold text-white">Adapt Filters</div>
              <button
                type="button"
                onClick={() => setAdaptModalOpen(false)}
                className="text-[#98A6B5] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 max-h-80 overflow-y-auto divide-y divide-[#252e38]">
              {ALL_FILTER_DEFS.map((def) => {
                const checked = visibleFilterKeys.includes(def.key);
                return (
                  <label
                    key={def.key}
                    className="flex items-center justify-between py-2.5 px-1 text-xs text-[#DCE2E8] cursor-pointer hover:text-white"
                  >
                    <span>{def.label}</span>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => {
                        setVisibleFilterKeys((prev) =>
                          prev.includes(def.key)
                            ? prev.filter((k) => k !== def.key)
                            : [...prev, def.key]
                        );
                      }}
                      className="accent-[#4db1ff]"
                    />
                  </label>
                );
              })}
            </div>
            <div className="px-4 py-3 bg-[#161c22] border-t border-[#2e3742] flex items-center justify-between">
              <button
                type="button"
                onClick={() => setVisibleFilterKeys(ALL_FILTER_DEFS.map((f) => f.key))}
                className="text-xs text-[#4db1ff] hover:underline"
              >
                Select All (11)
              </button>
              <button
                type="button"
                onClick={() => {
                  setAdaptModalOpen(false);
                  handleGo();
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
      {/* CREATE MASTER INSPECTION CHARACTERISTIC MODAL (QS21)                */}
      {/* =================================================================== */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateMic}
            className="w-full max-w-lg bg-[#1c2228] border border-[#3a4654] rounded-lg shadow-2xl overflow-hidden"
          >
            <div className="px-4 py-3 bg-[#161c22] border-b border-[#2e3742] flex items-center justify-between">
              <div className="text-sm font-semibold text-white">
                Create Master Inspection Characteristic (QS21)
              </div>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="text-[#98A6B5] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#C8D1DB] mb-1">
                    MIC Code <span className="text-[#FF5C77]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={newCode}
                    onChange={(e) => setNewCode(e.target.value.toUpperCase())}
                    placeholder="e.g. VISCOSITY"
                    className="w-full h-8 px-2.5 rounded bg-[#12171c] border border-[#3a4654] font-mono-num text-white"
                  />
                </div>
                <div>
                  <label className="block text-[#C8D1DB] mb-1">Plant</label>
                  <select
                    value={newPlant}
                    onChange={(e) => setNewPlant(e.target.value)}
                    className="w-full h-8 px-2 rounded bg-[#12171c] border border-[#3a4654] text-white"
                  >
                    {PLANTS.map((pl) => (
                      <option key={pl.code} value={pl.code}>
                        {pl.name} ({pl.code})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#C8D1DB] mb-1">Short Text *</label>
                  <input
                    type="text"
                    required
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    placeholder="e.g. Kinematic Viscosity"
                    className="w-full h-8 px-2.5 rounded bg-[#12171c] border border-[#3a4654] text-white"
                  />
                </div>
                <div>
                  <label className="block text-[#C8D1DB] mb-1">Search Field</label>
                  <input
                    type="text"
                    value={newSearchField}
                    onChange={(e) => setNewSearchField(e.target.value)}
                    placeholder="e.g. VISCOSITY LAB"
                    className="w-full h-8 px-2.5 rounded bg-[#12171c] border border-[#3a4654] text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#C8D1DB] mb-1">Characteristic Type</label>
                  <select
                    value={newType}
                    onChange={(e) =>
                      setNewType(e.target.value as 'Quantitative' | 'Qualitative')
                    }
                    className="w-full h-8 px-2 rounded bg-[#12171c] border border-[#3a4654] text-white"
                  >
                    <option value="Quantitative">Quantitative</option>
                    <option value="Qualitative">Qualitative</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[#C8D1DB] mb-1">Sampling Procedure</label>
                  <select
                    value={newSamplingProc}
                    onChange={(e) => setNewSamplingProc(e.target.value)}
                    className="w-full h-8 px-2 rounded bg-[#12171c] border border-[#3a4654] font-mono-num text-white"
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
                <div className="grid grid-cols-4 gap-2.5">
                  <div>
                    <label className="block text-[#C8D1DB] mb-1">Lower Limit</label>
                    <input
                      type="number"
                      step="0.01"
                      value={newLower}
                      onChange={(e) => setNewLower(e.target.value)}
                      className="w-full h-8 px-2 rounded bg-[#12171c] border border-[#3a4654] font-mono-num text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[#C8D1DB] mb-1">Target</label>
                    <input
                      type="number"
                      step="0.01"
                      value={newTarget}
                      onChange={(e) => setNewTarget(e.target.value)}
                      className="w-full h-8 px-2 rounded bg-[#12171c] border border-[#3a4654] font-mono-num text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[#C8D1DB] mb-1">Upper Limit</label>
                    <input
                      type="number"
                      step="0.01"
                      value={newUpper}
                      onChange={(e) => setNewUpper(e.target.value)}
                      className="w-full h-8 px-2 rounded bg-[#12171c] border border-[#3a4654] font-mono-num text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[#C8D1DB] mb-1">UoM</label>
                    <input
                      type="text"
                      value={newUom}
                      onChange={(e) => setNewUom(e.target.value)}
                      className="w-full h-8 px-2 rounded bg-[#12171c] border border-[#3a4654] text-white"
                    />
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block text-[#C8D1DB] mb-1">
                    Selected Set (Catalog 1 — Characteristic Attributes)
                  </label>
                  <select
                    value={newSelectedSet}
                    onChange={(e) => setNewSelectedSet(e.target.value)}
                    className="w-full h-8 px-2 rounded bg-[#12171c] border border-[#3a4654] font-mono-num text-white"
                  >
                    {attrCatalogs.map((cs) => (
                      <option key={cs.id} value={cs.selectedSet}>
                        {cs.selectedSet} — {cs.description}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
            <div className="px-4 py-3 bg-[#161c22] border-t border-[#2e3742] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="px-3.5 py-1.5 rounded bg-[#232b34] border border-[#3a4654] text-xs text-[#DCE2E8]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded bg-[#0070F2] hover:bg-[#1B80F5] text-white text-xs font-medium"
              >
                Create MIC
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
