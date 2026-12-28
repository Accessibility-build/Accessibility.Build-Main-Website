"use client"

import { useSyncExternalStore } from "react"
import { EMPTY_STATE, sanitiseState, type BurdenState } from "@/lib/eaa-burden/model"

// The worksheet's answers live in localStorage behind a small external store, the same pattern
// as components/tools/accessibility-maturity-assessment/store.ts: the server and the first client
// render both see an empty worksheet, then the saved one is read without a hydration mismatch.
// Every read and write is wrapped, because storage can be blocked, full or disabled in private
// windows. Nothing here talks to a server: the answers never leave the browser.

export const STORAGE_KEY = "eaa-burden-assessment:v1"

const listeners = new Set<() => void>()
let cachedRaw: string | null = null
let cachedState: BurdenState = EMPTY_STATE
let storageUnavailable = false

function readState(): BurdenState {
  if (storageUnavailable) return cachedState
  let raw: string | null = null
  try {
    raw = window.localStorage.getItem(STORAGE_KEY)
  } catch {
    storageUnavailable = true
    return cachedState
  }
  if (raw === cachedRaw) return cachedState
  cachedRaw = raw
  if (!raw) {
    cachedState = EMPTY_STATE
    return cachedState
  }
  try {
    cachedState = sanitiseState(JSON.parse(raw))
  } catch {
    cachedState = EMPTY_STATE
  }
  return cachedState
}

function writeState(next: BurdenState) {
  cachedState = next
  try {
    const raw = JSON.stringify(next)
    window.localStorage.setItem(STORAGE_KEY, raw)
    cachedRaw = raw
  } catch {
    storageUnavailable = true
  }
  listeners.forEach((listener) => listener())
}

function subscribe(callback: () => void) {
  listeners.add(callback)
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === STORAGE_KEY) callback()
  }
  window.addEventListener("storage", onStorage)
  return () => {
    listeners.delete(callback)
    window.removeEventListener("storage", onStorage)
  }
}

function getServerSnapshot(): BurdenState {
  return EMPTY_STATE
}

export function useBurdenState(): BurdenState {
  return useSyncExternalStore(subscribe, readState, getServerSnapshot)
}

/** Applies a change to the saved worksheet and stamps the time. */
export function updateState(change: Partial<BurdenState> | ((current: BurdenState) => BurdenState)) {
  const current = readState()
  const next = typeof change === "function" ? change(current) : { ...current, ...change }
  writeState({ ...next, updatedAt: new Date().toISOString() })
}

/** Removes the saved worksheet from this browser. */
export function clearState() {
  try {
    window.localStorage.removeItem(STORAGE_KEY)
    cachedRaw = null
  } catch {
    storageUnavailable = true
  }
  cachedState = EMPTY_STATE
  listeners.forEach((listener) => listener())
}

/** True once a read or write has failed, so answers will not survive a reload. */
export function isStorageUnavailable(): boolean {
  return storageUnavailable
}
