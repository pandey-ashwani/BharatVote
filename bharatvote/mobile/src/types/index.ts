export type UserRole = 'voter' | 'candidate' | 'admin';

export interface User {
  _id: string;
  fullName: string;
  email: string;
  phone?: string;
  role: UserRole;
  status: 'active' | 'suspended' | 'pending';
  avatarUrl?: string;
}

export interface Constituency {
  _id: string;
  name: string;
  code: string;
  state: string;
  district: string;
  type: 'Lok Sabha' | 'Vidhan Sabha' | 'Municipal' | 'Panchayat' | 'Student';
  registeredVotersCount?: number;
  verifiedVotersCount?: number;
  pollingBoothsCount: number;
  description?: string;
  keyIssues?: string[];
}

export interface PoliticalParty {
  _id: string;
  name: string;
  shortName: string;
  symbolName: string;
  symbolIcon?: string;
  colorHex: string;
  foundedYear?: number;
  ideology?: string;
  headquarters?: string;
  description?: string;
  manifestoHighlights?: string[];
}

export interface ManifestoSection {
  title: string;
  summary: string;
  keyPoints: string[];
}

export interface DevelopmentPlan {
  sector: string;
  title: string;
  description: string;
  timeline: string;
  estimatedImpact?: string;
}

export interface Candidate {
  _id: string;
  userId: string;
  fullName: string;
  photoUrl?: string;
  partyId: PoliticalParty;
  constituencyId: Constituency;
  age?: number;
  education?: string;
  experience?: string;
  biography: string;
  manifestoTitle?: string;
  manifestoSummary?: string;
  manifestoSections: ManifestoSection[];
  developmentPlans: DevelopmentPlan[];
  verificationStatus: 'pending' | 'verified' | 'rejected';
  isFeatured?: boolean;
}

export interface VoterProfile {
  _id: string;
  userId: string;
  voterIdNumber: string;
  dateOfBirth: string;
  gender: string;
  address: string;
  state: string;
  district: string;
  constituencyId: Constituency;
  verificationStatus: 'pending' | 'verified' | 'rejected';
}

export interface ParticipationStatus {
  hasVoted: boolean;
  receiptCode?: string;
  participatedAt?: string;
}

export interface Election {
  _id: string;
  title: string;
  description: string;
  electionType: 'lok_sabha' | 'vidhan_sabha' | 'municipal' | 'panchayat' | 'student';
  status: 'draft' | 'upcoming' | 'active' | 'ended' | 'results_published';
  nominationStartDate: string;
  nominationEndDate: string;
  votingStartDate: string;
  votingEndDate: string;
  constituencyIds: Constituency[];
  allowLiveTurnout: boolean;
  resultsPublishedAt?: string;
  participation?: ParticipationStatus;
}

export interface CandidateTally {
  candidateId: string;
  candidateName: string;
  partyName: string;
  partyShortName: string;
  partyColor: string;
  votesCount: number;
  voteSharePercentage: number;
  isWinner: boolean;
}

export interface ElectionResultItem {
  _id: string;
  constituencyId: Constituency;
  totalEligibleVoters: number;
  totalVotesCast: number;
  turnoutPercentage: number;
  candidateTallies: CandidateTally[];
  winningCandidateId?: {
    _id: string;
    fullName: string;
    photoUrl?: string;
  } | null;
}

export interface NotificationItem {
  _id: string;
  title: string;
  message: string;
  type: 'election' | 'nomination' | 'result' | 'security' | 'announcement';
  isRead: boolean;
  createdAt: string;
  relatedElectionId?: string;
}
