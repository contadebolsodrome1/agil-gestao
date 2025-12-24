import { useState, useCallback, useRef } from 'react';
import { cn } from '@/lib/utils';
import { Upload, X, FileIcon, CheckCircle, AlertCircle } from 'lucide-react';
import { Button } from './button';
import { Progress } from './progress';

interface FileWithPreview extends File {
  preview?: string;
}

interface DropzoneProps {
  onFilesSelected?: (files: File[]) => void;
  onFileUploaded?: (file: File, result: { path: string; publicUrl: string }) => void;
  accept?: string;
  maxFiles?: number;
  maxSize?: number; // in bytes
  disabled?: boolean;
  className?: string;
  uploading?: boolean;
  progress?: number;
  uploadedFiles?: { name: string; url: string }[];
}

export function Dropzone({
  onFilesSelected,
  onFileUploaded,
  accept = 'image/*',
  maxFiles = 5,
  maxSize = 5 * 1024 * 1024, // 5MB default
  disabled = false,
  className,
  uploading = false,
  progress = 0,
  uploadedFiles = [],
}: DropzoneProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [files, setFiles] = useState<FileWithPreview[]>([]);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    if (!disabled) {
      setIsDragOver(true);
    }
  }, [disabled]);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  }, []);

  const validateFiles = useCallback((fileList: FileList | File[]): File[] => {
    const validFiles: File[] = [];
    const filesArray = Array.from(fileList);

    for (const file of filesArray) {
      if (validFiles.length >= maxFiles) {
        setError(`Máximo de ${maxFiles} arquivos permitidos`);
        break;
      }

      if (file.size > maxSize) {
        setError(`Arquivo ${file.name} excede o tamanho máximo de ${Math.round(maxSize / 1024 / 1024)}MB`);
        continue;
      }

      if (accept && accept !== '*') {
        const acceptedTypes = accept.split(',').map(t => t.trim());
        const isAccepted = acceptedTypes.some(type => {
          if (type.endsWith('/*')) {
            return file.type.startsWith(type.replace('/*', ''));
          }
          return file.type === type || file.name.endsWith(type);
        });

        if (!isAccepted) {
          setError(`Tipo de arquivo ${file.type || file.name} não permitido`);
          continue;
        }
      }

      validFiles.push(file);
    }

    return validFiles;
  }, [accept, maxFiles, maxSize]);

  const processFiles = useCallback((fileList: FileList | File[]) => {
    setError(null);
    const validFiles = validateFiles(fileList);

    if (validFiles.length > 0) {
      const filesWithPreview = validFiles.map(file => {
        const fileWithPreview = file as FileWithPreview;
        if (file.type.startsWith('image/')) {
          fileWithPreview.preview = URL.createObjectURL(file);
        }
        return fileWithPreview;
      });

      setFiles(prev => [...prev, ...filesWithPreview].slice(0, maxFiles));
      onFilesSelected?.(validFiles);
    }
  }, [validateFiles, maxFiles, onFilesSelected]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);

    if (disabled) return;

    processFiles(e.dataTransfer.files);
  }, [disabled, processFiles]);

  const handleClick = useCallback(() => {
    if (!disabled) {
      inputRef.current?.click();
    }
  }, [disabled]);

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      processFiles(e.target.files);
    }
  }, [processFiles]);

  const removeFile = useCallback((index: number) => {
    setFiles(prev => {
      const newFiles = [...prev];
      const removed = newFiles.splice(index, 1)[0];
      if (removed.preview) {
        URL.revokeObjectURL(removed.preview);
      }
      return newFiles;
    });
  }, []);

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  return (
    <div className={cn('space-y-4', className)}>
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={handleClick}
        className={cn(
          'relative border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors',
          'hover:border-primary/50 hover:bg-primary/5',
          isDragOver && 'border-primary bg-primary/10',
          disabled && 'opacity-50 cursor-not-allowed',
          error && 'border-destructive'
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={maxFiles > 1}
          onChange={handleInputChange}
          className="hidden"
          disabled={disabled}
        />

        <div className="flex flex-col items-center gap-2">
          <div className={cn(
            'p-3 rounded-full bg-muted',
            isDragOver && 'bg-primary/20'
          )}>
            <Upload className={cn(
              'h-6 w-6 text-muted-foreground',
              isDragOver && 'text-primary'
            )} />
          </div>
          <div>
            <p className="text-sm font-medium">
              Arraste arquivos aqui ou clique para selecionar
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {accept === '*' ? 'Qualquer tipo de arquivo' : accept} • Máx. {formatFileSize(maxSize)}
            </p>
          </div>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 text-sm text-destructive">
          <AlertCircle className="h-4 w-4" />
          {error}
        </div>
      )}

      {uploading && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span>Enviando...</span>
            <span>{progress}%</span>
          </div>
          <Progress value={progress} />
        </div>
      )}

      {files.length > 0 && (
        <div className="space-y-2">
          {files.map((file, index) => (
            <div
              key={`${file.name}-${index}`}
              className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg"
            >
              {file.preview ? (
                <img
                  src={file.preview}
                  alt={file.name}
                  className="h-10 w-10 rounded object-cover"
                />
              ) : (
                <div className="h-10 w-10 rounded bg-muted flex items-center justify-center">
                  <FileIcon className="h-5 w-5 text-muted-foreground" />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{file.name}</p>
                <p className="text-xs text-muted-foreground">{formatFileSize(file.size)}</p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={(e) => {
                  e.stopPropagation();
                  removeFile(index);
                }}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      )}

      {uploadedFiles.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-medium text-muted-foreground">Arquivos enviados</p>
          {uploadedFiles.map((file, index) => (
            <div
              key={`uploaded-${index}`}
              className="flex items-center gap-3 p-3 bg-primary/5 rounded-lg border border-primary/20"
            >
              <CheckCircle className="h-5 w-5 text-primary" />
              <p className="text-sm font-medium truncate flex-1">{file.name}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
