import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  FlaskConical,
  Lock,
  Plus,
  X,
  XCircle,
} from 'lucide-react';
import { useQM } from '../context/QMContext';
import { CatalogCodeItem, CatalogSelectedSet, SamplingProcedure } from '../types/qm';

type MainTab = 'catalogs' | 'sampling';

export const CatalogsSamplingScreen: React.FC = () => {
  const {
    catalogSets,
    addCatalogCode,
    samplingProcedures,
    addSamplingProcedure,
    role,
    setBreadcrumbs,
  } = useQM();

  const [activeTab, setActiveTab] = useState<MainTab>('catalogs');
  const [selectedProcId, setSelectedProcId] = useState<string>(
    samplingProcedures[0]?.id ?? ''
  );

  // Add Code Modal state
  const [addCodeTarget, setAddCodeTarget] = useState<CatalogSelectedSet | null>(null);
  const [newCodeVal, setNewCodeVal] = useState('');
  const [newCodeText, setNewCodeText] = useState('');
  const [newCodeValuation, setNewCodeValuation] = useState<'A' | 'R'>('A');
  const [newCodeScore, setNewCodeScore] = useState('100');
  const [newCodeStockProp, setNewCodeStockProp] = useState('VMENGE01 (To Unrestricted)');

  // Create Sampling Procedure Modal state
  const [createProcOpen, setCreateProcOpen] = useState(false);
  const [procCode, setProcCode] = useState('');
  const [procDesc, setProcDesc] = useState('');
  const [procType, setProcType] = useState('100 Fixed Sample');
  const [procValMode, setProcValMode] = useState('100 Attributive/Manual');
  const [procSize, setProcSize] = useState('5');
  const [procUom, setProcUom] = useState('PC');
  const [procAcc, setProcAcc] = useState('0');
  const [procRej, setProcRej] = useState('1');

  const canEdit = role === 'ALL' || role === 'ENGINEER';

  useEffect(() => {
    setBreadcrumbs([
      { label: 'Catalogs & Sampling Procedures (QS41 / QS51 / QDV1)' },
      {
        label:
          activeTab === 'catalogs'
            ? 'Catalogs & Selected Sets (QS41 / QS51)'
            : 'Sampling Procedures (QDV1)',
      },
    ]);
  }, [activeTab, setBreadcrumbs]);

  const selectedProc =
    samplingProcedures.find((p) => p.id === selectedProcId) ?? samplingProcedures[0] ?? null;

  const handleAddCodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addCodeTarget || !newCodeVal.trim() || !newCodeText.trim()) return;

    const codeItem: CatalogCodeItem = {
      id: `code-${Date.now()}`,
      code: newCodeVal.trim().toUpperCase(),
      shortText: newCodeText.trim(),
      valuationCode: newCodeValuation,
      valuationText: newCodeValuation === 'A' ? 'Accepted' : 'Rejected',
      ...(addCodeTarget.catalogType === '3'
        ? {
            qualityScore: Math.max(0, Math.min(100, parseInt(newCodeScore, 10) || 100)),
            stockPostingProposal: newCodeStockProp,
          }
        : {
            defectClass: newCodeValuation === 'A' ? 'None' : 'Minor Defect',
          }),
    };

    addCatalogCode(addCodeTarget.id, codeItem);
    setAddCodeTarget(null);
    setNewCodeVal('');
    setNewCodeText('');
  };

  const handleCreateProcSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = procCode.trim().toUpperCase().replace(/\s+/g, '_');
    if (!cleaned || !procDesc.trim()) return;

    const created: SamplingProcedure = {
      id: `sp-${Date.now()}`,
      code: cleaned,
      description: procDesc.trim(),
      samplingType: procType,
      valuationMode: procValMode,
      sampleSize: Math.max(1, parseInt(procSize, 10) || 1),
      uom: procUom.trim() || 'PC',
      acceptanceNumber: Math.max(0, parseInt(procAcc, 10) || 0),
      rejectionNumber: Math.max(1, parseInt(procRej, 10) || 1),
      inspectionPoints: '000 Without Inspection Points',
      status: 'Released',
      createdBy: 'CB9980000011',
      createdOn: '2026-12-08',
    };

    addSamplingProcedure(created);
    setSelectedProcId(created.id);
    setCreateProcOpen(false);
    setProcCode('');
    setProcDesc('');
  };

  return (
    <div className="space-y-5">
      {/* Header + 2-Tab SAP Fiori IconTabBar */}
      <div className="bg-[#1c2228] border border-[#2e3742] rounded-lg overflow-hidden">
        <div className="px-6 pt-5 pb-4 flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#98A6B5] mb-1">
              <BookOpen className="w-3.5 h-3.5 text-[#4DB1FF]" />
              <span>Perfect Business QM Parameter Master Data · QS41 / QS51 / QDV1</span>
            </div>
            <h1 className="text-xl font-semibold text-white">
              Catalogs & Sampling Procedures
            </h1>
            <p className="text-xs text-[#98A6B5] mt-1">
              Maintain Characteristic Attribute Selected Sets (Catalog 1), Usage Decision Codes
              (Catalog 3), and QDV1 Sampling Procedures for Plant 1100.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {activeTab === 'catalogs' ? (
              <button
                type="button"
                disabled={!canEdit}
                onClick={() => setAddCodeTarget(catalogSets[0] ?? null)}
                className="px-4 py-2 rounded-md bg-[#0070F2] hover:bg-[#1B80F5] disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-medium flex items-center gap-1.5 transition-colors"
              >
                {canEdit ? <Plus className="w-4 h-4" /> : <Lock className="w-3.5 h-3.5" />}
                <span>Add Code</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={!canEdit}
                onClick={() => setCreateProcOpen(true)}
                className="px-4 py-2 rounded-md bg-[#0070F2] hover:bg-[#1B80F5] disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-medium flex items-center gap-1.5 transition-colors"
              >
                {canEdit ? <Plus className="w-4 h-4" /> : <Lock className="w-3.5 h-3.5" />}
                <span>Create Sampling Procedure</span>
              </button>
            )}
          </div>
        </div>

        {/* 2-Tab Navigation Bar */}
        <div className="px-6 border-t border-[#2e3742] flex items-center gap-6 bg-[#161c22]">
          <button
            type="button"
            onClick={() => setActiveTab('catalogs')}
            className={`py-3 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 ${
              activeTab === 'catalogs'
                ? 'border-[#4DB1FF] text-[#4DB1FF]'
                : 'border-transparent text-[#98A6B5] hover:text-white'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Catalogs & Selected Sets (QS41 / QS51)</span>
            <span className="font-mono-num text-xs text-[#8FA3B8]">({catalogSets.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('sampling')}
            className={`py-3 text-sm font-medium border-b-2 transition-colors flex items-center gap-2 ${
              activeTab === 'sampling'
                ? 'border-[#4DB1FF] text-[#4DB1FF]'
                : 'border-transparent text-[#98A6B5] hover:text-white'
            }`}
          >
            <FlaskConical className="w-4 h-4" />
            <span>Sampling Procedures (QDV1)</span>
            <span className="font-mono-num text-xs text-[#8FA3B8]">
              ({samplingProcedures.length})
            </span>
          </button>
        </div>
      </div>

      {/* TAB 1: CATALOGS & SELECTED SETS (QS41 / QS51) */}
      {activeTab === 'catalogs' && (
        <div className="space-y-5">
          {catalogSets.map((set) => (
            <section
              key={set.id}
              className="bg-[#1c2228] border border-[#2e3742] rounded-lg overflow-hidden"
            >
              <div className="px-5 py-4 border-b border-[#2e3742] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono-num text-xs font-semibold px-2 py-0.5 rounded bg-[#0070F2]/20 border border-[#0070F2]/40 text-[#4DB1FF]">
                      Catalog {set.catalogType}
                    </span>
                    <h2 className="text-sm font-semibold text-white">{set.catalogTitle}</h2>
                    <span className="text-xs text-[#98A6B5]">·</span>
                    <span className="font-mono-num text-xs text-white">
                      Selected Set <strong className="text-[#4DB1FF]">{set.selectedSet}</strong>
                    </span>
                    <span className="text-xs text-[#98A6B5]">·</span>
                    <span className="font-mono-num text-xs text-[#DCE2E8]">
                      Plant {set.plant}
                    </span>
                  </div>
                  <p className="text-xs text-[#98A6B5] mt-1">{set.description}</p>
                </div>

                <button
                  type="button"
                  disabled={!canEdit}
                  onClick={() => setAddCodeTarget(set)}
                  className="px-3 py-1.5 rounded border border-[#394759] bg-[#222C38] hover:bg-[#2A3645] disabled:opacity-45 disabled:cursor-not-allowed text-xs font-medium text-[#EAECEE] flex items-center gap-1.5 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5 text-[#4DB1FF]" />
                  <span>Add Code to {set.selectedSet}</span>
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-[#161c22] border-b border-[#2e3742] text-xs text-[#98A6B5] text-left">
                      <th className="px-5 py-3 font-medium">Code</th>
                      <th className="px-4 py-3 font-medium">Short Text</th>
                      <th className="px-4 py-3 font-medium">Code Valuation</th>
                      {set.catalogType === '3' ? (
                        <>
                          <th className="px-4 py-3 font-medium text-right">Quality Score</th>
                          <th className="px-4 py-3 font-medium">Stock Posting Proposal</th>
                        </>
                      ) : (
                        <th className="px-4 py-3 font-medium">Defect Class</th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#25303D]">
                    {set.codes.map((cd) => (
                      <tr key={cd.id} className="hover:bg-[#222C38] transition-colors">
                        <td className="px-5 py-3 font-mono-num font-semibold text-[#4DB1FF]">
                          {cd.code}
                        </td>
                        <td className="px-4 py-3 text-white font-medium">{cd.shortText}</td>
                        <td className="px-4 py-3">
                          {cd.valuationCode === 'A' ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5DC122]">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Accepted (A)</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#FF5C77]">
                              <XCircle className="w-3.5 h-3.5" />
                              <span>Rejected (R)</span>
                            </span>
                          )}
                        </td>
                        {set.catalogType === '3' ? (
                          <>
                            <td className="px-4 py-3 text-right font-mono-num font-semibold text-white">
                              {cd.qualityScore ?? '—'}
                            </td>
                            <td className="px-4 py-3 text-xs text-[#98A6B5]">
                              {cd.stockPostingProposal || '—'}
                            </td>
                          </>
                        ) : (
                          <td className="px-4 py-3 text-xs text-[#98A6B5]">
                            {cd.defectClass || 'None'}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ))}
        </div>
      )}

      {/* TAB 2: SAMPLING PROCEDURES (QDV1) */}
      {activeTab === 'sampling' && (
        <div className="space-y-5">
          <div className="bg-[#1c2228] border border-[#2e3742] rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#2e3742] flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white">
                Sampling Procedures ({samplingProcedures.length})
              </h2>
              <span className="text-xs text-[#98A6B5]">
                Click a procedure row to view Sample Size & Valuation Mode rules
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-[#161c22] border-b border-[#2e3742] text-xs text-[#98A6B5] text-left">
                    <th className="px-5 py-3 font-medium">Sampling Procedure</th>
                    <th className="px-4 py-3 font-medium">Description</th>
                    <th className="px-4 py-3 font-medium">Sampling Type</th>
                    <th className="px-4 py-3 font-medium">Valuation Mode</th>
                    <th className="px-4 py-3 font-medium text-right">Sample Size</th>
                    <th className="px-4 py-3 font-medium text-center">Acc. / Rej. No.</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#25303D]">
                  {samplingProcedures.map((sp) => {
                    const isSelected = selectedProc?.id === sp.id;
                    return (
                      <tr
                        key={sp.id}
                        onClick={() => setSelectedProcId(sp.id)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-[#0070F2]/15' : 'hover:bg-[#222C38]'
                        }`}
                      >
                        <td className="px-5 py-3.5 font-mono-num font-semibold text-[#4DB1FF]">
                          {sp.code}
                        </td>
                        <td className="px-4 py-3.5 font-medium text-white">{sp.description}</td>
                        <td className="px-4 py-3.5 text-[#DCE2E8]">{sp.samplingType}</td>
                        <td className="px-4 py-3.5 text-[#DCE2E8]">{sp.valuationMode}</td>
                        <td className="px-4 py-3.5 text-right font-mono-num font-semibold text-white">
                          {sp.sampleSize} {sp.uom}
                        </td>
                        <td className="px-4 py-3.5 text-center font-mono-num text-xs text-[#98A6B5]">
                          c={sp.acceptanceNumber} / r={sp.rejectionNumber}
                        </td>
                        <td className="px-4 py-3.5 text-xs font-medium text-[#5DC122]">
                          {sp.status}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {selectedProc && (
            <div className="bg-[#1c2228] border border-[#2e3742] rounded-lg p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#25303D]">
                <div>
                  <h3 className="text-sm font-semibold text-white">
                    QDV3 Display Sampling Procedure:{' '}
                    <span className="font-mono-num text-[#4DB1FF]">{selectedProc.code}</span>
                  </h3>
                  <p className="text-xs text-[#98A6B5] mt-0.5">{selectedProc.description}</p>
                </div>
                <span className="text-xs font-mono-num text-[#98A6B5]">
                  Created by {selectedProc.createdBy} · {selectedProc.createdOn}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 pt-4 text-sm">
                <div>
                  <div className="text-xs text-[#98A6B5]">Sampling Type</div>
                  <div className="text-white font-medium mt-1">{selectedProc.samplingType}</div>
                </div>
                <div>
                  <div className="text-xs text-[#98A6B5]">Valuation Mode</div>
                  <div className="text-white font-medium mt-1">{selectedProc.valuationMode}</div>
                </div>
                <div>
                  <div className="text-xs text-[#98A6B5]">Fixed Sample / Percentage</div>
                  <div className="font-mono-num text-[#4DB1FF] font-semibold mt-1">
                    {selectedProc.sampleSize} {selectedProc.uom}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#98A6B5]">Inspection Points</div>
                  <div className="text-white mt-1">{selectedProc.inspectionPoints}</div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODAL: + ADD CODE TO SELECTED SET (QS41 / QS51) */}
      {addCodeTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setAddCodeTarget(null)}
        >
          <form
            onSubmit={handleAddCodeSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-[#1c2228] border border-[#324050] rounded-lg shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 bg-[#161c22] border-b border-[#2e3742] flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-white">
                  Add Code — Selected Set {addCodeTarget.selectedSet} (Catalog{' '}
                  {addCodeTarget.catalogType})
                </h3>
                <p className="text-xs text-[#98A6B5] mt-0.5">
                  Plant {addCodeTarget.plant} · {addCodeTarget.catalogTitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAddCodeTarget(null)}
                className="p-1 rounded text-[#98A6B5] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-[#98A6B5] mb-1">
                    Code <span className="text-[#FF5C77]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={8}
                    value={newCodeVal}
                    onChange={(e) => setNewCodeVal(e.target.value)}
                    placeholder={addCodeTarget.catalogType === '1' ? 'e.g. HAZY' : 'e.g. A4'}
                    className="w-full h-9 px-3 rounded bg-[#12171c] border border-[#394759] font-mono-num text-sm text-white uppercase focus:border-[#4DB1FF] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#98A6B5] mb-1">Code Valuation</label>
                  <select
                    value={newCodeValuation}
                    onChange={(e) => setNewCodeValuation(e.target.value as 'A' | 'R')}
                    className="w-full h-9 px-3 rounded bg-[#12171c] border border-[#394759] text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
                  >
                    <option value="A">A — Accepted</option>
                    <option value="R">R — Rejected</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs text-[#98A6B5] mb-1">
                  Short Text <span className="text-[#FF5C77]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={newCodeText}
                  onChange={(e) => setNewCodeText(e.target.value)}
                  placeholder={
                    addCodeTarget.catalogType === '1'
                      ? 'e.g. Slightly Hazy — Re-Test Required'
                      : 'e.g. Accepted - Conditional Release'
                  }
                  className="w-full h-9 px-3 rounded bg-[#12171c] border border-[#394759] text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
                />
              </div>

              {addCodeTarget.catalogType === '3' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-[#98A6B5] mb-1">Quality Score</label>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={newCodeScore}
                      onChange={(e) => setNewCodeScore(e.target.value)}
                      className="w-full h-9 px-3 rounded bg-[#12171c] border border-[#394759] font-mono-num text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#98A6B5] mb-1">
                      Stock Posting Proposal
                    </label>
                    <input
                      type="text"
                      value={newCodeStockProp}
                      onChange={(e) => setNewCodeStockProp(e.target.value)}
                      className="w-full h-9 px-3 rounded bg-[#12171c] border border-[#394759] text-sm text-white"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="px-5 py-3.5 bg-[#161c22] border-t border-[#2e3742] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAddCodeTarget(null)}
                className="px-3.5 py-1.5 rounded border border-[#394759] text-xs text-[#DCE2E8] hover:bg-[#242F3D]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded bg-[#0070F2] hover:bg-[#1B80F5] text-xs font-medium text-white"
              >
                Add Code
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: + CREATE SAMPLING PROCEDURE (QDV1) */}
      {createProcOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setCreateProcOpen(false)}
        >
          <form
            onSubmit={handleCreateProcSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-[#1c2228] border border-[#324050] rounded-lg shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 bg-[#161c22] border-b border-[#2e3742] flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-white">
                  Create Sampling Procedure (QDV1)
                </h3>
                <p className="text-xs text-[#98A6B5] mt-0.5">
                  Available immediately for assignment to Master Inspection Characteristics
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCreateProcOpen(false)}
                className="p-1 rounded text-[#98A6B5] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-[#98A6B5] mb-1">
                    Sampling Procedure <span className="text-[#FF5C77]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={procCode}
                    onChange={(e) => setProcCode(e.target.value)}
                    placeholder="e.g. Z_PM_05"
                    className="w-full h-9 px-3 rounded bg-[#12171c] border border-[#394759] font-mono-num text-sm text-white uppercase focus:border-[#4DB1FF] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#98A6B5] mb-1">
                    Short Text <span className="text-[#FF5C77]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={procDesc}
                    onChange={(e) => setProcDesc(e.target.value)}
                    placeholder="e.g. Packaging Material 5-PC Sample"
                    className="w-full h-9 px-3 rounded bg-[#12171c] border border-[#394759] text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-[#98A6B5] mb-1">Sampling Type</label>
                  <select
                    value={procType}
                    onChange={(e) => setProcType(e.target.value)}
                    className="w-full h-9 px-3 rounded bg-[#12171c] border border-[#394759] text-sm text-white"
                  >
                    <option value="100 Fixed Sample">100 Fixed Sample</option>
                    <option value="200 100% Inspection">200 100% Inspection</option>
                    <option value="300 Percentage Sample">300 Percentage Sample</option>
                    <option value="400 Sampling Scheme (ISO 2859)">
                      400 Sampling Scheme (ISO 2859)
                    </option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-[#98A6B5] mb-1">Valuation Mode</label>
                  <select
                    value={procValMode}
                    onChange={(e) => setProcValMode(e.target.value)}
                    className="w-full h-9 px-3 rounded bg-[#12171c] border border-[#394759] text-sm text-white"
                  >
                    <option value="100 Attributive/Manual">100 Attributive/Manual</option>
                    <option value="400 Mean Value Within Tolerance">
                      400 Mean Value Within Tolerance
                    </option>
                    <option value="500 Manual Valuation">500 Manual Valuation</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs text-[#98A6B5] mb-1">Sample Size</label>
                  <input
                    type="number"
                    min={1}
                    value={procSize}
                    onChange={(e) => setProcSize(e.target.value)}
                    className="w-full h-9 px-2.5 rounded bg-[#12171c] border border-[#394759] font-mono-num text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#98A6B5] mb-1">UoM</label>
                  <input
                    type="text"
                    value={procUom}
                    onChange={(e) => setProcUom(e.target.value)}
                    className="w-full h-9 px-2.5 rounded bg-[#12171c] border border-[#394759] font-mono-num text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#98A6B5] mb-1">Acc. No. (c)</label>
                  <input
                    type="number"
                    min={0}
                    value={procAcc}
                    onChange={(e) => setProcAcc(e.target.value)}
                    className="w-full h-9 px-2.5 rounded bg-[#12171c] border border-[#394759] font-mono-num text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#98A6B5] mb-1">Rej. No. (r)</label>
                  <input
                    type="number"
                    min={1}
                    value={procRej}
                    onChange={(e) => setProcRej(e.target.value)}
                    className="w-full h-9 px-2.5 rounded bg-[#12171c] border border-[#394759] font-mono-num text-sm text-white"
                  />
                </div>
              </div>
            </div>

            <div className="px-5 py-3.5 bg-[#161c22] border-t border-[#2e3742] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreateProcOpen(false)}
                className="px-3.5 py-1.5 rounded border border-[#394759] text-xs text-[#DCE2E8] hover:bg-[#242F3D]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded bg-[#0070F2] hover:bg-[#1B80F5] text-xs font-medium text-white"
              >
                Create Procedure
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
