import { AuditParameter, AuditResult } from '../types/audit';
import { GeminiService } from './geminiService';

export class AuditService {
  private geminiService: GeminiService;
  
  constructor(apiKey: string) {
    this.geminiService = new GeminiService(apiKey);
  }

  async auditDocument(fileName: string, content: string): Promise<AuditResult> {
    const geminiResults = await this.geminiService.analyzeSowDocument(content);
    
    const parameters: AuditParameter[] = [
      {
        id: 'vendor-name',
        name: 'Vendor Name',
        description: 'Name of the vendor/service provider',
        status: this.mapStatus(geminiResults.vendorName?.status),
        details: geminiResults.vendorName?.details || 'No vendor name found',
        content: geminiResults.vendorName?.content || '',
        required: true
      },
      {
        id: 'effective-dates',
        name: 'Effective Dates',
        description: 'Contract start and end dates',
        status: this.mapStatus(geminiResults.effectiveDates?.status),
        details: geminiResults.effectiveDates?.details || 'No effective dates found',
        content: geminiResults.effectiveDates?.content || '',
        required: true
      },
      {
        id: 'background',
        name: '1.1. Background',
        description: 'Background section (minimum 150 characters)',
        status: this.mapStatus(geminiResults.background?.status),
        details: geminiResults.background?.details || 'Background section not found or insufficient',
        content: geminiResults.background?.content || '',
        required: true,
        minLength: 150
      },
      {
        id: 'objective',
        name: '1.2. Objective',
        description: 'Document objective (minimum 150 characters)',
        status: this.mapStatus(geminiResults.objective?.status),
        details: geminiResults.objective?.details || 'Objective section not found or insufficient',
        content: geminiResults.objective?.content || '',
        required: true,
        minLength: 150
      },
      {
        id: 'scope-work',
        name: '2.1 Scope of Work',
        description: 'Detailed scope of work',
        status: this.mapStatus(geminiResults.scopeOfWork?.status),
        details: geminiResults.scopeOfWork?.details || 'Scope of work not defined',
        content: geminiResults.scopeOfWork?.content || '',
        required: true
      },
      {
        id: 'prerequisites',
        name: '2.2 Pre-Requisites',
        description: 'What should TKM provide/give',
        status: this.mapStatus(geminiResults.preRequisites?.status),
        details: geminiResults.preRequisites?.details || 'Prerequisites not specified',
        content: geminiResults.preRequisites?.content || '',
        required: true
      },
      {
        id: 'exclusions',
        name: '2.3 Exclusions',
        description: 'What the scope explicitly does not cover',
        status: this.mapStatus(geminiResults.exclusions?.status),
        details: geminiResults.exclusions?.details || 'Exclusions not defined',
        content: geminiResults.exclusions?.content || '',
        required: true
      },
      {
        id: 'assumptions',
        name: '2.4 Key Assumptions and Points',
        description: 'Key assumptions for the project',
        status: this.mapStatus(geminiResults.keyAssumptions?.status),
        details: geminiResults.keyAssumptions?.details || 'Key assumptions not listed',
        content: geminiResults.keyAssumptions?.content || '',
        required: true
      },
      {
        id: 'team-structure',
        name: '2.5 Team Structure',
        description: 'Team composition and structure',
        status: this.mapStatus(geminiResults.teamStructure?.status),
        details: geminiResults.teamStructure?.details || 'Team structure not defined',
        content: geminiResults.teamStructure?.content || '',
        required: true
      },
      {
        id: 'escalation-matrix',
        name: '2.6 Escalation Matrix',
        description: 'Escalation procedures and contacts',
        status: this.mapStatus(geminiResults.escalationMatrix?.status),
        details: geminiResults.escalationMatrix?.details || 'Escalation matrix not provided',
        content: geminiResults.escalationMatrix?.content || '',
        required: true
      },
      {
        id: 'roles-responsibilities',
        name: '2.7 Roles and Responsibilities',
        description: 'Defined roles and responsibilities',
        status: this.mapStatus(geminiResults.rolesResponsibilities?.status),
        details: geminiResults.rolesResponsibilities?.details || 'Roles and responsibilities not defined',
        content: geminiResults.rolesResponsibilities?.content || '',
        required: true
      },
      {
        id: 'skill-matrix',
        name: '2.8 Profile & Skill Matrix',
        description: 'Required profiles and skills',
        status: this.mapStatus(geminiResults.skillMatrix?.status),
        details: geminiResults.skillMatrix?.details || 'Skill matrix not provided',
        content: geminiResults.skillMatrix?.content || '',
        required: true
      },
      {
        id: 'kpis',
        name: '2.9 Key Performance Indicators',
        description: 'KPIs and performance metrics',
        status: this.mapStatus(geminiResults.kpis?.status),
        details: geminiResults.kpis?.details || 'KPIs not defined',
        content: geminiResults.kpis?.content || '',
        required: true
      },
      {
        id: 'sla',
        name: '2.10 Service Level Agreement',
        description: 'Service level agreements and metrics',
        status: this.mapStatus(geminiResults.sla?.status),
        details: geminiResults.sla?.details || 'SLA not specified',
        content: geminiResults.sla?.content || '',
        required: true
      },
      {
        id: 'penalty',
        name: '2.11 Penalty',
        description: 'Penalty clauses and conditions',
        status: this.mapStatus(geminiResults.penalty?.status),
        details: geminiResults.penalty?.details || 'Penalty clauses not defined',
        content: geminiResults.penalty?.content || '',
        required: true
      },
      {
        id: 'service-window',
        name: '2.12 Service Window',
        description: 'Service window/operating hours and availability requirements',
        status: this.mapStatus(geminiResults.serviceWindow?.status),
        details: geminiResults.serviceWindow?.details || 'Service window not specified',
        content: geminiResults.serviceWindow?.content || '',
        required: true
      }
    ];

    const score = this.calculateScore(parameters);
    const overallStatus = this.determineOverallStatus(parameters);

    return {
      id: Date.now().toString(),
      documentName: fileName,
      timestamp: new Date(),
      parameters,
      overallStatus,
      score
    };
  }

  private mapStatus(geminiStatus: string): 'pass' | 'warning' | 'fail' | 'pending' {
    switch (geminiStatus?.toLowerCase()) {
      case 'pass':
        return 'pass';
      case 'warning':
        return 'warning';
      case 'fail':
      default:
        return 'fail';
    }
  }

  private calculateScore(parameters: AuditParameter[]): number {
    const totalParams = parameters.length;
    const passedParams = parameters.filter(p => p.status === 'pass').length;
    const warningParams = parameters.filter(p => p.status === 'warning').length;
    
    // Full points for pass, half points for warning, no points for fail
    const totalScore = passedParams + (warningParams * 0.5);
    return Math.round((totalScore / totalParams) * 100);
  }

  private determineOverallStatus(parameters: AuditParameter[]): 'pass' | 'warning' | 'fail' {
    const failCount = parameters.filter(p => p.status === 'fail').length;
    const warningCount = parameters.filter(p => p.status === 'warning').length;
    
    if (failCount > 3) return 'fail';
    if (failCount > 0 || warningCount > 5) return 'warning';
    return 'pass';
  }
}