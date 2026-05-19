'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { useAuth } from '@/src/contexts/auth-context';
import { useToast } from '@/hooks/use-toast';
import { LoginSchema, type LoginFormData } from './login-form.schema';

export function LoginForm() {
  const router = useRouter();
  const { login } = useAuth();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<LoginFormData>({
    resolver: zodResolver(LoginSchema),
    mode: 'onSubmit',
    reValidateMode: 'onBlur',
    defaultValues: {
      username: '',
      password: '',
    },
  });

  const onSubmit = async (data: LoginFormData) => {
    setIsSubmitting(true);
    try {
      await login(data);
      toast({
        title: 'Bienvenido',
        description: 'Has iniciado sesión correctamente',
      });
      router.push('/dashboard');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Error al iniciar sesión';
      toast({
        title: 'Error',
        description: message,
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
      <div>
        <Input
          {...form.register('username')}
          placeholder="Usuario"
          autoComplete="username"
          disabled={isSubmitting}
        />
        {form.formState.errors.username && (
          <p className="mt-1 text-sm text-destructive">{form.formState.errors.username.message}</p>
        )}
      </div>

      <div>
        <Input
          {...form.register('password')}
          type="password"
          placeholder="Contraseña"
          autoComplete="current-password"
          disabled={isSubmitting}
        />
        {form.formState.errors.password && (
          <p className="mt-1 text-sm text-destructive">{form.formState.errors.password.message}</p>
        )}
      </div>

      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? 'Iniciando sesión...' : 'Iniciar sesión'}
      </Button>
    </form>
  );
}
