import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Copy,
  Edit3,
  FileText,
  FolderOpen,
  Info,
  Lock,
  Plus,
  RotateCcw,
  Save,
  Search,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { useQM } from '../context/QMContext';
import { PLANTS } from '../data/initialData';
import { CatalogCodeItem, CatalogSelectedSet } from '../types/qm';

type SelectedSetStage = 'initial' | 'sets' | 'codes';

const CATALOG_OPTIONS = [
  { code: '1', name: 'Characteristic Attributes' },
  { code: '3', name: 'Usage Decisions' },
];

function fmtDate(iso?: string) {
  if (!iso) return '04.07.2026';
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}.${parts[1]}.${parts[0]}`;
}

export const EditSelectedSetsScreen: React.FC = () => {
  const {
    catalogSets,
    replaceCatalogSets,
    plant: globalPlant,
    role,
    navigateTo,
    pushToast,
    setBreadcrumbs,
  } = useQM();

  const canEdit = role === 'ALL' || role === 'ENGINEER';

  const [stage, setStage] = useState<SelectedSetStage>('initial');
  const [catalogInput, setCatalogInput] = useState<string>('1');
  const [plantInput, setPlantInput] = useState<string>(globalPlant || '1100');
  const [selectedSetFilter, setSelectedSetFilter] = useState<string>('');
  const [changeMode, setChangeMode] = useState<boolean>(canEdit);
  const [draftSets, setDraftSets] = useState<CatalogSelectedSet[]>(() =>
    JSON.parse(JSON.stringify(catalogSets))
  );
  const [activeSetId, setActiveSetId] = useState<string>(
    catalogSets.find((s) => s.catalogType === '1')?.id ?? catalogSets[0]?.id ?? ''
  );
  const [checkedSetIds, setCheckedSetIds] = useState<string[]>([]);
  const [checkedCodeIds, setCheckedCodeIds] = useState<string[]>([]);
  const [treeExpanded, setTreeExpanded] = useState(true);

  // WebGUI Menus & Modals
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [f4CatalogOpen, setF4CatalogOpen] = useState(false);
  const [f4PlantOpen, setF4PlantOpen] = useState(false);
  const [f4SetOpen, setF4SetOpen] = useState(false);
  const [catalog3PopupOpen, setCatalog3PopupOpen] = useState(false);
  const [positionOpen, setPositionOpen] = useState(false);
  const [positionInput, setPositionInput] = useState('');
  const [statusMessage, setStatusMessage] = useState(
    'Enter Catalog (1), Plant (1100), and optional Selected Set, then click Continue.'
  );

  useEffect(() => {
    setDraftSets(JSON.parse(JSON.stringify(catalogSets)));
  }, [catalogSets]);

  useEffect(() => {
    if (!canEdit) setChangeMode(false);
  }, [canEdit]);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const plantMeta =
    PLANTS.find((p) => p.code === plantInput) ?? {
      code: plantInput,
      name: 'General Plant - Padukka',
    };
  const catalogMeta =
    CATALOG_OPTIONS.find((c) => c.code === catalogInput) ?? CATALOG_OPTIONS[0];

  const matchingSets = useMemo(() => {
    const q = selectedSetFilter.trim().toLowerCase();
    return draftSets.filter((s) => {
      if (s.catalogType !== catalogInput) return false;
      if (plantInput.trim() && s.plant !== plantInput.trim()) return false;
      if (!q || q === '*') return true;
      return s.selectedSet.toLowerCase().includes(q);
    });
  }, [draftSets, catalogInput, plantInput, selectedSetFilter]);

  const activeSet =
    matchingSets.find((s) => s.id === activeSetId) ?? matchingSets[0] ?? null;

  useEffect(() => {
    const crumbs: { label: string; onClick?: () => void }[] = [
      { label: 'Perfect Business', onClick: () => navigateTo({ route: 'launchpad' }) },
      {
        label: 'Edit Selected Sets (QS51)',
        onClick: () => setStage('initial'),
      },
    ];
    if (stage === 'initial') {
      crumbs.push({ label: 'Edit Selected Set: Initial Screen' });
    } else if (stage === 'sets') {
      crumbs.push({
        label: `Selected Sets: ${changeMode ? 'Change' : 'Display'} (Plant ${plantInput})`,
      });
    } else if (stage === 'codes') {
      crumbs.push({
        label: `Selected Sets (Plant ${plantInput})`,
        onClick: () => setStage('sets'),
      });
      crumbs.push({
        label: `Selected Set Codes: ${changeMode ? 'Change' : 'Display'} (${
          activeSet?.selectedSet || 'RM01'
        })`,
      });
    }
    setBreadcrumbs(crumbs);
  }, [stage, changeMode, plantInput, activeSet?.selectedSet, navigateTo, setBreadcrumbs]);

  const validateAndProceed = (onlyCheck = false) => {
    const cat = catalogInput.trim();
    if (cat === '3') {
      setCatalog3PopupOpen(true);
      setStatusMessage(
        'Transaction no longer valid for catalog 3 — maintain catalog 3 (Usage Decisions) in Customizing.'
      );
      return;
    }
    if (cat !== '1') {
      pushToast({
        type: 'warning',
        title: `Catalog "${cat || '(blank)'}" not supported`,
        detail: 'Enter Catalog 1 (Characteristic Attributes) or use F4 Value Help.',
      });
      return;
    }
    if (!plantInput.trim()) {
      pushToast({
        type: 'warning',
        title: 'Plant is a required field',
        detail: 'Enter Plant 1100 (General Plant - Padukka) or select via F4.',
      });
      return;
    }

    if (onlyCheck) {
      setStatusMessage(
        `Catalog 1 / Plant ${plantInput} verified — ${matchingSets.length} Selected Set(s) found.`
      );
      pushToast({
        type: 'info',
        title: `Check Passed · Catalog 1 / Plant ${plantInput}`,
        detail: `${matchingSets.length} Selected Set(s) ready to maintain.`,
      });
      return;
    }

    if (matchingSets.length > 0 && !matchingSets.some((s) => s.id === activeSetId)) {
      setActiveSetId(matchingSets[0].id);
    }
    setStage('sets');
    setStatusMessage(
      `Loaded Selected Sets for Catalog 1 · Plant ${plantInput} (${plantMeta.name}).`
    );
  };

  const handleToggleChangeDisplay = () => {
    if (!canEdit) {
      pushToast({
        type: 'warning',
        title: 'Display Only (Technician Role)',
        detail: 'Switch to Quality Engineer or All Roles to edit Selected Sets.',
      });
      return;
    }
    setChangeMode((v) => !v);
  };

  const handleNewSelectedSet = () => {
    if (!changeMode) return;
    const nextCode = `RM${String(matchingSets.length + 1).padStart(2, '0')}`;
    const created: CatalogSelectedSet = {
      id: `ss-${Date.now()}`,
      catalogType: '1',
      catalogTitle: 'Characteristic Attributes',
      codeGroup: '0010',
      codeGroupText: 'Good/ Unsatisfactory',
      selectedSet: nextCode,
      plant: plantInput || '1100',
      description: 'New Plant Selected Set',
      status: 'Released',
      used: false,
      createdBy: 'CB9980000011',
      createdOn: '2026-12-09',
      changedBy: 'CB9980000011',
      changedOn: '2026-12-09',
      codes: [],
    };
    setDraftSets((prev) => [...prev, created]);
    setActiveSetId(created.id);
    setStatusMessage(`Added Selected Set ${nextCode} for Plant ${plantInput}.`);
  };

  const handleCopySetAs = () => {
    if (!changeMode || !activeSet) return;
    const copy: CatalogSelectedSet = {
      ...JSON.parse(JSON.stringify(activeSet)),
      id: `ss-copy-${Date.now()}`,
      selectedSet: `${activeSet.selectedSet.slice(0, 6)}_2`,
      description: `${activeSet.description} (Copy)`,
      used: false,
      createdOn: '2026-12-09',
      changedOn: '2026-12-09',
    };
    setDraftSets((prev) => [...prev, copy]);
    setActiveSetId(copy.id);
    setStatusMessage(`Copied Selected Set ${activeSet.selectedSet} as ${copy.selectedSet}.`);
  };

  const handleDeleteSelectedSets = () => {
    if (!changeMode || checkedSetIds.length === 0) return;
    setDraftSets((prev) => prev.filter((s) => !checkedSetIds.includes(s.id)));
    setCheckedSetIds([]);
    setStatusMessage(`Deleted ${checkedSetIds.length} Selected Set(s) from draft.`);
  };

  const handleNewSetCode = () => {
    if (!changeMode || !activeSet) return;
    const newItem: CatalogCodeItem = {
      id: `ssc-${Date.now()}`,
      codeGroup: activeSet.codeGroup || '0010',
      code: `C${String(activeSet.codes.length + 1).padStart(3, '0')}`,
      shortText: 'New Selected Set Code',
      valuationCode: 'A',
      valuationText: 'Accepted',
      defectClass: '',
      usedInSelectedSet: true,
      createdBy: 'CB9980000011',
      createdOn: '2026-12-09',
      changedBy: 'CB9980000011',
      changedOn: '2026-12-09',
    };
    setDraftSets((prev) =>
      prev.map((s) => (s.id === activeSet.id ? { ...s, codes: [...s.codes, newItem] } : s))
    );
    setStatusMessage(`Added code ${newItem.code} to Selected Set ${activeSet.selectedSet}.`);
  };

  const handleDeleteSetCodes = () => {
    if (!changeMode || !activeSet || checkedCodeIds.length === 0) return;
    setDraftSets((prev) =>
      prev.map((s) =>
        s.id === activeSet.id
          ? { ...s, codes: s.codes.filter((c) => !checkedCodeIds.includes(c.id)) }
          : s
      )
    );
    setCheckedCodeIds([]);
  };

  const handleUndo = () => {
    setDraftSets(JSON.parse(JSON.stringify(catalogSets)));
    setCheckedSetIds([]);
    setCheckedCodeIds([]);
    setStatusMessage('Reverted unsaved changes.');
  };

  const handleSave = () => {
    replaceCatalogSets(
      draftSets,
      `Selected Sets saved (Plant ${plantInput} · Catalog ${catalogInput} · QS51)`
    );
    setStatusMessage(`Data was saved for Plant ${plantInput} Selected Sets.`);
  };

  const menus = [
    {
      name: 'Selected Sets',
      items: [
        { label: 'Initial Screen (Other Selected Set)', action: () => setStage('initial') },
        { label: 'Save (Ctrl+S)', action: handleSave, disabled: stage === 'initial' || !changeMode },
        { label: 'Exit to Launchpad', action: () => navigateTo({ route: 'launchpad' }) },
      ],
    },
    {
      name: 'Edit',
      items: [
        { label: changeMode ? 'Switch to Display' : 'Switch to Change', action: handleToggleChangeDisplay },
        { label: 'Undo Change', action: handleUndo },
      ],
    },
    {
      name: 'Goto',
      items: [
        { label: 'Selected Sets', action: () => stage !== 'initial' && setStage('sets') },
        { label: 'Selected Set Codes', action: () => stage !== 'initial' && activeSet && setStage('codes') },
        { label: 'Edit Code Groups (QS41)', action: () => navigateTo({ route: 'edit-code-groups' }) },
      ],
    },
    {
      name: 'System',
      items: [
        {
          label: 'Status (#SelectedCodeSet-edit)',
          action: () =>
            pushToast({
              type: 'info',
              title: 'Transaction QS51 · #SelectedCodeSet-edit?sap-ui-tech-hint=GUI',
              detail: `Catalog ${catalogInput} · Plant ${plantInput} · Mode: ${changeMode ? 'Change' : 'Display'}`,
            }),
        },
      ],
    },
    {
      name: 'Help',
      items: [
        {
          label: 'Application Help (QS51)',
          action: () =>
            pushToast({
              type: 'info',
              title: 'Edit Selected Sets (QS51)',
              detail: 'Maintain Catalog 1 plant-level Selected Sets (RM01). Catalog 3 Usage Decisions are maintained in Customizing.',
            }),
        },
      ],
    },
  ];

  return (
    <div className="space-y-4">
      <div className="bg-[#1c2228] border border-[#2e3742] rounded-lg overflow-hidden shadow-lg">
        {/* WebGUI Menu Bar */}
        <div
          ref={menuRef}
          className="bg-[#161c22] border-b border-[#2e3742] px-4 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs select-none"
        >
          <div className="flex items-center gap-1 flex-wrap">
            {menus.map((m) => (
              <div key={m.name} className="relative">
                <button
                  type="button"
                  onClick={() => setOpenMenu((prev) => (prev === m.name ? null : m.name))}
                  className={`px-2.5 py-1 rounded transition-colors ${
                    openMenu === m.name
                      ? 'bg-[#0070F2] text-white'
                      : 'text-[#DCE2E8] hover:bg-[#242d37]'
                  }`}
                >
                  {m.name}
                </button>
                {openMenu === m.name && (
                  <div className="absolute left-0 mt-1 w-60 bg-[#1c2228] border border-[#2e3742] rounded shadow-2xl py-1 z-40">
                    {m.items.map((item) => (
                      <button
                        key={item.label}
                        type="button"
                        disabled={item.disabled}
                        onClick={() => {
                          item.action();
                          setOpenMenu(null);
                        }}
                        className="w-full px-3 py-1.5 text-left text-xs text-[#DCE2E8] hover:bg-[#242d37] disabled:opacity-40"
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
              className="px-2.5 py-1 rounded text-[#DCE2E8] hover:bg-[#242d37]"
            >
              Exit
            </button>
          </div>

          <div className="font-mono-num text-[11px] text-[#8FA3B8]">
            #SelectedCodeSet-edit · GUI
          </div>
        </div>

        {/* STAGE 0: INITIAL SCREEN */}
        {stage === 'initial' && (
          <div>
            <div className="px-5 py-3 bg-[#1c2228] border-b border-[#2e3742] flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-base font-semibold text-white">
                  Edit Selected Set: Initial Screen
                </h1>
                <p className="text-[11px] text-[#98A6B5] mt-0.5">
                  Perfect Business QM · Edit Selected Sets (QS51)
                </p>
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                validateAndProceed(false);
              }}
              className="p-6 space-y-6"
            >
              <div className="max-w-xl bg-[#161c22] border border-[#2e3742] rounded-md p-5 space-y-4">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#98A6B5] border-b border-[#2e3742] pb-2">
                  Selected Set Selection
                </div>

                {/* Catalog * */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                  <label className="sm:col-span-4 text-xs text-[#DCE2E8] font-medium">
                    Catalog <span className="text-[#FF5C77]">*</span>
                  </label>
                  <div className="sm:col-span-8 flex items-center gap-2">
                    <div className="relative w-24">
                      <input
                        type="text"
                        required
                        value={catalogInput}
                        onChange={(e) => setCatalogInput(e.target.value)}
                        className="w-full h-9 pl-3 pr-8 rounded bg-[#12171c] border border-[#394759] font-mono-num text-sm text-white focus:border-[#4db1ff] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setF4CatalogOpen(true)}
                        className="absolute right-1 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded bg-[#232b34] hover:bg-[#2e3742] text-[10px] font-mono-num text-[#4db1ff]"
                      >
                        F4
                      </button>
                    </div>
                    <span className="text-xs text-[#98A6B5]">
                      {catalogInput === '3'
                        ? 'Usage Decisions (Customizing only)'
                        : catalogMeta.name}
                    </span>
                  </div>
                </div>

                {/* Plant * */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                  <label className="sm:col-span-4 text-xs text-[#DCE2E8] font-medium">
                    Plant <span className="text-[#FF5C77]">*</span>
                  </label>
                  <div className="sm:col-span-8 flex items-center gap-2">
                    <div className="relative w-28">
                      <input
                        type="text"
                        required
                        value={plantInput}
                        onChange={(e) => setPlantInput(e.target.value.toUpperCase())}
                        className="w-full h-9 pl-3 pr-8 rounded bg-[#12171c] border border-[#394759] font-mono-num text-sm text-white uppercase focus:border-[#4db1ff] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setF4PlantOpen(true)}
                        className="absolute right-1 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded bg-[#232b34] hover:bg-[#2e3742] text-[10px] font-mono-num text-[#4db1ff]"
                      >
                        F4
                      </button>
                    </div>
                    <span className="text-xs text-[#98A6B5] truncate">{plantMeta.name}</span>
                  </div>
                </div>

                {/* Selected Set (optional) */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                  <label className="sm:col-span-4 text-xs text-[#DCE2E8]">Selected Set</label>
                  <div className="sm:col-span-8 flex items-center gap-2">
                    <div className="relative w-44">
                      <input
                        type="text"
                        value={selectedSetFilter}
                        onChange={(e) => setSelectedSetFilter(e.target.value)}
                        placeholder="All (*)"
                        className="w-full h-9 pl-3 pr-9 rounded bg-[#12171c] border border-[#394759] font-mono-num text-sm text-white uppercase focus:border-[#4db1ff] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setF4SetOpen(true)}
                        className="absolute right-1 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded bg-[#232b34] hover:bg-[#2e3742] text-[10px] font-mono-num text-[#4db1ff]"
                      >
                        F4
                      </button>
                    </div>
                    <span className="text-[11px] text-[#7F91A4]">Optional (e.g. RM01)</span>
                  </div>
                </div>
              </div>

              {/* Footer: Continue | Check */}
              <div className="pt-4 border-t border-[#2e3742] flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-[#98A6B5]">{statusMessage}</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => validateAndProceed(true)}
                    className="px-4 py-2 rounded-md border border-[#2e3742] bg-[#232b34] hover:bg-[#2a3440] text-xs font-medium text-[#EAECEE] flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#5DC122]" />
                    <span>Check</span>
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-md bg-[#0070F2] hover:bg-[#1B80F5] text-white text-xs font-semibold transition-colors"
                  >
                    Continue
                  </button>
                </div>
              </div>
            </form>
          </div>
        )}

        {/* STAGE 1 & 2: DIALOG STRUCTURE + SELECTED SETS / SELECTED SET CODES */}
        {stage !== 'initial' && (
          <div>
            <div className="px-5 py-3 bg-[#1c2228] border-b border-[#2e3742] flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-base font-semibold text-white">
                  {stage === 'sets'
                    ? `Selected Sets: ${changeMode ? 'Change' : 'Display'}`
                    : `Selected Set Codes: ${changeMode ? 'Change' : 'Display'}`}
                </h1>
                <p className="text-[11px] text-[#98A6B5] mt-0.5">
                  QS51 · Plant {plantInput} ({plantMeta.name})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStage('initial')}
                className="px-3 py-1.5 rounded border border-[#2e3742] bg-[#161c22] hover:bg-[#242d37] text-xs text-[#4db1ff]"
              >
                Other Selected Set (Initial Screen)
              </button>
            </div>

            {/* WebGUI Toolbar */}
            <div className="px-4 py-2 bg-[#161c22] border-b border-[#2e3742] flex flex-wrap items-center gap-1.5 text-xs">
              <button
                type="button"
                onClick={handleToggleChangeDisplay}
                className={`px-2.5 py-1.5 rounded border flex items-center gap-1.5 font-medium ${
                  changeMode
                    ? 'bg-[#0070F2]/20 border-[#4db1ff]/50 text-[#4db1ff]'
                    : 'bg-[#1c2228] border-[#2e3742] text-[#EAECEE] hover:bg-[#242d37]'
                }`}
              >
                {canEdit ? <Edit3 className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                <span>Change -&gt; Display</span>
              </button>

              {stage === 'sets' ? (
                <>
                  <button
                    type="button"
                    disabled={!changeMode}
                    onClick={handleNewSelectedSet}
                    className="px-2.5 py-1.5 rounded border border-[#2e3742] bg-[#1c2228] hover:bg-[#242d37] disabled:opacity-40 text-[#EAECEE] flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5 text-[#4db1ff]" />
                    <span>New Entries</span>
                  </button>
                  <button
                    type="button"
                    disabled={!changeMode || !activeSet}
                    onClick={handleCopySetAs}
                    className="px-2.5 py-1.5 rounded border border-[#2e3742] bg-[#1c2228] hover:bg-[#242d37] disabled:opacity-40 text-[#EAECEE] flex items-center gap-1"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy As</span>
                  </button>
                  <button
                    type="button"
                    disabled={!changeMode || checkedSetIds.length === 0}
                    onClick={handleDeleteSelectedSets}
                    className="px-2.5 py-1.5 rounded border border-[#2e3742] bg-[#1c2228] hover:bg-[#242d37] disabled:opacity-40 text-[#FF8CA0] flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                  <button
                    type="button"
                    disabled={!changeMode}
                    onClick={handleUndo}
                    className="px-2.5 py-1.5 rounded border border-[#2e3742] bg-[#1c2228] hover:bg-[#242d37] disabled:opacity-40 text-[#EAECEE] flex items-center gap-1"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Undo Change</span>
                  </button>
                  <span className="h-4 w-px bg-[#2e3742] mx-1" />
                  <button
                    type="button"
                    onClick={() => setCheckedSetIds(matchingSets.map((s) => s.id))}
                    className="px-2.5 py-1.5 rounded border border-[#2e3742] bg-[#1c2228] hover:bg-[#242d37] text-[#C8D1DB]"
                  >
                    Select All
                  </button>
                  <button
                    type="button"
                    onClick={() => setCheckedSetIds([])}
                    className="px-2.5 py-1.5 rounded border border-[#2e3742] bg-[#1c2228] hover:bg-[#242d37] text-[#C8D1DB]"
                  >
                    Deselect All
                  </button>
                  <span className="px-2.5 py-1.5 rounded border border-[#2e3742] bg-[#1c2228] text-[#98A6B5] flex items-center gap-1">
                    <FileText className="w-3.5 h-3.5" />
                    <span>Long Text</span>
                  </span>
                  <span className="px-2.5 py-1.5 rounded border border-[#2e3742] bg-[#1c2228] text-[#98A6B5] flex items-center gap-1">
                    <Tag className="w-3.5 h-3.5" />
                    <span>Classification</span>
                  </span>
                </>
              ) : (
                <>
                  {changeMode && (
                    <>
                      <button
                        type="button"
                        onClick={handleNewSetCode}
                        className="px-2.5 py-1.5 rounded border border-[#2e3742] bg-[#1c2228] hover:bg-[#242d37] text-[#EAECEE] flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5 text-[#4db1ff]" />
                        <span>New Entries</span>
                      </button>
                      <button
                        type="button"
                        disabled={checkedCodeIds.length === 0}
                        onClick={handleDeleteSetCodes}
                        className="px-2.5 py-1.5 rounded border border-[#2e3742] bg-[#1c2228] hover:bg-[#242d37] disabled:opacity-40 text-[#FF8CA0] flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                      <span className="h-4 w-px bg-[#2e3742] mx-1" />
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      activeSet && setCheckedCodeIds(activeSet.codes.map((c) => c.id))
                    }
                    className="px-2.5 py-1.5 rounded border border-[#2e3742] bg-[#1c2228] hover:bg-[#242d37] text-[#C8D1DB]"
                  >
                    Select All
                  </button>
                  <button
                    type="button"
                    onClick={() => setCheckedCodeIds([])}
                    className="px-2.5 py-1.5 rounded border border-[#2e3742] bg-[#1c2228] hover:bg-[#242d37] text-[#C8D1DB]"
                  >
                    Deselect All
                  </button>
                </>
              )}
            </div>

            {/* Split Layout: Left Dialog Structure Tree + Right Workspace */}
            <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[420px]">
              <aside className="lg:col-span-3 xl:col-span-2 bg-[#161c22] border-b lg:border-b-0 lg:border-r border-[#2e3742] p-3">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#98A6B5] pb-2 mb-2 border-b border-[#2e3742]">
                  Dialog Structure
                </div>
                <div className="space-y-1 text-xs">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setTreeExpanded((v) => !v)}
                      className="p-0.5 text-[#8FA3B8] hover:text-white"
                    >
                      {treeExpanded ? (
                        <ChevronDown className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setStage('sets')}
                      className={`flex-1 px-2 py-1.5 rounded text-left flex items-center gap-1.5 ${
                        stage === 'sets'
                          ? 'bg-[#0070F2]/20 text-[#4db1ff] font-semibold border border-[#0070F2]/40'
                          : 'text-[#DCE2E8] hover:bg-[#1c2228]'
                      }`}
                    >
                      <FolderOpen className="w-3.5 h-3.5 shrink-0" />
                      <span>Selected Sets</span>
                    </button>
                  </div>

                  {treeExpanded && (
                    <div className="pl-6">
                      <button
                        type="button"
                        disabled={!activeSet}
                        onClick={() => activeSet && setStage('codes')}
                        onDoubleClick={() => activeSet && setStage('codes')}
                        className={`w-full px-2.5 py-1.5 rounded text-left flex items-center gap-1.5 disabled:opacity-40 ${
                          stage === 'codes'
                            ? 'bg-[#0070F2]/20 text-[#4db1ff] font-semibold border border-[#0070F2]/40'
                            : 'text-[#C8D1DB] hover:bg-[#1c2228] hover:text-white'
                        }`}
                      >
                        <ChevronRight className="w-3 h-3 shrink-0 opacity-70" />
                        <span>Selected Set Codes</span>
                      </button>
                    </div>
                  )}
                </div>

                <div className="mt-5 p-2.5 rounded bg-[#12171c] border border-[#2e3742] text-[11px] text-[#8FA3B8] leading-snug">
                  Select <strong className="text-white">RM01</strong>, then click{' '}
                  <strong className="text-[#4db1ff]">Selected Set Codes</strong> to maintain Code
                  Valuations &amp; Defect Classes.
                </div>
              </aside>

              <div className="lg:col-span-9 xl:col-span-10 flex flex-col justify-between min-w-0">
                <div className="p-4 space-y-4">
                  {/* Header Summary Bar */}
                  <div className="bg-[#161c22] border border-[#2e3742] rounded-md px-4 py-3 flex flex-wrap items-center gap-x-8 gap-y-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="text-[#98A6B5]">Plant:</span>
                      <span className="font-mono-num font-semibold px-2 py-0.5 rounded bg-[#12171c] border border-[#2e3742] text-[#4db1ff]">
                        {plantInput}
                      </span>
                      <span className="text-white font-medium">{plantMeta.name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[#98A6B5]">Catalog:</span>
                      <span className="font-mono-num font-semibold px-2 py-0.5 rounded bg-[#12171c] border border-[#2e3742] text-[#4db1ff]">
                        {catalogInput}
                      </span>
                      <span className="text-white font-medium">{catalogMeta.name}</span>
                    </div>
                    {stage === 'codes' && activeSet && (
                      <div className="flex items-center gap-2">
                        <span className="text-[#98A6B5]">Selected Set:</span>
                        <span className="font-mono-num font-semibold px-2 py-0.5 rounded bg-[#12171c] border border-[#2e3742] text-[#4db1ff]">
                          {activeSet.selectedSet}
                        </span>
                        <span className="text-white font-medium">{activeSet.description}</span>
                      </div>
                    )}
                  </div>

                  {/* DETAIL SCREEN 1: SELECTED SETS */}
                  {stage === 'sets' && (
                    <div className="border border-[#2e3742] rounded-md overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs whitespace-nowrap">
                          <thead>
                            <tr className="bg-[#161c22] border-b border-[#2e3742] text-[#98A6B5] text-left">
                              <th className="px-3 py-2.5 w-8"></th>
                              <th className="px-3 py-2.5 font-medium">Selected Set</th>
                              <th className="px-3 py-2.5 font-medium">Short Text</th>
                              <th className="px-3 py-2.5 font-medium">Status</th>
                              <th className="px-3 py-2.5 font-medium text-center">Long Txt Sel. Set</th>
                              <th className="px-3 py-2.5 font-medium">Classification</th>
                              <th className="px-3 py-2.5 font-medium text-center">Used</th>
                              <th className="px-3 py-2.5 font-medium">Created By</th>
                              <th className="px-3 py-2.5 font-medium">Created On</th>
                              <th className="px-3 py-2.5 font-medium">Changed By</th>
                              <th className="px-3 py-2.5 font-medium">Changed On</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#25303D]">
                            {matchingSets.map((set) => {
                              const isActive = activeSet?.id === set.id;
                              const isChecked = checkedSetIds.includes(set.id);
                              return (
                                <tr
                                  key={set.id}
                                  onClick={() => setActiveSetId(set.id)}
                                  onDoubleClick={() => {
                                    setActiveSetId(set.id);
                                    setStage('codes');
                                  }}
                                  className={`cursor-pointer transition-colors ${
                                    isActive ? 'bg-[#0070F2]/15' : 'hover:bg-[#222C38]'
                                  }`}
                                >
                                  <td
                                    className="px-3 py-2.5"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <input
                                      type="checkbox"
                                      checked={isChecked}
                                      onChange={(e) => {
                                        setActiveSetId(set.id);
                                        setCheckedSetIds((prev) =>
                                          e.target.checked
                                            ? [...prev, set.id]
                                            : prev.filter((id) => id !== set.id)
                                        );
                                      }}
                                      className="accent-[#0070F2]"
                                    />
                                  </td>
                                  <td className="px-3 py-2.5 font-mono-num font-semibold text-[#4db1ff]">
                                    {set.selectedSet}
                                  </td>
                                  <td className="px-3 py-2.5 text-white">
                                    {changeMode ? (
                                      <input
                                        type="text"
                                        value={set.description}
                                        onChange={(e) =>
                                          setDraftSets((prev) =>
                                            prev.map((s) =>
                                              s.id === set.id
                                                ? { ...s, description: e.target.value }
                                                : s
                                            )
                                          )
                                        }
                                        className="w-64 h-7 px-2 rounded bg-[#12171c] border border-[#394759] text-xs text-white"
                                      />
                                    ) : (
                                      set.description
                                    )}
                                  </td>
                                  <td className="px-3 py-2.5">
                                    <span className="text-[#5DC122] font-medium">{set.status}</span>
                                  </td>
                                  <td className="px-3 py-2.5 text-center text-[#98A6B5]">
                                    {set.longText ? 'Yes' : '—'}
                                  </td>
                                  <td className="px-3 py-2.5 text-[#98A6B5]">
                                    {set.classification || '—'}
                                  </td>
                                  <td className="px-3 py-2.5 text-center">
                                    <input
                                      type="checkbox"
                                      checked={set.used ?? true}
                                      readOnly
                                      className="accent-[#0070F2]"
                                    />
                                  </td>
                                  <td className="px-3 py-2.5 font-mono-num text-[#98A6B5]">
                                    {set.createdBy || 'CB9980000011'}
                                  </td>
                                  <td className="px-3 py-2.5 font-mono-num text-[#98A6B5]">
                                    {fmtDate(set.createdOn)}
                                  </td>
                                  <td className="px-3 py-2.5 font-mono-num text-[#98A6B5]">
                                    {set.changedBy || 'CB9980000011'}
                                  </td>
                                  <td className="px-3 py-2.5 font-mono-num text-[#98A6B5]">
                                    {fmtDate(set.changedOn)}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* DETAIL SCREEN 2: SELECTED SET CODES */}
                  {stage === 'codes' && activeSet && (
                    <div className="border border-[#2e3742] rounded-md overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs whitespace-nowrap">
                          <thead>
                            <tr className="bg-[#161c22] border-b border-[#2e3742] text-[#98A6B5] text-left">
                              <th className="px-3 py-2.5 w-8"></th>
                              <th className="px-3 py-2.5 font-medium">Code Group</th>
                              <th className="px-3 py-2.5 font-medium">Code</th>
                              <th className="px-3 py-2.5 font-medium">Short Text for Code</th>
                              <th className="px-3 py-2.5 font-medium text-center">Long Text</th>
                              <th className="px-3 py-2.5 font-medium text-center">Use in Selected Set</th>
                              <th className="px-3 py-2.5 font-medium">Code Valuation</th>
                              <th className="px-3 py-2.5 font-medium">Defect Class</th>
                              <th className="px-3 py-2.5 font-medium">Created By</th>
                              <th className="px-3 py-2.5 font-medium">Created On</th>
                              <th className="px-3 py-2.5 font-medium">Changed By</th>
                              <th className="px-3 py-2.5 font-medium">Changed On</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#25303D]">
                            {activeSet.codes.map((cd) => {
                              const isChecked = checkedCodeIds.includes(cd.id);
                              return (
                                <tr
                                  key={cd.id}
                                  className={`transition-colors ${
                                    isChecked ? 'bg-[#0070F2]/15' : 'hover:bg-[#222C38]'
                                  }`}
                                >
                                  <td className="px-3 py-2.5">
                                    <input
                                      type="checkbox"
                                      checked={isChecked}
                                      onChange={(e) =>
                                        setCheckedCodeIds((prev) =>
                                          e.target.checked
                                            ? [...prev, cd.id]
                                            : prev.filter((id) => id !== cd.id)
                                        )
                                      }
                                      className="accent-[#0070F2]"
                                    />
                                  </td>
                                  <td className="px-3 py-2.5 font-mono-num text-[#DCE2E8]">
                                    {cd.codeGroup || activeSet.codeGroup || '0010'}
                                  </td>
                                  <td className="px-3 py-2.5 font-mono-num font-semibold text-[#4db1ff]">
                                    {changeMode ? (
                                      <input
                                        type="text"
                                        value={cd.code}
                                        onChange={(e) =>
                                          setDraftSets((prev) =>
                                            prev.map((s) =>
                                              s.id === activeSet.id
                                                ? {
                                                    ...s,
                                                    codes: s.codes.map((c) =>
                                                      c.id === cd.id
                                                        ? { ...c, code: e.target.value.toUpperCase() }
                                                        : c
                                                    ),
                                                  }
                                                : s
                                            )
                                          )
                                        }
                                        className="w-20 h-7 px-2 rounded bg-[#12171c] border border-[#394759] font-mono-num text-xs text-[#4db1ff]"
                                      />
                                    ) : (
                                      cd.code
                                    )}
                                  </td>
                                  <td className="px-3 py-2.5 text-white font-medium">
                                    {changeMode ? (
                                      <input
                                        type="text"
                                        value={cd.shortText}
                                        onChange={(e) =>
                                          setDraftSets((prev) =>
                                            prev.map((s) =>
                                              s.id === activeSet.id
                                                ? {
                                                    ...s,
                                                    codes: s.codes.map((c) =>
                                                      c.id === cd.id
                                                        ? { ...c, shortText: e.target.value }
                                                        : c
                                                    ),
                                                  }
                                                : s
                                            )
                                          )
                                        }
                                        className="w-44 h-7 px-2 rounded bg-[#12171c] border border-[#394759] text-xs text-white"
                                      />
                                    ) : (
                                      cd.shortText
                                    )}
                                  </td>
                                  <td className="px-3 py-2.5 text-center text-[#98A6B5]">
                                    {cd.longText ? 'Yes' : '—'}
                                  </td>
                                  <td className="px-3 py-2.5 text-center">
                                    <input
                                      type="checkbox"
                                      checked={cd.usedInSelectedSet !== false}
                                      disabled={!changeMode}
                                      onChange={(e) =>
                                        setDraftSets((prev) =>
                                          prev.map((s) =>
                                            s.id === activeSet.id
                                              ? {
                                                  ...s,
                                                  codes: s.codes.map((c) =>
                                                    c.id === cd.id
                                                      ? { ...c, usedInSelectedSet: e.target.checked }
                                                      : c
                                                  ),
                                                }
                                              : s
                                          )
                                        )
                                      }
                                      className="accent-[#0070F2]"
                                    />
                                  </td>
                                  <td className="px-3 py-2.5">
                                    {changeMode ? (
                                      <select
                                        value={cd.valuationCode}
                                        onChange={(e) => {
                                          const val = e.target.value as 'A' | 'R';
                                          setDraftSets((prev) =>
                                            prev.map((s) =>
                                              s.id === activeSet.id
                                                ? {
                                                    ...s,
                                                    codes: s.codes.map((c) =>
                                                      c.id === cd.id
                                                        ? {
                                                            ...c,
                                                            valuationCode: val,
                                                            valuationText:
                                                              val === 'A' ? 'Accepted' : 'Rejected',
                                                            defectClass:
                                                              val === 'A'
                                                                ? ''
                                                                : c.defectClass || 'Critical defect',
                                                          }
                                                        : c
                                                    ),
                                                  }
                                                : s
                                            )
                                          );
                                        }}
                                        className="h-7 px-2 rounded bg-[#12171c] border border-[#394759] text-xs text-white"
                                      >
                                        <option value="A">Accepted (OK)</option>
                                        <option value="R">Rejected (not OK)</option>
                                      </select>
                                    ) : (
                                      <span
                                        className={
                                          cd.valuationCode === 'A'
                                            ? 'text-[#5DC122] font-medium'
                                            : 'text-[#FF5C77] font-medium'
                                        }
                                      >
                                        {cd.valuationCode === 'A'
                                          ? 'Accepted (OK)'
                                          : 'Rejected (not OK)'}
                                      </span>
                                    )}
                                  </td>
                                  <td className="px-3 py-2.5">
                                    {changeMode ? (
                                      <select
                                        value={cd.defectClass || ''}
                                        onChange={(e) =>
                                          setDraftSets((prev) =>
                                            prev.map((s) =>
                                              s.id === activeSet.id
                                                ? {
                                                    ...s,
                                                    codes: s.codes.map((c) =>
                                                      c.id === cd.id
                                                        ? { ...c, defectClass: e.target.value }
                                                        : c
                                                    ),
                                                  }
                                                : s
                                            )
                                          )
                                        }
                                        className="h-7 px-2 rounded bg-[#12171c] border border-[#394759] text-xs text-white"
                                      >
                                        <option value="">(Blank)</option>
                                        <option value="Critical defect">Critical defect</option>
                                        <option value="Major defect">Major defect</option>
                                        <option value="Minor defect">Minor defect</option>
                                      </select>
                                    ) : (
                                      <span
                                        className={
                                          cd.defectClass
                                            ? 'text-[#FF9AAA] font-medium'
                                            : 'text-[#7F91A4]'
                                        }
                                      >
                                        {cd.defectClass || ''}
                                      </span>
                                    )}
                                  </td>
                                  <td className="px-3 py-2.5 font-mono-num text-[#98A6B5]">
                                    {cd.createdBy || 'CB9980000011'}
                                  </td>
                                  <td className="px-3 py-2.5 font-mono-num text-[#98A6B5]">
                                    {fmtDate(cd.createdOn)}
                                  </td>
                                  <td className="px-3 py-2.5 font-mono-num text-[#98A6B5]">
                                    {cd.changedBy || 'CB9980000011'}
                                  </td>
                                  <td className="px-3 py-2.5 font-mono-num text-[#98A6B5]">
                                    {fmtDate(cd.changedOn)}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>

                {/* Footer */}
                <div className="px-4 py-3 bg-[#161c22] border-t border-[#2e3742] flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setPositionOpen(true)}
                      className="px-3 py-1.5 rounded border border-[#2e3742] bg-[#1c2228] hover:bg-[#242d37] text-[#EAECEE]"
                    >
                      Position...
                    </button>
                    <span className="font-mono-num text-[#98A6B5]">
                      Entry 1 of{' '}
                      {stage === 'sets' ? matchingSets.length : activeSet?.codes.length ?? 0}
                    </span>
                    <span className="hidden md:inline text-[#7F91A4]">· {statusMessage}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        handleUndo();
                        setStage('initial');
                      }}
                      className="px-3.5 py-1.5 rounded border border-[#2e3742] bg-[#1c2228] hover:bg-[#242d37] text-[#DCE2E8]"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={!changeMode}
                      onClick={handleSave}
                      className="px-4 py-1.5 rounded bg-[#0070F2] hover:bg-[#1B80F5] disabled:opacity-45 text-white font-medium flex items-center gap-1.5"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Save</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* AUTHENTIC SAP INFORMATION POPUP FOR CATALOG 3 */}
      {catalog3PopupOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          onClick={() => setCatalog3PopupOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[#1c2228] border border-[#2e3742] rounded-lg shadow-2xl overflow-hidden"
          >
            <div className="px-4 py-3 bg-[#161c22] border-b border-[#2e3742] flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <Info className="w-4 h-4 text-[#4db1ff]" />
                <span>Information</span>
              </div>
              <button
                type="button"
                onClick={() => setCatalog3PopupOpen(false)}
                className="text-[#98A6B5] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 flex items-start gap-3.5">
              <div className="h-9 w-9 rounded-full bg-[#0070F2]/20 border border-[#4db1ff]/50 flex items-center justify-center shrink-0">
                <Info className="w-5 h-5 text-[#4db1ff]" />
              </div>
              <div className="space-y-1.5 text-xs">
                <div className="font-semibold text-white text-sm">
                  Transaction no longer valid for catalog 3
                </div>
                <p className="text-[#C8D1DB] leading-relaxed">
                  You need to maintain catalog 3 (Usage Decisions) in Customizing.
                </p>
                <p className="font-mono-num text-[11px] text-[#8FA3B8] pt-1">
                  Message No. QS211 · Edit Selected Sets (QS51)
                </p>
              </div>
            </div>
            <div className="px-4 py-3 bg-[#161c22] border-t border-[#2e3742] flex justify-end">
              <button
                type="button"
                onClick={() => setCatalog3PopupOpen(false)}
                className="px-4 py-1.5 rounded bg-[#0070F2] hover:bg-[#1B80F5] text-xs font-medium text-white"
              >
                Continue
              </button>
            </div>
          </div>
        </div>
      )}

      {/* F4 VALUE HELP: CATALOG */}
      {f4CatalogOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setF4CatalogOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[#1c2228] border border-[#2e3742] rounded-lg shadow-2xl overflow-hidden"
          >
            <div className="px-4 py-3 bg-[#161c22] border-b border-[#2e3742] flex items-center justify-between">
              <div className="text-sm font-semibold text-white">Catalog — Value Help (F4)</div>
              <button
                type="button"
                onClick={() => setF4CatalogOpen(false)}
                className="text-[#98A6B5] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="divide-y divide-[#25303D]">
              {CATALOG_OPTIONS.map((c) => (
                <button
                  key={c.code}
                  type="button"
                  onClick={() => {
                    setCatalogInput(c.code);
                    setF4CatalogOpen(false);
                  }}
                  className="w-full px-4 py-3 text-left hover:bg-[#242d37] flex items-center justify-between"
                >
                  <div>
                    <span className="font-mono-num text-xs font-semibold text-[#4db1ff] mr-2">
                      {c.code}
                    </span>
                    <span className="text-xs text-white">{c.name}</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#8FA3B8]" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* F4 VALUE HELP: PLANT */}
      {f4PlantOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setF4PlantOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[#1c2228] border border-[#2e3742] rounded-lg shadow-2xl overflow-hidden"
          >
            <div className="px-4 py-3 bg-[#161c22] border-b border-[#2e3742] flex items-center justify-between">
              <div className="text-sm font-semibold text-white">Plant — Value Help (F4)</div>
              <button
                type="button"
                onClick={() => setF4PlantOpen(false)}
                className="text-[#98A6B5] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="divide-y divide-[#25303D]">
              {PLANTS.map((pl) => (
                <button
                  key={pl.code}
                  type="button"
                  onClick={() => {
                    setPlantInput(pl.code);
                    setF4PlantOpen(false);
                  }}
                  className="w-full px-4 py-3 text-left hover:bg-[#242d37] flex items-center justify-between"
                >
                  <div>
                    <span className="font-mono-num text-xs font-semibold text-[#4db1ff] mr-2">
                      {pl.code}
                    </span>
                    <span className="text-xs text-white">{pl.name}</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#8FA3B8]" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* F4 VALUE HELP: SELECTED SET */}
      {f4SetOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setF4SetOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[#1c2228] border border-[#2e3742] rounded-lg shadow-2xl overflow-hidden"
          >
            <div className="px-4 py-3 bg-[#161c22] border-b border-[#2e3742] flex items-center justify-between">
              <div className="text-sm font-semibold text-white">
                Selected Set — Value Help (Plant {plantInput})
              </div>
              <button
                type="button"
                onClick={() => setF4SetOpen(false)}
                className="text-[#98A6B5] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="divide-y divide-[#25303D]">
              {draftSets
                .filter((s) => s.catalogType === '1')
                .map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setSelectedSetFilter(s.selectedSet);
                      setF4SetOpen(false);
                    }}
                    className="w-full px-4 py-3 text-left hover:bg-[#242d37] flex items-center justify-between"
                  >
                    <div>
                      <span className="font-mono-num text-xs font-semibold text-[#4db1ff] mr-2">
                        {s.selectedSet}
                      </span>
                      <span className="text-xs text-white">{s.description}</span>
                    </div>
                    <span className="font-mono-num text-[11px] text-[#98A6B5]">
                      Plant {s.plant}
                    </span>
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* POSITION MODAL */}
      {positionOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setPositionOpen(false)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const q = positionInput.trim().toUpperCase();
              if (stage === 'sets') {
                const found = matchingSets.find((s) =>
                  s.selectedSet.toUpperCase().startsWith(q)
                );
                if (found) setActiveSetId(found.id);
              } else if (stage === 'codes' && activeSet) {
                const found = activeSet.codes.find((c) => c.code.toUpperCase().startsWith(q));
                if (found) setCheckedCodeIds([found.id]);
              }
              setPositionOpen(false);
              setPositionInput('');
            }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-[#1c2228] border border-[#2e3742] rounded-lg shadow-2xl overflow-hidden"
          >
            <div className="px-4 py-3 bg-[#161c22] border-b border-[#2e3742] flex items-center justify-between">
              <div className="text-sm font-semibold text-white">Position</div>
              <button
                type="button"
                onClick={() => setPositionOpen(false)}
                className="text-[#98A6B5] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#8FA3B8] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  autoFocus
                  value={positionInput}
                  onChange={(e) => setPositionInput(e.target.value)}
                  placeholder={stage === 'sets' ? 'e.g. RM01' : 'e.g. GOOD'}
                  className="w-full h-9 pl-8 pr-3 rounded bg-[#12171c] border border-[#394759] font-mono-num text-xs text-white uppercase"
                />
              </div>
            </div>
            <div className="px-4 py-2.5 bg-[#161c22] border-t border-[#2e3742] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPositionOpen(false)}
                className="px-3 py-1.5 rounded border border-[#2e3742] text-xs text-[#DCE2E8]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-3.5 py-1.5 rounded bg-[#0070F2] text-xs font-medium text-white"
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
