export interface ResidentProject {
  id: string;
  name: string;
}

export interface ResidentResponse {
  id: string;
  fullName: string;
  email: string;
  projects: ResidentProject[];
  lastProgressAt: string | null;
}

export interface ResidentActivityResponse {
  id: string;
  project: ResidentProject;
  budgetItem: { id: string; description: string; unit: string };
  quantity: number;
  recordedAt: string;
  notes: string | null;
}
