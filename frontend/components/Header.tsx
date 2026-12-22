/**
 * Shared header for protected pages.
 * Renders a top bar with "Fitness Tracker" → dashboard link on the left
 * and a user-profile dropdown (Profile + Logout) on the right.
 */

'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { getAccessToken, clearToken } from '@/lib/auth'

export function Header() {
  const router = useRouter()
  const [loggedIn, setLoggedIn] = useState(false)
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Check auth on mount + whenever token changes
  useEffect(() => {
    function check() {
      setLoggedIn(Boolean(getAccessToken()))
    }
    check()

    // Listen for storage events (login/logout in other tabs/tabs)
    window.addEventListener('storage', check)
    return () => window.removeEventListener('storage', check)
  }, [])

  // Close dropdown on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false)
      }
    }
    if (dropdownOpen) document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [dropdownOpen])

  // Close on Escape
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setDropdownOpen(false)
    }
    if (dropdownOpen) document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [dropdownOpen])

  function handleLogout() {
    clearToken()
    router.push('/login')
  }

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-primary/10 bg-third px-4 sm:px-6">
      {/* Left: brand → dashboard */}
      <Link
        href="/dashboard"
        className="text-lg font-bold tracking-tight text-primary transition-colors hover:text-fourth"
      >
        Fitness Tracker
      </Link>

      {/* Right: user dropdown */}
      {loggedIn && (
        <div ref={dropdownRef} className="relative">
          <button
            onClick={() => setDropdownOpen((v) => !v)}
            className="flex items-center gap-2 rounded-lg p-2 text-fourth transition-colors hover:bg-primary/10 hover:text-primary"
            title="Profile"
          >
            {/* User icon */}
            <svg
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
              />
            </svg>
            {/* Chevron */}
            <svg
              className={`h-4 w-4 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 9l-7 7-7-7"
              />
            </svg>
          </button>

          {/* Dropdown menu */}
          {dropdownOpen && (
            <div className="absolute right-0 z-50 mt-2 w-40 rounded-lg border border-primary/10 bg-third shadow-lg">
              <Link
                href="/profile/create"
                className="block px-4 py-2.5 text-sm text-primary transition-colors hover:bg-primary/10"
                onClick={() => setDropdownOpen(false)}
              >
                My Profile
              </Link>
              <div className="border-t border-primary/10" />
              <button
                onClick={handleLogout}
                className="block w-full px-4 py-2.5 text-left text-sm text-fourth transition-colors hover:bg-primary/10 hover:text-primary"
              >
                Logout
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  )
}
