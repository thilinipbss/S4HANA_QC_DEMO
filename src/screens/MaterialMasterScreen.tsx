import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  Lock,
  Save,
  SlidersHorizontal,
  Unlock,
  X,
} from 'lucide-react';
import { InspectionSetupModal } from '../components/mm02/InspectionSetupModal';
import { OrgLevelsModal } from '../components/mm02/OrgLevelsModal';
import { SelectViewsModal } from '../components/mm02/SelectViewsModal';
import { useQM } from '../context/QMContext';
import { PLANT_VALUE_HELP_RESULTS, SAP_MATERIAL_VIEWS } from '../data/initialData';
import { MaterialQMData } from '../types/qm';

const MM02_TABS = [
  'Purchase order text',
  'MRP 1',
  'MRP 2',
  'MRP 3',
  'MRP 4',
  'Advanced Planning',
  'Extended SPP',
  'Plant data / stor. 1',
  'Plant data / stor. 2',
  'Quality management',
  'Accounting 1',
  'Accounting 2',
] as const;

type MM02TabName = (typeof MM02_TABS)[number];

export const MaterialMasterScreen: React.FC = () => {
  const {
    materialQM,
    updateMaterialQM,
    role,
    setRole,
    setBreadcrumbs,
    navigateTo,
    pushToast,
  } = useQM();

  // Workflow Stage: 'initial' (Step 1) vs 'detail' (Step 4)
  const [stage, setStage] = useState<'initial' | 'detail'>('initial');

  // Step 1 fields
  const [materialInput, setMaterialInput] = useState(materialQM.materialCode);
  const [changeNumber, setChangeNumber] = useState('');

  // Step 1, 2, 3, 5 Modals
  const [selectViewsOpen, setSelectViewsOpen] = useState(false);
  const [selectedViews, setSelectedViews] = useState<string[]>(['Quality Management']);
  const [viewSelectionOnlyOnRequest, setViewSelectionOnlyOnRequest] = useState(false);

  const [orgLevelsOpen, setOrgLevelsOpen] = useState(false);
  const [orgPlantInput, setOrgPlantInput] = useState(materialQM.plant);
  const [orgOnlyOnRequest, setOrgOnlyOnRequest] = useState(false);

  const [inspSetupOpen, setInspSetupOpen] = useState(false);
  const [additionalDataOpen, setAdditionalDataOpen] = useState(false);

  // Step 4 state
  const [activeTab, setActiveTab] = useState<MM02TabName>('Quality management');
  const [draft, setDraft] = useState<MaterialQMData>(materialQM);
  const [materialLocked, setMaterialLocked] = useState(false);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [servicesMenuOpen, setServicesMenuOpen] = useState(false);

  const menuBarRef = useRef<HTMLDivElement>(null);
  const servicesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDraft(materialQM);
  }, [materialQM]);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (menuBarRef.current && !menuBarRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
      if (servicesRef.current && !servicesRef.current.contains(e.target as Node)) {
        setServicesMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  useEffect(() => {
    if (stage === 'initial') {
      setBreadcrumbs([
        { label: 'Change Material (MM02)' },
        { label: 'Initial Screen' },
      ]);
    } else {
      setBreadcrumbs([
        {
          label: 'Change Material (MM02)',
          onClick: () => setStage('initial'),
        },
        { label: `${draft.materialCode} (${draft.materialDesc}) · Plant ${draft.plant}` },
        { label: activeTab },
      ]);
    }
  }, [stage, draft.materialCode, draft.materialDesc, draft.plant, activeTab, setBreadcrumbs]);

  const canEdit = (role === 'ALL' || role === 'ENGINEER') && !materialLocked;

  const handleToggleView = (view: string) => {
    setSelectedViews((prev) =>
      prev.includes(view) ? prev.filter((v) => v !== view) : [...prev, view]
    );
  };

  const handleEnterDetailFromOrg = () => {
    const matchedPlant = PLANT_VALUE_HELP_RESULTS.find((p) => p.plnt === orgPlantInput.trim());
    const nextPlantCode = orgPlantInput.trim() || '1100';
    const nextPlantName = matchedPlant
      ? `${matchedPlant.name} - ${matchedPlant.city}`
      : 'General Plant - Padukka';

    setDraft((prev) => ({
      ...prev,
      materialCode: materialInput.trim() || 'RM000021',
      plant: nextPlantCode,
      plantName: nextPlantName,
    }));
    setOrgLevelsOpen(false);
    setSelectViewsOpen(false);
    setActiveTab('Quality management');
    setStage('detail');
  };

  const handleDirectJumpToDetail = () => {
    setMaterialInput('RM000021');
    setOrgPlantInput('1100');
    setSelectedViews(['Quality Management']);
    setActiveTab('Quality management');
    setStage('detail');
  };

  const handleSaveMaterial = () => {
    if (!canEdit) return;
    updateMaterialQM(draft);
  };

  const handleCheckScreenData = () => {
    pushToast({
      type: 'success',
      title: `Screen check passed for ${draft.materialCode} / Plant ${draft.plant}`,
      detail: `Base UoM (${draft.baseUom}), QM Control Key (${draft.qmControlKey}), and ${
        draft.inspectionTypes.filter((t) => t.active).length
      } active inspection types verified.`,
    });
  };

  const activeInspTypesCount = draft.inspectionTypes.filter((t) => t.active).length;

  // Shared SAP WebGUI Top Menu Bar
  const webGuiMenus: { name: string; items: { label: string; action: () => void }[] }[] = [
    {
      name: 'Material',
      items: [
        { label: 'Other Material (Initial Screen)', action: () => setStage('initial') },
        { label: 'Save Material (Ctrl+S)', action: handleSaveMaterial },
        {
          label: 'Jump to Plan 4/1 (QP03)',
          action: () => navigateTo({ route: 'inspection-plans', selectedPlanId: '4/1' }),
        },
      ],
    },
    {
      name: 'Edit',
      items: [
        { label: 'Select View(s)', action: () => setSelectViewsOpen(true) },
        { label: 'Organizational Levels', action: () => setOrgLevelsOpen(true) },
        {
          label: 'Inspection Setup Data',
          action: () => {
            setStage('detail');
            setInspSetupOpen(true);
          },
        },
      ],
    },
    {
      name: 'Goto',
      items: [
        {
          label: 'Quality Management Tab',
          action: () => {
            setStage('detail');
            setActiveTab('Quality management');
          },
        },
        { label: 'Additional Data', action: () => setAdditionalDataOpen(true) },
        {
          label: 'Goods Receipt (MIGO 501)',
          action: () => navigateTo({ route: 'migo' }),
        },
      ],
    },
    {
      name: 'Defaults',
      items: [
        {
          label: 'Set Quality Management as Default View',
          action: () => {
            setSelectedViews(['Quality Management']);
            pushToast({ type: 'info', title: 'Default view saved: Quality Management' });
          },
        },
        {
          label: 'Set Plant 1100 as Default Org. Level',
          action: () => {
            setOrgPlantInput('1100');
            pushToast({ type: 'info', title: 'Default Plant saved: 1100 (Padukka)' });
          },
        },
      ],
    },
    {
      name: 'System',
      items: [
        { label: 'Check Screen Data', action: handleCheckScreenData },
        {
          label: 'Status (Perfect Business MM02)',
          action: () =>
            pushToast({
              type: 'info',
              title: 'Transaction MM02 · Program SAPLMGMM · Screen 2700',
              detail: `Active Material: ${draft.materialCode} · Plant ${draft.plant}`,
            }),
        },
      ],
    },
    {
      name: 'Help',
      items: [
        {
          label: '6-Step MM02 Walkthrough Guide',
          action: () =>
            pushToast({
              type: 'info',
              title: 'MM02 QM Setup Flow',
              detail:
                'Initial Screen → Select View(s) → Org. Levels (F4 Plant 1100) → QM Tab → Insp. Setup → + Inspection Types (13 Items).',
            }),
        },
      ],
    },
  ];

  return (
    <div className="space-y-4">
      {/* Role Segregation of Duties Notice */}
      {role === 'TECHNICIAN' && (
        <div className="bg-[#1c2228] border border-[#6E4D1B] rounded-lg px-5 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-[#F5B041]">
            <Lock className="w-4 h-4 shrink-0" />
            <span>
              <strong>Display Mode (MM03):</strong> Changing Material Master QM settings requires{' '}
              <strong>Quality Engineer</strong> or <strong>All Roles</strong> authorization.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setRole('ENGINEER')}
            className="px-3 py-1.5 rounded bg-[#263240] hover:bg-[#314052] text-xs font-medium text-[#4DB1FF] whitespace-nowrap"
          >
            Switch to Quality Engineer
          </button>
        </div>
      )}

      {/* SAP S/4HANA WebGUI Frame Container */}
      <div className="bg-[#1c2228] border border-[#2e3742] rounded-lg overflow-hidden">
        {/* Top WebGUI Menu Bar: Material | Edit | Goto | Defaults | System | Help */}
        <div
          ref={menuBarRef}
          className="px-4 py-2 bg-[#141A21] border-b border-[#2e3742] flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-1 flex-wrap">
            {webGuiMenus.map((menu) => (
              <div key={menu.name} className="relative">
                <button
                  type="button"
                  onClick={() => setOpenMenu(openMenu === menu.name ? null : menu.name)}
                  className={`px-2.5 py-1 rounded text-xs flex items-center gap-1 transition-colors whitespace-nowrap ${
                    openMenu === menu.name
                      ? 'bg-[#263240] text-white'
                      : 'text-[#C8D1DB] hover:bg-[#1E2733] hover:text-white'
                  }`}
                >
                  <span>{menu.name}</span>
                  <ChevronDown className="w-3 h-3 text-[#7F91A4]" />
                </button>
                {openMenu === menu.name && (
                  <div className="absolute left-0 mt-1 w-60 bg-[#1c2228] border border-[#394759] rounded-md shadow-2xl py-1 z-40">
                    {menu.items.map((item) => (
                      <button
                        key={item.label}
                        type="button"
                        onClick={() => {
                          item.action();
                          setOpenMenu(null);
                        }}
                        className="w-full px-3 py-2 text-left text-xs text-[#DCE2E8] hover:bg-[#0070F2]/20 hover:text-white transition-colors"
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Toggleable Step Indicator & Quick Jump */}
          <div className="flex items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => setStage('initial')}
              className={`px-2.5 py-1 rounded transition-colors whitespace-nowrap ${
                stage === 'initial'
                  ? 'bg-[#0070F2] text-white font-medium'
                  : 'text-[#98A6B5] hover:text-white hover:bg-[#222C38]'
              }`}
            >
              Change Material (Initial Screen)
            </button>
            <button
              type="button"
              onClick={handleDirectJumpToDetail}
              className={`px-2.5 py-1 rounded transition-colors whitespace-nowrap ${
                stage === 'detail'
                  ? 'bg-[#0070F2] text-white font-medium'
                  : 'text-[#98A6B5] hover:text-white hover:bg-[#222C38]'
              }`}
            >
              RM000021 · Plant 1100 QM Tab
            </button>
          </div>
        </div>

        {/* ============================================================
            STEP 1: CHANGE MATERIAL (INITIAL SCREEN)
           ============================================================ */}
        {stage === 'initial' && (
          <div>
            {/* Screen Title & Sub-buttons */}
            <div className="px-6 py-4 bg-[#161c22] border-b border-[#2e3742] flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-lg font-semibold text-white">
                  Change Material (Initial Screen)
                </h1>
                <p className="text-xs text-[#98A6B5] mt-0.5">
                  Transaction MM02 · Step 1 of 6 — Press Enter or click Select View(s) to proceed through View & Organizational Level selection
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectViewsOpen(true)}
                  className="h-8 px-3.5 rounded bg-[#0070F2] hover:bg-[#1B80F5] text-white text-xs font-medium whitespace-nowrap"
                >
                  Select View(s)
                </button>
                <button
                  type="button"
                  onClick={() => setOrgLevelsOpen(true)}
                  className="h-8 px-3 rounded border border-[#394759] hover:bg-[#242F3D] text-xs text-white whitespace-nowrap"
                >
                  Org. Levels
                </button>
                <button
                  type="button"
                  onClick={handleDirectJumpToDetail}
                  className="h-8 px-3 rounded border border-[#394759] hover:bg-[#242F3D] text-xs text-[#DCE2E8] whitespace-nowrap"
                >
                  Data
                </button>
              </div>
            </div>

            {/* Initial Screen Form */}
            <div className="p-6 space-y-6">
              <div className="max-w-xl bg-[#161c22] border border-[#2e3742] rounded-md p-6 space-y-4">
                <div className="grid grid-cols-12 items-center gap-3">
                  <label
                    htmlFor="mm02-material-input"
                    className="col-span-4 text-xs font-medium text-[#DCE2E8]"
                  >
                    Material:<span className="text-[#FF5C77] ml-0.5">*</span>
                  </label>
                  <div className="col-span-8 flex items-center gap-2">
                    <input
                      id="mm02-material-input"
                      type="text"
                      value={materialInput}
                      onChange={(e) => setMaterialInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && materialInput.trim()) {
                          setSelectViewsOpen(true);
                        }
                      }}
                      className="w-52 h-9 px-3 rounded bg-[#12171c] border border-[#394759] font-mono-num text-sm text-white focus:border-[#4DB1FF] focus:outline-none"
                    />
                    <span className="text-xs text-[#98A6B5]">
                      {materialInput.toUpperCase() === 'RM000021' ? 'LDPE (Raw materials)' : ''}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-12 items-center gap-3">
                  <label
                    htmlFor="mm02-change-no"
                    className="col-span-4 text-xs font-medium text-[#DCE2E8]"
                  >
                    Change Number:
                  </label>
                  <div className="col-span-8">
                    <input
                      id="mm02-change-no"
                      type="text"
                      value={changeNumber}
                      onChange={(e) => setChangeNumber(e.target.value)}
                      placeholder="Optional ECN"
                      className="w-52 h-9 px-3 rounded bg-[#12171c] border border-[#324050] font-mono-num text-sm text-white placeholder-[#68788A] focus:border-[#4DB1FF] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-[#25303D] flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-[#8FA3B8]">
                    Press <strong className="text-[#DCE2E8]">Enter</strong> inside Material field or click <strong className="text-[#4DB1FF]">Select View(s)</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectViewsOpen(true)}
                    className="px-4 py-2 rounded bg-[#0070F2] hover:bg-[#1B80F5] text-white text-xs font-medium whitespace-nowrap"
                  >
                    Continue to Select View(s) →
                  </button>
                </div>
              </div>

              {/* Clean Guided 6-Step Overview Strip */}
              <div className="border-t border-[#2e3742] pt-5">
                <div className="text-xs font-semibold text-[#98A6B5] mb-3">
                  Interactive 6-Step MM02 Quality Management Flow
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                  <button
                    type="button"
                    onClick={() => setSelectViewsOpen(true)}
                    className="p-3.5 rounded-md bg-[#161c22] border border-[#2e3742] hover:border-[#4DB1FF] text-left transition-colors"
                  >
                    <div className="font-mono-num text-[#4DB1FF] font-semibold">Step 1 · Select View(s)</div>
                    <div className="text-[#DCE2E8] mt-1">
                      22 Material views with Quality Management ☑ pre-selected
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setOrgLevelsOpen(true)}
                    className="p-3.5 rounded-md bg-[#161c22] border border-[#2e3742] hover:border-[#4DB1FF] text-left transition-colors"
                  >
                    <div className="font-mono-num text-[#4DB1FF] font-semibold">Steps 2–3 · Org. Levels & F4 Plant</div>
                    <div className="text-[#DCE2E8] mt-1">
                      Search Results Value Help for Plant 1100 (Padukka 10500)
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      handleDirectJumpToDetail();
                      setInspSetupOpen(true);
                    }}
                    className="p-3.5 rounded-md bg-[#161c22] border border-[#2e3742] hover:border-[#4DB1FF] text-left transition-colors"
                  >
                    <div className="font-mono-num text-[#4DB1FF] font-semibold">Steps 4–6 · QM Tab & Insp. Setup</div>
                    <div className="text-[#DCE2E8] mt-1">
                      Inspection Setup Data (3-col detail) + 13 QM Inspection Types
                    </div>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================
            STEP 4: CHANGE MATERIAL RM000021 (RAW MATERIALS) — QM TAB
           ============================================================ */}
        {stage === 'detail' && (
          <div>
            {/* WebGUI Application Toolbar */}
            <div className="px-5 py-3 bg-[#161c22] border-b border-[#2e3742] flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setStage('initial')}
                  className="h-8 px-3 rounded border border-[#394759] hover:bg-[#242F3D] text-xs font-medium text-white whitespace-nowrap"
                >
                  Other Material
                </button>
                <button
                  type="button"
                  onClick={() => setAdditionalDataOpen(true)}
                  className="h-8 px-3 rounded border border-[#394759] hover:bg-[#242F3D] text-xs text-[#DCE2E8] whitespace-nowrap"
                >
                  Additional Data
                </button>
                <button
                  type="button"
                  onClick={() => setOrgLevelsOpen(true)}
                  className="h-8 px-3 rounded border border-[#394759] hover:bg-[#242F3D] text-xs text-[#DCE2E8] whitespace-nowrap"
                >
                  Org. Levels
                </button>
                <button
                  type="button"
                  onClick={handleCheckScreenData}
                  className="h-8 px-3 rounded border border-[#394759] hover:bg-[#242F3D] text-xs text-[#DCE2E8] whitespace-nowrap"
                >
                  Check Screen Data
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMaterialLocked((v) => !v);
                    pushToast({
                      type: 'info',
                      title: !materialLocked
                        ? `Material ${draft.materialCode} locked (Display Only)`
                        : `Material ${draft.materialCode} unlocked for editing`,
                    });
                  }}
                  className="h-8 px-3 rounded border border-[#394759] hover:bg-[#242F3D] text-xs text-[#DCE2E8] flex items-center gap-1.5 whitespace-nowrap"
                >
                  {materialLocked ? (
                    <Unlock className="w-3.5 h-3.5 text-[#F5B041]" />
                  ) : (
                    <Lock className="w-3.5 h-3.5 text-[#8FA3B8]" />
                  )}
                  <span>{materialLocked ? 'Unlock material' : 'Lock material'}</span>
                </button>

                {/* Services for Object ▾ */}
                <div className="relative" ref={servicesRef}>
                  <button
                    type="button"
                    onClick={() => setServicesMenuOpen((v) => !v)}
                    className="h-8 px-3 rounded border border-[#394759] hover:bg-[#242F3D] text-xs text-[#DCE2E8] flex items-center gap-1 whitespace-nowrap"
                  >
                    <span>Services for Object</span>
                    <ChevronDown className="w-3.5 h-3.5 text-[#8FA3B8]" />
                  </button>
                  {servicesMenuOpen && (
                    <div className="absolute left-0 mt-1 w-56 bg-[#1c2228] border border-[#394759] rounded-md shadow-2xl py-1 z-40">
                      <button
                        type="button"
                        onClick={() => {
                          setServicesMenuOpen(false);
                          navigateTo({ route: 'inspection-plans', selectedPlanId: '4/1' });
                        }}
                        className="w-full px-3 py-2 text-left text-xs text-[#DCE2E8] hover:bg-[#0070F2]/20 hover:text-white"
                      >
                        Linked Inspection Plan (4/1)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setServicesMenuOpen(false);
                          navigateTo({ route: 'migo' });
                        }}
                        className="w-full px-3 py-2 text-left text-xs text-[#DCE2E8] hover:bg-[#0070F2]/20 hover:text-white"
                      >
                        Post Goods Receipt (MIGO 501)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setServicesMenuOpen(false);
                          pushToast({
                            type: 'info',
                            title: 'GOS Attachment List',
                            detail: '2 controlled polymer specifications linked to RM000021.',
                          });
                        }}
                        className="w-full px-3 py-2 text-left text-xs text-[#DCE2E8] hover:bg-[#0070F2]/20 hover:text-white"
                      >
                        Attachment List (2)
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={!canEdit}
                  onClick={handleSaveMaterial}
                  className="h-8 px-4 rounded bg-[#0070F2] hover:bg-[#1B80F5] disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-medium flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save</span>
                </button>
              </div>
            </div>

            {/* Screen Title Banner */}
            <div className="px-6 py-3.5 bg-[#1c2228] border-b border-[#2e3742]">
              <h1 className="text-base font-semibold text-white">
                Change Material {draft.materialCode} (Raw materials)
              </h1>
            </div>

            {/* Full Horizontal SAP 12-Tab Strip */}
            <div className="px-4 bg-[#161c22] border-b border-[#2e3742] flex items-center gap-1 overflow-x-auto">
              {MM02_TABS.map((tab) => {
                const isActive = activeTab === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveTab(tab)}
                    className={`px-3 py-2.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'border-[#4DB1FF] text-[#4DB1FF] bg-[#1c2228]'
                        : 'border-transparent text-[#98A6B5] hover:text-white hover:bg-[#1c2228]/60'
                    }`}
                  >
                    {tab}
                  </button>
                );
              })}
            </div>

            {/* Material / Descr. / Plant Persistent Header Strip */}
            <div className="px-6 py-4 bg-[#161c22] border-b border-[#2e3742]">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div className="flex items-center gap-3">
                  <span className="text-[#98A6B5] w-20 shrink-0">Material:</span>
                  <span className="font-mono-num text-sm font-semibold text-[#4DB1FF]">
                    {draft.materialCode}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <label htmlFor="mm02-descr" className="text-[#98A6B5] w-20 shrink-0">
                    Descr.:<span className="text-[#FF5C77] ml-0.5">*</span>
                  </label>
                  <input
                    id="mm02-descr"
                    type="text"
                    disabled={!canEdit}
                    value={draft.materialDesc}
                    onChange={(e) => setDraft({ ...draft, materialDesc: e.target.value })}
                    className="flex-1 h-8 px-2.5 rounded bg-[#12171c] border border-[#324050] text-sm font-medium text-white focus:border-[#4DB1FF] focus:outline-none disabled:opacity-70"
                  />
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-[#98A6B5] w-16 shrink-0">Plant:</span>
                  <span className="font-mono-num text-sm font-semibold text-white">
                    {draft.plant}
                  </span>
                  <span className="text-[#C8D1DB] truncate">{draft.plantName}</span>
                </div>
              </div>
            </div>

            {/* ACTIVE TAB CONTENT */}
            {activeTab === 'Quality management' ? (
              <div className="p-6 space-y-6">
                {/* SECTION 1: General Data */}
                <div className="bg-[#161c22] border border-[#2e3742] rounded-md p-5 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#25303D]">
                    <h2 className="text-sm font-semibold text-white">General Data</h2>
                    <span className="text-xs text-[#98A6B5]">
                      Active Inspection Types:{' '}
                      <strong className="font-mono-num text-[#5DC122]">
                        {activeInspTypesCount} (
                        {draft.inspectionTypes
                          .filter((t) => t.active)
                          .map((t) => t.inspType)
                          .join(', ') || 'None'}
                        )
                      </strong>
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-4 text-xs">
                    {/* Base Unit of Measure */}
                    <div>
                      <label className="block text-[#98A6B5] mb-1">
                        Base Unit of Measure:<span className="text-[#FF5C77] ml-0.5">*</span>
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          disabled={!canEdit}
                          value={draft.baseUom}
                          onChange={(e) => setDraft({ ...draft, baseUom: e.target.value })}
                          className="w-20 h-8 px-2.5 rounded bg-[#12171c] border border-[#394759] font-mono-num text-sm text-white focus:border-[#4DB1FF] focus:outline-none disabled:opacity-70"
                        />
                        <span className="text-[#C8D1DB]">({draft.baseUomDesc || 'Piece'})</span>
                      </div>
                    </div>

                    {/* Unit of Issue */}
                    <div>
                      <label className="block text-[#98A6B5] mb-1">Unit of Issue</label>
                      <input
                        type="text"
                        disabled={!canEdit}
                        value={draft.unitOfIssue}
                        onChange={(e) => setDraft({ ...draft, unitOfIssue: e.target.value })}
                        placeholder="Same as Base UoM"
                        className="w-40 h-8 px-2.5 rounded bg-[#12171c] border border-[#324050] font-mono-num text-sm text-white placeholder-[#68788A] focus:border-[#4DB1FF] focus:outline-none disabled:opacity-70"
                      />
                    </div>

                    {/* QM Material Auth. */}
                    <div>
                      <label className="block text-[#98A6B5] mb-1">QM Material Auth.</label>
                      <input
                        type="text"
                        disabled={!canEdit}
                        value={draft.qmMaterialAuth}
                        onChange={(e) => setDraft({ ...draft, qmMaterialAuth: e.target.value })}
                        placeholder="Optional auth. group"
                        className="w-44 h-8 px-2.5 rounded bg-[#12171c] border border-[#324050] font-mono-num text-sm text-white placeholder-[#68788A] focus:border-[#4DB1FF] focus:outline-none disabled:opacity-70"
                      />
                    </div>

                    {/* ☑ Inspection Setup + Insp. Setup Button */}
                    <div className="flex items-center gap-3 pt-1">
                      <label className="inline-flex items-center gap-2 text-[#EAECEE] cursor-pointer">
                        <input
                          type="checkbox"
                          disabled={!canEdit}
                          checked={draft.inspectionSetupActive}
                          onChange={(e) =>
                            setDraft({ ...draft, inspectionSetupActive: e.target.checked })
                          }
                          className="accent-[#0070F2] w-4 h-4"
                        />
                        <span className="font-medium">Inspection Setup</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => setInspSetupOpen(true)}
                        className="h-8 px-3.5 rounded bg-[#0070F2] hover:bg-[#1B80F5] text-white text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap"
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                        <span>Insp. Setup</span>
                      </button>
                    </div>

                    {/* ☐ Documentation Required */}
                    <div className="flex items-center pt-1">
                      <label className="inline-flex items-center gap-2 text-[#EAECEE] cursor-pointer">
                        <input
                          type="checkbox"
                          disabled={!canEdit}
                          checked={draft.documentationRequired}
                          onChange={(e) =>
                            setDraft({ ...draft, documentationRequired: e.target.checked })
                          }
                          className="accent-[#0070F2] w-4 h-4"
                        />
                        <span>Documentation Required</span>
                      </label>
                    </div>

                    {/* GR Processing Time */}
                    <div>
                      <label className="block text-[#98A6B5] mb-1">GR Processing Time</label>
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min={0}
                          disabled={!canEdit}
                          value={draft.grProcessingTimeDays}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              grProcessingTimeDays: Math.max(0, parseInt(e.target.value, 10) || 0),
                            })
                          }
                          className="w-24 h-8 px-2.5 rounded bg-[#12171c] border border-[#394759] font-mono-num text-sm text-white focus:border-[#4DB1FF] focus:outline-none disabled:opacity-70"
                        />
                        <span className="text-[#C8D1DB]">Days</span>
                      </div>
                    </div>

                    {/* Inspection Interval */}
                    <div>
                      <label className="block text-[#98A6B5] mb-1">Inspection Interval</label>
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min={0}
                          disabled={!canEdit}
                          value={draft.inspectionIntervalDays ?? ''}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              inspectionIntervalDays:
                                e.target.value === ''
                                  ? null
                                  : Math.max(0, parseInt(e.target.value, 10) || 0),
                            })
                          }
                          placeholder=""
                          className="w-24 h-8 px-2.5 rounded bg-[#12171c] border border-[#324050] font-mono-num text-sm text-white focus:border-[#4DB1FF] focus:outline-none disabled:opacity-70"
                        />
                        <span className="text-[#C8D1DB]">Days</span>
                      </div>
                    </div>

                    {/* Material Status */}
                    <div>
                      <label className="block text-[#98A6B5] mb-1">Material Status</label>
                      <input
                        type="text"
                        disabled={!canEdit}
                        value={draft.materialStatus}
                        onChange={(e) => setDraft({ ...draft, materialStatus: e.target.value })}
                        placeholder="Active (Blank)"
                        className="w-40 h-8 px-2.5 rounded bg-[#12171c] border border-[#324050] font-mono-num text-sm text-white placeholder-[#68788A] focus:border-[#4DB1FF] focus:outline-none disabled:opacity-70"
                      />
                    </div>

                    {/* Valid From */}
                    <div>
                      <label className="block text-[#98A6B5] mb-1">Valid From</label>
                      <input
                        type="date"
                        disabled={!canEdit}
                        value={draft.validFrom}
                        onChange={(e) => setDraft({ ...draft, validFrom: e.target.value })}
                        className="w-44 h-8 px-2.5 rounded bg-[#12171c] border border-[#324050] font-mono-num text-sm text-white focus:border-[#4DB1FF] focus:outline-none disabled:opacity-70"
                      />
                    </div>
                  </div>
                </div>

                {/* SECTION 2: Procurement Data */}
                <div className="bg-[#161c22] border border-[#2e3742] rounded-md p-5 space-y-5">
                  <div className="pb-2.5 border-b border-[#25303D]">
                    <h2 className="text-sm font-semibold text-white">Procurement Data</h2>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 text-xs">
                    {/* ☑ QM in Procur. Active */}
                    <div className="md:col-span-2">
                      <label className="inline-flex items-center gap-2 text-[#EAECEE] cursor-pointer">
                        <input
                          type="checkbox"
                          disabled={!canEdit}
                          checked={draft.qmProcActive}
                          onChange={(e) => setDraft({ ...draft, qmProcActive: e.target.checked })}
                          className="accent-[#0070F2] w-4 h-4"
                        />
                        <span className="font-medium">QM in Procur. Active</span>
                      </label>
                    </div>

                    {/* QM Control Key */}
                    <div>
                      <label className="block text-[#98A6B5] mb-1">QM Control Key</label>
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          disabled={!canEdit}
                          value={draft.qmControlKey}
                          onChange={(e) => {
                            const code = e.target.value;
                            const descMap: Record<string, string> = {
                              '0007': 'Supplier release, Invoice block',
                              '0005': 'Delivery release, Certificate required',
                              '0001': 'Delivery release only',
                              '': 'None',
                            };
                            setDraft({
                              ...draft,
                              qmControlKey: code,
                              qmControlKeyDesc: descMap[code] || '',
                            });
                          }}
                          className="h-8 px-2.5 rounded bg-[#12171c] border border-[#394759] font-mono-num text-sm text-white focus:border-[#4DB1FF] focus:outline-none disabled:opacity-70"
                        >
                          <option value="0007">0007 — Supplier release, Invoice block</option>
                          <option value="0005">0005 — Delivery release, Certificate required</option>
                          <option value="0001">0001 — Delivery release only</option>
                          <option value="">None</option>
                        </select>
                      </div>
                    </div>

                    {/* Certificate Type */}
                    <div>
                      <label className="block text-[#98A6B5] mb-1">Certificate Type</label>
                      <input
                        type="text"
                        disabled={!canEdit}
                        value={draft.certificateType}
                        onChange={(e) => setDraft({ ...draft, certificateType: e.target.value })}
                        placeholder="e.g. Z001 (Optional)"
                        className="w-52 h-8 px-2.5 rounded bg-[#12171c] border border-[#324050] font-mono-num text-sm text-white placeholder-[#68788A] focus:border-[#4DB1FF] focus:outline-none disabled:opacity-70"
                      />
                    </div>

                    {/* Target QM System */}
                    <div>
                      <label className="block text-[#98A6B5] mb-1">Target QM System</label>
                      <input
                        type="text"
                        disabled={!canEdit}
                        value={draft.targetQMSystem}
                        onChange={(e) => setDraft({ ...draft, targetQMSystem: e.target.value })}
                        placeholder="e.g. ISO 9001"
                        className="w-52 h-8 px-2.5 rounded bg-[#12171c] border border-[#324050] text-sm text-white placeholder-[#68788A] focus:border-[#4DB1FF] focus:outline-none disabled:opacity-70"
                      />
                    </div>
                  </div>
                </div>

                {/* Bottom Quick Workflow Links */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#2e3742] text-xs">
                  <div className="flex items-center gap-2 text-[#98A6B5]">
                    <CheckCircle2 className="w-4 h-4 text-[#5DC122]" />
                    <span>
                      Material {draft.materialCode} is linked to Inspection Plan 4/1 (LDPE) and ready for MIGO 501 Goods Receipt.
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => navigateTo({ route: 'inspection-plans', selectedPlanId: '4/1' })}
                      className="text-[#4DB1FF] hover:underline"
                    >
                      Open Inspection Plan 4/1
                    </button>
                    <span className="text-[#58687A]">·</span>
                    <button
                      type="button"
                      onClick={() => navigateTo({ route: 'migo' })}
                      className="text-[#4DB1FF] hover:underline"
                    >
                      Continue to MIGO 501/101 →
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              /* Clean Contextual Summary for Other SAP Tabs in the 12-Tab Strip */
              <div className="p-6 space-y-4">
                <div className="bg-[#161c22] border border-[#2e3742] rounded-md p-6 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="text-sm font-semibold text-white">
                      {activeTab} — {draft.materialCode} ({draft.materialDesc})
                    </h2>
                    <p className="text-xs text-[#98A6B5] mt-1">
                      Plant {draft.plant} ({draft.plantName}) · Base UoM: {draft.baseUom} ({draft.baseUomDesc}) · Material Type: {draft.materialType}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('Quality management')}
                    className="px-3.5 py-2 rounded bg-[#0070F2] hover:bg-[#1B80F5] text-white text-xs font-medium whitespace-nowrap"
                  >
                    Return to Quality management Tab
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* STEP 1 MODAL: SELECT VIEW(S) */}
      <SelectViewsModal
        open={selectViewsOpen}
        selectedViews={selectedViews}
        onToggleView={handleToggleView}
        onSelectAll={() => setSelectedViews([...SAP_MATERIAL_VIEWS])}
        onDeselectAll={() => setSelectedViews([])}
        viewSelectionOnlyOnRequest={viewSelectionOnlyOnRequest}
        onToggleOnlyOnRequest={setViewSelectionOnlyOnRequest}
        onConfirmToOrgLevels={() => {
          setSelectViewsOpen(false);
          setOrgLevelsOpen(true);
        }}
        onOpenDataDirect={handleEnterDetailFromOrg}
        onSaveDefaultSetting={() =>
          pushToast({
            type: 'info',
            title: 'Default view selection saved',
            detail: `${selectedViews.join(', ')} set as user default for MM02.`,
          })
        }
        onClose={() => setSelectViewsOpen(false)}
      />

      {/* STEP 2 & 3 MODAL: ORGANIZATIONAL LEVELS + PLANT F4 SEARCH RESULTS */}
      <OrgLevelsModal
        open={orgLevelsOpen}
        plantValue={orgPlantInput}
        onChangePlant={setOrgPlantInput}
        orgOnlyOnRequest={orgOnlyOnRequest}
        onToggleOrgOnlyOnRequest={setOrgOnlyOnRequest}
        onConfirm={handleEnterDetailFromOrg}
        onBackToSelectViews={() => {
          setOrgLevelsOpen(false);
          setSelectViewsOpen(true);
        }}
        onSaveDefaultSetting={() =>
          pushToast({
            type: 'info',
            title: `Default Organizational Level saved`,
            detail: `Plant ${orgPlantInput || '1100'} persisted for MM02.`,
          })
        }
        onClose={() => setOrgLevelsOpen(false)}
      />

      {/* STEP 5 & 6 MODAL: INSPECTION SETUP DATA + SEARCH & SELECT (13 ITEMS) */}
      <InspectionSetupModal
        open={inspSetupOpen}
        plant={draft.plant}
        materialCode={draft.materialCode}
        materialDesc={draft.materialDesc}
        canEdit={canEdit}
        inspectionTypes={draft.inspectionTypes}
        onChangeInspectionTypes={(updated) =>
          setDraft((prev) => ({
            ...prev,
            inspectionTypes: updated,
            inspectionSetupActive: updated.some((t) => t.active),
          }))
        }
        onConfirmAndClose={() => {
          if (canEdit) {
            updateMaterialQM(draft);
          }
          setInspSetupOpen(false);
        }}
        onCancel={() => {
          setDraft(materialQM);
          setInspSetupOpen(false);
        }}
      />

      {/* ADDITIONAL DATA QUICK DIALOG */}
      {additionalDataOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-[#1c2228] border border-[#394759] rounded-lg w-full max-w-lg shadow-2xl overflow-hidden">
            <div className="px-4 py-3 bg-[#161c22] border-b border-[#2e3742] flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">
                Additional Data — {draft.materialCode} ({draft.materialDesc})
              </h3>
              <button
                type="button"
                onClick={() => setAdditionalDataOpen(false)}
                className="p-1 text-[#98A6B5] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-[#98A6B5]">Language</div>
                  <div className="text-white font-medium mt-0.5">EN — English</div>
                </div>
                <div>
                  <div className="text-[#98A6B5]">Material Description</div>
                  <div className="text-white font-medium mt-0.5">{draft.materialDesc}</div>
                </div>
                <div>
                  <div className="text-[#98A6B5]">Alternative UoM</div>
                  <div className="font-mono-num text-white mt-0.5">1 ROLL = 100 PC</div>
                </div>
                <div>
                  <div className="text-[#98A6B5]">Catalog Profile</div>
                  <div className="text-white mt-0.5">{draft.catalogProfile}</div>
                </div>
              </div>
            </div>
            <div className="px-4 py-3 bg-[#161c22] border-t border-[#2e3742] flex justify-end">
              <button
                type="button"
                onClick={() => setAdditionalDataOpen(false)}
                className="h-8 px-4 rounded bg-[#0070F2] text-white text-xs font-medium"
              >
                Main Data
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
