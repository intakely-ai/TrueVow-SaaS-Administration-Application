'use client'

import { useEffect, useCallback } from 'react'

interface KeyboardShortcut {
  key: string
  ctrl?: boolean
  shift?: boolean
  alt?: boolean
  meta?: boolean
  action: () => void
  description: string
}

interface UseKeyboardShortcutsOptions {
  enabled?: boolean
  shortcuts: KeyboardShortcut[]
}

/**
 * Hook for managing keyboard shortcuts in the shared inbox
 * 
 * Common shortcuts:
 * - j/k: Navigate next/previous conversation
 * - r: Reply to conversation
 * - a: Assign conversation
 * - e: Escalate conversation
 * - /: Focus search
 * - Escape: Close modals, cancel actions
 * - Cmd/Ctrl + Enter: Send message
 */
export function useKeyboardShortcuts({
  enabled = true,
  shortcuts,
}: UseKeyboardShortcutsOptions) {
  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (!enabled) return

      // Don't trigger shortcuts when typing in inputs, textareas, or contenteditable elements
      const target = event.target as HTMLElement
      if (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable ||
        target.closest('[contenteditable="true"]')
      ) {
        // Allow Cmd/Ctrl + Enter to send messages even in textareas
        if (
          (event.metaKey || event.ctrlKey) &&
          event.key === 'Enter' &&
          target.tagName === 'TEXTAREA'
        ) {
          // Let the textarea handle this
          return
        }
        return
      }

      // Find matching shortcut
      const matchingShortcut = shortcuts.find((shortcut) => {
        const keyMatch = shortcut.key.toLowerCase() === event.key.toLowerCase()
        const ctrlMatch = shortcut.ctrl ? event.ctrlKey || event.metaKey : !event.ctrlKey && !event.metaKey
        const shiftMatch = shortcut.shift ? event.shiftKey : !event.shiftKey
        const altMatch = shortcut.alt ? event.altKey : !event.altKey

        return keyMatch && ctrlMatch && shiftMatch && altMatch
      })

      if (matchingShortcut) {
        event.preventDefault()
        event.stopPropagation()
        matchingShortcut.action()
      }
    },
    [enabled, shortcuts]
  )

  useEffect(() => {
    if (!enabled) return

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [enabled, handleKeyDown])
}

/**
 * Helper to create standard inbox shortcuts
 */
export function createInboxShortcuts({
  onNext,
  onPrevious,
  onReply,
  onAssign,
  onEscalate,
  onSearch,
  onClose,
}: {
  onNext?: () => void
  onPrevious?: () => void
  onReply?: () => void
  onAssign?: () => void
  onEscalate?: () => void
  onSearch?: () => void
  onClose?: () => void
}): KeyboardShortcut[] {
  const shortcuts: KeyboardShortcut[] = []

  if (onNext) {
    shortcuts.push({
      key: 'j',
      action: onNext,
      description: 'Next conversation',
    })
  }

  if (onPrevious) {
    shortcuts.push({
      key: 'k',
      action: onPrevious,
      description: 'Previous conversation',
    })
  }

  if (onReply) {
    shortcuts.push({
      key: 'r',
      action: onReply,
      description: 'Reply to conversation',
    })
  }

  if (onAssign) {
    shortcuts.push({
      key: 'a',
      action: onAssign,
      description: 'Assign conversation',
    })
  }

  if (onEscalate) {
    shortcuts.push({
      key: 'e',
      action: onEscalate,
      description: 'Escalate conversation',
    })
  }

  if (onSearch) {
    shortcuts.push({
      key: '/',
      action: onSearch,
      description: 'Focus search',
    })
  }

  if (onClose) {
    shortcuts.push({
      key: 'Escape',
      action: onClose,
      description: 'Close modal/cancel',
    })
  }

  return shortcuts
}

