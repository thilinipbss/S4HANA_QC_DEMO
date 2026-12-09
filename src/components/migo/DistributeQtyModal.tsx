import React, { useEffect, useState } from 'react';
import { Check, CheckCircle2, Plus, Split, Trash2, X, XCircle } from 'lucide-react';
import { STORAGE_LOCATIONS_1100 } from '../../data/initialData';

export interface DistributeRow {
  id: string;
  qty: number;
  stockType: string;
  movementType: string;
  slocCode: string;
  slocDesc: string;
  batch: string;
}

interface DistributeQtyModalProps {
  open: boolean;
  itemNo: string;
  materialCode: string;
  materialDesc: string;
  plantCode: string;
  plantName: string;
  targetQty: number;
  uom: string;
  defaultMovementType: string;
  defaultSlocCode: string;
  defaultSlocDesc: string;
  onAdopt: (rows: DistributeRow[]) => void;
  onClose: () => void;
}

export const DistributeQtyModal: React.FC<DistributeQtyModalProps> = ({
  open,
  itemNo,
  materialCode,
  materialDesc,
  plantCode,
  plantName,
  targetQty,
  uom,
  defaultMovementType,
  defaultSlocCode,
  defaultSlocDesc,
  onAdopt,
  onClose,
}) => {
  const [rows, setRows] = useState<DistributeRow[]>([]);
  const [checkMsg, setCheckMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (open) {
      const firstSplit = targetQty === 1000 ? 200 : Math.floor(targetQty * 0.2);
      const secondSplit = Math.max(0, targetQty - firstSplit);
      setRows([
        {
          id: 'dist-1',
          qty: firstSplit,
          stockType: 'Unrestricted-Use',
          movementType: defaultMovementType,
          slocCode: defaultSlocCode,
          slocDesc: defaultSlocDesc,
          batch: '0000001188',
        },
        {
          id: 'dist-2',
          qty: secondSplit,
          stockType: 'Unrestricted-Use',
          movementType: defaultMovementType,
          slocCode: defaultSlocCode,
          slocDesc: defaultSlocDesc,
          batch: '0000001189',
        },
      ]);
      setCheckMsg(null);
    }
  }, [open, targetQty, defaultMovementType, defaultSlocCode, defaultSlocDesc]);

  if (!open) return null;

  const alreadyDistributed = rows.reduce((sum, r) => sum + (Number(r.qty) || 0), 0);
  const remaining = targetQty - alreadyDistributed;
  const isBalanced = remaining === 0 && rows.length > 0 && rows.every((r) => r.qty > 0);

  const updateRow = (id: string, patch: Partial<DistributeRow>) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
    setCheckMsg(null);
  };

  const handleAddRow = () => {
    setRows((prev) => [
      ...prev,
      {
        id: `dist-${Date.now()}`,
        qty: Math.max(0, remaining),
        stockType: 'Unrestricted-Use',
        movementType: defaultMovementType,
        slocCode: defaultSlocCode,
        slocDesc: defaultSlocDesc,
        batch: '',
      },
    ]);
    setCheckMsg(null);
  };

  const handleRemoveRow = (id: string) => {
    if (rows.length <= 1) return;
    setRows((prev) => prev.filter((r) => r.id !== id));
    setCheckMsg(null);
  };

  const handleCheck = () => {
    if (isBalanced) {
      setCheckMsg({
        ok: true,
        text: `Distribution verified: ${alreadyDistributed.toLocaleString()} ${uom} across ${rows.length} batch splits (0 ${uom} remaining).`,
      });
    } else {
      setCheckMsg({
        ok: false,
        text: `Quantity mismatch: Distributed ${alreadyDistributed.toLocaleString()} ${uom} vs Item ${itemNo} target ${targetQty.toLocaleString()} ${uom} (Remaining: ${remaining.toLocaleString()} ${uom}).`,
      });
    }
  };

  const handleAdopt = () => {
    if (!isBalanced) {
      handleCheck();
      return;
    }
    onAdopt(rows);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div className="bg-[#1c2228] border border-[#394759] rounded-lg w-full max-w-4xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="px-5 py-3.5 bg-[#161c22] border-b border-[#2e3742] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Split className="w-4 h-4 text-[#4DB1FF]" />
            <h2 className="text-sm font-semibold text-white">
              Distribute Quantity: {targetQty.toLocaleString()} {uom} for Item {itemNo}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Distribute Quantity"
            className="p-1 rounded text-[#98A6B5] hover:text-white hover:bg-[#242F3D]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Material & Plant Header */}
        <div className="px-5 py-3.5 bg-[#161c22] border-b border-[#2e3742] flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-6">
            <div>
              <span className="text-[#98A6B5]">Material: </span>
              <strong className="text-white">
                {materialDesc} (<span className="font-mono-num text-[#4DB1FF]">{materialCode}</span>)
              </strong>
            </div>
            <div>
              <span className="text-[#98A6B5]">Plant: </span>
              <strong className="text-white">
                {plantName} (<span className="font-mono-num">{plantCode}</span>)
              </strong>
            </div>
          </div>
          <button
            type="button"
            onClick={handleAddRow}
            className="h-7 px-2.5 rounded border border-[#394759] hover:bg-[#242F3D] text-xs text-[#4DB1FF] flex items-center gap-1 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Split Row</span>
          </button>
        </div>

        {/* Multi-Row Split Table */}
        <div className="p-5 overflow-y-auto flex-1 space-y-4">
          <div className="border border-[#2e3742] rounded-md overflow-x-auto bg-[#12171c]">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-[#161c22] border-b border-[#2e3742] text-[#98A6B5] text-left">
                  <th className="px-3 py-2.5 font-medium w-14">Line</th>
                  <th className="px-3 py-2.5 font-medium">Qty in UnE</th>
                  <th className="px-3 py-2.5 font-medium">Stock Type</th>
                  <th className="px-3 py-2.5 font-medium">Movmt Type</th>
                  <th className="px-3 py-2.5 font-medium">Location</th>
                  <th className="px-3 py-2.5 font-medium">Batch</th>
                  <th className="px-3 py-2.5 w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#202935]">
                {rows.map((row, idx) => (
                  <tr key={row.id} className="hover:bg-[#1c2228]/60">
                    <td className="px-3 py-2.5 font-mono-num text-[#98A6B5]">{idx + 1}</td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min={0}
                          value={row.qty}
                          onChange={(e) =>
                            updateRow(row.id, { qty: Math.max(0, parseInt(e.target.value, 10) || 0) })
                          }
                          className="w-24 h-8 px-2 rounded bg-[#161c22] border border-[#394759] font-mono-num text-right text-white focus:border-[#4DB1FF] focus:outline-none"
                        />
                        <span className="font-mono-num text-[#98A6B5]">{uom}</span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <select
                        value={row.stockType}
                        onChange={(e) => updateRow(row.id, { stockType: e.target.value })}
                        className="h-8 px-2 rounded bg-[#161c22] border border-[#324050] text-white focus:border-[#4DB1FF] focus:outline-none"
                      >
                        <option value="Unrestricted-Use">Unrestricted-Use</option>
                        <option value="Quality Inspection">Quality Inspection</option>
                        <option value="Blocked Stock">Blocked Stock</option>
                      </select>
                    </td>
                    <td className="px-3 py-2.5 font-mono-num font-semibold text-[#4DB1FF]">
                      {row.movementType}
                    </td>
                    <td className="px-3 py-2.5">
                      <select
                        value={row.slocCode}
                        onChange={(e) => {
                          const found = STORAGE_LOCATIONS_1100.find((s) => s.sloc === e.target.value);
                          updateRow(row.id, {
                            slocCode: e.target.value,
                            slocDesc: found?.description || row.slocDesc,
                          });
                        }}
                        className="h-8 px-2 rounded bg-[#161c22] border border-[#324050] text-white focus:border-[#4DB1FF] focus:outline-none"
                      >
                        {STORAGE_LOCATIONS_1100.map((sl) => (
                          <option key={sl.sloc} value={sl.sloc}>
                            {sl.description} ({sl.sloc})
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3 py-2.5">
                      <input
                        type="text"
                        value={row.batch}
                        onChange={(e) => updateRow(row.id, { batch: e.target.value })}
                        placeholder="Auto-gen"
                        className="w-32 h-8 px-2 rounded bg-[#161c22] border border-[#324050] font-mono-num text-white placeholder-[#68788A] focus:border-[#4DB1FF] focus:outline-none"
                      />
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <button
                        type="button"
                        disabled={rows.length <= 1}
                        onClick={() => handleRemoveRow(row.id)}
                        className="p-1 text-[#8FA3B8] hover:text-[#FF5C77] disabled:opacity-30"
                        aria-label="Delete split line"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Check Feedback */}
          {checkMsg && (
            <div
              className={`px-4 py-2.5 rounded border text-xs flex items-center gap-2 ${
                checkMsg.ok
                  ? 'bg-[#162619] border-[#2E5933] text-[#9BE17D]'
                  : 'bg-[#29171C] border-[#662A38] text-[#FF9AAA]'
              }`}
            >
              {checkMsg.ok ? (
                <CheckCircle2 className="w-4 h-4 text-[#5DC122] shrink-0" />
              ) : (
                <XCircle className="w-4 h-4 text-[#FF5C77] shrink-0" />
              )}
              <span>{checkMsg.text}</span>
            </div>
          )}
        </div>

        {/* Live Footer: Already distributed + Check | Adopt | Cancel */}
        <div className="px-5 py-3.5 bg-[#161c22] border-t border-[#2e3742] flex flex-wrap items-center justify-between gap-4">
          <div className="text-xs font-mono-num flex items-center gap-4">
            <span>
              <span className="text-[#98A6B5]">Already distributed: </span>
              <strong className={isBalanced ? 'text-[#5DC122]' : 'text-[#FF5C77]'}>
                {alreadyDistributed.toLocaleString()} {uom}
              </strong>
            </span>
            <span className="text-[#58687A]">·</span>
            <span>
              <span className="text-[#98A6B5]">Target: </span>
              <strong className="text-white">
                {targetQty.toLocaleString()} {uom}
              </strong>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCheck}
              className="h-8 px-3.5 rounded border border-[#394759] hover:bg-[#242F3D] text-xs font-medium text-white flex items-center gap-1.5"
            >
              <Check className="w-3.5 h-3.5 text-[#4DB1FF]" />
              <span>Check</span>
            </button>
            <button
              type="button"
              onClick={handleAdopt}
              disabled={!isBalanced}
              className="h-8 px-4 rounded bg-[#0070F2] hover:bg-[#1B80F5] disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-medium"
            >
              Adopt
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
