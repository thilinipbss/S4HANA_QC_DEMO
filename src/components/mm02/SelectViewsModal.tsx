import React from 'react';
import { Check, Layers, X } from 'lucide-react';
import { SAP_MATERIAL_VIEWS } from '../../data/initialData';

interface SelectViewsModalProps {
  open: boolean;
  selectedViews: string[];
  onToggleView: (view: string) => void;
  onSelectAll: () => void;
  onDeselectAll: () => void;
  viewSelectionOnlyOnRequest: boolean;
  onToggleOnlyOnRequest: (val: boolean) => void;
  onConfirmToOrgLevels: () => void;
  onOpenDataDirect: () => void;
  onSaveDefaultSetting: () => void;
  onClose: () => void;
}

export const SelectViewsModal: React.FC<SelectViewsModalProps> = ({
  open,
  selectedViews,
  onToggleView,
  onSelectAll,
  onDeselectAll,
  viewSelectionOnlyOnRequest,
  onToggleOnlyOnRequest,
  onConfirmToOrgLevels,
  onOpenDataDirect,
  onSaveDefaultSetting,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div className="bg-[#1B232D] border border-[#394759] rounded-lg w-full max-w-md shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        {/* SAP Dialog Title Bar */}
        <div className="px-4 py-3 bg-[#151C24] border-b border-[#2A3441] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#4DB1FF]" />
            <h2 className="text-sm font-semibold text-white">Select View(s)</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Select Views"
            className="p-1 rounded text-[#98A6B5] hover:text-white hover:bg-[#242F3D]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Selection Toolbar */}
        <div className="px-4 py-2 bg-[#171F28] border-b border-[#25303D] flex items-center justify-between text-xs">
          <span className="text-[#98A6B5]">
            Views Selected:{' '}
            <strong className="font-mono-num text-[#4DB1FF]">{selectedViews.length}</strong> /{' '}
            {SAP_MATERIAL_VIEWS.length}
          </span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onSelectAll}
              className="text-[#4DB1FF] hover:underline whitespace-nowrap"
            >
              Select All
            </button>
            <button
              type="button"
              onClick={onDeselectAll}
              className="text-[#98A6B5] hover:text-white hover:underline whitespace-nowrap"
            >
              Clear
            </button>
          </div>
        </div>

        {/* Scrollable Views Table */}
        <div className="overflow-y-auto flex-1 bg-[#12171C]">
          <table className="w-full text-xs">
            <thead className="sticky top-0 bg-[#151C24] border-b border-[#2A3441] text-[#98A6B5]">
              <tr>
                <th className="w-10 px-3 py-2 text-center font-medium">Sel.</th>
                <th className="px-3 py-2 text-left font-medium">View</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E2733]">
              {SAP_MATERIAL_VIEWS.map((view) => {
                const checked = selectedViews.includes(view);
                const isQM = view === 'Quality Management';
                return (
                  <tr
                    key={view}
                    onClick={() => onToggleView(view)}
                    className={`cursor-pointer transition-colors ${
                      checked ? 'bg-[#0070F2]/18' : 'hover:bg-[#1B232D]'
                    }`}
                  >
                    <td className="px-3 py-2 text-center">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => onToggleView(view)}
                        onClick={(e) => e.stopPropagation()}
                        className="accent-[#0070F2] w-3.5 h-3.5 cursor-pointer"
                      />
                    </td>
                    <td
                      className={`px-3 py-2 ${
                        isQM ? 'font-semibold text-[#4DB1FF]' : checked ? 'text-white font-medium' : 'text-[#DCE2E8]'
                      }`}
                    >
                      {view}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Checkbox Option */}
        <div className="px-4 py-2.5 bg-[#171F28] border-t border-[#2A3441]">
          <label className="inline-flex items-center gap-2 text-xs text-[#DCE2E8] cursor-pointer">
            <input
              type="checkbox"
              checked={viewSelectionOnlyOnRequest}
              onChange={(e) => onToggleOnlyOnRequest(e.target.checked)}
              className="accent-[#0070F2] w-3.5 h-3.5"
            />
            <span>View selection only on request</span>
          </label>
        </div>

        {/* Footer Buttons: ✓ | Org. Levels | Data | Default Setting | ✕ */}
        <div className="px-4 py-3 bg-[#151C24] border-t border-[#2A3441] flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={onConfirmToOrgLevels}
              disabled={selectedViews.length === 0}
              title="Continue to Organizational Levels"
              className="h-8 px-3 rounded bg-[#0070F2] hover:bg-[#1B80F5] disabled:opacity-45 text-white text-xs font-medium flex items-center gap-1 whitespace-nowrap"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Continue</span>
            </button>
            <button
              type="button"
              onClick={onConfirmToOrgLevels}
              disabled={selectedViews.length === 0}
              className="h-8 px-2.5 rounded border border-[#394759] hover:bg-[#242F3D] disabled:opacity-45 text-xs text-white whitespace-nowrap"
            >
              Org. Levels
            </button>
            <button
              type="button"
              onClick={onOpenDataDirect}
              disabled={selectedViews.length === 0}
              className="h-8 px-2.5 rounded border border-[#394759] hover:bg-[#242F3D] disabled:opacity-45 text-xs text-[#DCE2E8] whitespace-nowrap"
            >
              Data
            </button>
            <button
              type="button"
              onClick={onSaveDefaultSetting}
              className="h-8 px-2.5 rounded border border-[#394759] hover:bg-[#242F3D] text-xs text-[#98A6B5] hover:text-white whitespace-nowrap"
            >
              Default Setting
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            title="Cancel"
            className="h-8 px-2.5 rounded border border-[#394759] hover:bg-[#2A1D22] hover:border-[#6E3440] text-xs text-[#DCE2E8] flex items-center gap-1"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
