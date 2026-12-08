import React, { useState } from 'react';
import { Building2, Check, Search, X } from 'lucide-react';
import { PLANT_VALUE_HELP_RESULTS } from '../../data/initialData';

interface OrgLevelsModalProps {
  open: boolean;
  plantValue: string;
  onChangePlant: (val: string) => void;
  orgOnlyOnRequest: boolean;
  onToggleOrgOnlyOnRequest: (val: boolean) => void;
  onConfirm: () => void;
  onBackToSelectViews: () => void;
  onSaveDefaultSetting: () => void;
  onClose: () => void;
}

export const OrgLevelsModal: React.FC<OrgLevelsModalProps> = ({
  open,
  plantValue,
  onChangePlant,
  orgOnlyOnRequest,
  onToggleOrgOnlyOnRequest,
  onConfirm,
  onBackToSelectViews,
  onSaveDefaultSetting,
  onClose,
}) => {
  const [valueHelpOpen, setValueHelpOpen] = useState(false);
  const [searchFilter, setSearchFilter] = useState('');

  if (!open) return null;

  const filteredPlants = PLANT_VALUE_HELP_RESULTS.filter((row) => {
    const q = searchFilter.trim().toLowerCase();
    if (!q) return true;
    return (
      row.plnt.toLowerCase().includes(q) ||
      row.name.toLowerCase().includes(q) ||
      row.searchTerm1.toLowerCase().includes(q) ||
      row.searchTerm2.toLowerCase().includes(q) ||
      row.city.toLowerCase().includes(q) ||
      row.postCode.toLowerCase().includes(q)
    );
  });

  const handleSelectPlantRow = (plnt: string) => {
    onChangePlant(plnt);
    setValueHelpOpen(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div className="bg-[#1B232D] border border-[#394759] rounded-lg w-full max-w-lg shadow-2xl overflow-hidden">
        {/* SAP Dialog Title Bar */}
        <div className="px-4 py-3 bg-[#151C24] border-b border-[#2A3441] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-[#4DB1FF]" />
            <h2 className="text-sm font-semibold text-white">Organizational Levels</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Organizational Levels"
            className="p-1 rounded text-[#98A6B5] hover:text-white hover:bg-[#242F3D]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-5">
          <div className="border border-[#2A3441] rounded-md p-4 bg-[#151C24] space-y-4">
            <div className="text-xs font-semibold text-[#98A6B5] pb-2 border-b border-[#25303D]">
              Organizational levels
            </div>

            <div className="grid grid-cols-12 gap-3 items-center">
              <label
                htmlFor="mm02-org-plant"
                className="col-span-4 text-xs text-[#DCE2E8] font-medium"
              >
                Plant:
              </label>
              <div className="col-span-8 flex items-center gap-1.5">
                <input
                  id="mm02-org-plant"
                  type="text"
                  value={plantValue}
                  onChange={(e) => onChangePlant(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'F4') {
                      e.preventDefault();
                      setValueHelpOpen(true);
                    }
                    if (e.key === 'Enter' && plantValue.trim()) {
                      onConfirm();
                    }
                  }}
                  placeholder="Enter or F4 Search (e.g. 1100)"
                  className="flex-1 h-9 px-3 rounded bg-[#12171C] border border-[#394759] font-mono-num text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setValueHelpOpen(true)}
                  title="Plant Value Help (F4)"
                  aria-label="Open Plant Search Results Value Help"
                  className="h-9 px-2.5 rounded bg-[#222C38] hover:bg-[#2D3B4B] border border-[#394759] text-[#4DB1FF] flex items-center gap-1 text-xs font-medium whitespace-nowrap"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>F4</span>
                </button>
              </div>
            </div>

            <div className="text-[11px] text-[#8FA3B8]">
              Tip: Click the <strong className="text-[#4DB1FF]">F4</strong> Value Help icon next to Plant to open the SAP Plant Search Results table (Padukka 1100).
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-[#DCE2E8] cursor-pointer">
            <input
              type="checkbox"
              checked={orgOnlyOnRequest}
              onChange={(e) => onToggleOrgOnlyOnRequest(e.target.checked)}
              className="accent-[#0070F2] w-3.5 h-3.5"
            />
            <span>Organizational Levels/Profiles Only on Request</span>
          </label>
        </div>

        {/* Footer: ✓ | Select View(s) | Default Setting | ✕ */}
        <div className="px-4 py-3 bg-[#151C24] border-t border-[#2A3441] flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={onConfirm}
              disabled={!plantValue.trim()}
              className="h-8 px-3.5 rounded bg-[#0070F2] hover:bg-[#1B80F5] disabled:opacity-45 text-white text-xs font-medium flex items-center gap-1 whitespace-nowrap"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Continue</span>
            </button>
            <button
              type="button"
              onClick={onBackToSelectViews}
              className="h-8 px-2.5 rounded border border-[#394759] hover:bg-[#242F3D] text-xs text-white whitespace-nowrap"
            >
              Select View(s)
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
            className="h-8 px-2.5 rounded border border-[#394759] hover:bg-[#2A1D22] hover:border-[#6E3440] text-xs text-[#DCE2E8] flex items-center"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* STEP 3: PLANT VALUE-HELP (SEARCH RESULTS) POPUP */}
      {valueHelpOpen && (
        <div className="fixed inset-0 z-[60] bg-black/65 flex items-center justify-center p-4">
          <div className="bg-[#1B232D] border border-[#4DB1FF]/60 rounded-lg w-full max-w-3xl shadow-2xl overflow-hidden">
            <div className="px-4 py-3 bg-[#151C24] border-b border-[#2A3441] flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-white">
                  Search Results — Plant (1) Value Help
                </h3>
                <p className="text-[11px] text-[#98A6B5] mt-0.5">
                  Click row 1100 (General Plant - Padukka) to populate Organizational Levels
                </p>
              </div>
              <button
                type="button"
                onClick={() => setValueHelpOpen(false)}
                className="p-1 rounded text-[#98A6B5] hover:text-white hover:bg-[#242F3D]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 bg-[#171F28] border-b border-[#25303D] flex items-center gap-2">
              <Search className="w-3.5 h-3.5 text-[#8FA3B8]" />
              <input
                type="text"
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                placeholder="Filter by Plnt, Name, PADUKKA, Post. Code 10500..."
                className="flex-1 bg-transparent text-xs text-white placeholder-[#7B8B9C] focus:outline-none"
              />
              <span className="font-mono-num text-[11px] text-[#98A6B5]">
                {filteredPlants.length} Entries Found
              </span>
            </div>

            <div className="overflow-x-auto bg-[#12171C]">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-[#151C24] border-b border-[#2A3441] text-[#98A6B5] text-left">
                    <th className="px-4 py-2.5 font-medium">Plnt</th>
                    <th className="px-4 py-2.5 font-medium">Name</th>
                    <th className="px-4 py-2.5 font-medium">Search Term 2</th>
                    <th className="px-4 py-2.5 font-medium">Search Term 1</th>
                    <th className="px-4 py-2.5 font-medium">Post. Code</th>
                    <th className="px-4 py-2.5 font-medium">City</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#232D3A]">
                  {filteredPlants.map((row) => (
                    <tr
                      key={row.plnt}
                      onClick={() => handleSelectPlantRow(row.plnt)}
                      className={`cursor-pointer transition-colors ${
                        plantValue === row.plnt
                          ? 'bg-[#0070F2]/22'
                          : 'hover:bg-[#1E2936]'
                      }`}
                    >
                      <td className="px-4 py-3 font-mono-num font-semibold text-[#4DB1FF]">
                        {row.plnt}
                      </td>
                      <td className="px-4 py-3 text-white font-medium">{row.name}</td>
                      <td className="px-4 py-3 font-mono-num text-[#DCE2E8]">{row.searchTerm2}</td>
                      <td className="px-4 py-3 font-mono-num text-[#DCE2E8]">{row.searchTerm1}</td>
                      <td className="px-4 py-3 font-mono-num text-[#DCE2E8]">{row.postCode}</td>
                      <td className="px-4 py-3 text-white">{row.city}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="px-4 py-2.5 bg-[#151C24] border-t border-[#2A3441] flex justify-end">
              <button
                type="button"
                onClick={() => setValueHelpOpen(false)}
                className="h-8 px-3 rounded border border-[#394759] hover:bg-[#242F3D] text-xs text-[#DCE2E8]"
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
