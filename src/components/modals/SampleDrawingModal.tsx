import React from 'react';
import { Beaker, Printer, X } from 'lucide-react';
import { useQM } from '../../context/QMContext';

export const SampleDrawingModal: React.FC = () => {
  const { sampleDrawingLotNumber, closeSampleDrawingModal, lots } = useQM();
  if (!sampleDrawingLotNumber) return null;

  const lot = lots.find((l) => l.lotNumber === sampleDrawingLotNumber);
  if (!lot) return null;

  const samplingProc = lot.samplingProcedure || 'Sampling for RM (Z_TEST_1)';

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-[#1c2228] border border-[#2e3742] rounded-lg w-full max-w-3xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
        {/* Toolbar */}
        <div className="px-5 py-3.5 border-b border-[#2e3742] flex items-center justify-between gap-4 no-print shrink-0">
          <div className="flex items-center gap-2.5">
            <Beaker className="w-4 h-4 text-[#4db1ff]" />
            <div>
              <h2 className="text-sm font-semibold text-white">
                Perfect Business Sample-Drawing Instruction (QPR2 / F2343)
              </h2>
              <p className="text-xs text-[#98A6B5] mt-0.5">
                Lot {lot.lotNumber} · {lot.materialCode} ({lot.materialDesc}) · Sample Size{' '}
                {lot.sampleSize} {lot.uom}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3.5 py-2 rounded-md bg-[#0070F2] hover:bg-[#1B80F5] text-white text-xs font-medium flex items-center gap-1.5 whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Download PDF</span>
            </button>
            <button
              type="button"
              onClick={closeSampleDrawingModal}
              className="p-2 rounded-md text-[#98A6B5] hover:text-white hover:bg-[#263240]"
              aria-label="Close modal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Sheet */}
        <div className="p-6 overflow-y-auto bg-[#0F1419]">
          <div className="printable-document bg-white text-slate-900 p-8 rounded border border-slate-300 shadow-sm max-w-[740px] mx-auto">
            {/* Header */}
            <div className="flex items-start justify-between border-b-2 border-slate-900 pb-4">
              <div>
                <div className="text-lg font-bold text-slate-900">
                  EDINBOROUGH PRODUCTS (PVT) LTD
                </div>
                <div className="text-xs text-slate-600 mt-0.5">
                  Halbarawa, Padukka · PBSS Perfect Business Quality Management — Sample-Drawing Instruction
                </div>
              </div>
              <div className="text-right font-mono-num text-xs text-slate-700">
                <div className="font-bold text-slate-900">FORM: QM_SAMPLE_DRAW_01</div>
                <div>Lot No.: {lot.lotNumber}</div>
                <div>Printed: {lot.createdDate}</div>
              </div>
            </div>

            <div className="text-center my-4">
              <h1 className="text-base font-extrabold tracking-wide text-slate-900 uppercase underline underline-offset-4">
                SAMPLE-DRAWING INSTRUCTION
              </h1>
            </div>

            {/* Key Lot & Sampling Details */}
            <div className="grid grid-cols-2 gap-x-6 gap-y-2.5 text-xs border border-slate-400 p-4 mb-5 bg-slate-50/50">
              <div className="flex justify-between border-b border-slate-200 pb-1">
                <span className="font-semibold text-slate-600">Inspection Lot:</span>
                <span className="font-mono-num font-bold text-slate-900">{lot.lotNumber}</span>
              </div>
              <div className="flex justify-between border-b border-slate-200 pb-1">
                <span className="font-semibold text-slate-600">Inspection Origin:</span>
                <span className="font-semibold text-slate-900">{lot.origin}</span>
              </div>
              <div className="flex justify-between border-b border-slate-200 pb-1 col-span-2">
                <span className="font-semibold text-slate-600">Material:</span>
                <span className="font-bold text-slate-900">
                  {lot.materialCode} — {lot.materialDesc}
                </span>
              </div>
              <div className="flex justify-between border-b border-slate-200 pb-1">
                <span className="font-semibold text-slate-600">Batch Number:</span>
                <span className="font-mono-num font-bold text-slate-900">{lot.batch}</span>
              </div>
              <div className="flex justify-between border-b border-slate-200 pb-1">
                <span className="font-semibold text-slate-600">Plant:</span>
                <span className="font-mono-num font-bold text-slate-900">{lot.plant}</span>
              </div>
              <div className="flex justify-between border-b border-slate-200 pb-1">
                <span className="font-semibold text-slate-600">Storage Location:</span>
                <span className="font-semibold text-slate-900">{lot.storageLocation}</span>
              </div>
              <div className="flex justify-between border-b border-slate-200 pb-1">
                <span className="font-semibold text-slate-600">Lot Quantity:</span>
                <span className="font-mono-num font-bold text-slate-900">
                  {lot.lotQty.toLocaleString()} {lot.uom}
                </span>
              </div>
              <div className="flex justify-between border-b border-slate-200 pb-1">
                <span className="font-semibold text-slate-600">Calculated Sample Size:</span>
                <span className="font-mono-num font-extrabold text-slate-900">
                  {lot.sampleSize} {lot.uom}
                </span>
              </div>
              <div className="flex justify-between border-b border-slate-200 pb-1">
                <span className="font-semibold text-slate-600">Sampling Procedure:</span>
                <span className="font-mono-num font-bold text-slate-900">{samplingProc}</span>
              </div>
              {lot.orderNumber && (
                <div className="flex justify-between pt-0.5 col-span-2">
                  <span className="font-semibold text-slate-600">Production Order:</span>
                  <span className="font-mono-num font-bold text-slate-900">{lot.orderNumber}</span>
                </div>
              )}
            </div>

            {/* Physical Sample Drawing Plan */}
            <div className="mb-5">
              <div className="text-xs font-bold text-slate-900 uppercase mb-2">
                Physical Sample Containers & Lab Routing
              </div>
              <table className="w-full text-xs border-collapse border border-slate-400">
                <thead>
                  <tr className="bg-slate-100 text-slate-900">
                    <th className="border border-slate-400 px-3 py-2 text-left">Sample ID</th>
                    <th className="border border-slate-400 px-3 py-2 text-left">Sample Category</th>
                    <th className="border border-slate-400 px-3 py-2 text-left">Operation / Lab</th>
                    <th className="border border-slate-400 px-3 py-2 text-right">Qty to Draw</th>
                    <th className="border border-slate-400 px-3 py-2 text-left">Container / Handling</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-slate-300 px-3 py-2 font-mono-num font-semibold">
                      PS-{lot.lotNumber.slice(-4)}-01
                    </td>
                    <td className="border border-slate-300 px-3 py-2">Primary Composite Sample</td>
                    <td className="border border-slate-300 px-3 py-2">
                      Op. 0010 · QCLAB-01 Central QC Lab
                    </td>
                    <td className="border border-slate-300 px-3 py-2 text-right font-mono-num font-bold">
                      {lot.sampleSize} {lot.uom}
                    </td>
                    <td className="border border-slate-300 px-3 py-2">
                      Sterile sealed food-grade pouch, attach yellow QI tag
                    </td>
                  </tr>
                  <tr className="bg-slate-50/60">
                    <td className="border border-slate-300 px-3 py-2 font-mono-num font-semibold">
                      PS-{lot.lotNumber.slice(-4)}-RT
                    </td>
                    <td className="border border-slate-300 px-3 py-2">Retention Reference Sample</td>
                    <td className="border border-slate-300 px-3 py-2">
                      QA Retention Archive (6 Months)
                    </td>
                    <td className="border border-slate-300 px-3 py-2 text-right font-mono-num font-bold">
                      1 {lot.uom}
                    </td>
                    <td className="border border-slate-300 px-3 py-2">
                      Cool dry storage (18–25°C), tamper-evident seal
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Instructions */}
            <div className="border border-slate-300 p-3.5 mb-6 text-xs text-slate-700 space-y-1">
              <div className="font-bold text-slate-900">Sampling Protocol ({samplingProc}):</div>
              <p>
                1. Verify Batch Number (<span className="font-mono-num font-semibold">{lot.batch}</span>)
                and pallet count in <span className="font-semibold">{lot.storageLocation}</span> prior
                to breaking seals.
              </p>
              <p>
                2. Draw representative units across top, middle, and bottom layers totaling{' '}
                <span className="font-mono-num font-semibold">
                  {lot.sampleSize} {lot.uom}
                </span>{' '}
                and deliver to Padukka Central QC Lab within 30 minutes.
              </p>
              <p>
                3. Affix Quality Inspection Quarantine label to remaining{' '}
                <span className="font-mono-num font-semibold">
                  {lot.lotQty.toLocaleString()} {lot.uom}
                </span>{' '}
                until Usage Decision (Mvt 321) is released.
              </p>
            </div>

            {/* Sign-off */}
            <div className="grid grid-cols-2 gap-10 pt-4 text-xs">
              <div>
                <div className="border-b border-slate-500 pb-5 font-medium text-slate-900">
                  Stores / Sampling Officer
                </div>
                <div className="mt-1 text-slate-600">Sample Drawn & Sealed By</div>
              </div>
              <div>
                <div className="border-b border-slate-500 pb-5 font-medium text-slate-900">
                  {lot.resultsRecordedBy || 'Kasun Jayawardena'}
                </div>
                <div className="mt-1 text-slate-600">Sample Received in QC Lab (Date & Time)</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
