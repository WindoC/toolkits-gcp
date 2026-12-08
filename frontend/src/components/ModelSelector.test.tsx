import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { ModelSelector } from './ModelSelector';
import { apiService } from '../services/api';

jest.mock('../services/api', () => ({
  apiService: { getAvailableModels: jest.fn() },
}));

test('refresh keeps the last catalog on failure and shows new models on retry', async () => {
  const currentModel = {
    id: 'models/gemini-2.5-flash',
    name: 'Gemini 2.5 Flash',
    description: 'Existing model',
  };
  const newModel = {
    id: 'models/gemini-3-flash',
    name: 'Gemini 3 Flash',
    description: 'New model',
  };
  const getAvailableModels = jest.mocked(apiService.getAvailableModels);
  getAvailableModels
    .mockResolvedValueOnce([currentModel])
    .mockRejectedValueOnce(new Error('Unavailable'))
    .mockResolvedValueOnce([newModel]);
  const onModelChange = jest.fn();

  render(<ModelSelector selectedModel="gemini-2.5-flash" onModelChange={onModelChange} />);
  fireEvent.click(await screen.findByRole('button', { name: 'Gemini 2.5 Flash' }));
  fireEvent.click(screen.getByRole('button', { name: 'Refresh Models (1)' }));

  expect(await screen.findByRole('status')).toHaveTextContent('Showing the previous list');
  expect(screen.getByRole('button', { name: 'Gemini 2.5 Flash Existing model' })).toBeInTheDocument();
  expect(onModelChange).not.toHaveBeenCalled();

  fireEvent.click(screen.getByRole('button', { name: 'Refresh Models (1)' }));

  expect(await screen.findByRole('button', { name: 'Gemini 3 Flash New model' })).toBeInTheDocument();
  expect(screen.queryByRole('status')).not.toBeInTheDocument();
  expect(onModelChange).toHaveBeenCalledWith(newModel.id);
  expect(getAvailableModels).toHaveBeenCalledTimes(3);
});
