import React, { useMemo, useState } from 'react';
import { Search, Warehouse, X } from 'lucide-react';
import { STORAGE_LOCATIONS_1100 } from '../../data/initialData';

interface StorageLocationModalProps {
  open: boolean;
  currentSlocCode: string;
  defaultPlant: string;
  onSelect: (slocCode: string, description: string) => void;
  onClose: () => void;
}

export const StorageLocationModal: React.FC<StorageLocationModalProps> = ({
  open,
  currentSlocCode,
  defaultPlant,
  onSelect,
  onClose,
}) => {
  const [filterDesc, setFilterDesc] = useState('');
  const [filterSloc, setFilterSloc] = useState('');
  const [filterPlant, setFilterPlant] = useState(defaultPlant || '1100');
  const [pickedCode, setPickedCode] = useState(currentSlocCode || '1112');

  const filteredRows = useMemo(() => {
    return STORAGE_LOCATIONS_1100.filter((row) => {
      if (filterPlant && !row.plant.includes(filterPlant.trim())) return false;
      if (filterSloc && !row.sloc.toLowerCase().includes(filterSloc.trim().toLowerCase())) {
        return false;
      }
      if (
        filterDesc &&
        !row.description.toLowerCase().includes(filterDesc.trim().toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [filterDesc, filterSloc, filterPlant]);

  if (!open) return null;

  const handleConfirm = () => {
    const found =
      STORAGE_LOCATIONS_1100.find((r) => r.sloc === pickedCode) ?? filteredRows[0];
    if (found) {
      onSelect(found.sloc, found.description);
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div className="bg-[#1c2228] border border-[#4DB1FF]/60 rounded-lg w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[86vh]">
        {/* Header */}
        <div className="px-4 py-3 bg-[#161c22] border-b border-[#2e3742] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Warehouse className="w-4 h-4 text-[#4DB1FF]" />
            <div>
              <h2 className="text-sm font-semibold text-white">
                Description of Storage Location (1) — Search and Select
              </h2>
              <p className="text-[11px] text-[#98A6B5]">
                Select a Plant 1100 storage location for goods movement posting
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Storage Location Search"
            className="p-1 rounded text-[#98A6B5] hover:text-white hover:bg-[#242F3D]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Filter Bar: Description | Storage Location | Plant */}
        <div className="px-4 py-3 bg-[#161c22] border-b border-[#2e3742] grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-5">
            <label className="block text-[11px] text-[#98A6B5] mb-1">Description</label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#8FA3B8] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={filterDesc}
                onChange={(e) => setFilterDesc(e.target.value)}
                placeholder="e.g. Cool Room, RM Store..."
                className="w-full h-8 pl-8 pr-2.5 rounded bg-[#12171c] border border-[#394759] text-xs text-white focus:border-[#4DB1FF] focus:outline-none"
              />
            </div>
          </div>
          <div className="sm:col-span-4">
            <label className="block text-[11px] text-[#98A6B5] mb-1">Storage Location</label>
            <input
              type="text"
              value={filterSloc}
              onChange={(e) => setFilterSloc(e.target.value)}
              placeholder="e.g. 1112"
              className="w-full h-8 px-2.5 rounded bg-[#12171c] border border-[#394759] font-mono-num text-xs text-white focus:border-[#4DB1FF] focus:outline-none"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="block text-[11px] text-[#98A6B5] mb-1">Plant</label>
            <input
              type="text"
              value={filterPlant}
              onChange={(e) => setFilterPlant(e.target.value)}
              className="w-full h-8 px-2.5 rounded bg-[#12171c] border border-[#394759] font-mono-num text-xs text-white focus:border-[#4DB1FF] focus:outline-none"
            />
          </div>
        </div>

        {/* Items (13) Header */}
        <div className="px-4 py-2 bg-[#161c22] border-b border-[#2e3742] flex items-center justify-between text-xs">
          <span className="font-semibold text-white">
            Items (<span className="font-mono-num text-[#4DB1FF]">{filteredRows.length}</span>)
          </span>
          <span className="text-[11px] text-[#8FA3B8]">Double-click a row or click OK</span>
        </div>

        {/* Table */}
        <div className="overflow-y-auto flex-1 bg-[#12171c]">
          <table className="w-full text-xs">
            <thead className="sticky top-0 bg-[#161c22] border-b border-[#2e3742] text-[#98A6B5] text-left">
              <tr>
                <th className="px-3 py-2 w-10 text-center font-medium">Sel.</th>
                <th className="px-3 py-2 w-24 font-medium">Plant</th>
                <th className="px-3 py-2 w-36 font-medium">Storage Location</th>
                <th className="px-3 py-2 font-medium">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#202935]">
              {filteredRows.map((row) => {
                const isSelected = pickedCode === row.sloc;
                return (
                  <tr
                    key={row.sloc}
                    onClick={() => setPickedCode(row.sloc)}
                    onDoubleClick={() => {
                      onSelect(row.sloc, row.description);
                      onClose();
                    }}
                    className={`cursor-pointer transition-colors ${
                      isSelected ? 'bg-[#0070F2]/22' : 'hover:bg-[#1c2228]'
                    }`}
                  >
                    <td className="px-3 py-2.5 text-center">
                      <input
                        type="radio"
                        name="migo-sloc-radio"
                        checked={isSelected}
                        onChange={() => setPickedCode(row.sloc)}
                        className="accent-[#0070F2]"
                      />
                    </td>
                    <td className="px-3 py-2.5 font-mono-num text-[#98A6B5]">{row.plant}</td>
                    <td className="px-3 py-2.5 font-mono-num font-semibold text-[#4DB1FF]">
                      {row.sloc}
                    </td>
                    <td className="px-3 py-2.5 text-white font-medium">{row.description}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="px-4 py-3 bg-[#161c22] border-t border-[#2e3742] flex items-center justify-between">
          <span className="text-[11px] text-[#98A6B5]">
            Selected:{' '}
            <strong className="font-mono-num text-[#4DB1FF]">{pickedCode}</strong>
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleConfirm}
              className="h-8 px-4 rounded bg-[#0070F2] hover:bg-[#1B80F5] text-white text-xs font-medium"
            >
              OK
            </button>
            <button
              type="button"
              onClick={onClose}
              className="h-8 px-3 rounded border border-[#394759] hover:bg-[#242F3D] text-xs text-[#DCE2E8]"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
