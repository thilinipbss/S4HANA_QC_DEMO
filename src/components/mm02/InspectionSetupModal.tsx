import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Info,
  Minus,
  Plus,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { ALL_SAP_INSPECTION_TYPES } from '../../data/initialData';
import { InspectionTypeConfig } from '../../types/qm';

interface InspectionSetupModalProps {
  open: boolean;
  plant: string;
  materialCode: string;
  materialDesc: string;
  canEdit: boolean;
  inspectionTypes: InspectionTypeConfig[];
  onChangeInspectionTypes: (updated: InspectionTypeConfig[]) => void;
  onConfirmAndClose: () => void;
  onCancel: () => void;
}

export const InspectionSetupModal: React.FC<InspectionSetupModalProps> = ({
  open,
  plant,
  materialCode,
  materialDesc,
  canEdit,
  inspectionTypes,
  onChangeInspectionTypes,
  onConfirmAndClose,
  onCancel,
}) => {
  const [selectedCode, setSelectedCode] = useState<string>(
    inspectionTypes.find((i) => i.inspType === '05')?.inspType ||
      inspectionTypes[0]?.inspType ||
      '01'
  );

  // Step 6: Inspection Type (1) — Search and Select Modal
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [restrictionsOpen, setRestrictionsOpen] = useState(true);
  const [filterCode, setFilterCode] = useState('');
  const [filterShortText, setFilterShortText] = useState('');
  const [appliedFilterCode, setAppliedFilterCode] = useState('');
  const [appliedFilterShortText, setAppliedFilterShortText] = useState('');
  const [findExpression, setFindExpression] = useState('');
  const [pickedSearchType, setPickedSearchType] = useState<string>('04');

  const selectedRow = useMemo(
    () =>
      inspectionTypes.find((i) => i.inspType === selectedCode) ??
      inspectionTypes[0] ??
      null,
    [inspectionTypes, selectedCode]
  );

  const filteredCatalog = useMemo(() => {
    return ALL_SAP_INSPECTION_TYPES.filter((item) => {
      if (
        appliedFilterCode &&
        !item.inspType.toLowerCase().includes(appliedFilterCode.trim().toLowerCase())
      ) {
        return false;
      }
      if (
        appliedFilterShortText &&
        !item.shortText.toLowerCase().includes(appliedFilterShortText.trim().toLowerCase())
      ) {
        return false;
      }
      if (findExpression.trim()) {
        const q = findExpression.trim().toLowerCase();
        if (
          !item.inspType.toLowerCase().includes(q) &&
          !item.shortText.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [appliedFilterCode, appliedFilterShortText, findExpression]);

  if (!open) return null;

  const updateRow = (
    inspType: string,
    patch: Partial<InspectionTypeConfig>
  ) => {
    if (!canEdit) return;
    onChangeInspectionTypes(
      inspectionTypes.map((row) =>
        row.inspType === inspType ? { ...row, ...patch } : row
      )
    );
  };

  const handleRemoveSelected = () => {
    if (!canEdit || !selectedRow || inspectionTypes.length <= 1) return;
    const next = inspectionTypes.filter((r) => r.inspType !== selectedRow.inspType);
    onChangeInspectionTypes(next);
    setSelectedCode(next[0]?.inspType || '');
  };

  const handleApplyRestrictions = () => {
    setAppliedFilterCode(filterCode);
    setAppliedFilterShortText(filterShortText);
  };

  const handleConfirmAddFromSearch = () => {
    const picked = ALL_SAP_INSPECTION_TYPES.find((t) => t.inspType === pickedSearchType);
    if (!picked) {
      setSearchModalOpen(false);
      return;
    }

    const alreadyExists = inspectionTypes.some((r) => r.inspType === picked.inspType);
    if (!alreadyExists) {
      const newEntry: InspectionTypeConfig = {
        inspType: picked.inspType,
        description: picked.shortText,
        active: true,
        preferred: false,
        inspWithTaskList: true,
        autoAssign: true,
        inspByConfig: false,
        checkChars: true,
        postToInspStock: ['01', '04', '05', '08', '0800', '09'].includes(picked.inspType),
        skipsAllowed: true,
        autoUD: false,
        hundredPercentInsp: false,
        inspectionPct: 100,
        manualSampleCalc: false,
        manualSampleEntry: false,
        dynModRule: 'ZDM1',
        serialNumbersPoss: false,
        qScoreProcedure: '06 (From usage decision code)',
        controlInspLot: 'For each material doc., item, batch',
        inspLotSummary: 'One Insp. for Production Order / Batch',
        aveInspDurationDays: 2,
        samplingProcDefault: 'Z_TEST_1',
      };
      onChangeInspectionTypes([...inspectionTypes, newEntry]);
    }
    setSelectedCode(picked.inspType);
    setSearchModalOpen(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-[#1B232D] border border-[#394759] rounded-lg w-full max-w-5xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Step 5 Modal Title Bar */}
        <div className="px-5 py-3.5 bg-[#151C24] border-b border-[#2A3441] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <SlidersHorizontal className="w-4 h-4 text-[#4DB1FF] shrink-0" />
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-white truncate">
                Plant {plant} Material {materialCode} : Inspection Setup Data
              </h2>
              <p className="text-[11px] text-[#98A6B5] truncate">
                {materialDesc} · Select an Inspection Type row to configure detailed control indicators below
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close Inspection Setup Data"
            className="p-1.5 rounded text-[#98A6B5] hover:text-white hover:bg-[#242F3D]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="p-5 space-y-5 overflow-y-auto flex-1">
          {/* Inspection Types Table */}
          <div className="border border-[#2A3441] rounded-md overflow-hidden">
            <div className="px-4 py-2.5 bg-[#151C24] border-b border-[#2A3441] flex items-center justify-between">
              <span className="text-xs font-semibold text-white">
                Inspection Types ({inspectionTypes.length})
              </span>
              <span className="text-[11px] text-[#98A6B5]">
                Active: {inspectionTypes.filter((i) => i.active).map((i) => i.inspType).join(', ') || 'None'}
              </span>
            </div>

            <div className="overflow-x-auto bg-[#12171C]">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-[#171F28] border-b border-[#2A3441] text-[#98A6B5] text-left">
                    <th className="px-3 py-2.5 text-center w-12 font-medium">Sel.</th>
                    <th className="px-3 py-2.5 font-medium w-24">InspType</th>
                    <th className="px-3 py-2.5 font-medium">Short Text</th>
                    <th className="px-3 py-2.5 text-center font-medium">Preferred Insp. Type</th>
                    <th className="px-3 py-2.5 text-center font-medium">Active</th>
                    <th className="px-3 py-2.5 text-center font-medium w-16">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#222B36]">
                  {inspectionTypes.map((row) => {
                    const isSelected = selectedRow?.inspType === row.inspType;
                    return (
                      <tr
                        key={row.inspType}
                        onClick={() => setSelectedCode(row.inspType)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-[#0070F2]/20' : 'hover:bg-[#1B232D]'
                        }`}
                      >
                        <td className="px-3 py-2.5 text-center">
                          <input
                            type="radio"
                            name="selected-insp-type"
                            checked={isSelected}
                            onChange={() => setSelectedCode(row.inspType)}
                            className="accent-[#0070F2]"
                          />
                        </td>
                        <td className="px-3 py-2.5 font-mono-num font-semibold text-[#4DB1FF]">
                          {row.inspType}
                        </td>
                        <td className="px-3 py-2.5 text-white font-medium">{row.description}</td>
                        <td
                          className="px-3 py-2.5 text-center"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <input
                            type="checkbox"
                            disabled={!canEdit}
                            checked={row.preferred}
                            onChange={(e) =>
                              updateRow(row.inspType, { preferred: e.target.checked })
                            }
                            className="accent-[#0070F2] w-3.5 h-3.5 cursor-pointer"
                          />
                        </td>
                        <td
                          className="px-3 py-2.5 text-center"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <label className="inline-flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="checkbox"
                              disabled={!canEdit}
                              checked={row.active}
                              onChange={(e) =>
                                updateRow(row.inspType, { active: e.target.checked })
                              }
                              className="accent-[#0070F2] w-3.5 h-3.5 cursor-pointer"
                            />
                            <span className={row.active ? 'text-[#5DC122] font-medium' : 'text-[#7B8B9C]'}>
                              {row.active ? 'Active' : ''}
                            </span>
                          </label>
                        </td>
                        <td className="px-3 py-2.5 text-center">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedCode(row.inspType);
                            }}
                            title="Show Detailed Information below"
                            className={`p-1 rounded ${
                              isSelected ? 'text-[#4DB1FF]' : 'text-[#8FA3B8] hover:text-white'
                            }`}
                          >
                            <Info className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Detailed Information on Inspection Type (3-Column Grid) */}
          {selectedRow && (
            <div className="bg-[#151C24] border border-[#2A3441] rounded-md p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-[#25303D]">
                <h3 className="text-xs font-semibold text-white">
                  Detailed Information on Inspection Type —{' '}
                  <span className="font-mono-num text-[#4DB1FF]">{selectedRow.inspType}</span> (
                  {selectedRow.description})
                </h3>
                <span
                  className={`text-xs font-medium ${
                    selectedRow.active ? 'text-[#5DC122]' : 'text-[#98A6B5]'
                  }`}
                >
                  {selectedRow.active ? 'Active ☑' : 'Inactive ☐'}
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-xs">
                {/* Column 1 */}
                <div className="space-y-3">
                  <div className="text-[11px] font-medium text-[#8FA3B8] pb-1 border-b border-[#232D3A]">
                    Stock & Task List Controls
                  </div>
                  {[
                    { key: 'postToInspStock' as const, label: 'Post to Insp. Stock' },
                    { key: 'inspWithTaskList' as const, label: 'Insp. with Task List' },
                    { key: 'autoAssign' as const, label: 'Automatic Assignment' },
                    { key: 'checkChars' as const, label: 'Inspect Charcs' },
                  ].map((item) => (
                    <label
                      key={item.key}
                      className="flex items-center gap-2.5 text-[#DCE2E8] cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        disabled={!canEdit}
                        checked={selectedRow[item.key]}
                        onChange={(e) =>
                          updateRow(selectedRow.inspType, { [item.key]: e.target.checked })
                        }
                        className="accent-[#0070F2] w-3.5 h-3.5"
                      />
                      <span>{item.label}</span>
                    </label>
                  ))}
                </div>

                {/* Column 2 */}
                <div className="space-y-2.5">
                  <div className="text-[11px] font-medium text-[#8FA3B8] pb-1 border-b border-[#232D3A]">
                    Sampling & Dynamic Modification
                  </div>
                  <div className="grid grid-cols-12 items-center gap-2">
                    <label className="col-span-5 text-[#98A6B5]">Smpl. Procedure</label>
                    <input
                      type="text"
                      disabled={!canEdit}
                      value={selectedRow.samplingProcDefault}
                      onChange={(e) =>
                        updateRow(selectedRow.inspType, { samplingProcDefault: e.target.value })
                      }
                      className="col-span-7 h-7 px-2 rounded bg-[#12171C] border border-[#324050] font-mono-num text-white focus:border-[#4DB1FF] focus:outline-none disabled:opacity-60"
                    />
                  </div>
                  <label className="flex items-center gap-2.5 text-[#DCE2E8] cursor-pointer">
                    <input
                      type="checkbox"
                      disabled={!canEdit}
                      checked={selectedRow.hundredPercentInsp}
                      onChange={(e) =>
                        updateRow(selectedRow.inspType, { hundredPercentInsp: e.target.checked })
                      }
                      className="accent-[#0070F2] w-3.5 h-3.5"
                    />
                    <span>100% Inspection</span>
                  </label>
                  <div className="grid grid-cols-12 items-center gap-2">
                    <label className="col-span-5 text-[#98A6B5]">Inspection %</label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      disabled={!canEdit}
                      value={selectedRow.inspectionPct}
                      onChange={(e) =>
                        updateRow(selectedRow.inspType, {
                          inspectionPct: Math.min(100, Math.max(0, parseInt(e.target.value, 10) || 0)),
                        })
                      }
                      className="col-span-7 h-7 px-2 rounded bg-[#12171C] border border-[#324050] font-mono-num text-white focus:border-[#4DB1FF] focus:outline-none disabled:opacity-60"
                    />
                  </div>
                  <label className="flex items-center gap-2.5 text-[#DCE2E8] cursor-pointer">
                    <input
                      type="checkbox"
                      disabled={!canEdit}
                      checked={selectedRow.manualSampleCalc}
                      onChange={(e) =>
                        updateRow(selectedRow.inspType, { manualSampleCalc: e.target.checked })
                      }
                      className="accent-[#0070F2] w-3.5 h-3.5"
                    />
                    <span>Manual Sample Calc.</span>
                  </label>
                  <label className="flex items-center gap-2.5 text-[#DCE2E8] cursor-pointer">
                    <input
                      type="checkbox"
                      disabled={!canEdit}
                      checked={selectedRow.manualSampleEntry}
                      onChange={(e) =>
                        updateRow(selectedRow.inspType, { manualSampleEntry: e.target.checked })
                      }
                      className="accent-[#0070F2] w-3.5 h-3.5"
                    />
                    <span>Manual Sample Entry</span>
                  </label>
                  <div className="grid grid-cols-12 items-center gap-2">
                    <label className="col-span-5 text-[#98A6B5]">Dyn. Mod. Rule</label>
                    <input
                      type="text"
                      disabled={!canEdit}
                      value={selectedRow.dynModRule}
                      onChange={(e) =>
                        updateRow(selectedRow.inspType, { dynModRule: e.target.value })
                      }
                      placeholder="e.g. ZDM1"
                      className="col-span-7 h-7 px-2 rounded bg-[#12171C] border border-[#324050] font-mono-num text-white focus:border-[#4DB1FF] focus:outline-none disabled:opacity-60"
                    />
                  </div>
                  <label className="flex items-center gap-2.5 text-[#DCE2E8] cursor-pointer">
                    <input
                      type="checkbox"
                      disabled={!canEdit}
                      checked={selectedRow.skipsAllowed}
                      onChange={(e) =>
                        updateRow(selectedRow.inspType, { skipsAllowed: e.target.checked })
                      }
                      className="accent-[#0070F2] w-3.5 h-3.5"
                    />
                    <span>Skips Allowed</span>
                  </label>
                  <label className="flex items-center gap-2.5 text-[#DCE2E8] cursor-pointer">
                    <input
                      type="checkbox"
                      disabled={!canEdit}
                      checked={selectedRow.autoUD}
                      onChange={(e) =>
                        updateRow(selectedRow.inspType, { autoUD: e.target.checked })
                      }
                      className="accent-[#0070F2] w-3.5 h-3.5"
                    />
                    <span>Automatic UD</span>
                  </label>
                </div>

                {/* Column 3 */}
                <div className="space-y-3">
                  <div className="text-[11px] font-medium text-[#8FA3B8] pb-1 border-b border-[#232D3A]">
                    Lot Creation, Scoring & Duration
                  </div>
                  <label className="flex items-center gap-2.5 text-[#DCE2E8] cursor-pointer">
                    <input
                      type="checkbox"
                      disabled={!canEdit}
                      checked={selectedRow.serialNumbersPoss}
                      onChange={(e) =>
                        updateRow(selectedRow.inspType, { serialNumbersPoss: e.target.checked })
                      }
                      className="accent-[#0070F2] w-3.5 h-3.5"
                    />
                    <span>Serial Numbers Poss.</span>
                  </label>
                  <div>
                    <label className="block text-[#98A6B5] mb-1">Avg. Insp. Duration (Days)</label>
                    <input
                      type="number"
                      min={0}
                      disabled={!canEdit}
                      value={selectedRow.aveInspDurationDays}
                      onChange={(e) =>
                        updateRow(selectedRow.inspType, {
                          aveInspDurationDays: parseInt(e.target.value, 10) || 0,
                        })
                      }
                      className="w-24 h-7 px-2 rounded bg-[#12171C] border border-[#324050] font-mono-num text-white focus:border-[#4DB1FF] focus:outline-none disabled:opacity-60"
                    />
                  </div>
                  <div>
                    <label className="block text-[#98A6B5] mb-1">Q-Score Procedure</label>
                    <select
                      disabled={!canEdit}
                      value={selectedRow.qScoreProcedure}
                      onChange={(e) =>
                        updateRow(selectedRow.inspType, { qScoreProcedure: e.target.value })
                      }
                      className="w-full h-7 px-2 rounded bg-[#12171C] border border-[#324050] text-white focus:border-[#4DB1FF] focus:outline-none disabled:opacity-60"
                    >
                      <option value="06 (From usage decision code)">
                        06 (From usage decision code)
                      </option>
                      <option value="02 (From characteristic valuation)">
                        02 (From characteristic valuation)
                      </option>
                      <option value="08 (Minimum quality score)">
                        08 (Minimum quality score)
                      </option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[#98A6B5] mb-1">Control Lot Creation</label>
                    <select
                      disabled={!canEdit}
                      value={selectedRow.controlInspLot}
                      onChange={(e) =>
                        updateRow(selectedRow.inspType, { controlInspLot: e.target.value })
                      }
                      className="w-full h-7 px-2 rounded bg-[#12171C] border border-[#324050] text-white focus:border-[#4DB1FF] focus:outline-none disabled:opacity-60"
                    >
                      <option value="For each material doc., item, batch">
                        For each material doc., item, batch
                      </option>
                      <option value="For each purchase order item">
                        For each purchase order item
                      </option>
                      <option value="One lot per production order">
                        One lot per production order
                      </option>
                      <option value="Create lot prior to goods delivery">
                        Create lot prior to goods delivery
                      </option>
                      <option value="Deadline monitoring (Batch recurring)">
                        Deadline monitoring (Batch recurring)
                      </option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[#98A6B5] mb-1">Insp. Lot Summary</label>
                    <select
                      disabled={!canEdit}
                      value={selectedRow.inspLotSummary}
                      onChange={(e) =>
                        updateRow(selectedRow.inspType, { inspLotSummary: e.target.value })
                      }
                      className="w-full h-7 px-2 rounded bg-[#12171C] border border-[#324050] text-white focus:border-[#4DB1FF] focus:outline-none disabled:opacity-60"
                    >
                      <option value="One Insp. for Production Order / Batch">
                        One Insp. for Production Order / Batch
                      </option>
                      <option value="One Insp. for Production Order">
                        One Insp. for Production Order
                      </option>
                      <option value="One Insp. per Source PO Schedule Line">
                        One Insp. per Source PO Schedule Line
                      </option>
                      <option value="One Insp. per Batch / Deadline">
                        One Insp. per Batch / Deadline
                      </option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Step 5 Footer Buttons: ✓ | + Inspection Types | - Inspection Type | ✕ */}
        <div className="px-5 py-3.5 bg-[#151C24] border-t border-[#2A3441] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onConfirmAndClose}
              className="h-8 px-3.5 rounded bg-[#0070F2] hover:bg-[#1B80F5] text-white text-xs font-medium flex items-center gap-1.5 whitespace-nowrap"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Confirm (✓)</span>
            </button>

            <button
              type="button"
              disabled={!canEdit}
              onClick={() => {
                setFilterCode('');
                setFilterShortText('');
                setAppliedFilterCode('');
                setAppliedFilterShortText('');
                setFindExpression('');
                // Default highlight first type not already in table (e.g. '04')
                const firstMissing = ALL_SAP_INSPECTION_TYPES.find(
                  (t) => !inspectionTypes.some((ex) => ex.inspType === t.inspType)
                );
                setPickedSearchType(firstMissing?.inspType || '04');
                setSearchModalOpen(true);
              }}
              className="h-8 px-3 rounded border border-[#394759] hover:bg-[#242F3D] disabled:opacity-45 text-xs font-medium text-[#4DB1FF] flex items-center gap-1.5 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Inspection Types</span>
            </button>

            <button
              type="button"
              disabled={!canEdit || inspectionTypes.length <= 1}
              onClick={handleRemoveSelected}
              className="h-8 px-3 rounded border border-[#394759] hover:bg-[#2A1D22] hover:border-[#6E3440] disabled:opacity-40 text-xs text-[#DCE2E8] flex items-center gap-1.5 whitespace-nowrap"
            >
              <Minus className="w-3.5 h-3.5" />
              <span>Inspection Type</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onCancel}
            title="Cancel"
            className="h-8 px-3 rounded border border-[#394759] hover:bg-[#242F3D] text-xs text-[#DCE2E8] flex items-center gap-1"
          >
            <X className="w-3.5 h-3.5" />
            <span>Cancel</span>
          </button>
        </div>
      </div>

      {/* STEP 6: INSPECTION TYPE (1) — SEARCH AND SELECT MODAL (Items 13) */}
      {searchModalOpen && (
        <div className="fixed inset-0 z-[60] bg-black/70 flex items-center justify-center p-4">
          <div className="bg-[#1B232D] border border-[#4DB1FF]/60 rounded-lg w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[86vh]">
            {/* Title Bar */}
            <div className="px-4 py-3 bg-[#151C24] border-b border-[#2A3441] flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-white">
                  Inspection Type (1) — Search and Select
                </h3>
                <p className="text-[11px] text-[#98A6B5] mt-0.5">
                  Select a standard SAP Inspection Type and click OK to add it to Material {materialCode}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSearchModalOpen(false)}
                className="p-1 rounded text-[#98A6B5] hover:text-white hover:bg-[#242F3D]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Collapsible Restrictions Bar */}
            <div className="border-b border-[#2A3441] bg-[#171F28]">
              <button
                type="button"
                onClick={() => setRestrictionsOpen((v) => !v)}
                className="w-full px-4 py-2 flex items-center justify-between text-xs font-medium text-[#DCE2E8] hover:bg-[#1E2834]"
              >
                <span className="flex items-center gap-1.5">
                  {restrictionsOpen ? (
                    <ChevronDown className="w-3.5 h-3.5 text-[#4DB1FF]" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 text-[#4DB1FF]" />
                  )}
                  <span>Restrictions</span>
                </span>
                <span className="text-[11px] text-[#8FA3B8]">
                  Standard SAP QMAT Inspection Type Catalog
                </span>
              </button>

              {restrictionsOpen && (
                <div className="px-4 pb-3 pt-1 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                  <div className="sm:col-span-4">
                    <label className="block text-[11px] text-[#98A6B5] mb-1">
                      Inspection Type
                    </label>
                    <input
                      type="text"
                      value={filterCode}
                      onChange={(e) => setFilterCode(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleApplyRestrictions()}
                      placeholder="e.g. 04, 08, CL"
                      className="w-full h-8 px-2.5 rounded bg-[#12171C] border border-[#394759] font-mono-num text-xs text-white focus:border-[#4DB1FF] focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-6">
                    <label className="block text-[11px] text-[#98A6B5] mb-1">Short Text</label>
                    <input
                      type="text"
                      value={filterShortText}
                      onChange={(e) => setFilterShortText(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleApplyRestrictions()}
                      placeholder="e.g. production, stock transfer..."
                      className="w-full h-8 px-2.5 rounded bg-[#12171C] border border-[#394759] text-xs text-white focus:border-[#4DB1FF] focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <button
                      type="button"
                      onClick={handleApplyRestrictions}
                      className="w-full h-8 rounded bg-[#0070F2] hover:bg-[#1B80F5] text-white text-xs font-medium"
                    >
                      Go
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Find Expression & Items (13) Header */}
            <div className="px-4 py-2.5 bg-[#151C24] border-b border-[#2A3441] flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs font-semibold text-white">
                Items (<span className="font-mono-num text-[#4DB1FF]">{filteredCatalog.length}</span>)
              </div>
              <div className="relative w-64">
                <Search className="w-3.5 h-3.5 text-[#8FA3B8] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={findExpression}
                  onChange={(e) => setFindExpression(e.target.value)}
                  placeholder="Find expression..."
                  className="w-full h-7 pl-8 pr-3 rounded bg-[#12171C] border border-[#324050] text-xs text-white placeholder-[#7B8B9C] focus:border-[#4DB1FF] focus:outline-none"
                />
              </div>
            </div>

            {/* Items (13) Table */}
            <div className="overflow-y-auto flex-1 bg-[#12171C]">
              <table className="w-full text-xs">
                <thead className="sticky top-0 bg-[#171F28] border-b border-[#2A3441] text-[#98A6B5] text-left">
                  <tr>
                    <th className="px-3 py-2 w-10 text-center font-medium">Sel.</th>
                    <th className="px-3 py-2 w-28 font-medium">Inspection Type</th>
                    <th className="px-3 py-2 font-medium">Short Text</th>
                    <th className="px-3 py-2 text-right font-medium w-28">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#202935]">
                  {filteredCatalog.map((item) => {
                    const isPicked = pickedSearchType === item.inspType;
                    const alreadyAssigned = inspectionTypes.some(
                      (ex) => ex.inspType === item.inspType
                    );
                    return (
                      <tr
                        key={item.inspType}
                        onClick={() => setPickedSearchType(item.inspType)}
                        onDoubleClick={() => {
                          setPickedSearchType(item.inspType);
                          setTimeout(() => handleConfirmAddFromSearch(), 0);
                        }}
                        className={`cursor-pointer transition-colors ${
                          isPicked ? 'bg-[#0070F2]/22' : 'hover:bg-[#1B232D]'
                        }`}
                      >
                        <td className="px-3 py-2.5 text-center">
                          <input
                            type="radio"
                            name="sap-search-insp-type"
                            checked={isPicked}
                            onChange={() => setPickedSearchType(item.inspType)}
                            className="accent-[#0070F2]"
                          />
                        </td>
                        <td className="px-3 py-2.5 font-mono-num font-semibold text-[#4DB1FF]">
                          {item.inspType}
                        </td>
                        <td className="px-3 py-2.5 text-white">{item.shortText}</td>
                        <td className="px-3 py-2.5 text-right text-[11px]">
                          {alreadyAssigned ? (
                            <span className="text-[#5DC122]">Assigned</span>
                          ) : (
                            <span className="text-[#8FA3B8]">Available</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Step 6 Footer */}
            <div className="px-4 py-3 bg-[#151C24] border-t border-[#2A3441] flex items-center justify-between gap-3">
              <span className="text-[11px] text-[#98A6B5]">
                Selected:{' '}
                <strong className="font-mono-num text-[#4DB1FF]">{pickedSearchType}</strong>
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleConfirmAddFromSearch}
                  className="h-8 px-4 rounded bg-[#0070F2] hover:bg-[#1B80F5] text-white text-xs font-medium"
                >
                  OK
                </button>
                <button
                  type="button"
                  onClick={() => setSearchModalOpen(false)}
                  className="h-8 px-3 rounded border border-[#394759] hover:bg-[#242F3D] text-xs text-[#DCE2E8]"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
