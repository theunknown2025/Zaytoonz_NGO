'use client';

import React, { useRef, useState } from 'react';
import { ArrowUpTrayIcon, DocumentMagnifyingGlassIcon } from '@heroicons/react/24/outline';
import type { CVData } from '../types';

interface CvSettingsMenuProps {
  onExtracted: (payload: {
    cvData: CVData;
    addedSections: string[];
    availableSections: string[];
  }) => void;
  onKept: (file: File) => Promise<void>;
  disabled?: boolean;
}

const ACCEPTED_TYPES = '.txt,.pdf,.docx';
const MAX_FILE_BYTES = 10 * 1024 * 1024;

type UploadMode = 'keep' | 'analyze';

export default function CvSettingsMenu({ onExtracted, onKept, disabled }: CvSettingsMenuProps) {
  const [mode, setMode] = useState<UploadMode | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const modeRef = useRef<UploadMode>('analyze');

  const handleUploadClick = (nextMode: UploadMode) => {
    modeRef.current = nextMode;
    setMode(nextMode);
    fileInputRef.current?.click();
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const selectedMode = modeRef.current;
    const extension = file.name.toLowerCase().split('.').pop();
    if (!extension || !['txt', 'pdf', 'docx'].includes(extension)) {
      const { toast } = await import('react-hot-toast');
      toast.error('Please choose a .txt, .pdf, or .docx file');
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      const { toast } = await import('react-hot-toast');
      toast.error('CV files must be 10 MB or smaller');
      return;
    }

    setIsBusy(true);
    try {
      if (selectedMode === 'keep') {
        await onKept(file);
        return;
      }

      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('/api/cv-maker/extract', {
        method: 'POST',
        body: formData,
      });

      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || 'Failed to extract CV content');
      }

      onExtracted({
        cvData: result.cvData,
        addedSections: result.addedSections,
        availableSections: result.availableSections,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to upload CV';
      const { toast } = await import('react-hot-toast');
      toast.error(message);
    } finally {
      setIsBusy(false);
      setMode(null);
    }
  };

  return (
    <>
      <div className="bg-white rounded-xl shadow-sm p-6">
        <div>
          <h2 className="text-lg font-semibold text-gray-800">Upload CV</h2>
          <p className="text-sm text-gray-600 mt-1">
            Keep the original file, or analyze it and place the content into this CV.
          </p>
          <p className="text-xs text-gray-500 mt-1">Supports .txt, .pdf, and .docx up to 10 MB</p>
        </div>
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            className="px-4 py-3 border border-olive-dark text-olive-dark rounded-md text-left hover:bg-olive-50 transition-colors disabled:opacity-50"
            onClick={() => handleUploadClick('keep')}
            disabled={disabled || isBusy}
          >
            <span className="flex items-center gap-2 font-medium">
              <ArrowUpTrayIcon className="w-5 h-5 shrink-0" />
              Upload and keep
            </span>
            <span className="block text-xs text-gray-500 mt-1 font-normal">
              Saves the file only. It is not analyzed and is not added to the CV you are editing.
            </span>
          </button>
          <button
            type="button"
            className="px-4 py-3 bg-olive-dark text-white rounded-md text-left hover:bg-olive-medium transition-colors disabled:opacity-50"
            onClick={() => handleUploadClick('analyze')}
            disabled={disabled || isBusy}
          >
            <span className="flex items-center gap-2 font-medium">
              <DocumentMagnifyingGlassIcon className="w-5 h-5 shrink-0" />
              Upload and analyze
            </span>
            <span className="block text-xs text-white/80 mt-1 font-normal">
              Reads the file into CV Maker sections. Assisted by our AI agent.
            </span>
          </button>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept={ACCEPTED_TYPES}
          className="hidden"
          onChange={handleFileChange}
        />
      </div>

      {isBusy && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-lg p-8 max-w-sm w-full flex flex-col items-center">
            <div className="animate-spin mb-4">
              <svg
                className="w-12 h-12 text-olive-medium"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-center text-gray-800">
              {mode === 'keep' ? 'Saving your CV' : 'Analyzing your CV'}
            </h3>
            <p className="text-sm text-gray-500 text-center mt-2">
              {mode === 'keep'
                ? 'The original file is being stored. It will not be analyzed.'
                : 'Your original wording is being placed into CV Maker sections…'}
            </p>
          </div>
        </div>
      )}
    </>
  );
}
