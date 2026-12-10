export type UserRole = 'ALL' | 'TECHNICIAN' | 'ENGINEER';

export type AppRouteId =
  | 'launchpad'
  | 'master-chars'
  | 'edit-code-groups'
  | 'edit-selected-sets'
  | 'sampling-procedures'
  | 'inspection-plans'
  | 'material-master'
  | 'migo'
  | 'tech-overview'
  | 'record-results'
  | 'engineer-overview'
  | 'usage-decisions'
  | 'material-documents'
  | 'inspection-lots';

export interface BreadcrumbItem {
  label: string;
  onClick?: () => void;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'info' | 'warning' | 'error';
  title: string;
  detail?: string;
  actionLabel?: string;
  onAction?: () => void;
}

// 1. Inspection Plans
export interface PlanCharacteristic {
  id: string;
  itemNo: string; // e.g., '0010', '0020'
  micCode: string; // e.g., 'PH_VALUE', 'COLOUR'
  description: string;
  type: 'Quantitative' | 'Qualitative';
  lowerLimit?: number;
  upperLimit?: number;
  targetValue?: number;
  uom?: string;
  decimalPlaces?: number;
  samplingProcedure: string;
  catalogType?: string;
  selectedSet?: string;
  selectedSetPlant?: string;
  controlIndicators: {
    requiredChar: boolean;
    samplingProc: boolean;
    singleResults: boolean;
    docuRequired: boolean;
    printControl: string;
  };
  createdBy: string;
  createdOn: string;
  version?: string;
  plant?: string;
  referenceUnlocked?: boolean;
}

export interface PlanOperation {
  operationNo: string; // '0010'
  controlKey: string; // 'QM01'
  description: string; // 'Quality Inspection'
  plant?: string; // '1100'
  workCenter: string;
  baseQty: number;
  uom: string;
  headerRatio?: number;
  opRatio?: number;
  headerToOpRatio: string; // 'Header 1 : Operation 1'
  characteristics: PlanCharacteristic[];
}

export interface MaterialAssignmentRow {
  materialCode: string;
  materialDesc: string;
  plant: string;
  supplier: string;
  customer: string;
}

export interface InspectionPlan {
  id: string; // e.g., '4/1'
  group: string;
  groupCounter: string;
  description: string;
  plant: string;
  usage: string; // '5 (Goods Receipt)'
  status: string; // '4 (Released (General))'
  validFrom: string;
  lotSizeFrom: number;
  lotSizeFromUom?: string;
  lotSizeTo: number;
  lotSizeToUom?: string;
  uom: string;
  inspPoints: string;
  dynModCriteria?: string;
  dynModLevel: string;
  dynModRule: string;
  materialCode: string;
  materialDesc: string;
  materialAssignments: MaterialAssignmentRow[];
  operations: PlanOperation[];
  attachments: { name: string; type: string; size: string; uploadedBy: string; date: string }[];
  createdBy: string;
  createdOn: string;
  changedBy: string;
  changedOn: string;
}

// 2. Material Master QM View (MM02 / MM03)
export interface InspectionTypeConfig {
  inspType: string;
  description: string;
  active: boolean;
  preferred: boolean;
  inspWithTaskList: boolean;
  autoAssign: boolean;
  inspByConfig: boolean;
  checkChars: boolean;
  postToInspStock: boolean;
  skipsAllowed: boolean;
  autoUD: boolean;
  hundredPercentInsp: boolean;
  inspectionPct: number;
  manualSampleCalc: boolean;
  manualSampleEntry: boolean;
  dynModRule: string;
  serialNumbersPoss: boolean;
  qScoreProcedure: string;
  controlInspLot: string;
  inspLotSummary: string;
  aveInspDurationDays: number;
  samplingProcDefault: string;
}

export interface MaterialQMData {
  materialCode: string;
  materialDesc: string;
  materialType: string;
  plant: string;
  plantName: string;
  baseUom: string;
  baseUomDesc: string;
  unitOfIssue: string;
  qmMaterialAuth: string;
  inspectionSetupActive: boolean;
  documentationRequired: boolean;
  postToInspStock: boolean;
  grProcessingTimeDays: number;
  inspectionIntervalDays: number | null;
  materialStatus: string;
  validFrom: string;
  qmProcActive: boolean;
  qmControlKey: string;
  qmControlKeyDesc: string;
  certificateType: string;
  certificateTypeDesc: string;
  targetQMSystem: string;
  catalogProfile: string;
  inspectionTypes: InspectionTypeConfig[];
}

// 3. MIGO Multi-Batch Split
export interface BatchSplitLine {
  id: string;
  qty: number;
  batch: string;
  plannedLot: string;
  storageLocation: string;
  sled: string;
}

// 5 & 7. Inspection Lots, Results & Usage Decisions
export type ValuationStatus = 'Pending' | 'Accepted' | 'Rejected' | 'Skipped';

export interface RecordedCharacteristic {
  id: string;
  itemNo: string;
  operationNo: string;
  micCode: string;
  description: string;
  type: 'Quantitative' | 'Qualitative';
  lowerLimit?: number;
  upperLimit?: number;
  targetValue?: number;
  uom?: string;
  catalogType?: string;
  selectedSet?: string;
  measuredValue: string; // numeric string for quantitative, code ('GOOD'|'NA'|'UNSA') for qualitative
  codeText?: string;
  valuation: ValuationStatus;
  inspectedCount: number;
  sampleSize: number;
  remark: string;
  specText?: string;
  isAdHoc?: boolean;
}

export interface StockPostings {
  unrestricted: number; // 321
  scrap: number; // 553
  sampleConsumption: number; // 331
  blocked: number; // 350
  newMaterial: number; // 309
  newMaterialCode: string;
  newMaterialBatch: string;
  reserves: number; // 323
  returnInventory: number; // 122
}

export type UDCode = 'A1' | 'A2' | 'A3' | 'A9' | 'R1' | '';

export interface LotDefectRecord {
  id: string;
  codeGroup: string;
  defectCode: string;
  description: string;
  severity: 'Minor' | 'Major' | 'Critical';
  defectCount: number;
  characteristicItemNo?: string;
  detectedBy: string;
  date: string;
}

export interface LotChangeLogEntry {
  id: string;
  timestamp: string;
  user: string;
  objectArea: string;
  field: string;
  oldValue: string;
  newValue: string;
}

export interface InspectionLot {
  lotNumber: string;
  plant: string;
  materialCode: string;
  materialDesc: string;
  batch: string;
  inspType: string; // '05' or '04' or '01'
  origin: string;
  planId: string;
  lotQty: number;
  sampleSize: number;
  uom: string;
  storageLocation: string;
  createdDate: string;
  postingDateDisplay: string;
  dueDate: string;
  lotEndDateLabel: string;
  scheduleBucket: 'Overdue' | 'Today' | 'Upcoming';
  isOverdue: boolean;
  serialNumbersRelevant?: boolean;
  orderNumber?: string;
  purchaseOrder?: string;
  mfgDate: string;
  expiryDate: string;
  supplier: string;
  systemStatus: string; // 'REL CALC SPRQ' or 'UD ICCO SPCO'
  resultsStatus: 'Not Started' | 'In Process' | 'Completed';
  udMade: boolean;
  udCode: UDCode;
  udText: string;
  udQualityScore: number;
  udComments: string;
  udMadeBy: string;
  udMadeOn: string;
  resultsRecordedBy: string;
  resultsRecordedOn: string;
  characteristics: RecordedCharacteristic[];
  stockPostings: StockPostings;
  grMaterialDoc: string;
  udMaterialDoc?: string;
  defects: LotDefectRecord[];
  attachments: { name: string; type: string; size: string; date: string }[];
  changeLog: LotChangeLogEntry[];
  createdBy?: string;
  changedBy?: string;
  changedOn?: string;
  samplingProcedure?: string;
  taskListType?: string;
  grMovementType?: string;
  plantDisplay?: string;
  paddedMaterialCode?: string;
  operationTitle?: string;
}

// 8. Material Documents
export interface MaterialDocItem {
  itemNo: string;
  movementType: string;
  movementDesc: string;
  materialCode: string;
  materialDesc: string;
  batch: string;
  plant: string;
  storageLocation: string;
  stockType: string;
  qty: number;
  uom: string;
  inspectionLot?: string;
  glAccount: string;
  glAccountDesc: string;
  functionalArea: string;
  costCenter: string;
  amountLKR: number;
  debitCredit: 'Debit' | 'Credit';
  outputStatus: string;
  outputType: string;
  outputDesc: string;
}

export interface MaterialDocument {
  docNumber: string;
  docYear: string;
  docType: 'GRN' | 'UD Stock Movement';
  headerText: string;
  reference: string;
  postingDate: string;
  documentDate: string;
  plant: string;
  createdBy: string;
  accountingDoc: string;
  issuingStockLabel: string;
  receivingStockLabel: string;
  items: MaterialDocItem[];
  attachments: { name: string; type: string; size: string; date: string }[];
}

// 9. Master Inspection Characteristics (QS21 / QS23)
export interface MasterInspectionCharacteristic {
  id: string;
  micCode: string;
  description: string;
  plant: string;
  version: string;
  type: 'Quantitative' | 'Qualitative';
  status: 'Released' | 'Created' | 'Locked';
  validFrom: string;
  searchField: string;
  samplingProcedure: string;
  lowerLimit?: number;
  upperLimit?: number;
  targetValue?: number;
  uom?: string;
  decimalPlaces?: number;
  catalogType?: string;
  selectedSet?: string;
  selectedSetPlant?: string;
  controlIndicators: {
    quantitative: boolean;
    lowerSpecLimit: boolean;
    upperSpecLimit: boolean;
    samplingProcedure: boolean;
    requiredChar: boolean;
    summarizedRecording: boolean;
    singleResults: boolean;
    docuRequired: boolean;
  };
  createdBy: string;
  createdOn: string;
  changedBy: string;
  changedOn: string;
  copyModelRef?: string;
}

// 10. Catalogs, Selected Sets & Sampling Procedures (QS41 / QS51 / QDV1)
export interface CatalogCodeItem {
  id: string;
  codeGroup?: string;
  code: string;
  shortText: string;
  valuationCode: 'A' | 'R';
  valuationText: 'Accepted' | 'Rejected';
  qualityScore?: number;
  defectClass?: string;
  stockPostingProposal?: string;
  longText?: string;
  deactivated?: boolean;
  usedInSelectedSet?: boolean;
  createdBy?: string;
  createdOn?: string;
  changedBy?: string;
  changedOn?: string;
}

export interface CatalogSelectedSet {
  id: string;
  catalogType: '1' | '3';
  catalogTitle: string;
  codeGroup?: string;
  codeGroupText?: string;
  selectedSet: string;
  plant: string;
  description: string;
  status: 'Released' | 'Created' | 'Locked';
  longText?: string;
  classification?: string;
  used?: boolean;
  createdBy?: string;
  createdOn?: string;
  changedBy?: string;
  changedOn?: string;
  codes: CatalogCodeItem[];
}

export interface SamplingProcedure {
  id: string;
  code: string;
  description: string;
  samplingType: string;
  valuationMode: string;
  sampleSize: number;
  uom: string;
  acceptanceNumber: number;
  rejectionNumber: number;
  inspectionPoints: string;
  controlChartType?: string;
  determinationRule?: string;
  usageBlocked?: boolean;
  usedInInspectionPlan?: boolean;
  noStageChange?: boolean;
  status: 'Released' | 'Created';
  createdBy: string;
  createdOn: string;
  changedBy?: string;
  changedOn?: string;
}

