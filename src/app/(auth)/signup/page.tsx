'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Wand2, Eye, EyeOff, CheckCircle } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { ApiError } from '@/lib/api';

export default function SignupPage() {
  const router = useRouter();
  const { register } = useAuth();
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    password2: '',
    company_name: '',
    first_name: '',
    last_name: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!formData.email) {
      errors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      errors.email = 'Please enter a valid email';
    }

    if (!formData.password) {
      errors.password = 'Password is required';
    } else if (formData.password.length < 8) {
      errors.password = 'Password must be at least 8 characters';
    }

    if (formData.password !== formData.password2) {
      errors.password2 = 'Passwords do not match';
    }

    if (!formData.company_name) {
      errors.company_name = 'Company name is required';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!validateForm()) return;

    setIsLoading(true);

    try {
      const result = await register(formData);
      const needsVerification =
        result.email_verification_required || result.pending_approval;

      if (authHasSession(result)) {
        router.push('/wizard');
        return;
      }

      setSuccessMessage(
        needsVerification
          ? `${result.message} Check your email to verify your account, then sign in to continue setup.`
          : `${result.message} You can sign in to continue.`
      );
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.data && typeof err.data === 'object') {
          const raw = err.data as Record<string, unknown>;
          const fieldSource =
            raw.error && typeof raw.error === 'object'
              ? (raw.error as Record<string, string[]>)
              : (raw as Record<string, string[]>);
          const newFieldErrors: Record<string, string> = {};
          for (const [key, messages] of Object.entries(fieldSource)) {
            if (Array.isArray(messages) && messages.length > 0) {
              newFieldErrors[key] = messages[0];
            }
          }
          if (Object.keys(newFieldErrors).length > 0) {
            setFieldErrors(newFieldErrors);
          } else {
            setError(err.message || 'Registration failed. Please try again.');
          }
        } else {
          setError(err.message || 'Registration failed. Please try again.');
        }
      } else {
        setError('An unexpected error occurred. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  function authHasSession(result: { access?: string; refresh?: string }): boolean {
    return Boolean(result.access && result.refresh);
  }

  const benefits = [
    'Create your online store in minutes',
    'Post to all social platforms at once',
    'Free plan available',
  ];

  return (
    <div className="flex min-h-screen bg-gray-50">
      <div className="hidden w-1/2 bg-blue-600 lg:flex lg:flex-col lg:justify-center lg:px-12">
        <div className="max-w-md">
          <h2 className="text-3xl font-bold text-white">
            Start building your online presence today
          </h2>
          <p className="mt-4 text-lg text-blue-100">
            Join thousands of businesses using SiteBuilder to grow online.
          </p>
          <ul className="mt-8 space-y-4">
            {benefits.map((benefit) => (
              <li key={benefit} className="flex items-center gap-3 text-white">
                <CheckCircle className="h-5 w-5 flex-shrink-0 text-blue-200" />
                {benefit}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center px-4 py-12">
        <div className="mb-8 text-center lg:hidden">
          <Link href="/" className="inline-flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600">
              <Wand2 className="h-6 w-6 text-white" />
            </div>
            <span className="text-xl font-bold text-gray-900">SiteBuilder</span>
          </Link>
        </div>

        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <h1 className="mb-2 text-2xl font-bold text-gray-900">Create your account</h1>
            <p className="mb-6 text-gray-600">Get started with your free account</p>

            {successMessage ? (
              <div className="space-y-4">
                <div className="rounded-lg bg-green-50 px-4 py-3 text-sm text-green-800">
                  {successMessage}
                </div>
                <Button className="w-full" size="lg" onClick={() => router.push('/login')}>
                  Go to sign in
                </Button>
              </div>
            ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  name="first_name"
                  label="First name"
                  value={formData.first_name}
                  onChange={handleChange}
                  placeholder="John"
                  error={fieldErrors.first_name}
                />
                <Input
                  name="last_name"
                  label="Last name"
                  value={formData.last_name}
                  onChange={handleChange}
                  placeholder="Doe"
                  error={fieldErrors.last_name}
                />
              </div>

              <Input
                name="company_name"
                label="Company name"
                value={formData.company_name}
                onChange={handleChange}
                placeholder="Your Business Name"
                required
                error={fieldErrors.company_name}
              />

              <Input
                type="email"
                name="email"
                label="Email"
                value={formData.email}
                onChange={handleChange}
                placeholder="you@example.com"
                required
                autoComplete="email"
                error={fieldErrors.email}
              />

              <div className="relative">
                <Input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  label="Password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Create a password"
                  required
                  autoComplete="new-password"
                  error={fieldErrors.password}
                  helperText="Must be at least 8 characters"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-[34px] text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>

              <Input
                type={showPassword ? 'text' : 'password'}
                name="password2"
                label="Confirm password"
                value={formData.password2}
                onChange={handleChange}
                placeholder="Confirm your password"
                required
                autoComplete="new-password"
                error={fieldErrors.password2}
              />

              <Button type="submit" className="w-full" size="lg" isLoading={isLoading}>
                Create Account
              </Button>
            </form>
            )}

            <p className="mt-6 text-center text-sm text-gray-600">
              Already have an account?{' '}
              <Link href="/login" className="font-medium text-blue-600 hover:text-blue-700">
                Sign in
              </Link>
            </p>

            <p className="mt-4 text-center text-xs text-gray-500">
              By signing up, you agree to our Terms of Service and Privacy Policy.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
