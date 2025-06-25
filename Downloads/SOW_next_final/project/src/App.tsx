import React, { useState, useCallback } from 'react';
import { FileCheck, AlertCircle, Settings } from 'lucide-react';
import { FileUpload } from './components/FileUpload';
import { AuditDashboard } from './components/AuditDashboard';
import { ApiKeyInput } from './components/ApiKeyInput';
import { AuditService } from './services/auditService';
import { AuditResult } from './types/audit';

function App() {
  const [apiKey, setApiKey] = useState<string>('');
  const [auditService, setAuditService] = useState<AuditService | null>(null);
  const [auditResult, setAuditResult] = useState<AuditResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string>('');
  const [showApiKeyInput, setShowApiKeyInput] = useState(false);

  const handleApiKeySubmit = useCallback((key: string) => {
    setApiKey(key);
    setAuditService(new AuditService(key));
    setShowApiKeyInput(false);
    localStorage.setItem('gemini-api-key', key);
  }, []);

  const handleChangeApiKey = useCallback(() => {
    setShowApiKeyInput(true);
    setApiKey('');
    setAuditService(null);
    setAuditResult(null);
    setError('');
    localStorage.removeItem('gemini-api-key');
  }, []);

  const handleFileUpload = useCallback(async (file: File, content: string) => {
    if (!auditService) return;

    setIsLoading(true);
    setError('');

    try {
      const result = await auditService.auditDocument(file.name, content);
      setAuditResult(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to analyze document');
    } finally {
      setIsLoading(false);
    }
  }, [auditService]);

  const handleExport = useCallback(() => {
    if (!auditResult) return;

    const exportData = {
      documentName: auditResult.documentName,
      timestamp: auditResult.timestamp,
      overallStatus: auditResult.overallStatus,
      score: auditResult.score,
      parameters: auditResult.parameters.map(p => ({
        name: p.name,
        status: p.status,
        details: p.details
      }))
    };

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sow-audit-${auditResult.documentName}-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [auditResult]);

  // Check for stored API key on component mount
  React.useEffect(() => {
    const storedKey = localStorage.getItem('gemini-api-key');
    if (storedKey) {
      setApiKey(storedKey);
      setAuditService(new AuditService(storedKey));
    } else {
      setShowApiKeyInput(true);
    }
  }, []);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <FileCheck className="h-8 w-8 text-blue-600" />
              <div>
                <h1 className="text-2xl font-bold text-gray-900">SOW Audit Tool</h1>
                <p className="text-sm text-gray-600">AI-powered Statement of Work analysis and compliance checking</p>
              </div>
            </div>
            
            {apiKey && !showApiKeyInput && (
              <button
                onClick={handleChangeApiKey}
                className="flex items-center space-x-2 px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
              >
                <Settings className="h-4 w-4" />
                <span>Change API Key</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center space-x-3">
            <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0" />
            <p className="text-red-700">{error}</p>
            <button
              onClick={() => setError('')}
              className="ml-auto text-red-500 hover:text-red-700"
            >
              ×
            </button>
          </div>
        )}

        {!apiKey || showApiKeyInput ? (
          <div className="flex items-center justify-center min-h-[60vh]">
            <ApiKeyInput onApiKeySubmit={handleApiKeySubmit} isLoading={isLoading} />
          </div>
        ) : !auditResult ? (
          <div className="space-y-8">
            <div className="text-center">
              <h2 className="text-xl font-semibold text-gray-900 mb-2">Upload Your SOW Document</h2>
              <p className="text-gray-600">Upload your Statement of Work document or image to begin the automated audit process</p>
            </div>
            <FileUpload onFileUpload={handleFileUpload} isLoading={isLoading} />
            
            {/* Features Section */}
            <div className="mt-12 bg-white rounded-xl shadow-sm border border-gray-200 p-8">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">What we check for:</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[
                  'Vendor Name & Effective Dates',
                  'Background (150+ characters)',
                  'Document Objective (150+ characters)',
                  'Scope of Work Details',
                  'Pre-Requisites & Exclusions',
                  'Key Assumptions & Points',
                  'Team Structure & Escalation Matrix',
                  'Roles & Responsibilities',
                  'Profile & Skill Matrix',
                  'KPIs & Service Level Agreements',
                  'Penalty Clauses',
                  'Service Window & Operating Hours'
                ].map((item, index) => (
                  <div key={index} className="flex items-center space-x-2">
                    <FileCheck className="h-4 w-4 text-green-500 flex-shrink-0" />
                    <span className="text-sm text-gray-700">{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <AuditDashboard auditResult={auditResult} onExport={handleExport} />
        )}

        {auditResult && (
          <div className="mt-8 text-center">
            <button
              onClick={() => {
                setAuditResult(null);
                setError('');
              }}
              className="px-6 py-2 text-sm font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
            >
              Analyze Another Document
            </button>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <p className="text-center text-sm text-gray-600">
            SOW Audit Tool - Powered by Google Gemini 2.0 Flash
          </p>
        </div>
      </footer>
    </div>
  );
}

export default App;