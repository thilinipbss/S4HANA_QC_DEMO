import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronRight,
  Clock,
  FlaskConical,
  Info,
  Lock,
  Plus,
  Save,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useQM } from '../context/QMContext';
import { SamplingProcedure } from '../types/qm';

type SamplingStage = 'initial' | 'assignments' | 'conditions';

const SAMPLING_TYPES = [
  'Fixed sample',
  '100% inspection',
  'Use sampling scheme',
  'Percentage sample',
];

const VALUATION_MODES = [
  'Attr. insp. nonconforming units / manual',
  'Mean value within tolerance range',
  'Valuation according to char. attrib. code',
  'Manual valuation',
];

const DETERMINATION_RULES = [
  '10 Fixed sample',
  '20 100% inspection',
  '30 Use sampling scheme',
  '40 Percentage sample',
];

const CONTROL_CHART_TYPES = [
  '',
  '110 Shewhart chart for mean value (x-bar)',
  '120 Shewhart chart for nonconforming units (np)',
  '210 Acceptance control chart',
];

function fmtDate(iso?: string) {
  if (!iso) return '04.07.2026';
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}.${parts[1]}.${parts[0]}`;
}

export const SamplingProceduresScreen: React.FC = () => {
  const {
    samplingProcedures,
    addSamplingProcedure,
    updateSamplingProcedure,
    role,
    navigateTo,
    pushToast,
    setBreadcrumbs,
  } = useQM();

  const canEdit = role === 'ALL' || role === 'ENGINEER';

  const [stage, setStage] = useState<SamplingStage>('initial');
  const [procCodeInput, setProcCodeInput] = useState<string>('Z_TEST_1');
  const [activeProcId, setActiveProcId] = useState<string>(
    samplingProcedures[0]?.id ?? 'sp-z-test-1'
  );
  const [draft, setDraft] = useState<SamplingProcedure | null>(null);
  const [isNewMode, setIsNewMode] = useState<boolean>(false);

  // Menus & Modals
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [f4Open, setF4Open] = useState<boolean>(false);
  const [f4Search, setF4Search] = useState<string>('');
  const [sampleModalOpen, setSampleModalOpen] = useState<boolean>(false);
  const [sampleSizeInput, setSampleSizeInput] = useState<string>('2');
  const [acceptanceInput, setAcceptanceInput] = useState<string>('0');
  const [adminModalOpen, setAdminModalOpen] = useState<boolean>(false);
  const [createModalOpen, setCreateModalOpen] = useState<boolean>(false);
  const [newCodeInput, setNewCodeInput] = useState<string>('');
  const [newDescInput, setNewDescInput] = useState<string>('');
  const [statusMessage, setStatusMessage] = useState<string>(
    'Enter a Sampling Procedure (e.g. Z_TEST_1) and choose Continue.'
  );

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  useEffect(() => {
    const crumbs: { label: string; onClick?: () => void }[] = [
      { label: 'Perfect Business', onClick: () => navigateTo({ route: 'launchpad' }) },
      {
        label: 'Change Sampling Procedure (QDV2)',
        onClick: () => {
          setStage('initial');
          setIsNewMode(false);
        },
      },
    ];
    if (stage === 'initial') {
      crumbs.push({ label: 'Initial Screen' });
    } else if (stage === 'assignments') {
      crumbs.push({
        label: `${draft?.code || procCodeInput} — Assignments`,
      });
    } else {
      crumbs.push({
        label: `${draft?.code || procCodeInput} — Special Conditions`,
      });
    }
    setBreadcrumbs(crumbs);
  }, [stage, draft?.code, procCodeInput, navigateTo, setBreadcrumbs]);

  const f4Filtered = useMemo(() => {
    const q = f4Search.trim().toLowerCase();
    if (!q) return samplingProcedures;
    return samplingProcedures.filter(
      (sp) =>
        sp.code.toLowerCase().includes(q) ||
        sp.description.toLowerCase().includes(q) ||
        sp.samplingType.toLowerCase().includes(q)
    );
  }, [samplingProcedures, f4Search]);

  const handleOpenProcedure = (codeOverride?: string) => {
    const targetCode = (codeOverride ?? procCodeInput).trim().toUpperCase();
    if (!targetCode) {
      setStatusMessage('Fill in all required entry fields: Sampling Procedure.');
      pushToast({
        type: 'warning',
        title: 'Sampling Procedure required',
        detail: 'Enter a Sampling Procedure code (e.g. Z_TEST_1) or open F4 Value Help.',
      });
      return;
    }

    const found = samplingProcedures.find((sp) => sp.code.toUpperCase() === targetCode);
    if (!found) {
      setStatusMessage(`Sampling procedure ${targetCode} does not exist. Use F4 or Create (QDV1).`);
      pushToast({
        type: 'error',
        title: `Sampling procedure ${targetCode} not found`,
        detail: 'Select Z_TEST_1, 100_PERC, or Z_FG_15 via F4, or create a new procedure via QDV1.',
      });
      return;
    }

    setProcCodeInput(found.code);
    setActiveProcId(found.id);
    setDraft(JSON.parse(JSON.stringify(found)));
    setIsNewMode(false);
    setStage('assignments');
    setStatusMessage(
      `Sampling procedure ${found.code} (${found.description}) loaded — Step 1: Assignments.`
    );
  };

  const handleStartCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const code = newCodeInput.trim().toUpperCase();
    if (!code) return;
    if (samplingProcedures.some((sp) => sp.code.toUpperCase() === code)) {
      pushToast({
        type: 'warning',
        title: `Sampling Procedure ${code} already exists`,
        detail: 'Opening existing procedure in Change mode.',
      });
      setCreateModalOpen(false);
      handleOpenProcedure(code);
      return;
    }

    const fresh: SamplingProcedure = {
      id: `sp-${Date.now()}`,
      code,
      description: newDescInput.trim() || `Sampling Procedure ${code}`,
      samplingType: 'Fixed sample',
      valuationMode: 'Attr. insp. nonconforming units / manual',
      sampleSize: 2,
      uom: 'PC',
      acceptanceNumber: 0,
      rejectionNumber: 1,
      inspectionPoints: 'Without Inspection Points',
      controlChartType: '',
      determinationRule: '10 Fixed sample',
      usageBlocked: false,
      usedInInspectionPlan: false,
      noStageChange: false,
      status: 'Released',
      createdBy: 'CB9980000011',
      createdOn: '2026-12-08',
      changedBy: 'CB9980000011',
      changedOn: '2026-12-08',
    };
    setDraft(fresh);
    setProcCodeInput(code);
    setIsNewMode(true);
    setCreateModalOpen(false);
    setNewCodeInput('');
    setNewDescInput('');
    setStage('assignments');
    setStatusMessage(`Creating new Sampling Procedure ${code} (QDV1) — Step 1: Assignments.`);
  };

  const handleContinueToConditions = () => {
    if (!draft) return;
    // Sync determination rule sensibly if user switched sampling type
    const syncedRule =
      draft.samplingType === '100% inspection'
        ? '20 100% inspection'
        : draft.samplingType === 'Use sampling scheme'
        ? '30 Use sampling scheme'
        : draft.samplingType === 'Percentage sample'
        ? '40 Percentage sample'
        : '10 Fixed sample';
    setDraft((prev) =>
      prev
        ? {
            ...prev,
            determinationRule: prev.determinationRule || syncedRule,
          }
        : prev
    );
    setStage('conditions');
    setStatusMessage(
      `Sampling procedure ${draft.code} — Step 2: Special Conditions. Choose Sample to maintain sample size.`
    );
  };

  const handleOpenSamplePopup = () => {
    if (!draft) return;
    setSampleSizeInput(String(draft.sampleSize));
    setAcceptanceInput(String(draft.acceptanceNumber));
    setSampleModalOpen(true);
  };

  const handleApplySamplePopup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    const parsedSize = Math.max(1, parseInt(sampleSizeInput, 10) || 1);
    const parsedAcc = Math.max(0, parseInt(acceptanceInput, 10) || 0);
    setDraft({
      ...draft,
      sampleSize: parsedSize,
      acceptanceNumber: parsedAcc,
      rejectionNumber: parsedAcc + 1,
    });
    setSampleModalOpen(false);
    setStatusMessage(
      `Fixed Sample updated: Sample Size = ${parsedSize} ${draft.uom}, Acceptance Number = ${parsedAcc}. Click Save to commit.`
    );
  };

  const handleSave = () => {
    if (!draft || !canEdit) return;
    const finalized: SamplingProcedure = {
      ...draft,
      changedBy: 'CB9980000011',
      changedOn: '2026-12-08',
    };
    if (isNewMode) {
      addSamplingProcedure(finalized);
      setActiveProcId(finalized.id);
      setIsNewMode(false);
      setStatusMessage(`Sampling procedure ${finalized.code} was created.`);
    } else {
      updateSamplingProcedure(finalized);
      setStatusMessage(`Sampling procedure ${finalized.code} was changed.`);
    }
    setStage('initial');
  };

  const handleCancelToInitial = () => {
    setStage('initial');
    setIsNewMode(false);
    setStatusMessage('Action cancelled. Returned to Change Sampling Procedure: Initial Screen.');
  };

  const activeBaseline = useMemo(
    () => samplingProcedures.find((sp) => sp.id === activeProcId) ?? samplingProcedures[0],
    [samplingProcedures, activeProcId]
  );

  const screenTitle =
    stage === 'initial'
      ? 'Change Sampling Procedure: Initial Screen'
      : stage === 'assignments'
      ? isNewMode
        ? 'Create Sampling Procedure: Assignments'
        : 'Change Sampling Procedure: Assignments'
      : isNewMode
      ? 'Create Sampling Procedure: Special Conditions'
      : 'Change Sampling Procedure: Special Conditions';

  const menuDefs: { id: string; label: string; items: { label: string; onClick: () => void }[] }[] =
    [
      {
        id: 'proc',
        label: 'Sampling Procedure',
        items: [
          {
            label: 'Create (QDV1)...',
            onClick: () => {
              if (!canEdit) {
                pushToast({
                  type: 'warning',
                  title: 'Read-only role',
                  detail: 'Switch to Quality Engineer or All Roles to create sampling procedures.',
                });
                return;
              }
              setCreateModalOpen(true);
            },
          },
          {
            label: 'Change — Initial Screen (QDV2)',
            onClick: () => setStage('initial'),
          },
          {
            label: 'Save (Ctrl+S)',
            onClick: () => {
              if (stage === 'conditions' && canEdit) handleSave();
              else if (stage === 'assignments') handleContinueToConditions();
            },
          },
          {
            label: 'Exit to Launchpad',
            onClick: () => navigateTo({ route: 'launchpad' }),
          },
        ],
      },
      {
        id: 'edit',
        label: 'Edit',
        items: [
          {
            label: 'Sample (Fixed Sample, Attributive)',
            onClick: () => {
              if (draft) handleOpenSamplePopup();
            },
          },
          {
            label: 'Reset to Saved Values',
            onClick: () => {
              if (activeBaseline) {
                setDraft(JSON.parse(JSON.stringify(activeBaseline)));
                setStatusMessage(`Reloaded saved values for ${activeBaseline.code}.`);
              }
            },
          },
        ],
      },
      {
        id: 'goto',
        label: 'Goto',
        items: [
          {
            label: 'Initial Screen',
            onClick: () => setStage('initial'),
          },
          {
            label: 'Step 1: Assignments',
            onClick: () => {
              if (draft) setStage('assignments');
              else handleOpenProcedure();
            },
          },
          {
            label: 'Step 2: Special Conditions',
            onClick: () => {
              if (draft) setStage('conditions');
              else {
                handleOpenProcedure();
              }
            },
          },
          {
            label: 'Administrative Data',
            onClick: () => {
              if (draft) setAdminModalOpen(true);
            },
          },
          {
            label: 'Open Display Master Inspection Characteristics',
            onClick: () => navigateTo({ route: 'master-chars' }),
          },
          {
            label: 'Open Manage Inspection Plans (4/1)',
            onClick: () => navigateTo({ route: 'inspection-plans', selectedPlanId: '4/1' }),
          },
        ],
      },
      {
        id: 'system',
        label: 'System',
        items: [
          {
            label: 'Status — Transaction QDV2 (#SamplingProcedure-change)',
            onClick: () =>
              setStatusMessage(
                'Transaction: QDV2 · Program: SAPLQDV1 · Semantic Object: #SamplingProcedure-change?sap-ui-tech-hint=GUI'
              ),
          },
        ],
      },
      {
        id: 'help',
        label: 'Help',
        items: [
          {
            label: 'Application Help — Sampling Procedures',
            onClick: () =>
              pushToast({
                type: 'info',
                title: 'Change Sampling Procedure (QDV2)',
                detail:
                  'Select Z_TEST_1 → Step 1 Assignments → Continue → Step 2 Special Conditions → Click Sample to edit Sample Size (2 PC).',
              }),
          },
        ],
      },
    ];

  return (
    <div className="space-y-4">
      {/* Read-Only Technician Role Notice */}
      {!canEdit && (
        <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-lg bg-[#221c12] border border-[#594422] text-xs text-[#F5C56B]">
          <Lock className="w-4 h-4 shrink-0" />
          <span>
            Quality Technician role is read-only for Sampling Procedures (QDV3 Display). Switch to{' '}
            <strong>Quality Engineer</strong> or <strong>All Roles</strong> to modify and save.
          </span>
        </div>
      )}

      {/* Authentic SAP WebGUI Frame */}
      <div className="bg-[#1c2228] border border-[#2e3742] rounded-lg overflow-hidden shadow-xl">
        {/* WebGUI Top Menu Bar */}
        <div
          ref={menuRef}
          className="px-3 py-1.5 bg-[#161c22] border-b border-[#2e3742] flex flex-wrap items-center justify-between gap-2"
        >
          <div className="flex items-center gap-0.5 flex-wrap">
            {menuDefs.map((menu) => (
              <div key={menu.id} className="relative">
                <button
                  type="button"
                  onClick={() => setOpenMenu((prev) => (prev === menu.id ? null : menu.id))}
                  className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                    openMenu === menu.id
                      ? 'bg-[#2a3440] text-white'
                      : 'text-[#C8D1DB] hover:bg-[#232b34] hover:text-white'
                  }`}
                >
                  {menu.label}
                </button>
                {openMenu === menu.id && (
                  <div className="absolute left-0 mt-1 w-72 bg-[#1c2228] border border-[#3a4654] rounded-md shadow-2xl py-1 z-40">
                    {menu.items.map((item, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setOpenMenu(null);
                          item.onClick();
                        }}
                        className="w-full px-3 py-1.5 text-left text-xs text-[#DCE2E8] hover:bg-[#0070F2]/25 hover:text-white transition-colors"
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
            <button
              type="button"
              onClick={() => navigateTo({ route: 'launchpad' })}
              className="px-2.5 py-1 rounded text-xs font-medium text-[#C8D1DB] hover:bg-[#232b34] hover:text-white transition-colors"
            >
              Exit
            </button>
          </div>

          <div className="flex items-center gap-2 text-[11px] font-mono-num text-[#8FA3B8]">
            <span>{isNewMode ? 'QDV1' : 'QDV2'}</span>
            <span className="text-[#4a5968]">|</span>
            <span>#SamplingProcedure-change?sap-ui-tech-hint=GUI</span>
          </div>
        </div>

        {/* WebGUI Screen Title + Step Indicator */}
        <div className="px-5 py-3 bg-[#1f262e] border-b border-[#2e3742] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <FlaskConical className="w-4 h-4 text-[#4db1ff]" />
            <h1 className="text-base font-semibold text-white">{screenTitle}</h1>
          </div>

          {/* Step Path Pills (non-invasive breadcrumb strip) */}
          <div className="flex items-center gap-1.5 text-xs">
            <button
              type="button"
              onClick={() => setStage('initial')}
              className={`px-2.5 py-1 rounded border transition-colors ${
                stage === 'initial'
                  ? 'bg-[#0070F2]/20 border-[#4db1ff] text-[#4db1ff] font-medium'
                  : 'bg-[#161c22] border-[#2e3742] text-[#98A6B5] hover:text-white'
              }`}
            >
              Initial Screen
            </button>
            <ChevronRight className="w-3.5 h-3.5 text-[#58687A]" />
            <button
              type="button"
              disabled={!draft}
              onClick={() => draft && setStage('assignments')}
              className={`px-2.5 py-1 rounded border transition-colors ${
                stage === 'assignments'
                  ? 'bg-[#0070F2]/20 border-[#4db1ff] text-[#4db1ff] font-medium'
                  : draft
                  ? 'bg-[#161c22] border-[#2e3742] text-[#98A6B5] hover:text-white'
                  : 'bg-[#161c22]/50 border-[#252e38] text-[#58687A] cursor-not-allowed'
              }`}
            >
              1. Assignments
            </button>
            <ChevronRight className="w-3.5 h-3.5 text-[#58687A]" />
            <button
              type="button"
              disabled={!draft}
              onClick={() => draft && setStage('conditions')}
              className={`px-2.5 py-1 rounded border transition-colors ${
                stage === 'conditions'
                  ? 'bg-[#0070F2]/20 border-[#4db1ff] text-[#4db1ff] font-medium'
                  : draft
                  ? 'bg-[#161c22] border-[#2e3742] text-[#98A6B5] hover:text-white'
                  : 'bg-[#161c22]/50 border-[#252e38] text-[#58687A] cursor-not-allowed'
              }`}
            >
              2. Special Conditions
            </button>
          </div>
        </div>

        {/* ================================================================= */}
        {/* STAGE 0: INITIAL SCREEN                                           */}
        {/* ================================================================= */}
        {stage === 'initial' && (
          <div>
            {/* Sub-toolbar */}
            <div className="px-5 py-2 bg-[#181e24] border-b border-[#2e3742] flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleOpenProcedure()}
                className="px-3 py-1 rounded bg-[#232b34] hover:bg-[#2c3642] border border-[#3a4654] text-xs font-medium text-white transition-colors"
              >
                Continue (Enter)
              </button>
              {canEdit && (
                <button
                  type="button"
                  onClick={() => setCreateModalOpen(true)}
                  className="px-3 py-1 rounded bg-[#232b34] hover:bg-[#2c3642] border border-[#3a4654] text-xs font-medium text-[#DCE2E8] hover:text-white inline-flex items-center gap-1.5 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5 text-[#4db1ff]" />
                  <span>Create Sampling Procedure (QDV1)</span>
                </button>
              )}
            </div>

            <div className="p-6 space-y-6">
              {/* SAP Initial Screen Selection Box */}
              <div className="max-w-2xl bg-[#161c22] border border-[#2e3742] rounded-md p-5 space-y-4">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#98A6B5] border-b border-[#2e3742] pb-2">
                  Sampling Procedure Selection
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-[200px_1fr] items-center gap-3">
                  <label
                    htmlFor="sp-initial-input"
                    className="text-xs text-[#C8D1DB] sm:text-right"
                  >
                    Sampling Procedure <span className="text-[#FF5C77]">*</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1 max-w-xs">
                      <input
                        id="sp-initial-input"
                        type="text"
                        value={procCodeInput}
                        onChange={(e) => setProcCodeInput(e.target.value.toUpperCase())}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleOpenProcedure();
                          if (e.key === 'F4') {
                            e.preventDefault();
                            setF4Open(true);
                          }
                        }}
                        placeholder="e.g. Z_TEST_1"
                        className="w-full h-8 pl-2.5 pr-8 rounded bg-[#12171c] border border-[#3a4654] focus:border-[#4db1ff] focus:outline-none text-xs font-mono-num text-white"
                      />
                      <button
                        type="button"
                        onClick={() => setF4Open(true)}
                        title="F4 Value Help — Sampling Procedures"
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1 rounded text-[#4db1ff] hover:bg-[#232b34]"
                      >
                        <Search className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <span className="text-xs text-[#8FA3B8] truncate">
                      {samplingProcedures.find(
                        (s) => s.code.toUpperCase() === procCodeInput.trim().toUpperCase()
                      )?.description || ''}
                    </span>
                  </div>
                </div>
              </div>

              {/* Quick Access Reference Table of Plant Sampling Procedures */}
              <div className="bg-[#161c22] border border-[#2e3742] rounded-md overflow-hidden">
                <div className="px-4 py-2.5 border-b border-[#2e3742] flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#C8D1DB]">
                    Available Sampling Procedures ({samplingProcedures.length}) — Double-click or
                    select to open
                  </span>
                  <span className="text-[11px] text-[#8FA3B8]">
                    Press F4 or click any row
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#1c2228] border-b border-[#2e3742] text-[#98A6B5]">
                        <th className="py-2 px-3.5 font-medium">Sampling Procedure</th>
                        <th className="py-2 px-3.5 font-medium">Short Text</th>
                        <th className="py-2 px-3.5 font-medium">Sampling Type</th>
                        <th className="py-2 px-3.5 font-medium">Valuation Mode</th>
                        <th className="py-2 px-3.5 font-medium text-right">Sample Size</th>
                        <th className="py-2 px-3.5 font-medium text-center">Used in Plan</th>
                        <th className="py-2 px-3.5 font-medium text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#252e38]">
                      {samplingProcedures.map((sp) => {
                        const isSelected =
                          sp.code.toUpperCase() === procCodeInput.trim().toUpperCase();
                        return (
                          <tr
                            key={sp.id}
                            onClick={() => setProcCodeInput(sp.code)}
                            onDoubleClick={() => handleOpenProcedure(sp.code)}
                            className={`cursor-pointer transition-colors ${
                              isSelected ? 'bg-[#0070F2]/15' : 'hover:bg-[#1f2730]'
                            }`}
                          >
                            <td className="py-2.5 px-3.5 font-mono-num font-semibold text-[#4db1ff]">
                              {sp.code}
                            </td>
                            <td className="py-2.5 px-3.5 text-white">{sp.description}</td>
                            <td className="py-2.5 px-3.5 text-[#DCE2E8]">{sp.samplingType}</td>
                            <td className="py-2.5 px-3.5 text-[#C8D1DB]">{sp.valuationMode}</td>
                            <td className="py-2.5 px-3.5 text-right font-mono-num text-white">
                              {sp.sampleSize} {sp.uom}
                            </td>
                            <td className="py-2.5 px-3.5 text-center">
                              <input
                                type="checkbox"
                                checked={!!sp.usedInInspectionPlan}
                                readOnly
                                className="accent-[#4db1ff] pointer-events-none"
                              />
                            </td>
                            <td className="py-2.5 px-3.5 text-right">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleOpenProcedure(sp.code);
                                }}
                                className="px-2.5 py-1 rounded bg-[#232b34] hover:bg-[#0070F2] border border-[#3a4654] hover:border-[#0070F2] text-[11px] font-medium text-white transition-colors"
                              >
                                Change
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Footer Bar */}
            <div className="px-5 py-3 bg-[#161c22] border-t border-[#2e3742] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => handleOpenProcedure()}
                className="px-4 py-1.5 rounded bg-[#0070F2] hover:bg-[#1B80F5] text-white text-xs font-medium transition-colors"
              >
                Continue
              </button>
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* STAGE 1: ASSIGNMENTS                                              */}
        {/* ================================================================= */}
        {stage === 'assignments' && draft && (
          <div>
            {/* WebGUI Step 1 Toolbar */}
            <div className="px-5 py-2 bg-[#181e24] border-b border-[#2e3742] flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleContinueToConditions}
                className="px-3 py-1 rounded bg-[#0070F2] hover:bg-[#1B80F5] text-white text-xs font-medium transition-colors"
              >
                Continue
              </button>
              <button
                type="button"
                onClick={() => setAdminModalOpen(true)}
                className="px-3 py-1 rounded bg-[#232b34] hover:bg-[#2c3642] border border-[#3a4654] text-xs font-medium text-[#DCE2E8] hover:text-white inline-flex items-center gap-1.5 transition-colors"
              >
                <Clock className="w-3.5 h-3.5 text-[#4db1ff]" />
                <span>Administrative Data</span>
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Header Identity Strip */}
              <div className="bg-[#161c22] border border-[#2e3742] rounded-md p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="grid grid-cols-[140px_1fr] items-center gap-2">
                  <span className="text-xs text-[#98A6B5]">Sampling Procedure</span>
                  <input
                    type="text"
                    value={draft.code}
                    readOnly
                    className="h-8 px-2.5 rounded bg-[#12171c] border border-[#2e3742] text-xs font-mono-num font-semibold text-[#4db1ff]"
                  />
                </div>
                <div className="grid grid-cols-[120px_1fr] items-center gap-2">
                  <label htmlFor="sp-short-text" className="text-xs text-[#98A6B5]">
                    Short Text
                  </label>
                  <input
                    id="sp-short-text"
                    type="text"
                    value={draft.description}
                    disabled={!canEdit}
                    onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                    className="h-8 px-2.5 rounded bg-[#12171c] border border-[#3a4654] focus:border-[#4db1ff] focus:outline-none text-xs text-white disabled:opacity-65"
                  />
                </div>
              </div>

              {/* Section 1: Assignments */}
              <div className="bg-[#161c22] border border-[#2e3742] rounded-md p-5 space-y-4">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#98A6B5] border-b border-[#2e3742] pb-2">
                  Assignments
                </div>
                <div className="max-w-2xl space-y-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-[180px_1fr] items-center gap-3">
                    <label
                      htmlFor="sp-sampling-type"
                      className="text-xs text-[#C8D1DB] sm:text-right"
                    >
                      Sampling Type <span className="text-[#FF5C77]">*</span>
                    </label>
                    <select
                      id="sp-sampling-type"
                      value={draft.samplingType}
                      disabled={!canEdit}
                      onChange={(e) => {
                        const nextType = e.target.value;
                        const nextRule =
                          nextType === '100% inspection'
                            ? '20 100% inspection'
                            : nextType === 'Use sampling scheme'
                            ? '30 Use sampling scheme'
                            : nextType === 'Percentage sample'
                            ? '40 Percentage sample'
                            : '10 Fixed sample';
                        setDraft({
                          ...draft,
                          samplingType: nextType,
                          determinationRule: nextRule,
                        });
                      }}
                      className="h-8 px-2.5 rounded bg-[#12171c] border border-[#3a4654] focus:border-[#4db1ff] focus:outline-none text-xs text-white disabled:opacity-65"
                    >
                      {SAMPLING_TYPES.map((st) => (
                        <option key={st} value={st} className="bg-[#1c2228]">
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-[180px_1fr] items-center gap-3">
                    <label
                      htmlFor="sp-val-mode"
                      className="text-xs text-[#C8D1DB] sm:text-right"
                    >
                      Valuation Mode <span className="text-[#FF5C77]">*</span>
                    </label>
                    <select
                      id="sp-val-mode"
                      value={draft.valuationMode}
                      disabled={!canEdit}
                      onChange={(e) => setDraft({ ...draft, valuationMode: e.target.value })}
                      className="h-8 px-2.5 rounded bg-[#12171c] border border-[#3a4654] focus:border-[#4db1ff] focus:outline-none text-xs text-white disabled:opacity-65"
                    >
                      {VALUATION_MODES.map((vm) => (
                        <option key={vm} value={vm} className="bg-[#1c2228]">
                          {vm}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Section 2: Inspection Points & Section 3: Usage Indicators */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Inspection Points */}
                <div className="bg-[#161c22] border border-[#2e3742] rounded-md p-5 space-y-3">
                  <div className="text-xs font-semibold uppercase tracking-wider text-[#98A6B5] border-b border-[#2e3742] pb-2">
                    Inspection Points
                  </div>
                  <div className="space-y-2.5 pt-1">
                    <label className="flex items-center gap-2.5 text-xs text-white cursor-pointer">
                      <input
                        type="radio"
                        name="insp-points"
                        checked={draft.inspectionPoints === 'Without Inspection Points'}
                        disabled={!canEdit}
                        onChange={() =>
                          setDraft({ ...draft, inspectionPoints: 'Without Inspection Points' })
                        }
                        className="accent-[#4db1ff]"
                      />
                      <span>Without Inspection Points</span>
                    </label>
                    <label className="flex items-center gap-2.5 text-xs text-[#C8D1DB] cursor-pointer">
                      <input
                        type="radio"
                        name="insp-points"
                        checked={draft.inspectionPoints !== 'Without Inspection Points'}
                        disabled={!canEdit}
                        onChange={() => setDraft({ ...draft, inspectionPoints: 'Others' })}
                        className="accent-[#4db1ff]"
                      />
                      <span>Others (Free / Production / Plant Maintenance)</span>
                    </label>
                  </div>
                </div>

                {/* Usage Indicators */}
                <div className="bg-[#161c22] border border-[#2e3742] rounded-md p-5 space-y-3">
                  <div className="text-xs font-semibold uppercase tracking-wider text-[#98A6B5] border-b border-[#2e3742] pb-2">
                    Usage Indicators
                  </div>
                  <div className="space-y-2.5 pt-1">
                    <label className="flex items-center gap-2.5 text-xs text-[#C8D1DB] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={!!draft.usageBlocked}
                        disabled={!canEdit}
                        onChange={(e) => setDraft({ ...draft, usageBlocked: e.target.checked })}
                        className="accent-[#4db1ff]"
                      />
                      <span>Usage Blocked</span>
                    </label>
                    <label className="flex items-center gap-2.5 text-xs text-white">
                      <input
                        type="checkbox"
                        checked={!!draft.usedInInspectionPlan}
                        readOnly
                        className="accent-[#4db1ff] pointer-events-none"
                      />
                      <span>Used in Inspection Plan</span>
                      <span className="text-[11px] text-[#8FA3B8] font-mono-num">
                        (System Indicator)
                      </span>
                    </label>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer Bar */}
            <div className="px-5 py-3 bg-[#161c22] border-t border-[#2e3742] flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleCancelToInitial}
                className="px-3.5 py-1.5 rounded bg-[#232b34] hover:bg-[#2c3642] border border-[#3a4654] text-xs font-medium text-[#DCE2E8] transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleContinueToConditions}
                className="px-4 py-1.5 rounded bg-[#0070F2] hover:bg-[#1B80F5] text-white text-xs font-medium transition-colors"
              >
                Continue
              </button>
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* STAGE 2: SPECIAL CONDITIONS + SAMPLE POPUP TRIGGER                */}
        {/* ================================================================= */}
        {stage === 'conditions' && draft && (
          <div>
            {/* WebGUI Step 2 Toolbar */}
            <div className="px-5 py-2 bg-[#181e24] border-b border-[#2e3742] flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleOpenSamplePopup}
                className="px-3.5 py-1 rounded bg-[#0070F2] hover:bg-[#1B80F5] text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors shadow-sm"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Sample</span>
              </button>
              <button
                type="button"
                onClick={() => setAdminModalOpen(true)}
                className="px-3 py-1 rounded bg-[#232b34] hover:bg-[#2c3642] border border-[#3a4654] text-xs font-medium text-[#DCE2E8] hover:text-white inline-flex items-center gap-1.5 transition-colors"
              >
                <Clock className="w-3.5 h-3.5 text-[#4db1ff]" />
                <span>Administrative Data</span>
              </button>
              <button
                type="button"
                onClick={() => setStage('assignments')}
                className="px-3 py-1 rounded bg-[#232b34] hover:bg-[#2c3642] border border-[#3a4654] text-xs font-medium text-[#C8D1DB] hover:text-white transition-colors"
              >
                Back to Assignments
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Header Identity Strip */}
              <div className="bg-[#161c22] border border-[#2e3742] rounded-md p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="grid grid-cols-[140px_1fr] items-center gap-2">
                  <span className="text-xs text-[#98A6B5]">Sampling Procedure</span>
                  <input
                    type="text"
                    value={draft.code}
                    readOnly
                    className="h-8 px-2.5 rounded bg-[#12171c] border border-[#2e3742] text-xs font-mono-num font-semibold text-[#4db1ff]"
                  />
                </div>
                <div className="grid grid-cols-[120px_1fr] items-center gap-2">
                  <span className="text-xs text-[#98A6B5]">Short Text</span>
                  <input
                    type="text"
                    value={draft.description}
                    disabled={!canEdit}
                    onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                    className="h-8 px-2.5 rounded bg-[#12171c] border border-[#3a4654] focus:border-[#4db1ff] focus:outline-none text-xs text-white disabled:opacity-65"
                  />
                </div>
              </div>

              {/* Section 1: Assignments */}
              <div className="bg-[#161c22] border border-[#2e3742] rounded-md p-5 space-y-4">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#98A6B5] border-b border-[#2e3742] pb-2">
                  Assignments
                </div>
                <div className="max-w-2xl space-y-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-[180px_1fr] items-center gap-3">
                    <span className="text-xs text-[#C8D1DB] sm:text-right">Sampling Type</span>
                    <input
                      type="text"
                      value={draft.samplingType}
                      readOnly
                      className="h-8 px-2.5 rounded bg-[#12171c]/80 border border-[#2e3742] text-xs text-[#DCE2E8]"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-[180px_1fr] items-center gap-3">
                    <span className="text-xs text-[#C8D1DB] sm:text-right">Valuation Mode</span>
                    <input
                      type="text"
                      value={draft.valuationMode}
                      readOnly
                      className="h-8 px-2.5 rounded bg-[#12171c]/80 border border-[#2e3742] text-xs text-[#DCE2E8]"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-[180px_1fr] items-center gap-3">
                    <label
                      htmlFor="sp-control-chart"
                      className="text-xs text-[#C8D1DB] sm:text-right"
                    >
                      Control Chart Type
                    </label>
                    <select
                      id="sp-control-chart"
                      value={draft.controlChartType || ''}
                      disabled={!canEdit}
                      onChange={(e) => setDraft({ ...draft, controlChartType: e.target.value })}
                      className="h-8 px-2.5 rounded bg-[#12171c] border border-[#3a4654] focus:border-[#4db1ff] focus:outline-none text-xs text-white disabled:opacity-65"
                    >
                      {CONTROL_CHART_TYPES.map((cc) => (
                        <option key={cc} value={cc} className="bg-[#1c2228]">
                          {cc || '— (None)'}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-[180px_1fr] items-center gap-3">
                    <label
                      htmlFor="sp-det-rule"
                      className="text-xs text-[#C8D1DB] sm:text-right"
                    >
                      Determination Rule
                    </label>
                    <select
                      id="sp-det-rule"
                      value={draft.determinationRule || '10 Fixed sample'}
                      disabled={!canEdit}
                      onChange={(e) => setDraft({ ...draft, determinationRule: e.target.value })}
                      className="h-8 px-2.5 rounded bg-[#12171c] border border-[#3a4654] focus:border-[#4db1ff] focus:outline-none text-xs text-white disabled:opacity-65"
                    >
                      {DETERMINATION_RULES.map((dr) => (
                        <option key={dr} value={dr} className="bg-[#1c2228]">
                          {dr}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Section 2: Special Indicators + Current Fixed Sample Summary */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="bg-[#161c22] border border-[#2e3742] rounded-md p-5 space-y-3">
                  <div className="text-xs font-semibold uppercase tracking-wider text-[#98A6B5] border-b border-[#2e3742] pb-2">
                    Special Indicators
                  </div>
                  <label className="flex items-center gap-2.5 text-xs text-[#C8D1DB] cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={!!draft.noStageChange}
                      disabled={!canEdit}
                      onChange={(e) => setDraft({ ...draft, noStageChange: e.target.checked })}
                      className="accent-[#4db1ff]"
                    />
                    <span>No Stage Change</span>
                  </label>
                </div>

                {/* Live Fixed Sample Summary Card */}
                <div className="bg-[#161c22] border border-[#2e3742] rounded-md p-5 flex items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="text-xs font-semibold text-white">
                      Fixed Sample, Attributive Parameters
                    </div>
                    <div className="text-xs text-[#98A6B5]">
                      Sample Size:{' '}
                      <span className="font-mono-num text-[#4db1ff] font-semibold">
                        {draft.sampleSize} {draft.uom}
                      </span>{' '}
                      · Acceptance Number:{' '}
                      <span className="font-mono-num text-white font-semibold">
                        {draft.acceptanceNumber}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleOpenSamplePopup}
                    className="px-3 py-1.5 rounded bg-[#232b34] hover:bg-[#2c3642] border border-[#4db1ff]/50 text-xs font-medium text-[#4db1ff] shrink-0 transition-colors"
                  >
                    Open Sample Popup
                  </button>
                </div>
              </div>
            </div>

            {/* Footer Bar */}
            <div className="px-5 py-3 bg-[#161c22] border-t border-[#2e3742] flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleCancelToInitial}
                className="px-3.5 py-1.5 rounded bg-[#232b34] hover:bg-[#2c3642] border border-[#3a4654] text-xs font-medium text-[#DCE2E8] transition-colors"
              >
                Cancel
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={!canEdit}
                  className="px-4 py-1.5 rounded bg-[#0070F2] hover:bg-[#1B80F5] disabled:opacity-50 text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* WebGUI Bottom Status Bar */}
        <div className="px-4 py-2 bg-[#14191f] border-t border-[#2e3742] flex items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-2 text-[#C8D1DB] min-w-0">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#36D399] shrink-0" />
            <span className="truncate">{statusMessage}</span>
          </div>
          <div className="font-mono-num text-[11px] text-[#7B8E9F] shrink-0">
            PBSS / Plant 1100 · INS
          </div>
        </div>
      </div>

      {/* =================================================================== */}
      {/* MODAL 1: F4 VALUE HELP FOR SAMPLING PROCEDURE                       */}
      {/* =================================================================== */}
      {f4Open && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-[#1c2228] border border-[#3a4654] rounded-lg shadow-2xl overflow-hidden">
            <div className="px-4 py-3 bg-[#161c22] border-b border-[#2e3742] flex items-center justify-between">
              <div className="text-sm font-semibold text-white">
                Sampling Procedure (1) — Value Help (F4)
              </div>
              <button
                type="button"
                onClick={() => setF4Open(false)}
                className="text-[#98A6B5] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#8FA3B8] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={f4Search}
                  onChange={(e) => setF4Search(e.target.value)}
                  placeholder="Filter by code, description, or sampling type..."
                  className="w-full h-8 pl-8 pr-3 rounded bg-[#12171c] border border-[#3a4654] focus:border-[#4db1ff] focus:outline-none text-xs text-white"
                />
              </div>
              <div className="max-h-72 overflow-y-auto border border-[#2e3742] rounded">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#161c22] border-b border-[#2e3742] text-[#98A6B5]">
                      <th className="py-2 px-3">Sampling Procedure</th>
                      <th className="py-2 px-3">Short Text</th>
                      <th className="py-2 px-3">Sampling Type</th>
                      <th className="py-2 px-3 text-right">Sample</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#252e38]">
                    {f4Filtered.map((sp) => (
                      <tr
                        key={sp.id}
                        onClick={() => {
                          setProcCodeInput(sp.code);
                          setF4Open(false);
                        }}
                        className="hover:bg-[#0070F2]/20 cursor-pointer"
                      >
                        <td className="py-2 px-3 font-mono-num font-semibold text-[#4db1ff]">
                          {sp.code}
                        </td>
                        <td className="py-2 px-3 text-white">{sp.description}</td>
                        <td className="py-2 px-3 text-[#C8D1DB]">{sp.samplingType}</td>
                        <td className="py-2 px-3 text-right font-mono-num text-[#DCE2E8]">
                          {sp.sampleSize} {sp.uom}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="px-4 py-2.5 bg-[#161c22] border-t border-[#2e3742] flex justify-end">
              <button
                type="button"
                onClick={() => setF4Open(false)}
                className="px-3.5 py-1.5 rounded bg-[#232b34] hover:bg-[#2c3642] border border-[#3a4654] text-xs text-white"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL 2: FIXED SAMPLE, ATTRIBUTIVE (SAMPLE BUTTON POPUP)            */}
      {/* =================================================================== */}
      {sampleModalOpen && draft && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4">
          <form
            onSubmit={handleApplySamplePopup}
            className="w-full max-w-md bg-[#1c2228] border border-[#3a4654] rounded-lg shadow-2xl overflow-hidden"
          >
            <div className="px-4 py-3 bg-[#161c22] border-b border-[#2e3742] flex items-center justify-between">
              <div className="text-sm font-semibold text-white">Fixed Sample, Attributive</div>
              <button
                type="button"
                onClick={() => setSampleModalOpen(false)}
                className="text-[#98A6B5] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {/* Sampling Procedure Header */}
              <div className="grid grid-cols-[135px_1fr] items-center gap-2">
                <span className="text-xs text-[#98A6B5]">Sampling Procedure</span>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-1 rounded bg-[#12171c] border border-[#2e3742] font-mono-num text-xs font-semibold text-[#4db1ff]">
                    {draft.code}
                  </span>
                  <span className="text-xs text-[#C8D1DB] truncate">{draft.description}</span>
                </div>
              </div>

              {/* Sampling plan Group Box */}
              <div className="bg-[#161c22] border border-[#2e3742] rounded-md p-4 space-y-3.5">
                <div className="text-xs font-semibold text-[#98A6B5] border-b border-[#2e3742] pb-1.5">
                  Sampling plan
                </div>

                <div className="grid grid-cols-[135px_1fr] items-center gap-2">
                  <label htmlFor="popup-sample-size" className="text-xs text-[#DCE2E8]">
                    Sample Size <span className="text-[#FF5C77]">*</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      id="popup-sample-size"
                      type="number"
                      min={1}
                      required
                      disabled={!canEdit}
                      value={sampleSizeInput}
                      onChange={(e) => setSampleSizeInput(e.target.value)}
                      className="w-28 h-8 px-2.5 rounded bg-[#12171c] border border-[#3a4654] focus:border-[#4db1ff] focus:outline-none text-xs font-mono-num text-white text-right disabled:opacity-65"
                    />
                    <span className="text-xs font-mono-num text-[#98A6B5]">{draft.uom}</span>
                  </div>
                </div>

                <div className="grid grid-cols-[135px_1fr] items-center gap-2">
                  <label htmlFor="popup-acc-no" className="text-xs text-[#DCE2E8]">
                    Acceptance Number
                  </label>
                  <input
                    id="popup-acc-no"
                    type="number"
                    min={0}
                    disabled={!canEdit}
                    value={acceptanceInput}
                    onChange={(e) => setAcceptanceInput(e.target.value)}
                    className="w-28 h-8 px-2.5 rounded bg-[#12171c] border border-[#3a4654] focus:border-[#4db1ff] focus:outline-none text-xs font-mono-num text-white text-right disabled:opacity-65"
                  />
                </div>
              </div>
            </div>

            <div className="px-4 py-3 bg-[#161c22] border-t border-[#2e3742] flex items-center justify-end gap-2">
              <button
                type="submit"
                disabled={!canEdit}
                className="px-4 py-1.5 rounded bg-[#0070F2] hover:bg-[#1B80F5] disabled:opacity-50 text-white text-xs font-medium"
              >
                Continue
              </button>
              <button
                type="button"
                onClick={() => setSampleModalOpen(false)}
                className="px-3.5 py-1.5 rounded bg-[#232b34] hover:bg-[#2c3642] border border-[#3a4654] text-xs text-[#DCE2E8]"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL 3: ADMINISTRATIVE DATA                                        */}
      {/* =================================================================== */}
      {adminModalOpen && draft && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#1c2228] border border-[#3a4654] rounded-lg shadow-2xl overflow-hidden">
            <div className="px-4 py-3 bg-[#161c22] border-b border-[#2e3742] flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <Info className="w-4 h-4 text-[#4db1ff]" />
                <span>Administrative Data — {draft.code}</span>
              </div>
              <button
                type="button"
                onClick={() => setAdminModalOpen(false)}
                className="text-[#98A6B5] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3 bg-[#161c22] border border-[#2e3742] rounded p-3.5">
                <div>
                  <div className="text-[#8FA3B8]">Created By</div>
                  <div className="font-mono-num text-white mt-0.5">{draft.createdBy}</div>
                </div>
                <div>
                  <div className="text-[#8FA3B8]">Created On</div>
                  <div className="font-mono-num text-white mt-0.5">{fmtDate(draft.createdOn)}</div>
                </div>
                <div>
                  <div className="text-[#8FA3B8]">Changed By</div>
                  <div className="font-mono-num text-white mt-0.5">
                    {draft.changedBy || draft.createdBy}
                  </div>
                </div>
                <div>
                  <div className="text-[#8FA3B8]">Changed On</div>
                  <div className="font-mono-num text-white mt-0.5">
                    {fmtDate(draft.changedOn || draft.createdOn)}
                  </div>
                </div>
              </div>
            </div>
            <div className="px-4 py-2.5 bg-[#161c22] border-t border-[#2e3742] flex justify-end">
              <button
                type="button"
                onClick={() => setAdminModalOpen(false)}
                className="px-4 py-1.5 rounded bg-[#0070F2] hover:bg-[#1B80F5] text-white text-xs font-medium"
              >
                Continue
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL 4: CREATE SAMPLING PROCEDURE (QDV1)                           */}
      {/* =================================================================== */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4">
          <form
            onSubmit={handleStartCreate}
            className="w-full max-w-md bg-[#1c2228] border border-[#3a4654] rounded-lg shadow-2xl overflow-hidden"
          >
            <div className="px-4 py-3 bg-[#161c22] border-b border-[#2e3742] flex items-center justify-between">
              <div className="text-sm font-semibold text-white">
                Create Sampling Procedure: Initial Screen (QDV1)
              </div>
              <button
                type="button"
                onClick={() => setCreateModalOpen(false)}
                className="text-[#98A6B5] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3.5 text-xs">
              <div>
                <label className="block text-[#C8D1DB] mb-1">
                  Sampling Procedure Code <span className="text-[#FF5C77]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={newCodeInput}
                  onChange={(e) => setNewCodeInput(e.target.value.toUpperCase())}
                  placeholder="e.g. Z_PM_05"
                  className="w-full h-8 px-2.5 rounded bg-[#12171c] border border-[#3a4654] focus:border-[#4db1ff] focus:outline-none font-mono-num text-white"
                />
              </div>
              <div>
                <label className="block text-[#C8D1DB] mb-1">Short Text</label>
                <input
                  type="text"
                  value={newDescInput}
                  onChange={(e) => setNewDescInput(e.target.value)}
                  placeholder="e.g. Packaging Fixed Sample (5 PC)"
                  className="w-full h-8 px-2.5 rounded bg-[#12171c] border border-[#3a4654] focus:border-[#4db1ff] focus:outline-none text-white"
                />
              </div>
            </div>
            <div className="px-4 py-3 bg-[#161c22] border-t border-[#2e3742] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreateModalOpen(false)}
                className="px-3.5 py-1.5 rounded bg-[#232b34] border border-[#3a4654] text-xs text-[#DCE2E8]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded bg-[#0070F2] hover:bg-[#1B80F5] text-white text-xs font-medium"
              >
                Continue
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
