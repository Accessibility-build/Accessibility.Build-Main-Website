import { useState, useEffect } from 'react'
import { useUser } from '@clerk/nextjs'
import type { TrialStatusEntry } from '@/lib/trial-usage'

/**
 * One tool's free-use status, exactly as GET /api/trial-status returns it: tool, allowed, remaining,
 * limit, used, message, and resetTime as an ISO string (free uses are counted over a rolling 24
 * hours, so this is when the next one opens, not midnight).
 */
export type TrialStatus = Omit<TrialStatusEntry, 'resetTime'> & { resetTime: string }

function isTrialStatus(value: unknown): value is TrialStatus {
  const entry = value as Partial<TrialStatus> | null
  return typeof entry?.tool === 'string' && typeof entry.allowed === 'boolean' && typeof entry.remaining === 'number'
}

export interface AllTrialStatus {
  [key: string]: TrialStatus
}

export function useTrialStatus() {
  const { isSignedIn } = useUser()
  const [trialStatus, setTrialStatus] = useState<AllTrialStatus>({})
  const [isLoading, setIsLoading] = useState(false)

  const fetchTrialStatus = async () => {
    if (isSignedIn) {
      setTrialStatus({})
      return
    }

    setIsLoading(true)
    try {
      const response = await fetch('/api/trial-status')
      if (response.ok) {
        const data: unknown = await response.json()
        const statusMap: AllTrialStatus = {}
        if (Array.isArray(data)) {
          data.filter(isTrialStatus).forEach((status) => {
            statusMap[status.tool] = status
          })
        }
        setTrialStatus(statusMap)
      }
    } catch (error) {
      console.error('Failed to fetch trial status:', error)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchTrialStatus()
  }, [isSignedIn])

  const getTrialStatus = (tool: string): TrialStatus | null => {
    return trialStatus[tool] || null
  }

  const updateTrialStatus = (tool: string, newStatus: TrialStatus) => {
    setTrialStatus(prev => ({
      ...prev,
      [tool]: newStatus
    }))
  }

  return {
    trialStatus,
    isLoading,
    fetchTrialStatus,
    getTrialStatus,
    updateTrialStatus
  }
} 