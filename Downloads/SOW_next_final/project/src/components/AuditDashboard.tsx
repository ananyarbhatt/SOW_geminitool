import React, { useState, useRef } from 'react';
import { AuditResult } from '../types/audit';
import { CheckCircle, AlertTriangle, XCircle, Clock, Download, FileText, ChevronDown, ChevronUp, Info, BarChart3, FileDown } from 'lucide-react';
import { AuditChart } from './AuditChart';
import { generatePDFReport } from '../utils/pdfGenerator';

interface AuditDashboardProps {
  auditResult: AuditResult;
  onExport?: () => void;
}

export const AuditDashboard: React.FC<AuditDashboardProps> = ({ auditResult, onExport }) => {
  const [expandedParameters, setExpandedParameters] = useState<Set<string>>(new Set());
  const [showChart, setShowChart] = useState(false);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const dashboardRef = useRef<HTMLDivElement>(null);

  const toggleParameter = (parameterId: string) => {
    const newExpanded = new Set(expandedParameters);
    if (newExpanded.has(parameterId)) {
      newExpanded.delete(parameterId);
    } else {
      newExpanded.add(parameterId);
    }
    setExpandedParameters(newExpanded);
  };

  const handlePDFExport = async () => {
    setIsGeneratingPDF(true);
    try {
      await generatePDFReport(auditResult, dashboardRef.current);
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Failed to generate PDF report. Please try again.');
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pass':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'warning':
        return <AlertTriangle className="h-5 w-5 text-yellow-500" />;
      case 'fail':
        return <XCircle className="h-5 w-5 text-red-500" />;
      default:
        return <Clock className="h-5 w-5 text-gray-400" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pass':
        return 'bg-green-50 border-green-200';
      case 'warning':
        return 'bg-yellow-50 border-yellow-200';
      case 'fail':
        return 'bg-red-50 border-red-200';
      default:
        return 'bg-gray-50 border-gray-200';
    }
  };

  const getOverallStatusColor = (status: string) => {
    switch (status) {
      case 'pass':
        return 'text-green-700 bg-green-100';
      case 'warning':
        return 'text-yellow-700 bg-yellow-100';
      case 'fail':
        return 'text-red-700 bg-red-100';
      default:
        return 'text-gray-700 bg-gray-100';
    }
  };

  const passCount = auditResult.parameters.filter(p => p.status === 'pass').length;
  const warningCount = auditResult.parameters.filter(p => p.status === 'warning').length;
  const failCount = auditResult.parameters.filter(p => p.status === 'fail').length;

  return (
    <div ref={dashboardRef} className="w-full max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <FileText className="h-8 w-8 text-blue-600" />
            <div>
              <h1 className="text-2xl font-bold text-gray-900">SOW Audit Results</h1>
              <p className="text-gray-600">{auditResult.documentName}</p>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <div className={`px-4 py-2 rounded-lg font-medium ${getOverallStatusColor(auditResult.overallStatus)}`}>
              {auditResult.overallStatus.toUpperCase()}
            </div>
            <button
              onClick={() => setShowChart(!showChart)}
              className="flex items-center space-x-2 px-4 py-2 text-sm font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
            >
              <BarChart3 className="h-4 w-4" />
              <span>{showChart ? 'Hide Chart' : 'Show Chart'}</span>
            </button>
            <button
              onClick={handlePDFExport}
              disabled={isGeneratingPDF}
              className="flex items-center space-x-2 px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors"
            >
              <FileDown className="h-4 w-4" />
              <span>{isGeneratingPDF ? 'Generating...' : 'Export PDF'}</span>
            </button>
            {onExport && (
              <button
                onClick={onExport}
                className="flex items-center space-x-2 px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
              >
                <Download className="h-4 w-4" />
                <span>Export JSON</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Chart Section */}
      {showChart && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Audit Results Visualization</h2>
          <AuditChart auditResult={auditResult} />
        </div>
      )}

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <FileText className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-gray-600">Overall Score</p>
              <p className="text-2xl font-bold text-gray-900">{auditResult.score}%</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-green-100 rounded-lg">
              <CheckCircle className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-gray-600">Passed</p>
              <p className="text-2xl font-bold text-green-600">{passCount}</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-yellow-100 rounded-lg">
              <AlertTriangle className="h-5 w-5 text-yellow-600" />
            </div>
            <div>
              <p className="text-sm text-gray-600">Warnings</p>
              <p className="text-2xl font-bold text-yellow-600">{warningCount}</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-red-100 rounded-lg">
              <XCircle className="h-5 w-5 text-red-600" />
            </div>
            <div>
              <p className="text-sm text-gray-600">Failed</p>
              <p className="text-2xl font-bold text-red-600">{failCount}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Audit Parameters */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-900">Audit Parameters</h2>
          <div className="flex items-center space-x-2 text-sm text-gray-600">
            <Info className="h-4 w-4" />
            <span>Click on parameters to view extracted content</span>
          </div>
        </div>
        
        <div className="grid grid-cols-1 gap-4">
          {auditResult.parameters.map((parameter) => {
            const isExpanded = expandedParameters.has(parameter.id);
            const hasContent = parameter.content && parameter.content.trim().length > 0;
            
            return (
              <div
                key={parameter.id}
                className={`border rounded-lg transition-all hover:shadow-md ${getStatusColor(parameter.status)}`}
              >
                <div 
                  className="p-4 cursor-pointer"
                  onClick={() => toggleParameter(parameter.id)}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start space-x-3 flex-1">
                      {getStatusIcon(parameter.status)}
                      <div className="flex-1">
                        <div className="flex items-center space-x-2">
                          <h3 className="font-medium text-gray-900">{parameter.name}</h3>
                          {hasContent && (
                            <div className="flex items-center space-x-1">
                              {isExpanded ? (
                                <ChevronUp className="h-4 w-4 text-gray-500" />
                              ) : (
                                <ChevronDown className="h-4 w-4 text-gray-500" />
                              )}
                            </div>
                          )}
                        </div>
                        <p className="text-sm text-gray-600 mt-1">{parameter.description}</p>
                        {parameter.minLength && (
                          <p className="text-xs text-gray-500 mt-1">
                            Minimum required: {parameter.minLength} characters
                          </p>
                        )}
                      </div>
                    </div>
                    <div className={`px-2 py-1 rounded text-xs font-medium ${
                      parameter.status === 'pass' ? 'bg-green-100 text-green-800' :
                      parameter.status === 'warning' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      {parameter.status.toUpperCase()}
                    </div>
                  </div>
                  
                  {/* Always show details */}
                  <div className="mt-3 pl-8">
                    <p className="text-sm text-gray-700">{parameter.details}</p>
                  </div>
                </div>

                {/* Expandable content section */}
                {isExpanded && hasContent && (
                  <div className="border-t border-gray-200 p-4 bg-white bg-opacity-50">
                    <div className="pl-8">
                      <h4 className="text-sm font-medium text-gray-900 mb-2">Extracted Content:</h4>
                      <div className="bg-white rounded-md p-3 border border-gray-200">
                        <p className="text-sm text-gray-800 whitespace-pre-wrap leading-relaxed">
                          {parameter.content}
                        </p>
                      </div>
                      {parameter.content && parameter.minLength && (
                        <p className="text-xs text-gray-500 mt-2">
                          Content length: {parameter.content.length} characters
                          {parameter.content.length >= parameter.minLength ? 
                            ' ✓ Meets minimum requirement' : 
                            ` ⚠ Below minimum requirement (${parameter.minLength})`
                          }
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Summary Section */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Analysis Summary</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="text-center p-4 bg-green-50 rounded-lg">
            <CheckCircle className="h-8 w-8 text-green-600 mx-auto mb-2" />
            <p className="text-sm font-medium text-green-800">Compliant Sections</p>
            <p className="text-xs text-green-600 mt-1">
              {passCount} parameters fully meet SOW requirements
            </p>
          </div>
          <div className="text-center p-4 bg-yellow-50 rounded-lg">
            <AlertTriangle className="h-8 w-8 text-yellow-600 mx-auto mb-2" />
            <p className="text-sm font-medium text-yellow-800">Needs Attention</p>
            <p className="text-xs text-yellow-600 mt-1">
              {warningCount} parameters need improvement or clarification
            </p>
          </div>
          <div className="text-center p-4 bg-red-50 rounded-lg">
            <XCircle className="h-8 w-8 text-red-600 mx-auto mb-2" />
            <p className="text-sm font-medium text-red-800">Missing Elements</p>
            <p className="text-xs text-red-600 mt-1">
              {failCount} parameters are missing or inadequate
            </p>
          </div>
        </div>
      </div>

      {/* Audit Info */}
      <div className="bg-gray-50 rounded-lg p-4">
        <p className="text-sm text-gray-600">
          Audit completed on {auditResult.timestamp.toLocaleString()} using Google Gemini 2.0 Flash
        </p>
      </div>
    </div>
  );
};