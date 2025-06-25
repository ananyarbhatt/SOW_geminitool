import React from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import { AuditResult } from '../types/audit';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
);

interface AuditChartProps {
  auditResult: AuditResult;
}

export const AuditChart: React.FC<AuditChartProps> = ({ auditResult }) => {
  const passCount = auditResult.parameters.filter(p => p.status === 'pass').length;
  const warningCount = auditResult.parameters.filter(p => p.status === 'warning').length;
  const failCount = auditResult.parameters.filter(p => p.status === 'fail').length;

  // Doughnut chart data for overall status
  const doughnutData = {
    labels: ['Passed', 'Warnings', 'Failed'],
    datasets: [
      {
        data: [passCount, warningCount, failCount],
        backgroundColor: [
          '#10B981', // Green
          '#F59E0B', // Yellow
          '#EF4444', // Red
        ],
        borderColor: [
          '#059669',
          '#D97706',
          '#DC2626',
        ],
        borderWidth: 2,
      },
    ],
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom' as const,
        labels: {
          padding: 20,
          usePointStyle: true,
        },
      },
      title: {
        display: true,
        text: 'Overall Audit Status Distribution',
        font: {
          size: 16,
          weight: 'bold' as const,
        },
        padding: 20,
      },
    },
  };

  // Bar chart data for parameter details
  const barData = {
    labels: auditResult.parameters.map(p => p.name.length > 20 ? p.name.substring(0, 20) + '...' : p.name),
    datasets: [
      {
        label: 'Status Score',
        data: auditResult.parameters.map(p => {
          switch (p.status) {
            case 'pass': return 100;
            case 'warning': return 50;
            case 'fail': return 0;
            default: return 0;
          }
        }),
        backgroundColor: auditResult.parameters.map(p => {
          switch (p.status) {
            case 'pass': return '#10B981';
            case 'warning': return '#F59E0B';
            case 'fail': return '#EF4444';
            default: return '#6B7280';
          }
        }),
        borderColor: auditResult.parameters.map(p => {
          switch (p.status) {
            case 'pass': return '#059669';
            case 'warning': return '#D97706';
            case 'fail': return '#DC2626';
            default: return '#4B5563';
          }
        }),
        borderWidth: 1,
      },
    ],
  };

  const barOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
      title: {
        display: true,
        text: 'Parameter-wise Audit Results',
        font: {
          size: 16,
          weight: 'bold' as const,
        },
        padding: 20,
      },
      tooltip: {
        callbacks: {
          label: function(context: any) {
            const parameter = auditResult.parameters[context.dataIndex];
            return [
              `Status: ${parameter.status.toUpperCase()}`,
              `Details: ${parameter.details.substring(0, 100)}${parameter.details.length > 100 ? '...' : ''}`
            ];
          }
        }
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        max: 100,
        ticks: {
          callback: function(value: any) {
            if (value === 100) return 'Pass';
            if (value === 50) return 'Warning';
            if (value === 0) return 'Fail';
            return '';
          }
        },
        title: {
          display: true,
          text: 'Compliance Status'
        }
      },
      x: {
        ticks: {
          maxRotation: 45,
          minRotation: 45
        },
        title: {
          display: true,
          text: 'SOW Parameters'
        }
      }
    },
  };

  return (
    <div className="space-y-8">
      {/* Summary Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-blue-50 rounded-lg p-4 text-center">
          <div className="text-2xl font-bold text-blue-600">{auditResult.score}%</div>
          <div className="text-sm text-blue-800">Overall Score</div>
        </div>
        <div className="bg-green-50 rounded-lg p-4 text-center">
          <div className="text-2xl font-bold text-green-600">{passCount}</div>
          <div className="text-sm text-green-800">Passed</div>
        </div>
        <div className="bg-yellow-50 rounded-lg p-4 text-center">
          <div className="text-2xl font-bold text-yellow-600">{warningCount}</div>
          <div className="text-sm text-yellow-800">Warnings</div>
        </div>
        <div className="bg-red-50 rounded-lg p-4 text-center">
          <div className="text-2xl font-bold text-red-600">{failCount}</div>
          <div className="text-sm text-red-800">Failed</div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Doughnut Chart */}
        <div className="bg-white p-4 rounded-lg border border-gray-200">
          <div style={{ height: '300px' }}>
            <Doughnut data={doughnutData} options={doughnutOptions} />
          </div>
        </div>

        {/* Score Breakdown */}
        <div className="bg-white p-4 rounded-lg border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Score Breakdown</h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Compliance Rate</span>
              <span className="font-medium">{Math.round((passCount / auditResult.parameters.length) * 100)}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="bg-green-500 h-2 rounded-full" 
                style={{ width: `${(passCount / auditResult.parameters.length) * 100}%` }}
              ></div>
            </div>
            
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Warning Rate</span>
              <span className="font-medium">{Math.round((warningCount / auditResult.parameters.length) * 100)}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="bg-yellow-500 h-2 rounded-full" 
                style={{ width: `${(warningCount / auditResult.parameters.length) * 100}%` }}
              ></div>
            </div>
            
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Failure Rate</span>
              <span className="font-medium">{Math.round((failCount / auditResult.parameters.length) * 100)}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="bg-red-500 h-2 rounded-full" 
                style={{ width: `${(failCount / auditResult.parameters.length) * 100}%` }}
              ></div>
            </div>
          </div>
        </div>
      </div>

      {/* Bar Chart */}
      <div className="bg-white p-4 rounded-lg border border-gray-200">
        <div style={{ height: '400px' }}>
          <Bar data={barData} options={barOptions} />
        </div>
      </div>
    </div>
  );
};