import React from 'react';
import { Printer, X } from 'lucide-react';
import { useQM } from '../../context/QMContext';

export const GRNModal: React.FC = () => {
  const { grnDocNumber, closeGRNModal, materialDocs } = useQM();
  if (!grnDocNumber) return null;

  const doc = materialDocs.find((d) => d.docNumber === grnDocNumber);
  if (!doc) return null;

  const totalQty = doc.items.reduce((acc, i) => acc + i.qty, 0);
  const totalValue = doc.items.reduce((acc, i) => acc + i.amountLKR, 0);

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-[#1c2228] border border-[#2e3742] rounded-lg w-full max-w-4xl shadow-2xl flex flex-col max-h-[92vh]">
        <div className="px-5 py-3.5 border-b border-[#2e3742] flex items-center justify-between gap-4 no-print">
          <div>
            <h2 className="text-sm font-semibold text-white">
              Output Management — Goods Received Note (GRN) PDF Preview
            </h2>
            <p className="text-xs text-[#98A6B5] mt-0.5">
              Material Document {doc.docNumber} / {doc.docYear} · Output Type {doc.items[0]?.outputType || 'WE03'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3.5 py-2 rounded-md bg-[#0070F2] hover:bg-[#1B80F5] text-white text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Save GRN PDF</span>
            </button>
            <button
              type="button"
              onClick={closeGRNModal}
              className="p-2 rounded-md text-[#98A6B5] hover:text-white hover:bg-[#263240]"
              aria-label="Close modal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-6 overflow-y-auto bg-[#0F1419]">
          <div className="printable-document bg-white text-slate-900 p-8 rounded border border-slate-300 shadow-sm max-w-[780px] mx-auto">
            <div className="flex items-start justify-between border-b-2 border-slate-900 pb-4">
              <div>
                <div className="text-lg font-bold tracking-tight text-slate-900">
                  EDINBOROUGH PRODUCTS (PVT) LTD
                </div>
                <div className="text-xs text-slate-600 mt-0.5">
                  Plant {doc.plant} — General Plant - Padukka · Raw Material Stores & Receiving
                </div>
              </div>
              <div className="text-right">
                <div className="text-sm font-bold text-slate-900">
                  {doc.docType === 'GRN' ? 'GOODS RECEIVED NOTE (GRN)' : 'QM STOCK MOVEMENT SLIP'}
                </div>
                <div className="text-xs font-mono-num text-slate-700 mt-1">
                  Mat. Doc: {doc.docNumber} / {doc.docYear}
                </div>
                <div className="text-xs font-mono-num text-slate-600">
                  Posting Date: {doc.postingDate}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-x-8 gap-y-2 text-xs border border-slate-300 p-4 my-5">
              <div className="flex justify-between border-b border-slate-200 pb-1">
                <span className="text-slate-600">Reference / Delivery Note:</span>
                <span className="font-mono-num font-semibold">{doc.reference}</span>
              </div>
              <div className="flex justify-between border-b border-slate-200 pb-1">
                <span className="text-slate-600">Accounting Document:</span>
                <span className="font-mono-num font-semibold">{doc.accountingDoc}</span>
              </div>
              <div className="flex justify-between border-b border-slate-200 pb-1">
                <span className="text-slate-600">Issuing Location / Source:</span>
                <span className="font-semibold">{doc.issuingStockLabel}</span>
              </div>
              <div className="flex justify-between border-b border-slate-200 pb-1">
                <span className="text-slate-600">Receiving Stock Status:</span>
                <span className="font-semibold">{doc.receivingStockLabel}</span>
              </div>
              <div className="flex justify-between col-span-2 pt-1">
                <span className="text-slate-600">Header Text:</span>
                <span className="font-semibold">{doc.headerText}</span>
              </div>
            </div>

            <table className="w-full text-xs border-collapse border border-slate-300 mb-5">
              <thead>
                <tr className="bg-slate-100 text-slate-800">
                  <th className="border border-slate-300 px-2 py-2 text-left">Item</th>
                  <th className="border border-slate-300 px-2 py-2 text-left">Mvt</th>
                  <th className="border border-slate-300 px-2 py-2 text-left">Material</th>
                  <th className="border border-slate-300 px-2 py-2 text-left">Batch</th>
                  <th className="border border-slate-300 px-2 py-2 text-left">Insp. Lot</th>
                  <th className="border border-slate-300 px-2 py-2 text-left">Stock Type</th>
                  <th className="border border-slate-300 px-2 py-2 text-right">Quantity</th>
                  <th className="border border-slate-300 px-2 py-2 text-right">Value (LKR)</th>
                </tr>
              </thead>
              <tbody>
                {doc.items.map((item) => (
                  <tr key={item.itemNo}>
                    <td className="border border-slate-300 px-2 py-2 font-mono-num">{item.itemNo}</td>
                    <td className="border border-slate-300 px-2 py-2 font-mono-num font-semibold">
                      {item.movementType}
                    </td>
                    <td className="border border-slate-300 px-2 py-2">
                      <div className="font-semibold">{item.materialCode}</div>
                      <div className="text-[11px] text-slate-600">{item.materialDesc}</div>
                    </td>
                    <td className="border border-slate-300 px-2 py-2 font-mono-num">{item.batch}</td>
                    <td className="border border-slate-300 px-2 py-2 font-mono-num">
                      {item.inspectionLot || '—'}
                    </td>
                    <td className="border border-slate-300 px-2 py-2">{item.stockType}</td>
                    <td className="border border-slate-300 px-2 py-2 text-right font-mono-num font-semibold">
                      {item.qty.toLocaleString()} {item.uom}
                    </td>
                    <td className="border border-slate-300 px-2 py-2 text-right font-mono-num">
                      {item.amountLKR.toLocaleString()}
                    </td>
                  </tr>
                ))}
                <tr className="bg-slate-50 font-bold">
                  <td colSpan={6} className="border border-slate-300 px-2 py-2 text-right">
                    Total Document Quantity & Valuation
                  </td>
                  <td className="border border-slate-300 px-2 py-2 text-right font-mono-num">
                    {totalQty.toLocaleString()} {doc.items[0]?.uom || 'PC'}
                  </td>
                  <td className="border border-slate-300 px-2 py-2 text-right font-mono-num">
                    LKR {totalValue.toLocaleString()}
                  </td>
                </tr>
              </tbody>
            </table>

            <div className="grid grid-cols-3 gap-6 pt-6 text-xs">
              <div>
                <div className="border-b border-slate-400 pb-6 font-medium">{doc.createdBy}</div>
                <div className="mt-1 text-slate-600">Posted By (Perfect Business)</div>
              </div>
              <div>
                <div className="border-b border-slate-400 pb-6 font-medium">Stores Supervisor</div>
                <div className="mt-1 text-slate-600">Physical Count Verified</div>
              </div>
              <div>
                <div className="border-b border-slate-400 pb-6 font-medium">QC Receiving Desk</div>
                <div className="mt-1 text-slate-600">Sample Drawn & Tagged</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
