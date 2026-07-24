/**
 * AegisAI Types definition
 */

export interface Candidate {
  id: string;
  name: string;
  email: string;
  title: string;
  phone?: string;
  githubUrl?: string;
  linkedinUrl?: string;
  branch?: 'CSE' | 'IT' | 'ECE' | 'Electrical' | 'Mechanical' | 'Civil' | 'NonTech' | string;
  confidenceScores?: {
    name: number;
    email: number;
    branch: number;
    skills: number;
    projects: number;
    education: number;
    experience: number;
    github: number;
    linkedin: number;
  };
  aiContentSuspicionScore?: number; // 0 to 100
  skills: string[];
  education: Education[];
  experience: Experience[];
  projects: Project[];
  createdAt: string;
  assignedQuestionId?: string; // ID of the assigned coding question
}

export interface Education {
  institution: string;
  degree: string;
  startYear: string;
  endYear: string;
}

export interface Experience {
  company: string;
  role: string;
  startDate: string;
  endDate: string;
  description: string;
}

export interface Project {
  name: string;
  description: string;
  skillsUsed: string[];
  githubRepoUrl?: string;
}

export type FlagSeverity = 'low' | 'medium' | 'high';
export type FlagCategory = 'timeline' | 'github' | 'skills_mismatch' | 'identity';

export interface FraudFlag {
  id: string;
  category: FlagCategory;
  severity: FlagSeverity;
  title: string;
  description: string;
  evidence: string;
}

export interface GithubSignals {
  username: string;
  exists: boolean;
  createdAt?: string;
  publicRepos?: number;
  followers?: number;
  commitFrequency?: string; // e.g. "Low (3 commits in last 90 days)"
  suspiciousSignals: string[];
}

export interface TrustScoreBreakdown {
  overall: number;
  timelineIntegrity: number;
  githubAuthenticity: number;
  skillsConsistency: number;
  identityVerification: number;
}

export interface CandidateAnalysis {
  candidateId: string;
  trustScore: TrustScoreBreakdown;
  flags: FraudFlag[];
  githubSignals?: GithubSignals;
  summary: string; // brief final verdict
  analyzedAt: string;
  // Short specific fields
  finalDecision: 'Verified' | 'Needs Review' | 'High Risk' | 'Medium Risk' | 'Low Risk';
  strengths: string[]; // top 3 verified strengths
  codingTestResult?: CodingTestEvaluation;
  generatedInterviewQuestions?: GeneratedInterviewQuestions;
  parsingExplanation?: {
    skillMatchQuality: string;
    projectRelevance: string;
    timelineConsistency: string;
    evidenceStrength: string;
    riskLevel: string;
  };
}

// AI-Generated Interview Questions
export interface InterviewQuestion {
  question: string;
  topic: string; // e.g. "React Hooks", "Kube Reaper scaling"
  type: 'theoretical' | 'practical' | 'timeline' | 'github';
  difficulty: 'Easy' | 'Medium' | 'Hard';
  relevanceScore: number; // 0-100 fraud-check/verifiability score
  fraudCheckGoal: string; // How this helps spot exaggeration or copying
  followUpSuggestions: string[]; // list of follow-ups for weak/vague answers
}

export interface GeneratedInterviewQuestions {
  candidateId: string;
  candidateName: string;
  skillsList: string[];
  projectsList: string[];
  questionsBySkill: {
    skill: string;
    questions: InterviewQuestion[];
  }[];
  questionsByProject: {
    projectName: string;
    questions: InterviewQuestion[];
  }[];
  generatedAt: string;
}

// Coding Test interfaces
export interface CodingQuestion {
  id: string;
  title: string;
  description: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  templateCode: string;
  sampleSolution: string;
}

export interface CodingTestEvaluation {
  score: number; // 0-100 overall
  originalityScore: number; // 0-100 (100 means fully original, lower means copied)
  similarityWithSolution: number; // 0-100 (similarity to sample solution or templates)
  qualityScore: number; // 0-100 (correctness, complexity, completeness)
  suspiciousBehavior: string[]; // e.g. ["Paste detected", "Solved in 12 seconds"]
  plagiarismDetails: string;
  summary: string; // brief explanation of test results
  submittedCode: string;
  questionTitle: string;
  submittedAt: string;
}

// Settings
export interface SystemSettings {
  githubToken?: string;
  strictMode: boolean;
  alertThreshold: number; // Score below which alert is triggered (e.g. 70)
  enabledRules: {
    technologyTimelines: boolean;
    githubAuthenticity: boolean;
    semanticSkillSimilarity: boolean;
    identityAnomalies: boolean;
  };
}

// Evidence Graph structures
export interface GraphNode {
  id: string;
  label: string;
  type: 'candidate' | 'skill' | 'experience' | 'flag_high' | 'flag_medium' | 'flag_low' | 'github_repo' | 'tech_release' | 'coding_test';
  details?: string;
}

export interface GraphEdge {
  from: string;
  to: string;
  label?: string;
  type: 'has_skill' | 'worked_at' | 'raised_flag' | 'verifies' | 'mismatch' | 'evaluated_by';
}

export interface EvidenceGraph {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

// Advanced AegisAI Interfaces
export interface TrustHistoryEntry {
  id: string;
  candidateId: string;
  stage: 'Resume' | 'GitHub' | 'CodingTest' | 'Interview';
  score: number;
  reason: string;
  timestamp: string;
}

export interface QuestionHistoryEntry {
  id: string;
  candidateId: string;
  skillOrProject: string;
  question: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  response?: string;
  score?: number; // evaluation score out of 100
  feedback?: string;
  timestamp: string;
  isFollowUp: boolean;
  parentQuestionId?: string;
}

export interface ContradictionFlag {
  id: string;
  candidateId: string;
  sourceA: string; // e.g. "Resume"
  sourceB: string; // e.g. "GitHub"
  field: string; // e.g. "Tenure" or "Skill set"
  severity: 'low' | 'medium' | 'high';
  evidence: string;
  timestamp: string;
}

export interface BranchEvidence {
  id: string;
  candidateId: string;
  branch: 'CSE' | 'IT' | 'ECE' | 'Electrical' | 'Mechanical' | 'Civil' | 'NonTech';
  metricName: string;
  evidenceText: string;
  status: 'Verified' | 'Unverified' | 'Contradictory';
  timestamp: string;
}

export interface CandidateFeedback {
  id: string;
  candidateId: string;
  weakArea: string;
  explanation: string;
  severity: 'low' | 'medium' | 'high';
  suggestedTopics: string[]; // stringified or real array
  resources: { title: string; url: string }[];
  timestamp: string;
}

export interface GithubQualityScore {
  score: number;
  originalRepoRatio: number; // 0-100
  commitFrequencyRating: 'Low' | 'Medium' | 'High';
  documentationScore: number; // 0-100
  languageMatchRatio: number; // 0-100
  details: string;
}

export interface RecruiterBenchmark {
  candidateId: string;
  candidateScores: {
    timelineIntegrity: number;
    githubQuality: number;
    skillsConsistency: number;
    codingRigor: number;
    communication: number;
  };
  benchmarkScores: {
    timelineIntegrity: number;
    githubQuality: number;
    skillsConsistency: number;
    codingRigor: number;
    communication: number;
  };
  percentile: number;
  insights: string[];
}

export interface CohortAnalytics {
  totalCandidates: number;
  avgTrustScore: number;
  highRiskPercentage: number;
  commonFlags: { title: string; count: number }[];
  branchDistribution: { branch: string; count: number }[];
  plagiarismRate: number; // 0-100 avg
  topVettedCandidates: { id: string; name: string; score: number; branch: string }[];
}

