import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import ReactMarkdown from 'react-markdown';
import { useNavigate, useParams } from 'react-router-dom';
import remarkGfm from 'remark-gfm';
import Timeline from '../components/Timeline';
import { Task, taskService } from '../services/taskService';

const TaskDetailPage: React.FC = () => {
  const { taskId } = useParams<{ taskId: string }>();
  const navigate = useNavigate();
  const [task, setTask] = useState<Task | null>(null);
  const [loading, setLoading] = useState(true);
  const [showModifyForm, setShowModifyForm] = useState(false);
  const [modificationRequest, setModificationRequest] = useState('');

  useEffect(() => {
    if (taskId) {
      loadTask();
      const interval = setInterval(() => {
        if (task?.status === 'processing' || task?.status === 'reviewing') {
          loadTask();
        }
      }, 3000);
      return () => clearInterval(interval);
    }
  }, [taskId, task?.status]);

  const loadTask = async () => {
    try {
      const data = await taskService.getTask(taskId!);
      setTask(data);
    } catch (error) {
      toast.error('Failed to load task');
    } finally {
      setLoading(false);
    }
  };

  const handleModify = async () => {
    if (!modificationRequest.trim()) {
      toast.error('Please describe what you want to change');
      return;
    }

    try {
      await taskService.modifyTask(taskId!, { modification_request: modificationRequest });
      toast.success('Modification request submitted! Reviewing agent is working on it...');
      setShowModifyForm(false);
      setModificationRequest('');
      loadTask();
    } catch (error: any) {
      toast.error(error.response?.data?.detail || 'Failed to modify task');
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!task) {
    return (
      <div className="card text-center">
        <p className="text-gray-500">Task not found</p>
        <button onClick={() => navigate('/')} className="btn-primary mt-4">
          Back to Tasks
        </button>
      </div>
    );
  }

  const getTimelineStages = (task: Task) => {
    const stages = [
      {
        id: 'research',
        name: 'Gathering Information',
        icon: '🔍',
        status: 'pending' as const,
        description: 'Analyzing requirements',
      },
      {
        id: 'plan',
        name: 'Creating Plan',
        icon: '📝',
        status: 'pending' as const,
        description: 'Building your schedule',
      },
      {
        id: 'review',
        name: 'Quality Check',
        icon: '✅',
        status: 'pending' as const,
        description: 'Refining details',
      },
      {
        id: 'complete',
        name: 'Ready',
        icon: '🎉',
        status: 'pending' as const,
        description: 'Plan complete',
      },
    ];

    // Update stages based on task status and outputs
    if (task.status === 'processing' || task.status === 'completed') {
      if (task.research_output) {
        stages[0].status = 'completed';
        if (task.plan_output) {
          stages[1].status = 'completed';
          if (task.review_output) {
            stages[2].status = 'completed';
            if (task.status === 'completed') {
              stages[3].status = 'completed';
            } else {
              stages[3].status = 'active';
            }
          } else {
            stages[2].status = 'active';
          }
        } else {
          stages[1].status = 'active';
        }
      } else {
        stages[0].status = 'active';
      }
    } else if (task.status === 'failed') {
      // Determine which stage failed
      const activeIndex = task.research_output ? (task.plan_output ? 2 : 1) : 0;
      if (activeIndex > 0) stages[activeIndex - 1].status = 'completed';
      stages[activeIndex].status = 'error';
    }

    return stages;
  };

  const getStatusInfo = () => {
    if (!task) return { color: '', icon: '', message: '' };
    
    const info = {
      pending: { color: 'text-gray-600', icon: '⏳', message: 'Preparing your plan...' },
      processing: { color: 'text-blue-600', icon: '⚙️', message: 'Creating your personalized plan' },
      completed: { color: 'text-green-600', icon: '✅', message: 'Your plan is ready!' },
      failed: { color: 'text-red-600', icon: '❌', message: 'Something went wrong' },
      reviewing: { color: 'text-yellow-600', icon: '🔄', message: 'Updating your plan...' },
    };
    return info[task.status as keyof typeof info] || info.pending;
  };

  const statusInfo = getStatusInfo();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-6 shadow-sm">
        <button
          onClick={() => navigate('/')}
          className="text-sm text-blue-600 hover:text-blue-700 mb-3 flex items-center"
        >
          <span className="mr-1">←</span> Back to Plans
        </button>
        <div className="flex justify-between items-start">
          <div className="flex-1">
            <h1 className="text-3xl font-bold text-gray-900">{task.title}</h1>
            <p className="mt-2 text-gray-700">{task.description}</p>
            <div className="mt-3 flex items-center space-x-2">
              <span className={`${statusInfo.color} font-medium`}>
                {statusInfo.icon} {statusInfo.message}
              </span>
            </div>
          </div>
          {task.status === 'completed' && (
            <button
              onClick={() => setShowModifyForm(!showModifyForm)}
              className="ml-4 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium shadow-lg hover:shadow-xl transition-all"
            >
              {showModifyForm ? 'Cancel' : '✏️ Modify Plan'}
            </button>
          )}
        </div>
      </div>

      {/* Timeline */}
      <div className="bg-white rounded-lg shadow-sm p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Progress</h2>
        <Timeline stages={getTimelineStages(task)} />
      </div>

      {/* Modification Form */}
      {showModifyForm && (
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h3 className="text-xl font-semibold mb-4 text-gray-900">Request Changes</h3>
          <p className="text-sm text-gray-600 mb-4">
            Describe what you'd like to adjust in your plan. Be specific about what changes you want.
          </p>
          <textarea
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
            rows={5}
            value={modificationRequest}
            onChange={(e) => setModificationRequest(e.target.value)}
            placeholder="e.g., Add more time for practice exercises, reduce the weekly study hours, focus more on data structures..."
          />
          <div className="mt-4 flex justify-end space-x-3">
            <button 
              onClick={() => setShowModifyForm(false)} 
              className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium transition-colors"
            >
              Cancel
            </button>
            <button 
              onClick={handleModify} 
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium shadow-md hover:shadow-lg transition-all"
            >
              Submit Changes
            </button>
          </div>
        </div>
      )}

      {/* Results - Unified View */}
      {task.status === 'completed' && task.review_output?.content && (
        <div className="bg-white rounded-lg shadow-sm p-8">
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Your Personalized Plan</h2>
            <p className="text-gray-600">Here's the detailed plan created just for you.</p>
          </div>
          
          <div className="prose prose-lg max-w-none prose-headings:text-gray-900 prose-p:text-gray-700 prose-strong:text-gray-900 prose-ul:text-gray-700">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {task.review_output.content}
            </ReactMarkdown>
          </div>

          {/* Expandable Research Details (for power users) */}
          {task.research_output?.content && (
            <details className="mt-8 bg-gray-50 p-4 rounded-lg border border-gray-200">
              <summary className="cursor-pointer font-medium text-gray-700 hover:text-gray-900 flex items-center">
                <span className="mr-2">📚</span>
                <span>Research & Analysis Details</span>
                <span className="ml-2 text-xs text-gray-500">(optional reading)</span>
              </summary>
              <div className="mt-4 prose max-w-none text-sm prose-headings:text-gray-800 prose-p:text-gray-600">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {task.research_output.content}
                </ReactMarkdown>
              </div>
            </details>
          )}
        </div>
      )}

      {/* Processing State */}
      {(task.status === 'processing' || task.status === 'reviewing') && (
        <div className="bg-white rounded-lg shadow-sm p-12 text-center">
          <div className="animate-spin text-6xl mb-4">⚙️</div>
          <p className="text-xl text-gray-700 font-medium">{statusInfo.message}</p>
          <p className="text-sm text-gray-500 mt-2">This usually takes 1-2 minutes...</p>
          <div className="mt-6 max-w-md mx-auto bg-gray-50 rounded-lg p-4">
            <p className="text-xs text-gray-600">
              💡 <strong>Tip:</strong> We're analyzing your requirements, creating a detailed schedule, and ensuring quality. You can close this page and come back later!
            </p>
          </div>
        </div>
      )}

      {/* Error State */}
      {task.status === 'failed' && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-8 text-center">
          <div className="text-5xl mb-4">⚠️</div>
          <h3 className="text-xl font-semibold text-red-900 mb-2">
            Something Went Wrong
          </h3>
          <p className="text-red-700 mb-6">
            We encountered an issue while creating your plan. This could be due to a temporary problem.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium shadow-md hover:shadow-lg transition-all"
          >
            Try Again
          </button>
        </div>
      )}
    </div>
  );
};

export default TaskDetailPage;
