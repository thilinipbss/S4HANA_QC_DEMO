import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  INITIAL_CATALOG_SETS,
  INITIAL_INSPECTION_LOTS,
  INITIAL_INSPECTION_PLANS,
  INITIAL_MASTER_CHARS,
  INITIAL_MATERIAL_DOCUMENTS,
  INITIAL_MATERIAL_QM,
  INITIAL_SAMPLING_PROCEDURES,
  UD_QUICK_CODES,
} from '../data/initialData';
import {
  AppRouteId,
  BatchSplitLine,
  BreadcrumbItem,
  CatalogCodeItem,
  CatalogSelectedSet,
  InspectionLot,
  InspectionPlan,
  LotDefectRecord,
  MasterInspectionCharacteristic,
  MaterialDocument,
  MaterialDocItem,
  MaterialQMData,
  RecordedCharacteristic,
  SamplingProcedure,
  StockPostings,
  ToastMessage,
  UDCode,
  UserRole,
} from '../types/qm';

const STORAGE_KEY = 'pbss_qm_wireframe_v8';

interface NavigationTarget {
  route: AppRouteId;
  selectedPlanId?: string;
  selectedLotId?: string;
  selectedDocId?: string;
  selectedMicId?: string;
  filterPreset?: string;
}

interface QMContextValue {
  // Global Shell State
  activeRoute: AppRouteId;
  plant: string;
  setPlant: (plant: string) => void;
  role: UserRole;
  setRole: (role: UserRole) => void;
  breadcrumbs: BreadcrumbItem[];
  setBreadcrumbs: (items: BreadcrumbItem[]) => void;
  launchpadSearch: string;
  setLaunchpadSearch: (query: string) => void;

  // Navigation Deep Links
  selectedPlanId: string | null;
  setSelectedPlanId: (id: string | null) => void;
  selectedLotId: string | null;
  setSelectedLotId: (id: string | null) => void;
  selectedDocId: string | null;
  setSelectedDocId: (id: string | null) => void;
  selectedMicId: string | null;
  setSelectedMicId: (id: string | null) => void;
  recordFilterPreset: string;
  setRecordFilterPreset: (preset: string) => void;
  navigateTo: (target: NavigationTarget) => void;

  // Domain Data
  masterChars: MasterInspectionCharacteristic[];
  addMasterChar: (mic: MasterInspectionCharacteristic) => void;
  updateMasterChar: (updated: MasterInspectionCharacteristic) => void;
  catalogSets: CatalogSelectedSet[];
  addCatalogCode: (setId: string, code: CatalogCodeItem) => void;
  addSelectedSet: (set: CatalogSelectedSet) => void;
  replaceCatalogSets: (next: CatalogSelectedSet[], toastTitle?: string) => void;
  samplingProcedures: SamplingProcedure[];
  addSamplingProcedure: (proc: SamplingProcedure) => void;
  updateSamplingProcedure: (updated: SamplingProcedure) => void;
  plans: InspectionPlan[];
  addPlan: (plan: InspectionPlan) => void;
  updatePlan: (updated: InspectionPlan) => void;
  deletePlan: (planId: string) => void;
  materialQM: MaterialQMData;
  updateMaterialQM: (updated: MaterialQMData) => void;
  lots: InspectionLot[];
  materialDocs: MaterialDocument[];

  // Workflows
  simulateMigoPost: (params: {
    movementType: '501' | '101';
    materialCode: string;
    materialDesc: string;
    plant: string;
    storageLocation: string;
    mfgDate: string;
    sled: string;
    productionOrder?: string;
    splits: BatchSplitLine[];
  }) => { docNumber: string; createdLotNumbers: string[] };

  saveLotResults: (
    lotNumber: string,
    characteristics: RecordedCharacteristic[]
  ) => void;

  addAdHocCharacteristic: (
    lotNumber: string,
    char: Omit<RecordedCharacteristic, 'id' | 'itemNo'>
  ) => void;

  addLotDefect: (
    lotNumber: string,
    defect: Omit<LotDefectRecord, 'id' | 'date'>
  ) => void;

  saveUsageDecision: (params: {
    lotNumber: string;
    udCode: UDCode;
    udComments: string;
    stockPostings: StockPostings;
  }) => { udDocNumber: string } | null;

  completeInspection: (lotNumber: string) => void;
  resetUsageDecision: (lotNumber: string) => void;
  makeQuickUsageDecision: (
    lotNumbers: string[],
    udCode: UDCode,
    comments: string
  ) => number;

  createManualInspectionLot: (params: {
    materialCode: string;
    materialDesc: string;
    plant: string;
    origin: '01' | '04' | '05' | '89';
    batch: string;
    lotQty: number;
    uom: string;
  }) => string;

  // Modals & Toasts
  coaLotNumber: string | null;
  openCOAModal: (lotNumber: string) => void;
  closeCOAModal: () => void;

  sampleDrawingLotNumber: string | null;
  openSampleDrawingModal: (lotNumber: string) => void;
  closeSampleDrawingModal: () => void;

  grnDocNumber: string | null;
  openGRNModal: (docNumber: string) => void;
  closeGRNModal: () => void;

  toasts: ToastMessage[];
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  resetDemoData: () => void;
}

const QMContext = createContext<QMContextValue | null>(null);

function loadPersistedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export const QMProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const persisted = loadPersistedState();

  const [activeRoute, setActiveRoute] = useState<AppRouteId>('launchpad');
  const [plant, setPlant] = useState<string>('1100');
  const [role, setRole] = useState<UserRole>('ALL');
  const [launchpadSearch, setLaunchpadSearch] = useState<string>('');
  const [breadcrumbs, setBreadcrumbs] = useState<BreadcrumbItem[]>([
    { label: 'Perfect Business' },
    { label: 'Home / Apps' },
  ]);

  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
  const [selectedLotId, setSelectedLotId] = useState<string | null>(null);
  const [selectedDocId, setSelectedDocId] = useState<string | null>('4900001404');
  const [selectedMicId, setSelectedMicId] = useState<string | null>(null);
  const [recordFilterPreset, setRecordFilterPreset] = useState<string>('ALL');

  const [masterChars, setMasterChars] = useState<MasterInspectionCharacteristic[]>(
    persisted?.masterChars ?? INITIAL_MASTER_CHARS
  );
  const [catalogSets, setCatalogSets] = useState<CatalogSelectedSet[]>(
    persisted?.catalogSets ?? INITIAL_CATALOG_SETS
  );
  const [samplingProcedures, setSamplingProcedures] = useState<SamplingProcedure[]>(
    persisted?.samplingProcedures ?? INITIAL_SAMPLING_PROCEDURES
  );
  const [plans, setPlans] = useState<InspectionPlan[]>(
    persisted?.plans ?? INITIAL_INSPECTION_PLANS
  );
  const [materialQM, setMaterialQM] = useState<MaterialQMData>(
    persisted?.materialQM ?? INITIAL_MATERIAL_QM
  );
  const [lots, setLots] = useState<InspectionLot[]>(
    persisted?.lots ?? INITIAL_INSPECTION_LOTS
  );
  const [materialDocs, setMaterialDocs] = useState<MaterialDocument[]>(
    persisted?.materialDocs ?? INITIAL_MATERIAL_DOCUMENTS
  );

  const [coaLotNumber, setCoaLotNumber] = useState<string | null>(null);
  const [sampleDrawingLotNumber, setSampleDrawingLotNumber] = useState<string | null>(null);
  const [grnDocNumber, setGrnDocNumber] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          masterChars,
          catalogSets,
          samplingProcedures,
          plans,
          materialQM,
          lots,
          materialDocs,
        })
      );
    } catch {
      // ignore storage quota errors
    }
  }, [masterChars, catalogSets, samplingProcedures, plans, materialQM, lots, materialDocs]);

  const pushToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 6500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const navigateTo = useCallback((target: NavigationTarget) => {
    setActiveRoute(target.route);
    if (target.selectedPlanId !== undefined) {
      setSelectedPlanId(target.selectedPlanId || null);
    } else if (target.route !== 'inspection-plans') {
      setSelectedPlanId(null);
    }

    if (target.selectedMicId !== undefined) {
      setSelectedMicId(target.selectedMicId || null);
    } else if (target.route !== 'master-chars') {
      setSelectedMicId(null);
    }

    if (target.selectedLotId !== undefined) {
      setSelectedLotId(target.selectedLotId || null);
    } else if (
      target.route !== 'record-results' &&
      target.route !== 'usage-decisions' &&
      target.route !== 'inspection-lots'
    ) {
      setSelectedLotId(null);
    }

    if (target.selectedDocId !== undefined) {
      setSelectedDocId(target.selectedDocId || null);
    }

    if (target.filterPreset !== undefined) {
      setRecordFilterPreset(target.filterPreset);
    }
  }, []);

  const openCOAModal = useCallback((lotNo: string) => setCoaLotNumber(lotNo), []);
  const closeCOAModal = useCallback(() => setCoaLotNumber(null), []);
  const openSampleDrawingModal = useCallback((lotNo: string) => setSampleDrawingLotNumber(lotNo), []);
  const closeSampleDrawingModal = useCallback(() => setSampleDrawingLotNumber(null), []);
  const openGRNModal = useCallback((docNo: string) => setGrnDocNumber(docNo), []);
  const closeGRNModal = useCallback(() => setGrnDocNumber(null), []);

  const addMasterChar = (mic: MasterInspectionCharacteristic) => {
    setMasterChars((prev) => [mic, ...prev]);
    pushToast({
      type: 'success',
      title: `MIC ${mic.micCode} (${mic.description}) created`,
      detail: `Plant ${mic.plant} · Version ${mic.version} · Available now in Inspection Plans & Record Results.`,
    });
  };

  const updateMasterChar = (updated: MasterInspectionCharacteristic) => {
    setMasterChars((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
    pushToast({
      type: 'success',
      title: `MIC ${updated.micCode} saved`,
      detail: `Master Inspection Characteristic updated for Plant ${updated.plant}.`,
    });
  };

  const addCatalogCode = (setId: string, code: CatalogCodeItem) => {
    setCatalogSets((prev) =>
      prev.map((set) =>
        set.id === setId ? { ...set, codes: [...set.codes, code] } : set
      )
    );
    pushToast({
      type: 'success',
      title: `Catalog code ${code.code} added`,
      detail: `${code.shortText} (${code.valuationText}) saved to Selected Set.`,
    });
  };

  const addSelectedSet = (set: CatalogSelectedSet) => {
    setCatalogSets((prev) => [set, ...prev]);
    pushToast({
      type: 'success',
      title: `Selected Set ${set.selectedSet} created (Plant ${set.plant})`,
      detail: `${set.catalogTitle} · ${set.description}`,
    });
  };

  const replaceCatalogSets = useCallback(
    (next: CatalogSelectedSet[], toastTitle?: string) => {
      setCatalogSets(next);
      if (toastTitle) {
        pushToast({
          type: 'success',
          title: toastTitle,
          detail: 'Changes saved to Perfect Business QM catalog tables.',
        });
      }
    },
    [pushToast]
  );

  const addSamplingProcedure = (proc: SamplingProcedure) => {
    setSamplingProcedures((prev) => [proc, ...prev]);
    pushToast({
      type: 'success',
      title: `Sampling Procedure ${proc.code} created`,
      detail: `${proc.description} · ${proc.samplingType} (${proc.sampleSize} ${proc.uom}).`,
    });
  };

  const updateSamplingProcedure = (updated: SamplingProcedure) => {
    setSamplingProcedures((prev) => prev.map((sp) => (sp.id === updated.id ? updated : sp)));
    pushToast({
      type: 'success',
      title: `Sampling Procedure ${updated.code} saved (QDV2)`,
      detail: `${updated.description} · ${updated.sampleSize} ${updated.uom} (${updated.samplingType}).`,
    });
  };

  const addPlan = useCallback(
    (plan: InspectionPlan) => {
      setPlans((prev) => [plan, ...prev]);
      pushToast({
        type: 'success',
        title: `Inspection Plan ${plan.id} created`,
        detail: `${plan.description} · Plant ${plan.plant} · ${plan.usage}`,
      });
    },
    [pushToast]
  );

  const updatePlan = (updated: InspectionPlan) => {
    setPlans((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    pushToast({
      type: 'success',
      title: `Inspection Plan ${updated.id} saved`,
      detail: 'Master plan changes updated across active QM queues.',
    });
  };

  const deletePlan = useCallback(
    (planId: string) => {
      setPlans((prev) => prev.filter((p) => p.id !== planId));
      pushToast({
        type: 'warning',
        title: `Inspection Plan ${planId} deleted`,
        detail: 'Removed from active Manage Inspection Plans list.',
      });
    },
    [pushToast]
  );

  const updateMaterialQM = (updated: MaterialQMData) => {
    setMaterialQM(updated);
    pushToast({
      type: 'success',
      title: `Material ${updated.materialCode} QM settings updated`,
      detail: 'Inspection Setup parameters saved for Plant ' + updated.plant,
    });
  };

  const simulateMigoPost = (params: {
    movementType: '501' | '101';
    materialCode: string;
    materialDesc: string;
    plant: string;
    storageLocation: string;
    mfgDate: string;
    sled: string;
    productionOrder?: string;
    splits: BatchSplitLine[];
  }) => {
    const existingDocNums = materialDocs.map((d) => parseInt(d.docNumber, 10) || 4900001405);
    const nextDocNum = String(Math.max(...existingDocNums, 4900001405) + 1);

    const existingLotNums = lots.map((l) => parseInt(l.lotNumber, 10) || 50000000251);
    let nextLotNum = Math.max(...existingLotNums, 50000000251);

    const existingBatchNums = lots.map((l) => parseInt(l.batch, 10) || 1189);
    let nextBatchNum = Math.max(...existingBatchNums, 1189);

    const ldpePlan = plans.find((p) => p.id === '4/1') ?? INITIAL_INSPECTION_PLANS[0];
    const templateChars = ldpePlan.operations[0]?.characteristics ?? [];
    const todayStr = '2026-12-08';

    const newLots: InspectionLot[] = [];
    const docItems: MaterialDocItem[] = [];

    params.splits.forEach((split, idx) => {
      nextLotNum += 1;
      const lotNo = String(nextLotNum);

      // Ensure unique batch if default 1188/1189 already exists in lots
      const batchExists = lots.some((l) => l.batch === split.batch);
      let assignedBatch = split.batch;
      if (batchExists || !assignedBatch.trim()) {
        nextBatchNum += 1;
        assignedBatch = String(nextBatchNum).padStart(10, '0');
      }

      const inspType = params.movementType === '501' ? '05' : '04';
      const originLabel =
        params.movementType === '501'
          ? '05 (Other Goods Receipt)'
          : `04 (GR from Production ${params.productionOrder || '1000003'})`;

      const sampleSize = Math.max(2, Math.min(5, Math.ceil(split.qty / 200)));

      newLots.push({
        lotNumber: lotNo,
        plant: params.plant,
        materialCode: params.materialCode,
        materialDesc: params.materialDesc,
        batch: assignedBatch,
        inspType,
        origin: originLabel,
        planId: '4/1',
        lotQty: split.qty,
        sampleSize,
        uom: 'PC',
        storageLocation: params.storageLocation,
        createdDate: todayStr,
        postingDateDisplay: '08.12.2026',
        dueDate: todayStr,
        lotEndDateLabel: 'Today',
        scheduleBucket: 'Today',
        isOverdue: false,
        orderNumber: params.movementType === '101' ? params.productionOrder || '1000003' : undefined,
        mfgDate: params.mfgDate,
        expiryDate: split.sled || params.sled,
        supplier:
          params.movementType === '501'
            ? 'Lanka PolyPack Industries (SUP-40012)'
            : `In-House Production Order ${params.productionOrder || '10004821'}`,
        systemStatus: 'REL CALC SPRQ',
        resultsStatus: 'Not Started',
        udMade: false,
        udCode: '',
        udText: 'Pending Usage Decision',
        udQualityScore: 0,
        udComments: '',
        udMadeBy: '',
        udMadeOn: '',
        resultsRecordedBy: '',
        resultsRecordedOn: '',
        grMaterialDoc: nextDocNum,
        characteristics: templateChars.map((ch) => ({
          id: `${lotNo}-${ch.itemNo}`,
          itemNo: ch.itemNo,
          operationNo: '0010',
          micCode: ch.micCode,
          description: ch.description,
          type: ch.type,
          lowerLimit: ch.lowerLimit,
          upperLimit: ch.upperLimit,
          targetValue: ch.targetValue,
          uom: ch.uom,
          catalogType: ch.catalogType,
          selectedSet: ch.selectedSet,
          measuredValue: '',
          codeText: '',
          valuation: 'Pending',
          inspectedCount: 0,
          sampleSize,
          remark: '',
        })),
        stockPostings: {
          unrestricted: 0,
          scrap: 0,
          sampleConsumption: 0,
          blocked: 0,
          newMaterial: 0,
          newMaterialCode: 'RM000021-R',
          newMaterialBatch: '0000009012',
          reserves: 0,
          returnInventory: 0,
        },
        defects: [],
        attachments: [
          {
            name: `GRN-${nextDocNum}-Batch${assignedBatch.slice(-4)}.pdf`,
            type: 'PDF',
            size: '234 KB',
            date: todayStr,
          },
        ],
        serialNumbersRelevant: false,
        changeLog: [
          {
            id: `chg-${lotNo}-1`,
            timestamp: '2026-12-08 09:58:10',
            user: 'Saman Wickramasinghe',
            objectArea: 'Inspection Lot Header',
            field: `Lot Created (MIGO ${params.movementType})`,
            oldValue: '—',
            newValue: `REL CALC SPRQ (${split.qty} PC · Batch ${assignedBatch})`,
          },
        ],
      });

      docItems.push({
        itemNo: String(idx + 1).padStart(4, '0'),
        movementType: params.movementType,
        movementDesc:
          params.movementType === '501'
            ? 'GR receipt w/o PO into QI Stock'
            : 'GR from Production Order into QI Stock',
        materialCode: params.materialCode,
        materialDesc: params.materialDesc,
        batch: assignedBatch,
        plant: params.plant,
        storageLocation: params.storageLocation,
        stockType: 'Quality Inspection (X)',
        qty: split.qty,
        uom: 'PC',
        inspectionLot: lotNo,
        glAccount: '13600000',
        glAccountDesc: 'Inventory — Raw Materials Packaging',
        functionalArea: 'Production (YB20)',
        costCenter: 'CC-1100-PROD',
        amountLKR: split.qty * 725,
        debitCredit: 'Debit',
        outputStatus: 'Completed',
        outputType: 'WE03',
        outputDesc: 'Goods Received Note (GRN) — Collective Slip',
      });
    });

    const newDoc: MaterialDocument = {
      docNumber: nextDocNum,
      docYear: '2026',
      docType: 'GRN',
      headerText: `MIGO ${params.movementType} Multi-Batch Split — ${params.materialDesc}`,
      reference:
        params.movementType === '501'
          ? `DN-LPP-2026-${nextDocNum.slice(-4)}`
          : `PRD-${params.productionOrder || '10004821'}`,
      postingDate: todayStr,
      documentDate: todayStr,
      plant: params.plant,
      createdBy: 'Saman Wickramasinghe (Stores)',
      accountingDoc: String(5000008946 + materialDocs.length),
      issuingStockLabel:
        params.movementType === '501'
          ? 'External Receipt (Mvt 501 w/o PO)'
          : `Production Order ${params.productionOrder || '10004821'} (Mvt 101)`,
      receivingStockLabel: `${params.plant} / ${params.storageLocation} — Quality Inspection Stock`,
      items: docItems,
      attachments: [
        {
          name: `GRN-${nextDocNum}-SimulatedSlip.pdf`,
          type: 'PDF',
          size: '268 KB',
          date: todayStr,
        },
      ],
    };

    setLots((prev) => [...newLots, ...prev]);
    setMaterialDocs((prev) => [newDoc, ...prev]);

    const lotListStr = newLots.map((l) => l.lotNumber).join(', ');
    pushToast({
      type: 'success',
      title: `Material Document ${nextDocNum} posted`,
      detail: `Generated Inspection Lot(s): ${lotListStr} in Technician Queue.`,
      actionLabel: 'Open in Record Results',
      onAction: () =>
        navigateTo({
          route: 'record-results',
          selectedLotId: newLots[0].lotNumber,
        }),
    });

    return {
      docNumber: nextDocNum,
      createdLotNumbers: newLots.map((l) => l.lotNumber),
    };
  };

  const saveLotResults = (
    lotNumber: string,
    characteristics: RecordedCharacteristic[]
  ) => {
    const allRecorded = characteristics.every((c) => c.valuation !== 'Pending');
    const anyRecorded = characteristics.some((c) => c.valuation !== 'Pending');
    const nextResultsStatus: 'Not Started' | 'In Process' | 'Completed' = allRecorded
      ? 'Completed'
      : anyRecorded
      ? 'In Process'
      : 'Not Started';

    setLots((prev) =>
      prev.map((lot) => {
        if (lot.lotNumber !== lotNumber) return lot;
        const rejectedChars = characteristics.filter((c) => c.valuation === 'Rejected');
        const newDefects = rejectedChars.map((rc, i) => ({
          id: `DEF-${lotNumber.slice(-3)}-${i + 1}`,
          codeGroup: rc.selectedSet || 'QM01',
          defectCode: rc.type === 'Qualitative' ? rc.measuredValue || 'UNSA' : 'OOS',
          description:
            rc.type === 'Quantitative'
              ? `${rc.description} reading ${rc.measuredValue} ${rc.uom || ''} out of spec (${rc.lowerLimit}..${rc.upperLimit})`
              : `${rc.description} evaluated as ${rc.measuredValue} (${rc.codeText || 'Rejected'})`,
          severity: 'Minor' as const,
          defectCount: 1,
          detectedBy: 'Kasun Jayawardena',
          date: '2026-07-04',
        }));

        const summaryStr = characteristics
          .map((c) => `${c.micCode}:${c.measuredValue || 'Open'}(${c.valuation})`)
          .join(', ');

        return {
          ...lot,
          characteristics,
          resultsStatus: nextResultsStatus,
          resultsRecordedBy: 'Kasun Jayawardena',
          resultsRecordedOn: '2026-12-08 15:20',
          defects: newDefects.length > 0 ? [...lot.defects, ...newDefects.filter((nd) => !lot.defects.some((ed) => ed.defectCode === nd.defectCode))] : lot.defects,
          changeLog: [
            {
              id: `chg-res-${Date.now()}`,
              timestamp: '2026-12-08 15:20:04',
              user: 'Kasun Jayawardena',
              objectArea: 'Results Recording',
              field: `Status (${nextResultsStatus})`,
              oldValue: lot.resultsStatus,
              newValue: summaryStr,
            },
            ...(lot.changeLog || []),
          ],
        };
      })
    );

    pushToast({
      type: 'success',
      title: `Inspection Results saved for Lot ${lotNumber}`,
      detail:
        nextResultsStatus === 'Completed'
          ? 'All characteristics valuated. Ready for Quality Engineer Usage Decision.'
          : 'Partial results saved (In Process).',
      actionLabel: nextResultsStatus === 'Completed' ? 'Go to Usage Decision' : undefined,
      onAction:
        nextResultsStatus === 'Completed'
          ? () => navigateTo({ route: 'usage-decisions', selectedLotId: lotNumber })
          : undefined,
    });
  };

  const addAdHocCharacteristic = (
    lotNumber: string,
    char: Omit<RecordedCharacteristic, 'id' | 'itemNo'>
  ) => {
    setLots((prev) =>
      prev.map((lot) => {
        if (lot.lotNumber !== lotNumber) return lot;
        const nextNo = String((lot.characteristics.length + 1) * 10).padStart(4, '0');
        const newChar: RecordedCharacteristic = {
          ...char,
          id: `${lotNumber}-adhoc-${Date.now()}`,
          itemNo: nextNo,
          isAdHoc: true,
        };
        return {
          ...lot,
          characteristics: [...lot.characteristics, newChar],
          resultsStatus: lot.resultsStatus === 'Completed' ? 'In Process' : lot.resultsStatus,
        };
      })
    );
    pushToast({
      type: 'info',
      title: `Ad-hoc characteristic ${char.micCode} added`,
      detail: `Assigned to Lot ${lotNumber} · Operation ${char.operationNo}`,
    });
  };

  const addLotDefect = (
    lotNumber: string,
    defect: Omit<LotDefectRecord, 'id' | 'date'>
  ) => {
    const newId = `DEF-${String(9020 + Math.floor(Math.random() * 800))}`;
    const newRecord: LotDefectRecord = {
      ...defect,
      id: newId,
      date: '2026-12-08',
    };
    setLots((prev) =>
      prev.map((lot) => {
        if (lot.lotNumber !== lotNumber) return lot;
        return {
          ...lot,
          defects: [newRecord, ...lot.defects],
          changeLog: [
            {
              id: `chg-def-${Date.now()}`,
              timestamp: '2026-12-08 15:24:18',
              user: defect.detectedBy,
              objectArea: 'Defect Recording',
              field: `Defect ${newId}`,
              oldValue: '—',
              newValue: `${defect.codeGroup}/${defect.defectCode} (${defect.severity}) — ${defect.description}`,
            },
            ...(lot.changeLog || []),
          ],
        };
      })
    );
    pushToast({
      type: 'warning',
      title: `Defect ${newId} created on Lot ${lotNumber}`,
      detail: `${defect.codeGroup}/${defect.defectCode} (${defect.severity}) logged for QA Engineer review.`,
    });
  };

  const saveUsageDecision = (params: {
    lotNumber: string;
    udCode: UDCode;
    udComments: string;
    stockPostings: StockPostings;
  }) => {
    const lot = lots.find((l) => l.lotNumber === params.lotNumber);
    if (!lot) return null;

    const sp = params.stockPostings;
    const totalPosted =
      sp.unrestricted +
      sp.scrap +
      sp.sampleConsumption +
      sp.blocked +
      sp.newMaterial +
      sp.reserves +
      sp.returnInventory;

    if (totalPosted !== lot.lotQty) {
      pushToast({
        type: 'error',
        title: 'Stock posting balance mismatch',
        detail: `Remaining Inspection Lot Quantity must be 0 ${lot.uom} before saving.`,
      });
      return null;
    }

    const udMeta = UD_QUICK_CODES.find((c) => c.code === params.udCode);
    const existingDocNums = materialDocs.map((d) => parseInt(d.docNumber, 10) || 4900001405);
    const udDocNumber = lot.udMaterialDoc || String(Math.max(...existingDocNums, 4900001405) + 1);

    // Build material document items for non-zero stock postings
    const items: MaterialDocItem[] = [];
    const pushItem = (
      mvt: string,
      mvtDesc: string,
      stockType: string,
      qty: number,
      gl: string,
      glDesc: string,
      matCode = lot.materialCode,
      matDesc = lot.materialDesc,
      batch = lot.batch
    ) => {
      if (qty <= 0) return;
      items.push({
        itemNo: String(items.length + 1).padStart(4, '0'),
        movementType: mvt,
        movementDesc: mvtDesc,
        materialCode: matCode,
        materialDesc: matDesc,
        batch,
        plant: lot.plant,
        storageLocation: lot.storageLocation,
        stockType,
        qty,
        uom: lot.uom,
        inspectionLot: lot.lotNumber,
        glAccount: gl,
        glAccountDesc: glDesc,
        functionalArea: 'Production (YB20)',
        costCenter: mvt === '321' ? 'CC-1100-PROD' : 'CC-1100-QCLAB',
        amountLKR: qty * 725,
        debitCredit: 'Debit',
        outputStatus: 'Completed',
        outputType: 'WA03',
        outputDesc: 'QM Usage Decision Stock Posting Slip',
      });
    };

    pushItem('321', 'Transfer Posting QI to Unrestricted-Use Stock', 'Unrestricted Use', sp.unrestricted, '13600000', 'Inventory — Raw Materials Packaging');
    pushItem('553', 'Scrapping from Quality Inspection Stock', 'Scrap Consumption', sp.scrap, '52040000', 'Quality Inspection Scrap & Write-Off Expense');
    pushItem('331', 'Withdrawal for Destructive Lab Sample', 'Sample Consumption', sp.sampleConsumption, '52041000', 'QC Laboratory Sample Consumption Expense');
    pushItem('350', 'Transfer Posting QI to Blocked Stock', 'Blocked Stock', sp.blocked, '13609000', 'Inventory — Quarantined / Blocked Stock');
    pushItem('309', 'Transfer Posting Material to New Material (Downgrade)', 'New Material Stock', sp.newMaterial, '13605000', 'Inventory — Secondary / Downgraded Material', sp.newMaterialCode, `${sp.newMaterialCode} (Downgraded)`, sp.newMaterialBatch);
    pushItem('323', 'Transfer Posting QI to Quality Reserves', 'Reserves Stock', sp.reserves, '13602000', 'Inventory — Quality Reserves');
    pushItem('122', 'Return Delivery to Supplier from QI Stock', 'Return to Vendor', sp.returnInventory, '21100000', 'GR/IR Clearing — Vendor Return');

    const receivingSummary = items.map((it) => `${it.stockType} (${it.qty})`).join(' · ');

    const newUDDoc: MaterialDocument = {
      docNumber: udDocNumber,
      docYear: '2026',
      docType: 'UD Stock Movement',
      headerText: `Usage Decision Stock Posting — Lot ${lot.lotNumber}`,
      reference: `LOT-${lot.lotNumber}`,
      postingDate: '2026-07-04',
      documentDate: '2026-07-04',
      plant: lot.plant,
      createdBy: 'Chanaka Gunasekera (QA Engineer)',
      accountingDoc: String(5000008946 + materialDocs.length + 1),
      issuingStockLabel: `${lot.plant} / ${lot.storageLocation} — Quality Inspection Stock`,
      receivingStockLabel: receivingSummary || 'Unrestricted Use',
      items,
      attachments: [
        { name: `COA-ISO-${lot.lotNumber}.pdf`, type: 'PDF', size: '214 KB', date: '2026-07-04' },
      ],
    };

    setMaterialDocs((prev) => {
      const exists = prev.some((d) => d.docNumber === udDocNumber);
      if (exists) {
        return prev.map((d) => (d.docNumber === udDocNumber ? newUDDoc : d));
      }
      return [newUDDoc, ...prev];
    });

    setLots((prev) =>
      prev.map((l) => {
        if (l.lotNumber !== params.lotNumber) return l;
        return {
          ...l,
          udMade: true,
          udCode: params.udCode,
          udText: udMeta ? udMeta.label.replace(/^[A-Z0-9]+\s+/, '') : params.udCode,
          udQualityScore: udMeta ? udMeta.qualityScore : 100,
          udComments: params.udComments,
          udMadeBy: 'Chanaka Gunasekera',
          udMadeOn: '2026-12-08 15:45',
          systemStatus: 'UD ICCO SPCO',
          stockPostings: params.stockPostings,
          udMaterialDoc: udDocNumber,
          changeLog: [
            {
              id: `chg-ud-${Date.now()}`,
              timestamp: '2026-12-08 15:45:12',
              user: 'Chanaka Gunasekera',
              objectArea: 'Usage Decision & Stock',
              field: `UD ${params.udCode} / Doc ${udDocNumber}`,
              oldValue: l.udMade ? `${l.udCode} (${l.systemStatus})` : 'Pending Decision',
              newValue: `${params.udCode} · ${receivingSummary || 'Stock Posted'}`,
            },
            ...(l.changeLog || []),
          ],
        };
      })
    );

    pushToast({
      type: 'success',
      title: `Usage Decision ${params.udCode} posted for Lot ${lot.lotNumber}`,
      detail: `Material Document ${udDocNumber} created (Status: UD ICCO SPCO).`,
      actionLabel: `View Doc ${udDocNumber}`,
      onAction: () =>
        navigateTo({
          route: 'material-documents',
          selectedDocId: udDocNumber,
        }),
    });

    return { udDocNumber };
  };

  const completeInspection = (lotNumber: string) => {
    setLots((prev) =>
      prev.map((l) => {
        if (l.lotNumber !== lotNumber) return l;
        const nextStatus = l.udMade ? 'UD ICCO SPCO' : 'REL CALC ICCO SPRQ';
        return {
          ...l,
          resultsStatus: 'Completed',
          systemStatus: nextStatus,
          changeLog: [
            {
              id: `chg-comp-${Date.now()}`,
              timestamp: '2026-12-08 15:50:00',
              user: 'Chanaka Gunasekera',
              objectArea: 'Inspection Completion',
              field: 'System Status',
              oldValue: l.systemStatus,
              newValue: `${nextStatus} (Inspection Completed)`,
            },
            ...(l.changeLog || []),
          ],
        };
      })
    );
    pushToast({
      type: 'success',
      title: `Inspection completed for Lot ${lotNumber}`,
      detail: 'All open characteristics closed (ICCO). Lot is ready for Usage Decision posting.',
    });
  };

  const resetUsageDecision = (lotNumber: string) => {
    setLots((prev) =>
      prev.map((l) => {
        if (l.lotNumber !== lotNumber) return l;
        const oldUD = l.udCode || 'None';
        return {
          ...l,
          udMade: false,
          udCode: '',
          udText: 'Pending Usage Decision',
          udQualityScore: 0,
          udMadeBy: '',
          udMadeOn: '',
          systemStatus: 'REL CALC SPRQ',
          changeLog: [
            {
              id: `chg-reset-${Date.now()}`,
              timestamp: '2026-12-08 15:52:41',
              user: 'Chanaka Gunasekera',
              objectArea: 'Usage Decision Reset',
              field: 'Usage Decision',
              oldValue: `${oldUD} (UD ICCO SPCO)`,
              newValue: 'Reset to Open (REL CALC SPRQ)',
            },
            ...(l.changeLog || []),
          ],
        };
      })
    );
    pushToast({
      type: 'warning',
      title: `Usage Decision reset for Lot ${lotNumber}`,
      detail: 'Lot status reverted to REL CALC SPRQ. Audit entry added to Changes log.',
    });
  };

  const makeQuickUsageDecision = (
    lotNumbers: string[],
    udCode: UDCode,
    comments: string
  ) => {
    const udMeta = UD_QUICK_CODES.find((c) => c.code === udCode);
    let updatedCount = 0;

    setLots((prev) =>
      prev.map((l) => {
        if (!lotNumbers.includes(l.lotNumber) || l.udMade) return l;
        updatedCount += 1;
        const isReject = udCode === 'R1';
        const nextPostings: StockPostings = {
          ...l.stockPostings,
          unrestricted: isReject ? 0 : l.lotQty,
          blocked: isReject ? l.lotQty : 0,
          scrap: 0,
          sampleConsumption: 0,
          newMaterial: 0,
          reserves: 0,
          returnInventory: 0,
        };
        return {
          ...l,
          udMade: true,
          udCode,
          udText: udMeta ? udMeta.label.replace(/^[A-Z0-9]+\s+/, '') : udCode,
          udQualityScore: udMeta ? udMeta.qualityScore : 100,
          udComments: comments || `Quick Usage Decision (${udCode}) posted via Mass Worklist.`,
          udMadeBy: 'Chanaka Gunasekera',
          udMadeOn: '2026-12-08 15:55',
          systemStatus: 'UD ICCO SPCO',
          resultsStatus: 'Completed',
          stockPostings: nextPostings,
          changeLog: [
            {
              id: `chg-qud-${Date.now()}-${l.lotNumber}`,
              timestamp: '2026-12-08 15:55:10',
              user: 'Chanaka Gunasekera',
              objectArea: 'Quick Usage Decision',
              field: `Mass UD ${udCode}`,
              oldValue: 'Open (REL CALC SPRQ)',
              newValue: `${udCode} (${isReject ? `Blocked ${l.lotQty}` : `Unrestricted ${l.lotQty}`} ${l.uom})`,
            },
            ...(l.changeLog || []),
          ],
        };
      })
    );

    if (updatedCount > 0) {
      pushToast({
        type: 'success',
        title: `Quick Usage Decision (${udCode}) posted for ${updatedCount} lot${updatedCount > 1 ? 's' : ''}`,
        detail: `Stock auto-balanced to ${udCode === 'R1' ? 'Blocked Stock (350)' : 'Unrestricted Use (321)'}.`,
      });
    } else {
      pushToast({
        type: 'info',
        title: 'Selected lots already have Usage Decisions',
        detail: 'Reset an existing UD first or select open inspection lots.',
      });
    }
    return updatedCount;
  };

  const createManualInspectionLot = (params: {
    materialCode: string;
    materialDesc: string;
    plant: string;
    origin: '01' | '04' | '05' | '89';
    batch: string;
    lotQty: number;
    uom: string;
  }) => {
    const prefix =
      params.origin === '01'
        ? 10000000000
        : params.origin === '04'
        ? 40000009534
        : params.origin === '05'
        ? 50000000255
        : 89000000100;
    const existingNums = lots
      .filter((l) => l.inspType === params.origin)
      .map((l) => parseInt(l.lotNumber, 10) || prefix);
    const nextLotNum = String(Math.max(...existingNums, prefix) + 1);

    const originText =
      params.origin === '01'
        ? '01 (Goods Receipt for PO)'
        : params.origin === '04'
        ? '04 (GR from Production)'
        : params.origin === '05'
        ? '05 (Other Goods Receipt)'
        : '89 (Manual QA01 Inspection)';

    const ldpePlan = plans.find((p) => p.id === '4/1') ?? INITIAL_INSPECTION_PLANS[0];
    const templateChars = ldpePlan.operations[0]?.characteristics ?? [];
    const sampleSize = Math.max(2, Math.min(10, Math.ceil(params.lotQty / 250)));

    const newLot: InspectionLot = {
      lotNumber: nextLotNum,
      plant: params.plant,
      plantDisplay: params.plant === 'PP05' ? 'PP05 / 1150' : params.plant,
      materialCode: params.materialCode.toUpperCase(),
      paddedMaterialCode: params.materialCode.padStart(18, '0'),
      materialDesc: params.materialDesc,
      batch: params.batch || '0000001201',
      inspType: params.origin,
      origin: originText,
      planId: '4/1',
      lotQty: params.lotQty,
      sampleSize,
      uom: params.uom || 'PC',
      storageLocation: params.plant === 'PP05' ? 'PM WH II Plastic (1106)' : 'Cool Room (1112)',
      createdDate: '2026-12-08',
      postingDateDisplay: '08.12.2026',
      dueDate: '2026-12-10',
      lotEndDateLabel: '10.12.2026',
      scheduleBucket: 'Today',
      isOverdue: false,
      mfgDate: '2026-12-08',
      expiryDate: '2027-12-08',
      supplier:
        params.origin === '04'
          ? `In-House Production (${params.plant})`
          : 'Manual QA01 Creation',
      systemStatus: 'REL CALC SPRQ',
      resultsStatus: 'Not Started',
      udMade: false,
      udCode: '',
      udText: 'Pending Usage Decision',
      udQualityScore: 0,
      udComments: '',
      udMadeBy: '',
      udMadeOn: '',
      resultsRecordedBy: '',
      resultsRecordedOn: '',
      createdBy: 'Chanaka Gunasekera',
      changedBy: 'Chanaka Gunasekera',
      changedOn: '2026-12-08',
      samplingProcedure: 'Sampling for RM (Z_TEST_1)',
      taskListType: 'Inspection Plan (Q)',
      operationTitle:
        params.plant === 'PP05' ? '0010 PP 5 Quality Inspection' : '0010 Quality Inspection',
      grMaterialDoc: '4900001404',
      characteristics: templateChars.map((ch) => ({
        id: `${nextLotNum}-${ch.itemNo}`,
        itemNo: ch.itemNo,
        operationNo: '0010',
        micCode: ch.micCode,
        description: ch.description,
        type: ch.type,
        lowerLimit: ch.lowerLimit,
        upperLimit: ch.upperLimit,
        targetValue: ch.targetValue,
        uom: ch.uom,
        catalogType: ch.catalogType,
        selectedSet: ch.selectedSet,
        measuredValue: '',
        codeText: '',
        valuation: 'Pending',
        inspectedCount: 0,
        sampleSize,
        remark: '',
      })),
      stockPostings: {
        unrestricted: 0,
        scrap: 0,
        sampleConsumption: 0,
        blocked: 0,
        newMaterial: 0,
        newMaterialCode: 'FG000001',
        newMaterialBatch: '0000009001',
        reserves: 0,
        returnInventory: 0,
      },
      defects: [],
      attachments: [],
      serialNumbersRelevant: false,
      changeLog: [
        {
          id: `chg-man-${Date.now()}`,
          timestamp: '2026-12-08 16:12:00',
          user: 'Chanaka Gunasekera',
          objectArea: 'Inspection Lot Header',
          field: 'Lot Created (QA01 / F2343)',
          oldValue: '—',
          newValue: `REL CALC SPRQ (${params.lotQty} ${params.uom} · Batch ${params.batch})`,
        },
      ],
    };

    setLots((prev) => [newLot, ...prev]);
    pushToast({
      type: 'success',
      title: `Inspection Lot ${nextLotNum} created`,
      detail: `${params.materialCode} (${params.materialDesc}) · Plant ${params.plant} · ${params.lotQty} ${params.uom}`,
    });
    return nextLotNum;
  };

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setMasterChars(INITIAL_MASTER_CHARS);
    setCatalogSets(INITIAL_CATALOG_SETS);
    setSamplingProcedures(INITIAL_SAMPLING_PROCEDURES);
    setPlans(INITIAL_INSPECTION_PLANS);
    setMaterialQM(INITIAL_MATERIAL_QM);
    setLots(INITIAL_INSPECTION_LOTS);
    setMaterialDocs(INITIAL_MATERIAL_DOCUMENTS);
    setRole('ALL');
    setPlant('1100');
    setSelectedPlanId(null);
    setSelectedLotId(null);
    setSelectedMicId(null);
    setSelectedDocId('4900001404');
    pushToast({
      type: 'info',
      title: 'Demo dataset restored',
      detail: 'Pre-loaded LDPE Inspection Plan (4/1) baseline data has been reset.',
    });
  };

  return (
    <QMContext.Provider
      value={{
        activeRoute,
        plant,
        setPlant,
        role,
        setRole,
        breadcrumbs,
        setBreadcrumbs,
        launchpadSearch,
        setLaunchpadSearch,
        selectedPlanId,
        setSelectedPlanId,
        selectedLotId,
        setSelectedLotId,
        selectedDocId,
        setSelectedDocId,
        selectedMicId,
        setSelectedMicId,
        recordFilterPreset,
        setRecordFilterPreset,
        navigateTo,
        masterChars,
        addMasterChar,
        updateMasterChar,
        catalogSets,
        addCatalogCode,
        addSelectedSet,
        replaceCatalogSets,
        samplingProcedures,
        addSamplingProcedure,
        updateSamplingProcedure,
        plans,
        addPlan,
        updatePlan,
        deletePlan,
        materialQM,
        updateMaterialQM,
        lots,
        materialDocs,
        simulateMigoPost,
        saveLotResults,
        addAdHocCharacteristic,
        addLotDefect,
        saveUsageDecision,
        completeInspection,
        resetUsageDecision,
        makeQuickUsageDecision,
        createManualInspectionLot,
        coaLotNumber,
        openCOAModal,
        closeCOAModal,
        sampleDrawingLotNumber,
        openSampleDrawingModal,
        closeSampleDrawingModal,
        grnDocNumber,
        openGRNModal,
        closeGRNModal,
        toasts,
        pushToast,
        dismissToast,
        resetDemoData,
      }}
    >
      {children}
    </QMContext.Provider>
  );
};

export function useQM() {
  const ctx = useContext(QMContext);
  if (!ctx) throw new Error('useQM must be used within QMProvider');
  return ctx;
}
