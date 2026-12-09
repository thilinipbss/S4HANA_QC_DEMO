/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { COAModal } from './components/modals/COAModal';
import { GRNModal } from './components/modals/GRNModal';
import { SampleDrawingModal } from './components/modals/SampleDrawingModal';
import { ShellLayout } from './components/ShellLayout';
import { QMProvider, useQM } from './context/QMContext';
import { EditCodeGroupsScreen } from './screens/EditCodeGroupsScreen';
import { EditSelectedSetsScreen } from './screens/EditSelectedSetsScreen';
import { EngineerOverviewScreen } from './screens/EngineerOverviewScreen';
import { InspectionLotsScreen } from './screens/InspectionLotsScreen';
import { InspectionPlansScreen } from './screens/InspectionPlansScreen';
import { LaunchpadScreen } from './screens/LaunchpadScreen';
import { MasterCharsScreen } from './screens/MasterCharsScreen';
import { MaterialDocumentsScreen } from './screens/MaterialDocumentsScreen';
import { MaterialMasterScreen } from './screens/MaterialMasterScreen';
import { MigoScreen } from './screens/MigoScreen';
import { RecordResultsScreen } from './screens/RecordResultsScreen';
import { SamplingProceduresScreen } from './screens/SamplingProceduresScreen';
import { TechOverviewScreen } from './screens/TechOverviewScreen';
import { UsageDecisionsScreen } from './screens/UsageDecisionsScreen';

const WorkspaceRouter: React.FC = () => {
  const { activeRoute } = useQM();

  switch (activeRoute) {
    case 'launchpad':
      return <LaunchpadScreen />;
    case 'master-chars':
      return <MasterCharsScreen />;
    case 'edit-code-groups':
      return <EditCodeGroupsScreen />;
    case 'edit-selected-sets':
      return <EditSelectedSetsScreen />;
    case 'sampling-procedures':
      return <SamplingProceduresScreen />;
    case 'inspection-plans':
      return <InspectionPlansScreen />;
    case 'material-master':
      return <MaterialMasterScreen />;
    case 'migo':
      return <MigoScreen />;
    case 'tech-overview':
      return <TechOverviewScreen />;
    case 'record-results':
      return <RecordResultsScreen />;
    case 'engineer-overview':
      return <EngineerOverviewScreen />;
    case 'usage-decisions':
      return <UsageDecisionsScreen />;
    case 'material-documents':
      return <MaterialDocumentsScreen />;
    case 'inspection-lots':
      return <InspectionLotsScreen />;
    default:
      return <LaunchpadScreen />;
  }
};

export default function App() {
  return (
    <QMProvider>
      <ShellLayout>
        <WorkspaceRouter />
      </ShellLayout>
      <COAModal />
      <SampleDrawingModal />
      <GRNModal />
    </QMProvider>
  );
}
