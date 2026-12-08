export interface ProjectOverview {
  projectId: string;
  progressPercent: number;
  resident: { id: string; fullName: string } | null;
  lastProgressAt: string | null;
}
