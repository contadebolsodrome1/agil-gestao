import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface UploadOptions {
  onProgress?: (progress: number) => void;
  upsert?: boolean;
}

interface UploadResult {
  path: string;
  publicUrl: string;
}

interface UseSupabaseUploadReturn {
  upload: (file: File, bucket: string, path?: string, options?: UploadOptions) => Promise<{ data: UploadResult | null; error: Error | null }>;
  remove: (bucket: string, paths: string[]) => Promise<{ error: Error | null }>;
  getPublicUrl: (bucket: string, path: string) => string;
  isUploading: boolean;
  progress: number;
  error: Error | null;
}

export function useSupabaseUpload(): UseSupabaseUploadReturn {
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<Error | null>(null);

  const upload = useCallback(async (
    file: File,
    bucket: string,
    path?: string,
    options?: UploadOptions
  ) => {
    setIsUploading(true);
    setProgress(0);
    setError(null);

    try {
      const fileName = path || `${Date.now()}-${file.name}`;
      
      const { data, error: uploadError } = await supabase.storage
        .from(bucket)
        .upload(fileName, file, {
          cacheControl: '3600',
          upsert: options?.upsert ?? false,
        });

      if (uploadError) {
        throw uploadError;
      }

      // Simulate progress since Supabase doesn't provide real progress
      setProgress(100);

      const { data: urlData } = supabase.storage
        .from(bucket)
        .getPublicUrl(data.path);

      return {
        data: {
          path: data.path,
          publicUrl: urlData.publicUrl,
        },
        error: null,
      };
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Upload failed');
      setError(error);
      return { data: null, error };
    } finally {
      setIsUploading(false);
    }
  }, []);

  const remove = useCallback(async (bucket: string, paths: string[]) => {
    try {
      const { error: removeError } = await supabase.storage
        .from(bucket)
        .remove(paths);

      if (removeError) {
        throw removeError;
      }

      return { error: null };
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Remove failed');
      return { error };
    }
  }, []);

  const getPublicUrl = useCallback((bucket: string, path: string) => {
    const { data } = supabase.storage.from(bucket).getPublicUrl(path);
    return data.publicUrl;
  }, []);

  return {
    upload,
    remove,
    getPublicUrl,
    isUploading,
    progress,
    error,
  };
}
