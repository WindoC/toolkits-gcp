import React, { useState, useEffect, useRef } from 'react';
import { fallbackModels, modelsCache, Model } from '../services/modelsCache';

interface ModelSelectorProps {
  selectedModel: string;
  onModelChange: (modelId: string) => void;
}

export function ModelSelector({ selectedModel, onModelChange }: ModelSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [availableModels, setAvailableModels] = useState<Model[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const models = availableModels ?? fallbackModels;
  const selectedModelInfo = models.find(model => (
    model.id.replace(/^models\//, '') === selectedModel.replace(/^models\//, '')
  ));

  // Load models from cache on component mount
  useEffect(() => {
    let active = true;
    modelsCache.getModels()
      .then(models => { if (active) setAvailableModels(models); })
      .catch(() => { if (active) setError('Failed to load models'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (availableModels && !selectedModelInfo) {
      onModelChange(availableModels[0].id);
    }
  }, [availableModels, selectedModelInfo, onModelChange]);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleModelSelect = (modelId: string) => {
    onModelChange(modelId);
    setIsOpen(false);
  };

  const handleRefreshModels = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      setLoading(true);
      setError(null);
      const models = await modelsCache.refresh();
      setAvailableModels(models);
    } catch {
      setError('Failed to refresh models');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        disabled={loading}
        className={`flex items-center space-x-2 px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors min-w-[160px] justify-between ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
        title={error || selectedModelInfo?.description}
      >
        <div className="flex items-center space-x-2">
          {loading ? (
            <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
          ) : error ? (
            <div className="w-2 h-2 bg-red-500 rounded-full"></div>
          ) : (
            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
          )}
          <span className="truncate">
            {loading && !isOpen ? 'Loading...' : selectedModelInfo?.name || selectedModel}
          </span>
        </div>
        <svg
          className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 mt-1 w-80 max-w-[90vw] bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-lg z-50 max-h-60 overflow-y-auto">
          {/* Refresh button */}
          <div className="p-2 border-b border-gray-200 dark:border-gray-600">
            <button
              onClick={handleRefreshModels}
              disabled={loading}
              className="flex items-center space-x-2 w-full px-3 py-2 text-xs text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-md transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              <span>{loading ? 'Refreshing models…' : 'Refresh Models'} {availableModels && `(${availableModels.length})`}</span>
            </button>
          </div>
          {error && (
            <p role="status" className="px-4 py-2 text-xs text-red-700 dark:text-red-300">
              {error}. {availableModels ? 'Showing the previous list.' : 'Showing fallback models.'}
            </p>
          )}

          {models.map((model) => (
            <button
              key={model.id}
              onClick={() => handleModelSelect(model.id)}
              disabled={loading}
              className={`w-full text-left px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors first:rounded-t-lg last:rounded-b-lg ${
                selectedModelInfo === model ? 'bg-blue-50 dark:bg-blue-950' : ''
              }`}
            >
              <div className="flex items-start space-x-3">
                <div className={`w-2 h-2 rounded-full mt-2 ${
                  selectedModelInfo === model ? 'bg-blue-500' : 'bg-green-500'
                }`}></div>
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-gray-900 dark:text-gray-100">
                    {model.name}
                  </div>
                  <div className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                    {model.description}
                  </div>
                </div>
                {selectedModelInfo === model && (
                  <div className="text-blue-500">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                )}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
