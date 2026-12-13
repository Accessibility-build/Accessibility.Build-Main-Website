"use client"

import React, { useCallback, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Loader2, Mail, CheckCircle, AlertCircle } from 'lucide-react'
import { cn } from '@/lib/utils'

interface NewsletterSignupProps {
  source?: 'footer' | 'blog' | 'other'
  className?: string
  placeholder?: string
  buttonText?: string
  compact?: boolean
  inputLabel?: string
}

export function NewsletterSignup({ 
  source = 'footer', 
  className = '',
  placeholder = 'Enter your email address',
  buttonText = 'Subscribe',
  compact = false,
  inputLabel = 'Newsletter email address'
}: NewsletterSignupProps) {
  const [email, setEmail] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState<'success' | 'error' | null>(null)
  const [website, setWebsite] = useState('')

  // The API refuses posts without a token from this endpoint that is at least
  // 1.5 seconds old and under two hours old, which stops scripts that post
  // straight to it (see lib/newsletter/guard.ts).
  //
  // The token is fetched when the visitor first touches the field, not when
  // the form mounts: the form is in the footer of every page, so fetching on
  // mount cost an API call per page view for a form most visitors never use.
  // By the time an address is typed the token is old enough. If the form is
  // submitted without the field ever taking focus (a password manager filling
  // it, say), handleSubmit fetches the token and waits out the minimum age.
  const tokenRef = useRef<{ value: string; receivedAt: number } | null>(null)
  const tokenRequestRef = useRef<Promise<void> | null>(null)

  const loadFormToken = useCallback((options?: { fresh?: boolean }) => {
    if (options?.fresh) {
      tokenRef.current = null
      tokenRequestRef.current = null
    }
    if (tokenRef.current) return Promise.resolve()
    tokenRequestRef.current ??= fetch('/api/newsletter/subscribe', { cache: 'no-store' })
      .then((response) => response.json())
      .then((data) => {
        if (typeof data.token === 'string') {
          // Timed from when it arrived, so a slow response can only make the token
          // look younger to us than it is to the server, never older.
          tokenRef.current = { value: data.token, receivedAt: Date.now() }
        }
      })
      .catch(() => {
        // The submit handler surfaces the failure if the token never arrives.
      })
      .finally(() => {
        tokenRequestRef.current = null
      })
    return tokenRequestRef.current
  }, [])

  /** A token the server will accept: present, old enough, and not about to expire. */
  const getUsableToken = async (): Promise<string> => {
    const MIN_AGE_MS = 1_800 // the server asks for 1,500
    const MAX_AGE_MS = 100 * 60 * 1000 // the server allows 120 minutes
    if (tokenRef.current && Date.now() - tokenRef.current.receivedAt > MAX_AGE_MS) {
      await loadFormToken({ fresh: true })
    } else {
      await loadFormToken()
    }
    const token = tokenRef.current
    if (!token) return ''
    const wait = MIN_AGE_MS - (Date.now() - token.receivedAt)
    if (wait > 0) await new Promise((resolve) => window.setTimeout(resolve, wait))
    return token.value
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!email) {
      setMessage('Please enter your email address')
      setMessageType('error')
      return
    }

    setIsLoading(true)
    setMessage('')
    setMessageType(null)

    try {
      const formToken = await getUsableToken()
      const response = await fetch('/api/newsletter/subscribe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, source, formToken, website }),
      })

      const data = await response.json()

      if (data.success) {
        setMessage(data.message)
        setMessageType('success')
        setEmail('')
      } else {
        // A stale or missing token gets a 400; fetch a new one for the retry.
        void loadFormToken({ fresh: true })
        setMessage(data.error || 'Failed to subscribe. Please try again.')
        setMessageType('error')
      }
    } catch (error) {
      console.error('Newsletter subscription error:', error)
      setMessage('Something went wrong. Please try again later.')
      setMessageType('error')
    } finally {
      setIsLoading(false)
    }
  }

  if (compact) {
    return (
      <div className={cn("space-y-3", className)}>
        <form onSubmit={handleSubmit} className="relative flex gap-2">
          <div aria-hidden="true" className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden">
            <label>
              Leave this field empty
              <input
                type="text"
                name="website"
                tabIndex={-1}
                autoComplete="off"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
              />
            </label>
          </div>
          <Input
            type="email"
            autoComplete="email"
            aria-label={inputLabel}
            value={email}
            onFocus={() => void loadFormToken()}
            onChange={(e) => {
              setEmail(e.target.value)
              // Autofill can change the value without the field taking focus.
              void loadFormToken()
            }}
            placeholder={placeholder}
            className="flex-1 h-10 text-sm"
            disabled={isLoading}
            suppressHydrationWarning
          />
          <Button 
            type="submit" 
            disabled={isLoading || !email.trim()}
            className="px-4 h-10 text-sm"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span className="sr-only">Subscribing</span>
              </>
            ) : (
              buttonText
            )}
          </Button>
        </form>
        
        {message && (
          <Alert 
            className={cn(
              "text-xs",
              messageType === 'success' ? 'bg-green-50 border-green-200 text-green-800 dark:bg-green-900/20 dark:border-green-800 dark:text-green-400' : 
              'bg-red-50 border-red-200 text-red-800 dark:bg-red-900/20 dark:border-red-800 dark:text-red-400'
            )}
          >
            {messageType === 'success' ? (
              <CheckCircle className="h-4 w-4" />
            ) : (
              <AlertCircle className="h-4 w-4" />
            )}
            <AlertDescription className="text-xs">
              {message}
            </AlertDescription>
          </Alert>
        )}
      </div>
    )
  }

  return (
    <div className={cn("space-y-4", className)}>
      <div className="space-y-2">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <Mail className="h-5 w-5 text-primary" />
          Stay Updated
        </h3>
        <p className="text-sm text-muted-foreground">
          Get the latest accessibility insights, WCAG updates, and tool announcements.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="relative space-y-3">
          <div aria-hidden="true" className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden">
            <label>
              Leave this field empty
              <input
                type="text"
                name="website"
                tabIndex={-1}
                autoComplete="off"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
              />
            </label>
          </div>
        <div className="flex gap-2">
          <Input
            type="email"
            autoComplete="email"
            aria-label={inputLabel}
            value={email}
            onFocus={() => void loadFormToken()}
            onChange={(e) => {
              setEmail(e.target.value)
              // Autofill can change the value without the field taking focus.
              void loadFormToken()
            }}
            placeholder={placeholder}
            className="flex-1"
            disabled={isLoading}
            suppressHydrationWarning
          />
          <Button 
            type="submit" 
            disabled={isLoading || !email.trim()}
            className="px-6"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span className="sr-only">Subscribing</span>
              </>
            ) : (
              buttonText
            )}
          </Button>
        </div>

        {message && (
          <Alert 
            className={cn(
              messageType === 'success' ? 'bg-green-50 border-green-200 text-green-800 dark:bg-green-900/20 dark:border-green-800 dark:text-green-400' : 
              'bg-red-50 border-red-200 text-red-800 dark:bg-red-900/20 dark:border-red-800 dark:text-red-400'
            )}
          >
            {messageType === 'success' ? (
              <CheckCircle className="h-4 w-4" />
            ) : (
              <AlertCircle className="h-4 w-4" />
            )}
            <AlertDescription>
              {message}
            </AlertDescription>
          </Alert>
        )}
      </form>

      <p className="text-xs text-muted-foreground">
        No spam, unsubscribe at any time. We respect your privacy.
      </p>
    </div>
  )
}
