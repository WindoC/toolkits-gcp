import { apiService } from './api';

export interface Model {
  id: string;
  name: string;
  description: string;
}

export const fallbackModels: Model[] = [
  {
    id: 'gemini-2.5-flash',
    name: 'Gemini 2.5 Flash',
    description: 'Fast and versatile model for most tasks',
  },
  {
    id: 'gemini-2.5-pro',
    name: 'Gemini 2.5 Pro',
    description: 'The most powerful model for demanding tasks',
  },
  {
    id: 'gemini-2.5-flash-lite',
    name: 'Gemini 2.5 Flash Lite',
    description: 'Best performance for complex reasoning tasks',
  },
];

class ModelsCache {
  private cache: Model[] | null = null;
  private pending: Promise<Model[]> | null = null;

  getModels(): Promise<Model[]> {
    return this.cache ? Promise.resolve(this.cache) : this.refresh();
  }

  refresh(): Promise<Model[]> {
    if (!this.pending) {
      this.pending = apiService.getAvailableModels()
        .then(models => {
          if (models.length === 0) {
            throw new Error('No models available');
          }
          this.cache = models;
          return models;
        })
        .finally(() => {
          this.pending = null;
        });
    }
    return this.pending;
  }
}

export const modelsCache = new ModelsCache();
