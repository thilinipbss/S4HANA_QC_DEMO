import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Copy,
  Edit3,
  FileText,
  FolderOpen,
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
import { CatalogCodeItem, CatalogSelectedSet } from '../types/qm';

type CodeGroupStage = 'initial' | 'groups' | 'codes';

const CATALOG_CATALOG = [
  { code: '1', name: 'Characteristic Attributes', desc: 'Qualitative attributes for inspection characteristics' },
  { code: '3', name: 'Usage Decisions', desc: 'Usage decision codes for inspection lots' },
];

function fmtDate(iso?: string) {
  if (!iso) return '04.07.2026';
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}.${parts[1]}.${parts[0]}`;
}

export const EditCodeGroupsScreen: React.FC = () => {
  const {
    catalogSets,
    replaceCatalogSets,
    role,
    navigateTo,
    pushToast,
    setBreadcrumbs,
  } = useQM();

  const canEdit = role === 'ALL' || role === 'ENGINEER';

  const [stage, setStage] = useState<CodeGroupStage>('initial');
  const [catalogInput, setCatalogInput] = useState<'1' | '3'>('1');
  const [codeGroupFilterInput, setCodeGroupFilterInput] = useState('');
  const [changeMode, setChangeMode] = useState<boolean>(canEdit);
  const [draftSets, setDraftSets] = useState<CatalogSelectedSet[]>(() =>
    JSON.parse(JSON.stringify(catalogSets))
  );
  const [activeGroupId, setActiveGroupId] = useState<string>(catalogSets[0]?.id ?? '');
  const [checkedGroupIds, setCheckedGroupIds] = useState<string[]>([]);
  const [checkedCodeIds, setCheckedCodeIds] = useState<string[]>([]);
  const [treeExpanded, setTreeExpanded] = useState(true);

  // WebGUI Menus & Popups
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [f4CatalogOpen, setF4CatalogOpen] = useState(false);
  const [f4GroupOpen, setF4GroupOpen] = useState(false);
  const [positionOpen, setPositionOpen] = useState(false);
  const [positionInput, setPositionInput] = useState('');
  const [longTextModal, setLongTextModal] = useState<{
    title: string;
    value: string;
    onApply: (val: string) => void;
  } | null>(null);
  const [classModalGroup, setClassModalGroup] = useState<CatalogSelectedSet | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>(
    'Enter Catalog (1 or 3) and click Continue to maintain Code Groups.'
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

  const catalogMeta =
    CATALOG_CATALOG.find((c) => c.code === catalogInput) ?? CATALOG_CATALOG[0];

  const catalogGroups = useMemo(() => {
    const q = codeGroupFilterInput.trim().toLowerCase();
    return draftSets.filter((s) => {
      if (s.catalogType !== catalogInput) return false;
      if (!q || q === '*') return true;
      const cg = (s.codeGroup || s.selectedSet).toLowerCase();
      return cg.includes(q);
    });
  }, [draftSets, catalogInput, codeGroupFilterInput]);

  const activeGroup =
    catalogGroups.find((g) => g.id === activeGroupId) ?? catalogGroups[0] ?? null;

  useEffect(() => {
    const crumbs: { label: string; onClick?: () => void }[] = [
      { label: 'Perfect Business', onClick: () => navigateTo({ route: 'launchpad' }) },
      {
        label: 'Edit Code Groups (QS41)',
        onClick: () => setStage('initial'),
      },
    ];
    if (stage === 'initial') {
      crumbs.push({ label: 'Edit Catalog: Initial Screen' });
    } else if (stage === 'groups') {
      crumbs.push({
        label: `Maintain Code Groups: ${changeMode ? 'Change' : 'Display'} (Catalog ${catalogInput})`,
      });
    } else if (stage === 'codes') {
      crumbs.push({
        label: `Maintain Code Groups (Catalog ${catalogInput})`,
        onClick: () => setStage('groups'),
      });
      crumbs.push({
        label: `Codes: ${changeMode ? 'Change' : 'Display'} (${
          activeGroup?.codeGroup || activeGroup?.selectedSet || '0010'
        })`,
      });
    }
    setBreadcrumbs(crumbs);
  }, [stage, changeMode, catalogInput, activeGroup?.codeGroup, activeGroup?.selectedSet, navigateTo, setBreadcrumbs]);

  const handleCheckInitial = () => {
    setStatusMessage(
      `Catalog ${catalogInput} (${catalogMeta.name}) verified — ${catalogGroups.length} Code Group(s) available.`
    );
    pushToast({
      type: 'info',
      title: `Catalog ${catalogInput} (${catalogMeta.name}) valid`,
      detail: `${catalogGroups.length} matching code group(s) found.`,
    });
  };

  const handleContinueInitial = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (catalogGroups.length > 0 && !catalogGroups.some((g) => g.id === activeGroupId)) {
      setActiveGroupId(catalogGroups[0].id);
    }
    setStage('groups');
    setStatusMessage(
      `Loaded Catalog ${catalogInput} (${catalogMeta.name}) · ${catalogGroups.length} Code Group(s).`
    );
  };

  const handleToggleChangeDisplay = () => {
    if (!canEdit) {
      pushToast({
        type: 'warning',
        title: 'Display Only (Technician Role)',
        detail: 'Switch to Quality Engineer or All Roles to edit Code Groups.',
      });
      return;
    }
    setChangeMode((v) => !v);
    setStatusMessage(!changeMode ? 'Switched to Change mode.' : 'Switched to Display mode.');
  };

  const handleNewGroupEntry = () => {
    if (!changeMode) return;
    const nextNum = String(10 * (catalogGroups.length + 1)).padStart(4, '0');
    const created: CatalogSelectedSet = {
      id: `cg-${Date.now()}`,
      catalogType: catalogInput,
      catalogTitle: catalogMeta.name,
      codeGroup: nextNum,
      codeGroupText: 'New Code Group',
      selectedSet: catalogInput === '1' ? `RM${nextNum.slice(-2)}` : `UD${nextNum.slice(-2)}`,
      plant: '1100',
      description: 'New Code Group',
      status: 'Released',
      used: false,
      createdBy: 'CB9980000011',
      createdOn: '2026-12-09',
      changedBy: 'CB9980000011',
      changedOn: '2026-12-09',
      codes: [],
    };
    setDraftSets((prev) => [...prev, created]);
    setActiveGroupId(created.id);
    setStatusMessage(`Added new Code Group ${nextNum}. Click Save to commit.`);
  };

  const handleCopyGroupAs = () => {
    if (!changeMode || !activeGroup) return;
    const nextNum = String(10 * (catalogGroups.length + 1)).padStart(4, '0');
    const copy: CatalogSelectedSet = {
      ...JSON.parse(JSON.stringify(activeGroup)),
      id: `cg-copy-${Date.now()}`,
      codeGroup: nextNum,
      codeGroupText: `${activeGroup.codeGroupText || activeGroup.description} (Copy)`,
      selectedSet: `${activeGroup.selectedSet}_C`,
      used: false,
      createdOn: '2026-12-09',
      changedOn: '2026-12-09',
    };
    setDraftSets((prev) => [...prev, copy]);
    setActiveGroupId(copy.id);
    setStatusMessage(`Copied Code Group ${activeGroup.codeGroup || activeGroup.selectedSet} as ${nextNum}.`);
  };

  const handleDeleteSelectedGroups = () => {
    if (!changeMode || checkedGroupIds.length === 0) return;
    setDraftSets((prev) => prev.filter((g) => !checkedGroupIds.includes(g.id)));
    setCheckedGroupIds([]);
    setStatusMessage(`Removed ${checkedGroupIds.length} selected Code Group(s).`);
  };

  const handleUndoChanges = () => {
    setDraftSets(JSON.parse(JSON.stringify(catalogSets)));
    setCheckedGroupIds([]);
    setCheckedCodeIds([]);
    setStatusMessage('Reverted unsaved changes.');
  };

  const handleNewCodeEntry = () => {
    if (!changeMode || !activeGroup) return;
    const cgCode = activeGroup.codeGroup || activeGroup.selectedSet;
    const newCode: CatalogCodeItem = {
      id: `code-${Date.now()}`,
      codeGroup: cgCode,
      code: `C${String(activeGroup.codes.length + 1).padStart(3, '0')}`,
      shortText: 'New Attribute Code',
      valuationCode: 'A',
      valuationText: 'Accepted',
      defectClass: '',
      deactivated: false,
      usedInSelectedSet: false,
      createdBy: 'CB9980000011',
      createdOn: '2026-12-09',
      changedBy: 'CB9980000011',
      changedOn: '2026-12-09',
    };
    setDraftSets((prev) =>
      prev.map((g) => (g.id === activeGroup.id ? { ...g, codes: [...g.codes, newCode] } : g))
    );
    setStatusMessage(`Added code ${newCode.code} to Code Group ${cgCode}.`);
  };

  const handleDeleteSelectedCodes = () => {
    if (!changeMode || !activeGroup || checkedCodeIds.length === 0) return;
    setDraftSets((prev) =>
      prev.map((g) =>
        g.id === activeGroup.id
          ? { ...g, codes: g.codes.filter((c) => !checkedCodeIds.includes(c.id)) }
          : g
      )
    );
    setCheckedCodeIds([]);
    setStatusMessage(`Deleted ${checkedCodeIds.length} code(s) from draft.`);
  };

  const handleSave = () => {
    replaceCatalogSets(
      draftSets,
      `Code Groups & Codes saved (Catalog ${catalogInput} · QS41)`
    );
    setStatusMessage(`Data was saved for Catalog ${catalogInput} (${catalogMeta.name}).`);
  };

  const handlePositionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = positionInput.trim().toUpperCase();
    if (!q) {
      setPositionOpen(false);
      return;
    }
    if (stage === 'groups') {
      const match = catalogGroups.find((g) =>
        (g.codeGroup || g.selectedSet).toUpperCase().startsWith(q)
      );
      if (match) {
        setActiveGroupId(match.id);
        setStatusMessage(`Positioned to Code Group ${match.codeGroup || match.selectedSet}.`);
      } else {
        setStatusMessage(`No Code Group starting with "${q}" found.`);
      }
    } else if (stage === 'codes' && activeGroup) {
      const match = activeGroup.codes.find((c) => c.code.toUpperCase().startsWith(q));
      if (match) {
        setCheckedCodeIds([match.id]);
        setStatusMessage(`Positioned to Code ${match.code}.`);
      } else {
        setStatusMessage(`No Code starting with "${q}" found.`);
      }
    }
    setPositionOpen(false);
    setPositionInput('');
  };

  const menus = [
    {
      name: 'Catalogs',
      items: [
        { label: 'Initial Screen (Other Catalog)', action: () => setStage('initial') },
        { label: 'Save (Ctrl+S)', action: handleSave, disabled: stage === 'initial' || !changeMode },
        { label: 'Exit to Launchpad', action: () => navigateTo({ route: 'launchpad' }) },
      ],
    },
    {
      name: 'Edit',
      items: [
        { label: changeMode ? 'Switch to Display' : 'Switch to Change', action: handleToggleChangeDisplay },
        { label: 'Undo Change', action: handleUndoChanges },
      ],
    },
    {
      name: 'Goto',
      items: [
        { label: 'Maintain Code Groups', action: () => stage !== 'initial' && setStage('groups') },
        { label: 'Codes', action: () => stage !== 'initial' && activeGroup && setStage('codes') },
        { label: 'Edit Selected Sets (QS51)', action: () => navigateTo({ route: 'edit-selected-sets' }) },
      ],
    },
    {
      name: 'System',
      items: [
        {
          label: 'Status (#InspectionCodeGroup-edit)',
          action: () =>
            pushToast({
              type: 'info',
              title: 'Transaction QS41 · #InspectionCodeGroup-edit?sap-ui-tech-hint=GUI',
              detail: `Catalog ${catalogInput} (${catalogMeta.name}) · Mode: ${changeMode ? 'Change' : 'Display'}`,
            }),
        },
      ],
    },
    {
      name: 'Help',
      items: [
        {
          label: 'Application Help (QS41)',
          action: () =>
            pushToast({
              type: 'info',
              title: 'Edit Code Groups (QS41)',
              detail: 'Select a Code Group row and double-click "Codes" in the left Dialog Structure tree to view/edit codes.',
            }),
        },
      ],
    },
  ];

  const renderWebGuiMenuBar = () => (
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
          className="px-2.5 py-1 rounded text-[#DCE2E8] hover:bg-[#242d37] transition-colors"
        >
          Exit
        </button>
      </div>

      <div className="font-mono-num text-[11px] text-[#8FA3B8]">
        #InspectionCodeGroup-edit · GUI
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="bg-[#1c2228] border border-[#2e3742] rounded-lg overflow-hidden shadow-lg">
        {/* Top WebGUI Menu Bar */}
        {renderWebGuiMenuBar()}

        {/* STAGE 0: INITIAL SCREEN */}
        {stage === 'initial' && (
          <div>
            {/* Screen Title + Sub-Toolbar (Check) */}
            <div className="px-5 py-3 bg-[#1c2228] border-b border-[#2e3742] flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-base font-semibold text-white">
                  Edit Catalog: Initial Screen
                </h1>
                <p className="text-[11px] text-[#98A6B5] mt-0.5">
                  Perfect Business QM · Edit Code Groups (QS41)
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCheckInitial}
                  className="px-3 py-1.5 rounded border border-[#2e3742] bg-[#232b34] hover:bg-[#2a3440] text-xs font-medium text-[#EAECEE] flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#5DC122]" />
                  <span>Check</span>
                </button>
              </div>
            </div>

            {/* Form Body */}
            <form onSubmit={handleContinueInitial} className="p-6 space-y-6">
              <div className="max-w-xl bg-[#161c22] border border-[#2e3742] rounded-md p-5 space-y-4">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#98A6B5] border-b border-[#2e3742] pb-2">
                  Selection Criteria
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
                        onChange={(e) => {
                          const v = e.target.value.trim();
                          if (v === '1' || v === '3') setCatalogInput(v);
                        }}
                        className="w-full h-9 pl-3 pr-8 rounded bg-[#12171c] border border-[#394759] font-mono-num text-sm text-white focus:border-[#4db1ff] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setF4CatalogOpen(true)}
                        title="F4 Value Help: Catalog"
                        className="absolute right-1 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded bg-[#232b34] hover:bg-[#2e3742] text-[10px] font-mono-num text-[#4db1ff]"
                      >
                        F4
                      </button>
                    </div>
                    <span className="text-xs text-[#98A6B5]">{catalogMeta.name}</span>
                  </div>
                </div>

                {/* Code Group (optional) */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                  <label className="sm:col-span-4 text-xs text-[#DCE2E8]">
                    Code Group
                  </label>
                  <div className="sm:col-span-8 flex items-center gap-2">
                    <div className="relative w-44">
                      <input
                        type="text"
                        value={codeGroupFilterInput}
                        onChange={(e) => setCodeGroupFilterInput(e.target.value)}
                        placeholder="All (*)"
                        className="w-full h-9 pl-3 pr-9 rounded bg-[#12171c] border border-[#394759] font-mono-num text-sm text-white uppercase focus:border-[#4db1ff] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setF4GroupOpen(true)}
                        title="F4 Value Help: Code Group"
                        className="absolute right-1 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded bg-[#232b34] hover:bg-[#2e3742] text-[10px] font-mono-num text-[#4db1ff]"
                      >
                        F4
                      </button>
                    </div>
                    <span className="text-[11px] text-[#7F91A4]">Optional (e.g. 0010)</span>
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="pt-4 border-t border-[#2e3742] flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-[#98A6B5]">{statusMessage}</span>
                <div className="flex items-center gap-2">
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

        {/* STAGE 1 & 2: DIALOG STRUCTURE + DETAIL SCREENS */}
        {stage !== 'initial' && (
          <div>
            {/* Detail Title Bar */}
            <div className="px-5 py-3 bg-[#1c2228] border-b border-[#2e3742] flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-base font-semibold text-white">
                  {stage === 'groups'
                    ? `Maintain Code Groups: ${changeMode ? 'Change' : 'Display'}`
                    : `Codes: ${changeMode ? 'Change' : 'Display'}`}
                </h1>
                <p className="text-[11px] text-[#98A6B5] mt-0.5">
                  QS41 · {changeMode ? 'Change Mode Active' : 'Display Mode'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStage('initial')}
                className="px-3 py-1.5 rounded border border-[#2e3742] bg-[#161c22] hover:bg-[#242d37] text-xs text-[#4db1ff]"
              >
                Other Catalog (Initial Screen)
              </button>
            </div>

            {/* WebGUI Action Toolbar */}
            <div className="px-4 py-2 bg-[#161c22] border-b border-[#2e3742] flex flex-wrap items-center gap-1.5 text-xs">
              <button
                type="button"
                onClick={handleToggleChangeDisplay}
                className={`px-2.5 py-1.5 rounded border flex items-center gap-1.5 font-medium transition-colors ${
                  changeMode
                    ? 'bg-[#0070F2]/20 border-[#4db1ff]/50 text-[#4db1ff]'
                    : 'bg-[#1c2228] border-[#2e3742] text-[#EAECEE] hover:bg-[#242d37]'
                }`}
              >
                {canEdit ? <Edit3 className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                <span>Change -&gt; Display</span>
              </button>

              {stage === 'groups' ? (
                <>
                  <button
                    type="button"
                    disabled={!changeMode}
                    onClick={handleNewGroupEntry}
                    className="px-2.5 py-1.5 rounded border border-[#2e3742] bg-[#1c2228] hover:bg-[#242d37] disabled:opacity-40 text-[#EAECEE] flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5 text-[#4db1ff]" />
                    <span>New Entries</span>
                  </button>
                  <button
                    type="button"
                    disabled={!changeMode || !activeGroup}
                    onClick={handleCopyGroupAs}
                    className="px-2.5 py-1.5 rounded border border-[#2e3742] bg-[#1c2228] hover:bg-[#242d37] disabled:opacity-40 text-[#EAECEE] flex items-center gap-1"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy As</span>
                  </button>
                  <button
                    type="button"
                    disabled={!changeMode || checkedGroupIds.length === 0}
                    onClick={handleDeleteSelectedGroups}
                    className="px-2.5 py-1.5 rounded border border-[#2e3742] bg-[#1c2228] hover:bg-[#242d37] disabled:opacity-40 text-[#FF8CA0] flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                  <button
                    type="button"
                    disabled={!changeMode}
                    onClick={handleUndoChanges}
                    className="px-2.5 py-1.5 rounded border border-[#2e3742] bg-[#1c2228] hover:bg-[#242d37] disabled:opacity-40 text-[#EAECEE] flex items-center gap-1"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Undo Change</span>
                  </button>
                  <span className="h-4 w-px bg-[#2e3742] mx-1" />
                  <button
                    type="button"
                    onClick={() => setCheckedGroupIds(catalogGroups.map((g) => g.id))}
                    className="px-2.5 py-1.5 rounded border border-[#2e3742] bg-[#1c2228] hover:bg-[#242d37] text-[#C8D1DB]"
                  >
                    Select All
                  </button>
                  <button
                    type="button"
                    onClick={() => setCheckedGroupIds([])}
                    className="px-2.5 py-1.5 rounded border border-[#2e3742] bg-[#1c2228] hover:bg-[#242d37] text-[#C8D1DB]"
                  >
                    Deselect All
                  </button>
                  <button
                    type="button"
                    disabled={!activeGroup}
                    onClick={() => {
                      if (!activeGroup) return;
                      setLongTextModal({
                        title: `Long Text — Code Group ${activeGroup.codeGroup || activeGroup.selectedSet}`,
                        value: activeGroup.longText || '',
                        onApply: (val) =>
                          setDraftSets((prev) =>
                            prev.map((g) => (g.id === activeGroup.id ? { ...g, longText: val } : g))
                          ),
                      });
                    }}
                    className="px-2.5 py-1.5 rounded border border-[#2e3742] bg-[#1c2228] hover:bg-[#242d37] disabled:opacity-40 text-[#C8D1DB] flex items-center gap-1"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Long Text</span>
                  </button>
                  <button
                    type="button"
                    disabled={!activeGroup}
                    onClick={() => activeGroup && setClassModalGroup(activeGroup)}
                    className="px-2.5 py-1.5 rounded border border-[#2e3742] bg-[#1c2228] hover:bg-[#242d37] disabled:opacity-40 text-[#C8D1DB] flex items-center gap-1"
                  >
                    <Tag className="w-3.5 h-3.5" />
                    <span>Classification</span>
                  </button>
                </>
              ) : (
                <>
                  {changeMode && (
                    <>
                      <button
                        type="button"
                        onClick={handleNewCodeEntry}
                        className="px-2.5 py-1.5 rounded border border-[#2e3742] bg-[#1c2228] hover:bg-[#242d37] text-[#EAECEE] flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5 text-[#4db1ff]" />
                        <span>New Entries</span>
                      </button>
                      <button
                        type="button"
                        disabled={checkedCodeIds.length === 0}
                        onClick={handleDeleteSelectedCodes}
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
                      activeGroup && setCheckedCodeIds(activeGroup.codes.map((c) => c.id))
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
                  <button
                    type="button"
                    disabled={!activeGroup || activeGroup.codes.length === 0}
                    onClick={() => {
                      if (!activeGroup) return;
                      const targetCode =
                        activeGroup.codes.find((c) => checkedCodeIds.includes(c.id)) ??
                        activeGroup.codes[0];
                      if (!targetCode) return;
                      setLongTextModal({
                        title: `Long Text — Code ${targetCode.code}`,
                        value: targetCode.longText || '',
                        onApply: (val) =>
                          setDraftSets((prev) =>
                            prev.map((g) =>
                              g.id === activeGroup.id
                                ? {
                                    ...g,
                                    codes: g.codes.map((c) =>
                                      c.id === targetCode.id ? { ...c, longText: val } : c
                                    ),
                                  }
                                : g
                            )
                          ),
                      });
                    }}
                    className="px-2.5 py-1.5 rounded border border-[#2e3742] bg-[#1c2228] hover:bg-[#242d37] text-[#C8D1DB] flex items-center gap-1"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Long Text</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateTo({ route: 'edit-selected-sets' })}
                    className="px-2.5 py-1.5 rounded border border-[#2e3742] bg-[#1c2228] hover:bg-[#242d37] text-[#4db1ff]"
                  >
                    Use in Selected Set
                  </button>
                </>
              )}
            </div>

            {/* Split Layout: Left Dialog Structure Tree + Right Table Workspace */}
            <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[420px]">
              {/* Left Dialog Structure Tree */}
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
                      aria-label="Toggle Dialog Structure"
                    >
                      {treeExpanded ? (
                        <ChevronDown className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setStage('groups')}
                      className={`flex-1 px-2 py-1.5 rounded text-left flex items-center gap-1.5 transition-colors ${
                        stage === 'groups'
                          ? 'bg-[#0070F2]/20 text-[#4db1ff] font-semibold border border-[#0070F2]/40'
                          : 'text-[#DCE2E8] hover:bg-[#1c2228]'
                      }`}
                    >
                      <FolderOpen className="w-3.5 h-3.5 shrink-0" />
                      <span>Maintain Code Groups</span>
                    </button>
                  </div>

                  {treeExpanded && (
                    <div className="pl-6">
                      <button
                        type="button"
                        disabled={!activeGroup}
                        onClick={() => activeGroup && setStage('codes')}
                        onDoubleClick={() => activeGroup && setStage('codes')}
                        className={`w-full px-2.5 py-1.5 rounded text-left flex items-center gap-1.5 transition-colors disabled:opacity-40 ${
                          stage === 'codes'
                            ? 'bg-[#0070F2]/20 text-[#4db1ff] font-semibold border border-[#0070F2]/40'
                            : 'text-[#C8D1DB] hover:bg-[#1c2228] hover:text-white'
                        }`}
                      >
                        <ChevronRight className="w-3 h-3 shrink-0 opacity-70" />
                        <span>Codes</span>
                      </button>
                    </div>
                  )}
                </div>

                <div className="mt-5 p-2.5 rounded bg-[#12171c] border border-[#2e3742] text-[11px] text-[#8FA3B8] leading-snug">
                  Select a Code Group row, then click <strong className="text-[#4db1ff]">Codes</strong>{' '}
                  to display or maintain its catalog codes.
                </div>
              </aside>

              {/* Right Content Pane */}
              <div className="lg:col-span-9 xl:col-span-10 flex flex-col justify-between min-w-0">
                <div className="p-4 space-y-4">
                  {/* Context Header Strip */}
                  <div className="bg-[#161c22] border border-[#2e3742] rounded-md px-4 py-3 flex flex-wrap items-center gap-x-8 gap-y-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="text-[#98A6B5]">Catalog:</span>
                      <span className="font-mono-num font-semibold px-2 py-0.5 rounded bg-[#12171c] border border-[#2e3742] text-[#4db1ff]">
                        {catalogInput}
                      </span>
                      <span className="text-white font-medium">{catalogMeta.name}</span>
                    </div>

                    {stage === 'codes' && activeGroup && (
                      <div className="flex items-center gap-2">
                        <span className="text-[#98A6B5]">Code Group:</span>
                        <span className="font-mono-num font-semibold px-2 py-0.5 rounded bg-[#12171c] border border-[#2e3742] text-[#4db1ff]">
                          {activeGroup.codeGroup || activeGroup.selectedSet}
                        </span>
                        <span className="text-white font-medium">
                          {activeGroup.codeGroupText || activeGroup.description}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* DETAIL SCREEN 1 TABLE: CODE GROUPS */}
                  {stage === 'groups' && (
                    <div className="border border-[#2e3742] rounded-md overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs whitespace-nowrap">
                          <thead>
                            <tr className="bg-[#161c22] border-b border-[#2e3742] text-[#98A6B5] text-left">
                              <th className="px-3 py-2.5 w-8"></th>
                              <th className="px-3 py-2.5 font-medium">Code Group</th>
                              <th className="px-3 py-2.5 font-medium">Short Text</th>
                              <th className="px-3 py-2.5 font-medium">Status of Code Group</th>
                              <th className="px-3 py-2.5 font-medium text-center">Long text</th>
                              <th className="px-3 py-2.5 font-medium">Classification</th>
                              <th className="px-3 py-2.5 font-medium text-center">Used</th>
                              <th className="px-3 py-2.5 font-medium">Created By</th>
                              <th className="px-3 py-2.5 font-medium">Created On</th>
                              <th className="px-3 py-2.5 font-medium">Changed By</th>
                              <th className="px-3 py-2.5 font-medium">Changed On</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#25303D]">
                            {catalogGroups.map((grp) => {
                              const isActive = activeGroup?.id === grp.id;
                              const isChecked = checkedGroupIds.includes(grp.id);
                              const cgCode = grp.codeGroup || grp.selectedSet;
                              const cgText = grp.codeGroupText || grp.description;
                              return (
                                <tr
                                  key={grp.id}
                                  onClick={() => setActiveGroupId(grp.id)}
                                  onDoubleClick={() => {
                                    setActiveGroupId(grp.id);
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
                                        setActiveGroupId(grp.id);
                                        setCheckedGroupIds((prev) =>
                                          e.target.checked
                                            ? [...prev, grp.id]
                                            : prev.filter((id) => id !== grp.id)
                                        );
                                      }}
                                      className="accent-[#0070F2]"
                                    />
                                  </td>
                                  <td className="px-3 py-2.5 font-mono-num font-semibold text-[#4db1ff]">
                                    {changeMode ? (
                                      <input
                                        type="text"
                                        value={cgCode}
                                        onChange={(e) =>
                                          setDraftSets((prev) =>
                                            prev.map((g) =>
                                              g.id === grp.id
                                                ? { ...g, codeGroup: e.target.value.toUpperCase() }
                                                : g
                                            )
                                          )
                                        }
                                        className="w-20 h-7 px-2 rounded bg-[#12171c] border border-[#394759] font-mono-num text-xs text-[#4db1ff]"
                                      />
                                    ) : (
                                      cgCode
                                    )}
                                  </td>
                                  <td className="px-3 py-2.5 text-white">
                                    {changeMode ? (
                                      <input
                                        type="text"
                                        value={cgText}
                                        onChange={(e) =>
                                          setDraftSets((prev) =>
                                            prev.map((g) =>
                                              g.id === grp.id
                                                ? { ...g, codeGroupText: e.target.value }
                                                : g
                                            )
                                          )
                                        }
                                        className="w-56 h-7 px-2 rounded bg-[#12171c] border border-[#394759] text-xs text-white"
                                      />
                                    ) : (
                                      cgText
                                    )}
                                  </td>
                                  <td className="px-3 py-2.5">
                                    {changeMode ? (
                                      <select
                                        value={grp.status}
                                        onChange={(e) =>
                                          setDraftSets((prev) =>
                                            prev.map((g) =>
                                              g.id === grp.id
                                                ? {
                                                    ...g,
                                                    status: e.target.value as
                                                      | 'Released'
                                                      | 'Created'
                                                      | 'Locked',
                                                  }
                                                : g
                                            )
                                          )
                                        }
                                        className="h-7 px-2 rounded bg-[#12171c] border border-[#394759] text-xs text-white"
                                      >
                                        <option value="Released">Released</option>
                                        <option value="Created">Created</option>
                                        <option value="Locked">Locked</option>
                                      </select>
                                    ) : (
                                      <span className="text-[#5DC122] font-medium">
                                        {grp.status}
                                      </span>
                                    )}
                                  </td>
                                  <td className="px-3 py-2.5 text-center">
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setLongTextModal({
                                          title: `Long Text — Code Group ${cgCode}`,
                                          value: grp.longText || '',
                                          onApply: (val) =>
                                            setDraftSets((prev) =>
                                              prev.map((g) =>
                                                g.id === grp.id ? { ...g, longText: val } : g
                                              )
                                            ),
                                        });
                                      }}
                                      className="text-[#4db1ff] hover:underline"
                                      title="View / Edit Long Text"
                                    >
                                      {grp.longText ? 'Yes' : '—'}
                                    </button>
                                  </td>
                                  <td className="px-3 py-2.5 text-[#98A6B5]">
                                    {grp.classification || '—'}
                                  </td>
                                  <td className="px-3 py-2.5 text-center">
                                    <input
                                      type="checkbox"
                                      checked={grp.used ?? true}
                                      readOnly
                                      className="accent-[#0070F2]"
                                    />
                                  </td>
                                  <td className="px-3 py-2.5 font-mono-num text-[#98A6B5]">
                                    {grp.createdBy || 'CB9980000011'}
                                  </td>
                                  <td className="px-3 py-2.5 font-mono-num text-[#98A6B5]">
                                    {fmtDate(grp.createdOn)}
                                  </td>
                                  <td className="px-3 py-2.5 font-mono-num text-[#98A6B5]">
                                    {grp.changedBy || 'CB9980000011'}
                                  </td>
                                  <td className="px-3 py-2.5 font-mono-num text-[#98A6B5]">
                                    {fmtDate(grp.changedOn)}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* DETAIL SCREEN 2 TABLE: CODES */}
                  {stage === 'codes' && activeGroup && (
                    <div className="border border-[#2e3742] rounded-md overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs whitespace-nowrap">
                          <thead>
                            <tr className="bg-[#161c22] border-b border-[#2e3742] text-[#98A6B5] text-left">
                              <th className="px-3 py-2.5 w-8"></th>
                              <th className="px-3 py-2.5 font-medium">Code</th>
                              <th className="px-3 py-2.5 font-medium">Short Text for Code</th>
                              <th className="px-3 py-2.5 font-medium text-center">LText for Code</th>
                              <th className="px-3 py-2.5 font-medium text-center">Deactivated</th>
                              <th className="px-3 py-2.5 font-medium">Usage in Selected Set</th>
                              <th className="px-3 py-2.5 font-medium text-center">Used</th>
                              <th className="px-3 py-2.5 font-medium">Created By</th>
                              <th className="px-3 py-2.5 font-medium">Created On</th>
                              <th className="px-3 py-2.5 font-medium">Changed By</th>
                              <th className="px-3 py-2.5 font-medium">Changed On</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#25303D]">
                            {activeGroup.codes.map((cd) => {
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
                                  <td className="px-3 py-2.5 font-mono-num font-semibold text-[#4db1ff]">
                                    {changeMode ? (
                                      <input
                                        type="text"
                                        value={cd.code}
                                        onChange={(e) =>
                                          setDraftSets((prev) =>
                                            prev.map((g) =>
                                              g.id === activeGroup.id
                                                ? {
                                                    ...g,
                                                    codes: g.codes.map((c) =>
                                                      c.id === cd.id
                                                        ? { ...c, code: e.target.value.toUpperCase() }
                                                        : c
                                                    ),
                                                  }
                                                : g
                                            )
                                          )
                                        }
                                        className="w-20 h-7 px-2 rounded bg-[#12171c] border border-[#394759] font-mono-num text-xs text-[#4db1ff]"
                                      />
                                    ) : (
                                      cd.code
                                    )}
                                  </td>
                                  <td className="px-3 py-2.5 text-white">
                                    {changeMode ? (
                                      <input
                                        type="text"
                                        value={cd.shortText}
                                        onChange={(e) =>
                                          setDraftSets((prev) =>
                                            prev.map((g) =>
                                              g.id === activeGroup.id
                                                ? {
                                                    ...g,
                                                    codes: g.codes.map((c) =>
                                                      c.id === cd.id
                                                        ? { ...c, shortText: e.target.value }
                                                        : c
                                                    ),
                                                  }
                                                : g
                                            )
                                          )
                                        }
                                        className="w-56 h-7 px-2 rounded bg-[#12171c] border border-[#394759] text-xs text-white"
                                      />
                                    ) : (
                                      cd.shortText
                                    )}
                                  </td>
                                  <td className="px-3 py-2.5 text-center">
                                    <input
                                      type="checkbox"
                                      checked={Boolean(cd.longText)}
                                      readOnly
                                      className="accent-[#0070F2]"
                                    />
                                  </td>
                                  <td className="px-3 py-2.5 text-center">
                                    <input
                                      type="checkbox"
                                      checked={Boolean(cd.deactivated)}
                                      disabled={!changeMode}
                                      onChange={(e) =>
                                        setDraftSets((prev) =>
                                          prev.map((g) =>
                                            g.id === activeGroup.id
                                              ? {
                                                  ...g,
                                                  codes: g.codes.map((c) =>
                                                    c.id === cd.id
                                                      ? { ...c, deactivated: e.target.checked }
                                                      : c
                                                  ),
                                                }
                                              : g
                                          )
                                        )
                                      }
                                      className="accent-[#0070F2]"
                                    />
                                  </td>
                                  <td className="px-3 py-2.5">
                                    {cd.usedInSelectedSet !== false ? (
                                      <button
                                        type="button"
                                        onClick={() => navigateTo({ route: 'edit-selected-sets' })}
                                        className="text-[#4db1ff] hover:underline font-mono-num"
                                      >
                                        {activeGroup.selectedSet} (Plant {activeGroup.plant})
                                      </button>
                                    ) : (
                                      <span className="text-[#7F91A4]">—</span>
                                    )}
                                  </td>
                                  <td className="px-3 py-2.5 text-center">
                                    <input
                                      type="checkbox"
                                      checked={cd.usedInSelectedSet !== false}
                                      readOnly
                                      className="accent-[#0070F2]"
                                    />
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

                {/* Bottom WebGUI Footer: Position..., Entry 1 of N, Save / Cancel */}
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
                      {stage === 'groups'
                        ? catalogGroups.length
                        : activeGroup?.codes.length ?? 0}
                    </span>
                    <span className="hidden md:inline text-[#7F91A4]">· {statusMessage}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        handleUndoChanges();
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
              <div className="text-sm font-semibold text-white">Catalog (1) — Value Help (F4)</div>
              <button
                type="button"
                onClick={() => setF4CatalogOpen(false)}
                className="text-[#98A6B5] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="divide-y divide-[#25303D]">
              {CATALOG_CATALOG.map((cat) => (
                <button
                  key={cat.code}
                  type="button"
                  onClick={() => {
                    setCatalogInput(cat.code as '1' | '3');
                    setF4CatalogOpen(false);
                  }}
                  className="w-full px-4 py-3 text-left hover:bg-[#242d37] flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-xs font-semibold text-white">
                      <span className="font-mono-num text-[#4db1ff] mr-2">{cat.code}</span>
                      {cat.name}
                    </div>
                    <div className="text-[11px] text-[#98A6B5] mt-0.5">{cat.desc}</div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#8FA3B8]" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* F4 VALUE HELP: CODE GROUP */}
      {f4GroupOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setF4GroupOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[#1c2228] border border-[#2e3742] rounded-lg shadow-2xl overflow-hidden"
          >
            <div className="px-4 py-3 bg-[#161c22] border-b border-[#2e3742] flex items-center justify-between">
              <div className="text-sm font-semibold text-white">
                Code Group — Value Help (Catalog {catalogInput})
              </div>
              <button
                type="button"
                onClick={() => setF4GroupOpen(false)}
                className="text-[#98A6B5] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="divide-y divide-[#25303D]">
              {draftSets
                .filter((s) => s.catalogType === catalogInput)
                .map((s) => {
                  const cgCode = s.codeGroup || s.selectedSet;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setCodeGroupFilterInput(cgCode);
                        setF4GroupOpen(false);
                      }}
                      className="w-full px-4 py-3 text-left hover:bg-[#242d37] flex items-center justify-between"
                    >
                      <div>
                        <span className="font-mono-num text-xs font-semibold text-[#4db1ff] mr-2">
                          {cgCode}
                        </span>
                        <span className="text-xs text-white">
                          {s.codeGroupText || s.description}
                        </span>
                      </div>
                      <span className="text-[11px] text-[#5DC122]">{s.status}</span>
                    </button>
                  );
                })}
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
            onSubmit={handlePositionSubmit}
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
            <div className="p-4 space-y-2">
              <label className="block text-xs text-[#98A6B5]">
                {stage === 'groups' ? 'Code Group' : 'Code'}
              </label>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#8FA3B8] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  autoFocus
                  value={positionInput}
                  onChange={(e) => setPositionInput(e.target.value)}
                  placeholder={stage === 'groups' ? 'e.g. 0010' : 'e.g. GOOD'}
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

      {/* LONG TEXT MODAL */}
      {longTextModal && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setLongTextModal(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-[#1c2228] border border-[#2e3742] rounded-lg shadow-2xl overflow-hidden"
          >
            <div className="px-4 py-3 bg-[#161c22] border-b border-[#2e3742] flex items-center justify-between">
              <div className="text-sm font-semibold text-white">{longTextModal.title}</div>
              <button
                type="button"
                onClick={() => setLongTextModal(null)}
                className="text-[#98A6B5] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4">
              <textarea
                rows={4}
                readOnly={!changeMode}
                value={longTextModal.value}
                onChange={(e) =>
                  setLongTextModal({ ...longTextModal, value: e.target.value })
                }
                placeholder="Enter long text documentation..."
                className="w-full p-3 rounded bg-[#12171c] border border-[#2e3742] text-xs text-white focus:border-[#4db1ff] focus:outline-none"
              />
            </div>
            <div className="px-4 py-2.5 bg-[#161c22] border-t border-[#2e3742] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setLongTextModal(null)}
                className="px-3 py-1.5 rounded border border-[#2e3742] text-xs text-[#DCE2E8]"
              >
                Close
              </button>
              {changeMode && (
                <button
                  type="button"
                  onClick={() => {
                    longTextModal.onApply(longTextModal.value);
                    setLongTextModal(null);
                  }}
                  className="px-3.5 py-1.5 rounded bg-[#0070F2] text-xs font-medium text-white"
                >
                  Apply
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* CLASSIFICATION MODAL */}
      {classModalGroup && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setClassModalGroup(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[#1c2228] border border-[#2e3742] rounded-lg shadow-2xl overflow-hidden"
          >
            <div className="px-4 py-3 bg-[#161c22] border-b border-[#2e3742] flex items-center justify-between">
              <div className="text-sm font-semibold text-white">
                Classification — Code Group {classModalGroup.codeGroup || classModalGroup.selectedSet}
              </div>
              <button
                type="button"
                onClick={() => setClassModalGroup(null)}
                className="text-[#98A6B5] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 text-xs text-[#98A6B5] space-y-2">
              <p>Class Type: <strong className="font-mono-num text-white">015 (Catalog Code Groups)</strong></p>
              <p>Assigned Classes: <strong className="text-white">{classModalGroup.classification || 'None assigned'}</strong></p>
            </div>
            <div className="px-4 py-2.5 bg-[#161c22] border-t border-[#2e3742] flex justify-end">
              <button
                type="button"
                onClick={() => setClassModalGroup(null)}
                className="px-3.5 py-1.5 rounded bg-[#0070F2] text-xs font-medium text-white"
              >
                Continue
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
