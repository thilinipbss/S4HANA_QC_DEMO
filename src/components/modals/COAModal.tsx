import React from 'react';
import { Award, CheckCircle2, Printer, X } from 'lucide-react';
import { useQM } from '../../context/QMContext';

export const COAModal: React.FC = () => {
  const { coaLotNumber, closeCOAModal, lots } = useQM();
  if (!coaLotNumber) return null;

  const lot = lots.find((l) => l.lotNumber === coaLotNumber);
  if (!lot) return null;

  const isFG = lot.inspType === '04' || lot.materialCode.startsWith('FG');
  const plantLabel =
    lot.plant === 'PP05'
      ? 'PP05 — PET Blowing & Caps Plant'
      : lot.plant === '1200'
      ? '1200 — Beverage & Sauces Plant, Horana'
      : '1100 — General Plant, Halbarawa, Padukka';

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-[#1c2228] border border-[#2e3742] rounded-lg w-full max-w-4xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
        {/* Modal Toolbar */}
        <div className="px-5 py-3.5 border-b border-[#2e3742] flex items-center justify-between gap-4 no-print shrink-0">
          <div>
            <h2 className="text-sm font-semibold text-white">
              Edinborough Products (Pvt) Ltd — Certificate of Analysis (COA)
            </h2>
            <p className="text-xs text-[#98A6B5] mt-0.5">
              Form `FORM_INSPECTION_REPORT` · Lot {lot.lotNumber} · Batch {lot.batch} ·{' '}
              {lot.materialCode} ({lot.materialDesc})
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="px-3.5 py-2 rounded-md bg-[#0070F2] hover:bg-[#1B80F5] text-white text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Download PDF</span>
            </button>
            <button
              type="button"
              onClick={closeCOAModal}
              className="p-2 rounded-md text-[#98A6B5] hover:text-white hover:bg-[#263240]"
              aria-label="Close modal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Document Preview Surface */}
        <div className="p-6 overflow-y-auto bg-[#0F1419]">
          <div className="printable-document bg-white text-slate-900 p-8 rounded border border-slate-300 shadow-sm max-w-[800px] mx-auto">
            {/* Company Header + ISO / SLS / HACCP / GMP Certification Badges */}
            <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-slate-900 pb-4">
              <div>
                <div className="text-xl font-bold tracking-tight text-slate-900">
                  EDINBOROUGH PRODUCTS (PVT) LTD
                </div>
                <div className="text-xs font-medium text-slate-700 mt-0.5">
                  Halbarawa, Padukka, Sri Lanka · Quality Assurance & Analytical Laboratory
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  Tel: +94 11 285 9200 · Fax: +94 11 285 9204 · Email: qa.padukka@edinborough.lk
                </div>
              </div>

              {/* ISO / SLS / HACCP / GMP Badges */}
              <div className="flex flex-col items-end gap-2">
                <div className="flex items-center gap-1.5">
                  {[
                    { code: 'ISO', sub: '9001 / 22000' },
                    { code: 'SLS', sub: 'CERTIFIED' },
                    { code: 'HACCP', sub: 'FOOD SAFETY' },
                    { code: 'GMP', sub: 'COMPLIANT' },
                  ].map((cert) => (
                    <div
                      key={cert.code}
                      className="border border-slate-800 px-2 py-1 text-center rounded-sm bg-slate-50 min-w-[54px]"
                    >
                      <div className="text-[10px] font-extrabold text-slate-900 leading-tight flex items-center justify-center gap-0.5">
                        <Award className="w-2.5 h-2.5 text-slate-700" />
                        <span>{cert.code}</span>
                      </div>
                      <div className="text-[8px] font-semibold text-slate-600 leading-tight mt-0.5">
                        {cert.sub}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="text-[11px] text-slate-600 font-mono-num">
                  Doc Ref: QA/COA/{lot.lotNumber} · Rev 04
                </div>
              </div>
            </div>

            {/* Title */}
            <div className="text-center my-4">
              <h1 className="text-base font-extrabold tracking-wider text-slate-900 uppercase underline underline-offset-4">
                CERTIFICATE OF ANALYSIS (COA)
              </h1>
              <div className="text-[11px] text-slate-600 mt-1">
                {isFG
                  ? 'Finished Goods / Production Quality Inspection Report'
                  : 'Raw & Packaging Material Quality Inspection Report'}
              </div>
            </div>

            {/* Metadata Grid: Product, Date, MFD, Exp., B.No., Supplier / Plant */}
            <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-xs border border-slate-400 p-4 mb-5 bg-slate-50/40">
              <div className="flex justify-between gap-2 border-b border-slate-200 pb-1 col-span-2">
                <span className="font-semibold text-slate-700">Product:</span>
                <span className="font-bold text-slate-900 text-right">
                  {lot.materialDesc}{' '}
                  <span className="font-mono-num font-medium text-slate-600">
                    ({lot.materialCode})
                  </span>
                </span>
              </div>
              <div className="flex justify-between gap-2 border-b border-slate-200 pb-1">
                <span className="font-semibold text-slate-700">Date:</span>
                <span className="font-mono-num font-semibold text-slate-900">
                  {(lot.udMadeOn || lot.createdDate).split(' ')[0]}
                </span>
              </div>
              <div className="flex justify-between gap-2 border-b border-slate-200 pb-1">
                <span className="font-semibold text-slate-700">B.No. (Batch):</span>
                <span className="font-mono-num font-bold text-slate-900">{lot.batch}</span>
              </div>
              <div className="flex justify-between gap-2 border-b border-slate-200 pb-1">
                <span className="font-semibold text-slate-700">MFD:</span>
                <span className="font-mono-num font-semibold text-slate-900">{lot.mfgDate}</span>
              </div>
              <div className="flex justify-between gap-2 border-b border-slate-200 pb-1">
                <span className="font-semibold text-slate-700">Exp.:</span>
                <span className="font-mono-num font-semibold text-slate-900">{lot.expiryDate}</span>
              </div>
              <div className="flex justify-between gap-2 border-b border-slate-200 pb-1">
                <span className="font-semibold text-slate-700">Inspection Lot No.:</span>
                <span className="font-mono-num font-semibold text-slate-900">{lot.lotNumber}</span>
              </div>
              <div className="flex justify-between gap-2 border-b border-slate-200 pb-1">
                <span className="font-semibold text-slate-700">Lot Qty / Sample:</span>
                <span className="font-mono-num font-semibold text-slate-900">
                  {lot.lotQty.toLocaleString()} {lot.uom} / {lot.sampleSize} {lot.uom}
                </span>
              </div>
              <div className="flex justify-between gap-2 pt-0.5 col-span-2">
                <span className="font-semibold text-slate-700">Supplier / Plant:</span>
                <span className="font-semibold text-slate-900 text-right">
                  {lot.supplier} · {plantLabel}
                </span>
              </div>
            </div>

            {/* Complete RM / FG Inspection Parameters Table */}
            <div className="mb-5">
              <div className="flex items-center justify-between mb-2">
                <div className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                  {isFG ? 'FG' : 'RM'} Inspection Parameters ({lot.characteristics.length} Characteristics)
                </div>
                <div className="text-[11px] font-mono-num text-slate-600">
                  Plan {lot.planId} · {lot.origin}
                </div>
              </div>
              <table className="w-full text-xs border-collapse border border-slate-400">
                <thead>
                  <tr className="bg-slate-100 text-slate-900">
                    <th className="border border-slate-400 px-2.5 py-2 text-left w-10">#</th>
                    <th className="border border-slate-400 px-2.5 py-2 text-left">Parameter</th>
                    <th className="border border-slate-400 px-2.5 py-2 text-left">
                      Specification Limit
                    </th>
                    <th className="border border-slate-400 px-2.5 py-2 text-left">Result</th>
                    <th className="border border-slate-400 px-2.5 py-2 text-left">Remark</th>
                  </tr>
                </thead>
                <tbody>
                  {lot.characteristics.map((ch, idx) => {
                    const specDisplay =
                      ch.specText ||
                      (ch.type === 'Quantitative'
                        ? `${ch.lowerLimit?.toFixed(1)} – ${ch.upperLimit?.toFixed(1)} ${ch.uom || ''}`
                        : `Catalog ${ch.catalogType || '1'} / ${ch.selectedSet || 'RM01'} (OK / GOOD)`);

                    const resultDisplay =
                      ch.valuation === 'Skipped'
                        ? 'Skipped'
                        : ch.measuredValue
                        ? ch.type === 'Quantitative'
                          ? `${ch.measuredValue} ${ch.uom || ''}`.trim()
                          : ch.measuredValue
                        : 'Pending';

                    return (
                      <tr key={ch.id} className={idx % 2 === 1 ? 'bg-slate-50/50' : ''}>
                        <td className="border border-slate-300 px-2.5 py-1.5 font-mono-num text-slate-600">
                          {idx + 1}
                        </td>
                        <td className="border border-slate-300 px-2.5 py-1.5 font-semibold text-slate-900">
                          {ch.description}
                        </td>
                        <td className="border border-slate-300 px-2.5 py-1.5 font-mono-num text-slate-700">
                          {specDisplay}
                        </td>
                        <td className="border border-slate-300 px-2.5 py-1.5 font-mono-num font-bold text-slate-900">
                          <span>{resultDisplay}</span>
                          {ch.valuation === 'Rejected' && (
                            <span className="ml-1.5 text-[10px] font-semibold text-red-700">
                              (OOS)
                            </span>
                          )}
                        </td>
                        <td className="border border-slate-300 px-2.5 py-1.5 text-slate-700">
                          {ch.remark ||
                            (ch.valuation === 'Accepted'
                              ? 'Complies'
                              : ch.valuation === 'Skipped'
                              ? 'Commercial Approval Waiver'
                              : '—')}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Final Usage Decision & Disposition Summary */}
            <div className="border border-slate-400 p-3.5 mb-6 text-xs space-y-1.5 bg-slate-50/50">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-slate-900 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Quality Disposition / Usage Decision:</span>
                </span>
                <span className="font-mono-num font-bold text-slate-900">
                  {lot.udMade
                    ? `${lot.udCode} — ${lot.udText} (Quality Score: ${lot.udQualityScore})`
                    : `In Inspection (${lot.systemStatus})`}
                </span>
              </div>
              <div className="text-slate-700 leading-relaxed">
                <span className="font-semibold">QA Remarks: </span>
                {lot.udComments ||
                  'All inspected parameters conform to Edinborough Products (Pvt) Ltd quality standards.'}
              </div>
              {lot.udMade && (
                <div className="pt-1.5 border-t border-slate-200 flex flex-wrap gap-4 font-mono-num text-[11px] text-slate-700">
                  <span>
                    Unrestricted (321): {lot.stockPostings.unrestricted.toLocaleString()} {lot.uom}
                  </span>
                  {lot.stockPostings.scrap > 0 && (
                    <span>
                      Scrap (553): {lot.stockPostings.scrap.toLocaleString()} {lot.uom}
                    </span>
                  )}
                  {lot.stockPostings.sampleConsumption > 0 && (
                    <span>
                      Sample (331): {lot.stockPostings.sampleConsumption.toLocaleString()} {lot.uom}
                    </span>
                  )}
                  {lot.stockPostings.blocked > 0 && (
                    <span>
                      Blocked (350): {lot.stockPostings.blocked.toLocaleString()} {lot.uom}
                    </span>
                  )}
                  {lot.stockPostings.newMaterial > 0 && (
                    <span>
                      New Material (309): {lot.stockPostings.newMaterial.toLocaleString()} {lot.uom}{' '}
                      ({lot.stockPostings.newMaterialCode} / {lot.stockPostings.newMaterialBatch})
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Sign-off Lines: Prepared by & Authorized by */}
            <div className="grid grid-cols-2 gap-12 pt-5 text-xs">
              <div>
                <div className="text-[11px] font-semibold text-slate-600 mb-1">Prepared by:</div>
                <div className="border-b border-slate-500 pb-5 font-semibold text-slate-900">
                  {lot.resultsRecordedBy || 'Kasun Jayawardena'}
                </div>
                <div className="mt-1 text-slate-600">Quality Technician — Central QC Lab</div>
                <div className="text-[11px] text-slate-500 font-mono-num">
                  Date: {lot.resultsRecordedOn || lot.createdDate}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-semibold text-slate-600 mb-1">Authorized by:</div>
                <div className="border-b border-slate-500 pb-5 font-semibold text-slate-900">
                  {lot.udMadeBy || 'Chanaka Gunasekera'}
                </div>
                <div className="mt-1 text-slate-600">
                  Quality Assurance Engineer / Authorized Signatory
                </div>
                <div className="text-[11px] text-slate-500 font-mono-num">
                  Date: {lot.udMadeOn || 'Pending QA Release'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
