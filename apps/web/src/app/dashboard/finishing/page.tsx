import { DashboardShell } from '@/components/DashboardShell';
import { BatchStageView } from '@/components/BatchStageView';

export default function FinishingPage() {
  return (
    <DashboardShell>
      <BatchStageView stage="FINISHING" />
    </DashboardShell>
  );
}
