import React, { useCallback, useState } from 'react';
import { Upload, FileText, X, AlertCircle, Image } from 'lucide-react';
import { PdfService } from '../services/pdfService';

interface FileUploadProps {
  onFileUpload: (file: File, content: string) => void;
  isLoading: boolean;
}

export const FileUpload: React.FC<FileUploadProps> = ({ onFileUpload, isLoading }) => {
  const [dragOver, setDragOver] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [processingPdf, setProcessingPdf] = useState(false);
  const [processingImage, setProcessingImage] = useState(false);
  const [error, setError] = useState<string>('');

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      handleFileSelection(files[0]);
    }
  }, []);

  const isImageFile = (file: File): boolean => {
    return file.type.startsWith('image/') || 
           /\.(jpg|jpeg|png|gif|bmp|webp)$/i.test(file.name);
  };

  const convertImageToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        // Extract base64 data without the data URL prefix
        const base64Data = result.split(',')[1];
        resolve(base64Data);
      };
      reader.onerror = () => reject(new Error('Failed to read image file'));
      reader.readAsDataURL(file);
    });
  };

  const handleFileSelection = useCallback(async (file: File) => {
    setError('');
    
    // Check if file is supported
    const isPdf = PdfService.isPdfFile(file);
    const isText = file.type.includes('text') || file.name.endsWith('.txt') || file.name.endsWith('.md');
    const isImage = isImageFile(file);
    
    if (!isPdf && !isText && !isImage) {
      setError('Please select a PDF file, text file (.pdf, .txt, .md), or image file (.jpg, .png, .gif, etc.)');
      return;
    }

    setSelectedFile(file);
    
    try {
      let content: string;
      
      if (isPdf) {
        setProcessingPdf(true);
        content = await PdfService.extractTextFromPdf(file);
        setProcessingPdf(false);
      } else if (isImage) {
        setProcessingImage(true);
        const base64Data = await convertImageToBase64(file);
        content = `IMAGE_DATA:${base64Data}`;
        setProcessingImage(false);
      } else {
        // Handle text files
        const reader = new FileReader();
        content = await new Promise<string>((resolve, reject) => {
          reader.onload = (e) => resolve(e.target?.result as string);
          reader.onerror = () => reject(new Error('Failed to read file'));
          reader.readAsText(file);
        });
      }
      
      if (!content.trim() && !isImage) {
        throw new Error('No readable content found in the document');
      }
      
      onFileUpload(file, content);
    } catch (err) {
      setProcessingPdf(false);
      setProcessingImage(false);
      const errorMessage = err instanceof Error ? err.message : 'Failed to process document';
      setError(errorMessage);
      setSelectedFile(null);
    }
  }, [onFileUpload]);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelection(file);
    }
  }, [handleFileSelection]);

  const clearFile = useCallback(() => {
    setSelectedFile(null);
    setError('');
  }, []);

  const getFileIcon = (file: File) => {
    if (PdfService.isPdfFile(file)) {
      return <FileText className="h-8 w-8 text-red-600" />;
    }
    if (isImageFile(file)) {
      return <Image className="h-8 w-8 text-blue-600" />;
    }
    return <FileText className="h-8 w-8 text-green-600" />;
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center space-x-3">
          <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0" />
          <p className="text-red-700 text-sm">{error}</p>
          <button
            onClick={() => setError('')}
            className="ml-auto text-red-500 hover:text-red-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
      
      <div
        className={`relative border-2 border-dashed rounded-xl p-8 text-center transition-all duration-200 ${
          dragOver
            ? 'border-blue-500 bg-blue-50'
            : selectedFile
            ? 'border-green-500 bg-green-50'
            : 'border-gray-300 hover:border-gray-400'
        }`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        {selectedFile ? (
          <div className="space-y-4">
            <div className="flex items-center justify-center space-x-3">
              {getFileIcon(selectedFile)}
              <div className="text-left">
                <p className="font-medium text-gray-900">{selectedFile.name}</p>
                <p className="text-sm text-gray-500">
                  {formatFileSize(selectedFile.size)}
                  {PdfService.isPdfFile(selectedFile) && (
                    <span className="ml-2 px-2 py-1 bg-red-100 text-red-800 text-xs rounded-full">
                      PDF
                    </span>
                  )}
                  {isImageFile(selectedFile) && (
                    <span className="ml-2 px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">
                      IMAGE
                    </span>
                  )}
                </p>
              </div>
              <button
                onClick={clearFile}
                className="ml-4 p-1 hover:bg-gray-200 rounded-full transition-colors"
                disabled={isLoading || processingPdf || processingImage}
              >
                <X className="h-4 w-4 text-gray-500" />
              </button>
            </div>
            
            {processingPdf && (
              <div className="flex items-center justify-center space-x-2">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                <span className="text-sm text-gray-600">Extracting text from PDF...</span>
              </div>
            )}
            
            {processingImage && (
              <div className="flex items-center justify-center space-x-2">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                <span className="text-sm text-gray-600">Processing image...</span>
              </div>
            )}
            
            {isLoading && !processingPdf && !processingImage && (
              <div className="flex items-center justify-center space-x-2">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                <span className="text-sm text-gray-600">Analyzing document...</span>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <Upload className="h-12 w-12 text-gray-400 mx-auto" />
            <div>
              <p className="text-lg font-medium text-gray-900">Upload SOW Document</p>
              <p className="text-gray-500">Drag and drop your PDF, text document, or image here, or click to browse</p>
              <p className="text-sm text-gray-400 mt-2">Supported formats: PDF, TXT, MD, JPG, PNG, GIF</p>
            </div>
            <input
              type="file"
              accept=".pdf,.txt,.md,.doc,.docx,text/*,application/pdf,image/*"
              onChange={handleFileInput}
              className="hidden"
              id="file-upload"
              disabled={isLoading || processingPdf || processingImage}
            />
            <label
              htmlFor="file-upload"
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 cursor-pointer transition-colors disabled:opacity-50"
            >
              Choose File
            </label>
          </div>
        )}
      </div>
      
      <div className="mt-4 text-center">
        <p className="text-xs text-gray-500">
          Maximum file size: 10MB. For best results, ensure PDFs contain selectable text or use clear, readable images.
        </p>
      </div>
    </div>
  );
};