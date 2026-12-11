import { DashboardShell } from '@/components/DashboardShell';
import { BatchStageView } from '@/components/BatchStageView';

export default function NurseryPage() {
  return (
    <DashboardShell>
      <BatchStageView stage="NURSERY" />
    </DashboardShell>
  );
}
