'use client'

import { useState } from 'react'

type ContactStatus = 'active' | 'inactive'

type ContactType =
  | 'attorney'
  | 'firm_admin'
  | 'expert_witness'
  | 'referral_source'
  | 'vendor'

interface ContactLegalInfo {
  bar_number: string
  law_school: string
  graduation_year: string
  license_status: 'active' | 'inactive' | 'suspended' | ''
  jurisdiction: string
  years_of_experience: number | ''
  practice_areas: string[]
  specialization: string
}

interface Contact {
  id: string
  name: string
  email: string
  phone: string
  company?: string
  jobTitle?: string
  type: ContactType
  status: ContactStatus
  tags: string[]
  legal_info?: ContactLegalInfo
}

const MOCK_CONTACTS: Contact[] = [
  {
    id: 'contact-1',
    name: 'Sarah Johnson',
    email: 'sarah@clientfirm.com',
    phone: '(555) 123-4567',
    company: 'Johnson & Associates',
    jobTitle: 'Managing Partner',
    type: 'attorney',
    status: 'active',
    tags: ['PI', 'VIP'],
    legal_info: {
      bar_number: 'CA-123456',
      law_school: 'UCLA School of Law',
      graduation_year: '2012',
      license_status: 'active',
      jurisdiction: 'California',
      years_of_experience: 12,
      practice_areas: ['Personal injury', 'Motor vehicle accidents'],
      specialization: 'Catastrophic injury',
    },
  },
  {
    id: 'contact-2',
    name: 'Michael Chen',
    email: 'mchen@expertwitness.com',
    phone: '(555) 234-5678',
    company: 'Technical Expert Services',
    jobTitle: 'Senior Technical Consultant',
    type: 'expert_witness',
    status: 'active',
    tags: ['Expert', 'Engineering'],
  },
  {
    id: 'contact-3',
    name: 'James Rodriguez',
    email: 'james@referralsource.com',
    phone: '(555) 345-6789',
    company: 'Rodriguez Partners',
    jobTitle: 'Managing Partner',
    type: 'referral_source',
    status: 'active',
    tags: ['Referral'],
  },
]

const CONTACT_TYPE_LABELS: Record<ContactType, string> = {
  attorney: 'Attorney',
  firm_admin: 'Firm admin',
  expert_witness: 'Expert witness',
  referral_source: 'Referral source',
  vendor: 'Vendor',
}

const STATUS_PILL_CLASSES: Record<ContactStatus, string> = {
  active:
    'inline-flex rounded-pill bg-tv-accent-secondary/10 px-2.5 py-[3px] text-[11px] font-semibold text-tv-accent-secondary',
  inactive:
    'inline-flex rounded-pill bg-tv-bg-primary px-2.5 py-[3px] text-[11px] font-semibold text-tv-text-secondary',
}

type ContactTabId = 'overview' | 'all_contacts'

const CONTACT_TABS: { id: ContactTabId; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'all_contacts', label: 'All Contacts' },
]

export default function ContactsPage() {
  const [activeTab, setActiveTab] = useState<ContactTabId>('all_contacts')
  const [contacts] = useState<Contact[]>(MOCK_CONTACTS)
  const [searchQuery, setSearchQuery] = useState('')
  const [showAddModal, setShowAddModal] = useState(false)

  const [activeContactTab, setActiveContactTab] = useState<
    | 'basic'
    | 'client'
    | 'address'
    | 'personal'
    | 'employment'
    | 'family'
    | 'financial'
    | 'emergency'
    | 'communication'
    | 'social'
    | 'legal'
  >('basic')

  const [newContact, setNewContact] = useState<{
    firstName: string
    lastName: string
    email: string
    phone: string
    type: ContactType
    status: ContactStatus
    contactSource: string
    tags: string
    legal_info: ContactLegalInfo
  }>({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    type: 'attorney',
    status: 'active',
    contactSource: '',
    tags: '',
    legal_info: {
      bar_number: '',
      law_school: '',
      graduation_year: '',
      license_status: '',
      jurisdiction: '',
      years_of_experience: '',
      practice_areas: [],
      specialization: '',
    },
  })

  const filteredContacts = contacts.filter((contact) => {
    if (!searchQuery) return true
    const q = searchQuery.toLowerCase()
    return (
      contact.name.toLowerCase().includes(q) ||
      contact.email.toLowerCase().includes(q) ||
      contact.phone.toLowerCase().includes(q) ||
      (contact.company && contact.company.toLowerCase().includes(q))
    )
  })

  function handleOpenAddModal() {
    setShowAddModal(true)
  }

  function handleCloseAddModal() {
    setShowAddModal(false)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h1 className="text-2xl font-semibold text-tv-text-primary">Contacts &amp; Relationships</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Manage firm‑level contacts (attorneys, experts, referral sources) across all tenants. No
            case data is stored here.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <button
            type="button"
            onClick={handleOpenAddModal}
            className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 font-medium text-tv-text-primary shadow-md"
          >
            + Add contact
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 text-xs">
        {CONTACT_TABS.map((tab) => {
          const isActive = tab.id === activeTab
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-pill border px-3 py-1.5 font-medium transition-colors ${
                isActive
                  ? 'border-tv-accent-primary bg-tv-accent-primary/15 text-tv-accent-primary'
                  : 'border-tv-border bg-tv-bg-secondary text-tv-text-secondary hover:bg-tv-bg-primary'
              }`}
            >
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* Content */}
      {activeTab === 'overview' && (
        <section className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
          <h2 className="text-lg font-semibold text-tv-text-primary">Overview</h2>
          <p className="mt-1 text-xs text-tv-text-secondary">
            Overview metrics for contacts will be added in a later iteration. For now, use the All
            Contacts tab to manage firm‑level relationships.
          </p>
        </section>
      )}

      {activeTab === 'all_contacts' && (
        <section className="space-y-4 rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
          {/* Toolbar */}
          <div className="flex flex-col gap-3 border-b border-tv-border pb-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-tv-text-primary">All Contacts</h2>
              <p className="mt-1 text-xs text-tv-text-secondary">
                Firm‑level contacts used for intake routing, notifications, and scheduling.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-tv-text-secondary hover:bg-tv-bg-secondary">
                Hide fields
              </button>
              <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-tv-text-secondary hover:bg-tv-bg-secondary">
                Filter
              </button>
              <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-tv-text-secondary hover:bg-tv-bg-secondary">
                Sort
              </button>
              <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-tv-text-secondary hover:bg-tv-bg-secondary">
                Row height
              </button>
            </div>
          </div>

          {/* Search */}
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="relative w-full md:max-w-md">
              <input
                type="text"
                placeholder="Search contacts by name, email, phone, or organization..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-2 text-xs text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
              />
            </div>
            <div className="text-[11px] text-tv-text-secondary">
              Showing{' '}
              <span className="font-medium text-tv-text-primary">{filteredContacts.length}</span> of{' '}
              {contacts.length} contacts
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="min-w-full border-t border-tv-border text-xs md:text-sm">
              <thead>
                <tr className="bg-tv-bg-primary/40">
                  <th className="px-6 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-tv-text-secondary">
                    Contact
                  </th>
                  <th className="px-6 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-tv-text-secondary">
                    Phone
                  </th>
                  <th className="px-6 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-tv-text-secondary">
                    Company
                  </th>
                  <th className="px-6 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-tv-text-secondary">
                    Type
                  </th>
                  <th className="px-6 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-tv-text-secondary">
                    Status
                  </th>
                  <th className="px-6 py-3 text-right text-[11px] font-semibold uppercase tracking-wide text-tv-text-secondary">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredContacts.length > 0 ? (
                  filteredContacts.map((contact, idx) => {
                    const bg = idx % 2 === 0 ? 'bg-tv-bg-primary' : 'bg-tv-bg-primary/60'
                    const initials = contact.name
                      .split(' ')
                      .map((part) => part[0])
                      .join('')
                      .toUpperCase()
                    return (
                      <tr
                        key={contact.id}
                        className={`border-t border-tv-border ${bg} transition-colors hover:bg-tv-accent-primary/5`}
                      >
                        <td className="px-6 py-3 align-top">
                          <div className="flex items-center gap-3">
                            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-tv-bg-secondary text-[11px] font-medium text-tv-text-primary">
                              {initials}
                            </div>
                            <div>
                              <div className="text-sm font-medium text-tv-text-primary">
                                {contact.name}
                              </div>
                              <div className="mt-0.5 text-[11px] text-tv-text-secondary">
                                {contact.email}
                              </div>
                              {contact.tags.length > 0 && (
                                <div className="mt-1 flex flex-wrap gap-1">
                                  {contact.tags.map((tag) => (
                                    <span
                                      key={tag}
                                      className="rounded-pill bg-tv-bg-secondary px-2 py-[2px] text-[10px] text-tv-text-secondary"
                                    >
                                      {tag}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-6 py-3 align-top text-tv-text-secondary">
                          {contact.phone}
                        </td>
                        <td className="whitespace-nowrap px-6 py-3 align-top text-tv-text-secondary">
                          {contact.company || '—'}
                        </td>
                        <td className="whitespace-nowrap px-6 py-3 align-top text-tv-text-secondary">
                          {CONTACT_TYPE_LABELS[contact.type]}
                        </td>
                        <td className="whitespace-nowrap px-6 py-3 align-top">
                          <span className={STATUS_PILL_CLASSES[contact.status]}>
                            {contact.status === 'active' ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-6 py-3 align-top text-right">
                          <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-[11px] text-tv-text-secondary hover:bg-tv-bg-secondary">
                            View
                          </button>
                        </td>
                      </tr>
                    )
                  })
                ) : (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-6 py-6 text-center text-sm text-tv-text-secondary"
                    >
                      No contacts match the current filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Compliance note */}
          <div className="mt-4 rounded-lg border border-tv-border bg-tv-bg-primary px-4 py-3 text-[11px] text-tv-text-secondary">
            <p className="font-medium text-tv-text-primary">Compliance note</p>
            <p className="mt-1">
              Contacts in this view are firm‑level only. TrueVow Intake™ does not store case or
              matter information in the SaaS Admin database. All intake decisions remain
              deterministic and auditable; no LLMs or ML models are used.
            </p>
          </div>
        </section>
      )}

      {/* Add New Contact modal (mocked, UI only) */}
      {showAddModal && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 px-4">
          <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-lg">
            {/* Modal header */}
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-tv-text-primary">Add New Contact</h2>
                <p className="mt-1 text-xs text-tv-text-secondary">
                  Create a comprehensive contact profile for your law firm&apos;s CRM system. This
                  is firm‑level metadata only, not matter data.
                </p>
              </div>
              <button
                type="button"
                onClick={handleCloseAddModal}
                className="text-sm text-tv-text-secondary hover:text-tv-text-primary"
              >
                ✕
              </button>
            </div>

            {/* Modal tabs */}
            <div className="mt-4 flex flex-wrap gap-2 text-xs">
              {[
                { id: 'basic', label: 'Basic Info' },
                { id: 'client', label: 'Client Details' },
                { id: 'address', label: 'Address' },
                { id: 'personal', label: 'Personal Info' },
                { id: 'employment', label: 'Employment' },
                { id: 'family', label: 'Family/Spouse' },
                { id: 'financial', label: 'Financial Info' },
                { id: 'emergency', label: 'Emergency Contact' },
                { id: 'communication', label: 'Communication' },
                { id: 'social', label: 'Social Media' },
                { id: 'legal', label: 'Legal Info' },
              ].map((tab) => {
                const isActive = activeContactTab === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() =>
                      setActiveContactTab(
                        tab.id as typeof activeContactTab,
                      )
                    }
                    className={`rounded-pill px-3 py-1.5 font-medium transition-colors ${
                      isActive
                        ? 'bg-tv-bg-primary text-tv-text-primary'
                        : 'bg-tv-bg-secondary text-tv-text-secondary hover:bg-tv-bg-primary'
                    }`}
                  >
                    {tab.label}
                  </button>
                )
              })}
            </div>

            {/* Only implement Basic Info and Legal Info fields for now; others are placeholders */}
            {activeContactTab === 'basic' && (
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 text-xs">
                <div className="space-y-1">
                  <label className="font-medium text-tv-text-primary">First Name *</label>
                  <input
                    type="text"
                    value={newContact.firstName}
                    onChange={(e) =>
                      setNewContact((prev) => ({ ...prev, firstName: e.target.value }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                    placeholder="Enter first name"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-medium text-tv-text-primary">Last Name *</label>
                  <input
                    type="text"
                    value={newContact.lastName}
                    onChange={(e) =>
                      setNewContact((prev) => ({ ...prev, lastName: e.target.value }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                    placeholder="Enter last name"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-medium text-tv-text-primary">Primary Email *</label>
                  <input
                    type="email"
                    value={newContact.email}
                    onChange={(e) =>
                      setNewContact((prev) => ({ ...prev, email: e.target.value }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                    placeholder="Enter email"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-medium text-tv-text-primary">Primary Phone</label>
                  <input
                    type="tel"
                    value={newContact.phone}
                    onChange={(e) =>
                      setNewContact((prev) => ({ ...prev, phone: e.target.value }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                    placeholder="(555) 123-4567"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-medium text-tv-text-primary">Contact Type *</label>
                  <select
                    value={newContact.type}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        type: e.target.value as ContactType,
                      }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                  >
                    <option value="attorney">Attorney</option>
                    <option value="firm_admin">Firm admin</option>
                    <option value="expert_witness">Expert witness</option>
                    <option value="referral_source">Referral source</option>
                    <option value="vendor">Vendor</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-medium text-tv-text-primary">Status</label>
                  <select
                    value={newContact.status}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        status: e.target.value as ContactStatus,
                      }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
                <div className="space-y-1 md:col-span-2">
                  <label className="font-medium text-tv-text-primary">Tags</label>
                  <input
                    type="text"
                    value={newContact.tags}
                    onChange={(e) =>
                      setNewContact((prev) => ({ ...prev, tags: e.target.value }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                    placeholder="Enter tags (comma separated)"
                  />
                </div>
              </div>
            )}

            {activeContactTab === 'legal' && (
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 text-xs">
                <div className="space-y-1">
                  <label className="font-medium text-tv-text-primary">Bar Number</label>
                  <input
                    type="text"
                    value={newContact.legal_info.bar_number}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        legal_info: { ...prev.legal_info, bar_number: e.target.value },
                      }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                    placeholder="Enter bar number"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-medium text-tv-text-primary">Law School</label>
                  <input
                    type="text"
                    value={newContact.legal_info.law_school}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        legal_info: { ...prev.legal_info, law_school: e.target.value },
                      }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                    placeholder="Enter law school name"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-medium text-tv-text-primary">Graduation Year</label>
                  <input
                    type="text"
                    value={newContact.legal_info.graduation_year}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        legal_info: { ...prev.legal_info, graduation_year: e.target.value },
                      }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                    placeholder="Enter graduation year"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-medium text-tv-text-primary">License Status</label>
                  <select
                    value={newContact.legal_info.license_status}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        legal_info: {
                          ...prev.legal_info,
                          license_status: e.target.value as ContactLegalInfo['license_status'],
                        },
                      }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                  >
                    <option value="">Select license status</option>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                    <option value="suspended">Suspended</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-medium text-tv-text-primary">Jurisdiction</label>
                  <input
                    type="text"
                    value={newContact.legal_info.jurisdiction}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        legal_info: { ...prev.legal_info, jurisdiction: e.target.value },
                      }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                    placeholder="Enter jurisdiction"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-medium text-tv-text-primary">Years of Experience</label>
                  <input
                    type="number"
                    value={newContact.legal_info.years_of_experience}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        legal_info: {
                          ...prev.legal_info,
                          years_of_experience: e.target.value === '' ? '' : Number(e.target.value),
                        },
                      }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                    placeholder="Enter years of experience"
                  />
                </div>
                <div className="space-y-1 md:col-span-2">
                  <label className="font-medium text-tv-text-primary">Practice Areas</label>
                  <input
                    type="text"
                    value={newContact.legal_info.practice_areas.join(', ')}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        legal_info: {
                          ...prev.legal_info,
                          practice_areas: e.target.value
                            .split(',')
                            .map((x) => x.trim())
                            .filter(Boolean),
                        },
                      }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                    placeholder="Enter practice areas (comma separated)"
                  />
                </div>
                <div className="space-y-1 md:col-span-2">
                  <label className="font-medium text-tv-text-primary">Specialization</label>
                  <input
                    type="text"
                    value={newContact.legal_info.specialization}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        legal_info: { ...prev.legal_info, specialization: e.target.value },
                      }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                    placeholder="Enter specialization areas"
                  />
                </div>
              </div>
            )}

            {/* Footer */}
            <div className="mt-6 flex flex-col gap-3 border-t border-tv-border pt-4 text-xs md:flex-row md:items-center md:justify-between">
              <p className="text-[11px] text-tv-text-secondary">
                TrueVow v4.0+ uses deterministic FSMs only — no generative AI, LLMs, or ML. All
                contact data in this modal is firm‑level and auditable.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleCloseAddModal}
                  className="rounded-pill border border-tv-border bg-tv-bg-primary px-4 py-2 font-medium text-tv-text-secondary hover:bg-tv-bg-secondary"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 font-medium text-tv-text-primary shadow-md"
                >
                  Create Contact
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}


