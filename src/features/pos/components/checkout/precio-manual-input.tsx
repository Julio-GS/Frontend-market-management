'use client';

import { useEffect, useRef } from 'react';
import { AlertCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/shared/components/ui/alert';
import { Input } from '@/shared/components/ui/input';
import { Label } from '@/shared/components/ui/label';
import { requiresPrecioManual } from './precio-manual-input.utils';

interface PrecioManualInputProps {
  categoria: string | null;
  value: string;
  onChange: (precio: string) => void;
  error?: string;
}

export function PrecioManualInput({ categoria, value, onChange, error }: PrecioManualInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const mustRequestManualPrice = requiresPrecioManual(categoria);

  useEffect(() => {
    if (mustRequestManualPrice && inputRef.current) {
      inputRef.current.focus();
    }
  }, [mustRequestManualPrice]);

  if (!mustRequestManualPrice) return null;

  return (
    <div className="space-y-2">
      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>Este producto requiere precio manual</AlertDescription>
      </Alert>

      <div>
        <Label htmlFor="precio-manual">Precio Manual *</Label>
        <Input
          ref={inputRef}
          id="precio-manual"
          type="number"
          placeholder="0.00"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          step="0.01"
          min="0.01"
          max="999999.99"
          required
        />
        {error && <p className="mt-1 text-sm text-destructive">{error}</p>}
      </div>
    </div>
  );
}
