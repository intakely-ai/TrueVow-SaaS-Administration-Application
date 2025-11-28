'use client'

import { useState, useEffect } from 'react'
import { validateForm, validateEmailField, validatePhoneField, validateRequired, getFieldError, type ValidationError } from '@/lib/utils/validation'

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

interface ContactClientDetails {
  client_id?: string
  matter_number?: string
  case_type?: string
  referral_source?: string
  intake_date?: string
  status?: string
  notes?: string
}

interface ContactAddress {
  street_address?: string
  address_line_2?: string
  city?: string
  state_province?: string
  postal_code?: string
  country?: string
  address_type?: 'home' | 'work' | 'other'
}

interface ContactPersonalInfo {
  date_of_birth?: string
  gender?: string
  marital_status?: 'single' | 'married' | 'divorced' | 'widowed' | 'other'
  nationality?: string
  languages?: string[]
}

interface ContactEmployment {
  employer_name?: string
  job_title?: string
  department?: string
  work_phone?: string
  work_email?: string
  start_date?: string
  end_date?: string
  employment_status?: 'active' | 'former' | 'retired'
}

interface ContactFamilySpouse {
  spouse_name?: string
  spouse_email?: string
  spouse_phone?: string
  children?: string
  dependents?: number
  family_notes?: string
}

interface ContactFinancialInfo {
  annual_income?: string
  income_range?: string
  payment_method?: string
  billing_address_same?: boolean
  financial_notes?: string
}

interface ContactEmergencyContact {
  emergency_name?: string
  emergency_relationship?: string
  emergency_phone?: string
  emergency_email?: string
  emergency_address?: string
}

interface ContactCommunication {
  preferred_contact_method?: 'email' | 'phone' | 'sms' | 'mail'
  email_opt_in?: boolean
  sms_opt_in?: boolean
  mail_opt_in?: boolean
  do_not_contact?: boolean
  communication_notes?: string
}

interface ContactSocialMedia {
  linkedin?: string
  facebook?: string
  twitter?: string
  instagram?: string
  website?: string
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
  const [contacts, setContacts] = useState<Contact[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [showAddModal, setShowAddModal] = useState(false)
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Fetch contacts from API
  useEffect(() => {
    async function fetchContacts() {
      try {
        setLoading(true)
        const response = await fetch('/api/v1/contacts')
        if (!response.ok) throw new Error('Failed to fetch contacts')
        const data = await response.json()
        
        // Transform database format to frontend format
        const transformedContacts: Contact[] = (data.contacts || []).map((c: any) => ({
          id: c.contact_id || c.id,
          name: `${c.first_name || ''} ${c.last_name || ''}`.trim(),
          email: c.email || '',
          phone: c.phone || '',
          company: c.company || '',
          jobTitle: c.job_title || '',
          type: (c.contact_type || 'attorney') as ContactType,
          status: (c.status || 'active') as ContactStatus,
          tags: Array.isArray(c.tags) ? c.tags : (c.tags ? c.tags.split(',') : []),
          legal_info: {
            bar_number: c.bar_number || '',
            law_school: c.law_school || '',
            graduation_year: c.graduation_year || '',
            license_status: (c.license_status || '') as ContactLegalInfo['license_status'],
            jurisdiction: c.jurisdiction || '',
            years_of_experience: c.years_of_experience || '',
            practice_areas: Array.isArray(c.practice_areas) ? c.practice_areas : [],
            specialization: c.specialization || '',
          },
          client_details: {
            client_id: c.client_id,
            matter_number: c.matter_number,
            case_type: c.case_type,
            referral_source: c.referral_source,
            intake_date: c.intake_date,
            status: c.client_status,
            notes: c.client_notes,
          },
          address: {
            street_address: c.street_address,
            address_line_2: c.address_line_2,
            city: c.city,
            state_province: c.state_province,
            postal_code: c.postal_code,
            country: c.country,
            address_type: c.address_type,
          },
          personal_info: {
            date_of_birth: c.date_of_birth,
            gender: c.gender,
            marital_status: c.marital_status,
            nationality: c.nationality,
            languages: Array.isArray(c.languages) ? c.languages : [],
          },
          employment: {
            employer_name: c.employer_name,
            job_title: c.job_title,
            department: c.department,
            work_phone: c.work_phone,
            work_email: c.work_email,
            start_date: c.employment_start_date,
            end_date: c.employment_end_date,
            employment_status: c.employment_status,
          },
          family_spouse: {
            spouse_name: c.spouse_name,
            spouse_email: c.spouse_email,
            spouse_phone: c.spouse_phone,
            children: c.children,
            dependents: c.dependents,
            family_notes: c.family_notes,
          },
          financial_info: {
            annual_income: c.annual_income,
            income_range: c.income_range,
            payment_method: c.payment_method,
            billing_address_same: c.billing_address_same || false,
            financial_notes: c.financial_notes,
          },
          emergency_contact: {
            emergency_name: c.emergency_name,
            emergency_relationship: c.emergency_relationship,
            emergency_phone: c.emergency_phone,
            emergency_email: c.emergency_email,
            emergency_address: c.emergency_address,
          },
          communication: {
            preferred_contact_method: c.preferred_contact_method,
            email_opt_in: c.email_opt_in || false,
            sms_opt_in: c.sms_opt_in || false,
            mail_opt_in: c.mail_opt_in || false,
            do_not_contact: c.do_not_contact || false,
            communication_notes: c.communication_notes,
          },
          social_media: {
            linkedin: c.linkedin_url,
            facebook: c.facebook_url,
            twitter: c.twitter_url,
            instagram: c.instagram_url,
            website: c.website_url,
          },
        }))
        
        setContacts(transformedContacts)
      } catch (error: any) {
        console.error('Error fetching contacts:', error)
        // Fallback to mock data if API fails
        setContacts(MOCK_CONTACTS)
      } finally {
        setLoading(false)
      }
    }

    fetchContacts()
  }, [])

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
    client_details: ContactClientDetails
    address: ContactAddress
    personal_info: ContactPersonalInfo
    employment: ContactEmployment
    family_spouse: ContactFamilySpouse
    financial_info: ContactFinancialInfo
    emergency_contact: ContactEmergencyContact
    communication: ContactCommunication
    social_media: ContactSocialMedia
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
    client_details: {},
    address: {},
    personal_info: {},
    employment: {},
    family_spouse: {},
    financial_info: {},
    emergency_contact: {},
    communication: {},
    social_media: {},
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
    setValidationErrors({})
    // Reset form to initial state
    setNewContact({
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
      client_details: {},
      address: {},
      personal_info: {},
      employment: {},
      family_spouse: {},
      financial_info: {},
      emergency_contact: {},
      communication: {},
      social_media: {},
    })
  }

  async function handleSubmitContact(e: React.FormEvent) {
    e.preventDefault()
    setIsSubmitting(true)
    setValidationErrors({})

    // Validate required fields
    const errors: Record<string, string> = {}

    // Basic Info validation
    if (!newContact.firstName.trim()) {
      errors.firstName = 'First name is required'
    }
    if (!newContact.lastName.trim()) {
      errors.lastName = 'Last name is required'
    }
    const emailError = validateEmailField(newContact.email, 'Email')
    if (emailError) {
      errors.email = emailError.message
    }
    if (newContact.phone) {
      const phoneError = validatePhoneField(newContact.phone, 'Phone')
      if (phoneError) {
        errors.phone = phoneError.message
      }
    }

    // Emergency Contact validation (if provided)
    if (newContact.emergency_contact.emergency_name || newContact.emergency_contact.emergency_phone) {
      if (!newContact.emergency_contact.emergency_name?.trim()) {
        errors.emergency_name = 'Emergency contact name is required if phone is provided'
      }
      if (!newContact.emergency_contact.emergency_phone?.trim()) {
        errors.emergency_phone = 'Emergency contact phone is required if name is provided'
      } else {
        const emergencyPhoneError = validatePhoneField(
          newContact.emergency_contact.emergency_phone,
          'Emergency Phone'
        )
        if (emergencyPhoneError) {
          errors.emergency_phone = emergencyPhoneError.message
        }
      }
    }

    // Social Media URL validation
    if (newContact.social_media.linkedin) {
      try {
        new URL(newContact.social_media.linkedin)
      } catch {
        errors.linkedin = 'LinkedIn must be a valid URL'
      }
    }
    if (newContact.social_media.facebook) {
      try {
        new URL(newContact.social_media.facebook)
      } catch {
        errors.facebook = 'Facebook must be a valid URL'
      }
    }
    if (newContact.social_media.twitter) {
      try {
        new URL(newContact.social_media.twitter)
      } catch {
        errors.twitter = 'Twitter must be a valid URL'
      }
    }
    if (newContact.social_media.instagram) {
      try {
        new URL(newContact.social_media.instagram)
      } catch {
        errors.instagram = 'Instagram must be a valid URL'
      }
    }
    if (newContact.social_media.website) {
      try {
        new URL(newContact.social_media.website)
      } catch {
        errors.website = 'Website must be a valid URL'
      }
    }

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors)
      setIsSubmitting(false)
      return
    }

    try {
      const response = await fetch('/api/v1/contacts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newContact),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to create contact')
      }

      const data = await response.json()
      
      // Transform and add to contacts list
      const createdContact: Contact = {
        id: data.contact.contact_id || data.contact.id,
        name: `${newContact.firstName} ${newContact.lastName}`,
        email: newContact.email,
        phone: newContact.phone,
        company: '',
        jobTitle: '',
        type: newContact.type,
        status: newContact.status,
        tags: newContact.tags ? (Array.isArray(newContact.tags) ? newContact.tags : newContact.tags.split(',').map(t => t.trim())) : [],
        legal_info: newContact.legal_info,
        client_details: newContact.client_details,
        address: newContact.address,
        personal_info: newContact.personal_info,
        employment: newContact.employment,
        family_spouse: newContact.family_spouse,
        financial_info: newContact.financial_info,
        emergency_contact: newContact.emergency_contact,
        communication: newContact.communication,
        social_media: newContact.social_media,
      }

      setContacts([createdContact, ...contacts])
      handleCloseAddModal()
    } catch (error: any) {
      setValidationErrors({ submit: error.message || 'Failed to create contact' })
    } finally {
      setIsSubmitting(false)
    }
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
        <section className="space-y-6">
          {/* Metrics Cards */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            <div className="flex flex-col justify-between rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-sm">
              <div className="text-xs font-semibold uppercase tracking-wide text-tv-text-secondary">
                Total Contacts
              </div>
              <div className="mt-3 text-2xl font-semibold text-tv-text-primary">
                {contacts.length}
              </div>
              <div className="mt-1 text-xs text-tv-text-secondary">All firm-level contacts</div>
              <div className="mt-3 h-2 rounded-full bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary" />
            </div>

            <div className="flex flex-col justify-between rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-sm">
              <div className="text-xs font-semibold uppercase tracking-wide text-tv-text-secondary">
                Active Contacts
              </div>
              <div className="mt-3 text-2xl font-semibold text-tv-accent-secondary">
                {contacts.filter((c) => c.status === 'active').length}
              </div>
              <div className="mt-1 text-xs text-tv-text-secondary">Currently active</div>
              <div className="mt-3 h-2 rounded-full bg-tv-accent-secondary/40" />
            </div>

            <div className="flex flex-col justify-between rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-sm">
              <div className="text-xs font-semibold uppercase tracking-wide text-tv-text-secondary">
                Attorneys
              </div>
              <div className="mt-3 text-2xl font-semibold text-tv-text-primary">
                {contacts.filter((c) => c.type === 'attorney').length}
              </div>
              <div className="mt-1 text-xs text-tv-text-secondary">Attorney contacts</div>
              <div className="mt-3 h-2 rounded-full bg-tv-accent-primary/40" />
            </div>

            <div className="flex flex-col justify-between rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-sm">
              <div className="text-xs font-semibold uppercase tracking-wide text-tv-text-secondary">
                Referral Sources
              </div>
              <div className="mt-3 text-2xl font-semibold text-tv-text-primary">
                {contacts.filter((c) => c.type === 'referral_source').length}
              </div>
              <div className="mt-1 text-xs text-tv-text-secondary">Referral partners</div>
              <div className="mt-3 h-2 rounded-full bg-tv-accent-warning/40" />
            </div>
          </div>

          {/* Contact Type Breakdown */}
          <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
            <h2 className="text-lg font-semibold text-tv-text-primary">Contact Type Breakdown</h2>
            <p className="mt-1 text-xs text-tv-text-secondary">
              Distribution of contacts by type across the firm.
            </p>
            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {(['attorney', 'firm_admin', 'expert_witness', 'referral_source', 'vendor'] as ContactType[]).map((type) => {
                const count = contacts.filter((c) => c.type === type).length
                const percentage = contacts.length > 0 ? Math.round((count / contacts.length) * 100) : 0
                return (
                  <div
                    key={type}
                    className="flex items-center justify-between rounded-lg border border-tv-border bg-tv-bg-primary px-4 py-3 text-sm transition-colors hover:bg-tv-accent-primary/5"
                  >
                    <div>
                      <p className="font-medium text-tv-text-primary capitalize">{type.replace('_', ' ')}</p>
                      <p className="mt-1 text-[11px] text-tv-text-secondary">
                        {count} {count === 1 ? 'contact' : 'contacts'}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-semibold text-tv-text-primary">{percentage}%</p>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Recent Contacts */}
          <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
            <h2 className="text-lg font-semibold text-tv-text-primary">Recent Contacts</h2>
            <p className="mt-1 text-xs text-tv-text-secondary">
              Most recently added or updated contacts.
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className="min-w-full border-t border-tv-border text-sm">
                <thead className="bg-tv-bg-secondary">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                      Name
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                      Type
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                      Email
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-tv-text-secondary">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {contacts.slice(0, 10).map((contact, idx) => (
                    <tr
                      key={contact.id}
                      className={`border-t border-tv-border transition-colors ${
                        idx % 2 === 1 ? 'bg-black/0 dark:bg-white/5' : 'bg-transparent'
                      } hover:bg-tv-accent-primary/5`}
                    >
                      <td className="whitespace-nowrap px-4 py-3 text-sm font-medium text-tv-text-primary">
                        {contact.name}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-sm text-tv-text-secondary capitalize">
                        {contact.type.replace('_', ' ')}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-sm text-tv-text-secondary">
                        {contact.email || 'N/A'}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-sm">
                        <span
                          className={`inline-flex rounded-pill px-2 py-0.5 text-xs font-semibold ${
                            contact.status === 'active'
                              ? 'bg-tv-accent-secondary/10 text-tv-accent-secondary'
                              : 'bg-tv-accent-warning/10 text-tv-accent-warning'
                          }`}
                        >
                          {contact.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {contacts.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-4 py-6 text-center text-sm text-tv-text-secondary">
                        No contacts found
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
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
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-sm text-tv-text-secondary">
                      Loading contacts...
                    </td>
                  </tr>
                ) : filteredContacts.length > 0 ? (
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
                    className={`w-full rounded-md border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:outline-none ${
                      validationErrors.firstName
                        ? 'border-red-500 focus:border-red-500'
                        : 'border-tv-border focus:border-tv-accent-primary'
                    }`}
                    placeholder="Enter first name"
                  />
                  {validationErrors.firstName && (
                    <p className="text-[11px] text-red-300">{validationErrors.firstName}</p>
                  )}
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

            {/* Client Details Tab */}
            {activeContactTab === 'client' && (
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 text-xs">
                <div className="space-y-1">
                  <label className="font-medium text-tv-text-primary">Client ID</label>
                  <input
                    type="text"
                    value={newContact.client_details.client_id || ''}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        client_details: { ...prev.client_details, client_id: e.target.value },
                      }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                    placeholder="Enter client ID"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-medium text-tv-text-primary">Matter Number</label>
                  <input
                    type="text"
                    value={newContact.client_details.matter_number || ''}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        client_details: { ...prev.client_details, matter_number: e.target.value },
                      }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                    placeholder="Enter matter number"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-medium text-tv-text-primary">Case Type</label>
                  <input
                    type="text"
                    value={newContact.client_details.case_type || ''}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        client_details: { ...prev.client_details, case_type: e.target.value },
                      }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                    placeholder="Enter case type"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-medium text-tv-text-primary">Referral Source</label>
                  <input
                    type="text"
                    value={newContact.client_details.referral_source || ''}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        client_details: { ...prev.client_details, referral_source: e.target.value },
                      }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                    placeholder="Enter referral source"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-medium text-tv-text-primary">Intake Date</label>
                  <input
                    type="date"
                    value={newContact.client_details.intake_date || ''}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        client_details: { ...prev.client_details, intake_date: e.target.value },
                      }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-medium text-tv-text-primary">Status</label>
                  <select
                    value={newContact.client_details.status || ''}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        client_details: { ...prev.client_details, status: e.target.value },
                      }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                  >
                    <option value="">Select status</option>
                    <option value="active">Active</option>
                    <option value="pending">Pending</option>
                    <option value="closed">Closed</option>
                  </select>
                </div>
                <div className="space-y-1 md:col-span-2">
                  <label className="font-medium text-tv-text-primary">Notes</label>
                  <textarea
                    rows={3}
                    value={newContact.client_details.notes || ''}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        client_details: { ...prev.client_details, notes: e.target.value },
                      }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                    placeholder="Enter client notes"
                  />
                </div>
              </div>
            )}

            {/* Address Tab */}
            {activeContactTab === 'address' && (
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 text-xs">
                <div className="space-y-1 md:col-span-2">
                  <label className="font-medium text-tv-text-primary">Street Address</label>
                  <input
                    type="text"
                    value={newContact.address.street_address || ''}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        address: { ...prev.address, street_address: e.target.value },
                      }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                    placeholder="Enter street address"
                  />
                </div>
                <div className="space-y-1 md:col-span-2">
                  <label className="font-medium text-tv-text-primary">Address Line 2</label>
                  <input
                    type="text"
                    value={newContact.address.address_line_2 || ''}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        address: { ...prev.address, address_line_2: e.target.value },
                      }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                    placeholder="Apartment, suite, unit, etc."
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-medium text-tv-text-primary">City</label>
                  <input
                    type="text"
                    value={newContact.address.city || ''}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        address: { ...prev.address, city: e.target.value },
                      }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                    placeholder="Enter city"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-medium text-tv-text-primary">State/Province</label>
                  <input
                    type="text"
                    value={newContact.address.state_province || ''}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        address: { ...prev.address, state_province: e.target.value },
                      }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                    placeholder="Enter state/province"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-medium text-tv-text-primary">Postal Code</label>
                  <input
                    type="text"
                    value={newContact.address.postal_code || ''}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        address: { ...prev.address, postal_code: e.target.value },
                      }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                    placeholder="Enter postal code"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-medium text-tv-text-primary">Country</label>
                  <input
                    type="text"
                    value={newContact.address.country || ''}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        address: { ...prev.address, country: e.target.value },
                      }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                    placeholder="Enter country"
                  />
                </div>
                <div className="space-y-1 md:col-span-2">
                  <label className="font-medium text-tv-text-primary">Address Type</label>
                  <select
                    value={newContact.address.address_type || ''}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        address: {
                          ...prev.address,
                          address_type: e.target.value as 'home' | 'work' | 'other',
                        },
                      }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                  >
                    <option value="">Select address type</option>
                    <option value="home">Home</option>
                    <option value="work">Work</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>
            )}

            {/* Personal Info Tab */}
            {activeContactTab === 'personal' && (
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 text-xs">
                <div className="space-y-1">
                  <label className="font-medium text-tv-text-primary">Date of Birth</label>
                  <input
                    type="date"
                    value={newContact.personal_info.date_of_birth || ''}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        personal_info: { ...prev.personal_info, date_of_birth: e.target.value },
                      }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-medium text-tv-text-primary">Gender</label>
                  <select
                    value={newContact.personal_info.gender || ''}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        personal_info: { ...prev.personal_info, gender: e.target.value },
                      }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                  >
                    <option value="">Select gender</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="non-binary">Non-binary</option>
                    <option value="prefer-not-to-say">Prefer not to say</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-medium text-tv-text-primary">Marital Status</label>
                  <select
                    value={newContact.personal_info.marital_status || ''}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        personal_info: {
                          ...prev.personal_info,
                          marital_status: e.target.value as ContactPersonalInfo['marital_status'],
                        },
                      }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                  >
                    <option value="">Select marital status</option>
                    <option value="single">Single</option>
                    <option value="married">Married</option>
                    <option value="divorced">Divorced</option>
                    <option value="widowed">Widowed</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-medium text-tv-text-primary">Nationality</label>
                  <input
                    type="text"
                    value={newContact.personal_info.nationality || ''}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        personal_info: { ...prev.personal_info, nationality: e.target.value },
                      }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                    placeholder="Enter nationality"
                  />
                </div>
                <div className="space-y-1 md:col-span-2">
                  <label className="font-medium text-tv-text-primary">Languages</label>
                  <input
                    type="text"
                    value={newContact.personal_info.languages?.join(', ') || ''}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        personal_info: {
                          ...prev.personal_info,
                          languages: e.target.value
                            .split(',')
                            .map((x) => x.trim())
                            .filter(Boolean),
                        },
                      }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                    placeholder="Enter languages (comma separated)"
                  />
                </div>
              </div>
            )}

            {/* Employment Tab */}
            {activeContactTab === 'employment' && (
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 text-xs">
                <div className="space-y-1">
                  <label className="font-medium text-tv-text-primary">Employer Name</label>
                  <input
                    type="text"
                    value={newContact.employment.employer_name || ''}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        employment: { ...prev.employment, employer_name: e.target.value },
                      }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                    placeholder="Enter employer name"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-medium text-tv-text-primary">Job Title</label>
                  <input
                    type="text"
                    value={newContact.employment.job_title || ''}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        employment: { ...prev.employment, job_title: e.target.value },
                      }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                    placeholder="Enter job title"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-medium text-tv-text-primary">Department</label>
                  <input
                    type="text"
                    value={newContact.employment.department || ''}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        employment: { ...prev.employment, department: e.target.value },
                      }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                    placeholder="Enter department"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-medium text-tv-text-primary">Work Phone</label>
                  <input
                    type="tel"
                    value={newContact.employment.work_phone || ''}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        employment: { ...prev.employment, work_phone: e.target.value },
                      }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                    placeholder="(555) 123-4567"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-medium text-tv-text-primary">Work Email</label>
                  <input
                    type="email"
                    value={newContact.employment.work_email || ''}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        employment: { ...prev.employment, work_email: e.target.value },
                      }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                    placeholder="work@example.com"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-medium text-tv-text-primary">Employment Status</label>
                  <select
                    value={newContact.employment.employment_status || ''}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        employment: {
                          ...prev.employment,
                          employment_status: e.target.value as ContactEmployment['employment_status'],
                        },
                      }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                  >
                    <option value="">Select status</option>
                    <option value="active">Active</option>
                    <option value="former">Former</option>
                    <option value="retired">Retired</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-medium text-tv-text-primary">Start Date</label>
                  <input
                    type="date"
                    value={newContact.employment.start_date || ''}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        employment: { ...prev.employment, start_date: e.target.value },
                      }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-medium text-tv-text-primary">End Date</label>
                  <input
                    type="date"
                    value={newContact.employment.end_date || ''}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        employment: { ...prev.employment, end_date: e.target.value },
                      }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                  />
                </div>
              </div>
            )}

            {/* Family/Spouse Tab */}
            {activeContactTab === 'family' && (
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 text-xs">
                <div className="space-y-1">
                  <label className="font-medium text-tv-text-primary">Spouse Name</label>
                  <input
                    type="text"
                    value={newContact.family_spouse.spouse_name || ''}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        family_spouse: { ...prev.family_spouse, spouse_name: e.target.value },
                      }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                    placeholder="Enter spouse name"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-medium text-tv-text-primary">Spouse Email</label>
                  <input
                    type="email"
                    value={newContact.family_spouse.spouse_email || ''}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        family_spouse: { ...prev.family_spouse, spouse_email: e.target.value },
                      }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                    placeholder="spouse@example.com"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-medium text-tv-text-primary">Spouse Phone</label>
                  <input
                    type="tel"
                    value={newContact.family_spouse.spouse_phone || ''}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        family_spouse: { ...prev.family_spouse, spouse_phone: e.target.value },
                      }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                    placeholder="(555) 123-4567"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-medium text-tv-text-primary">Dependents</label>
                  <input
                    type="number"
                    value={newContact.family_spouse.dependents || ''}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        family_spouse: {
                          ...prev.family_spouse,
                          dependents: e.target.value === '' ? undefined : Number(e.target.value),
                        },
                      }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                    placeholder="Number of dependents"
                  />
                </div>
                <div className="space-y-1 md:col-span-2">
                  <label className="font-medium text-tv-text-primary">Children</label>
                  <input
                    type="text"
                    value={newContact.family_spouse.children || ''}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        family_spouse: { ...prev.family_spouse, children: e.target.value },
                      }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                    placeholder="Enter children names/ages"
                  />
                </div>
                <div className="space-y-1 md:col-span-2">
                  <label className="font-medium text-tv-text-primary">Family Notes</label>
                  <textarea
                    rows={3}
                    value={newContact.family_spouse.family_notes || ''}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        family_spouse: { ...prev.family_spouse, family_notes: e.target.value },
                      }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                    placeholder="Enter family notes"
                  />
                </div>
              </div>
            )}

            {/* Financial Info Tab */}
            {activeContactTab === 'financial' && (
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 text-xs">
                <div className="space-y-1">
                  <label className="font-medium text-tv-text-primary">Annual Income</label>
                  <input
                    type="text"
                    value={newContact.financial_info.annual_income || ''}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        financial_info: { ...prev.financial_info, annual_income: e.target.value },
                      }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                    placeholder="Enter annual income"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-medium text-tv-text-primary">Income Range</label>
                  <select
                    value={newContact.financial_info.income_range || ''}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        financial_info: { ...prev.financial_info, income_range: e.target.value },
                      }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                  >
                    <option value="">Select income range</option>
                    <option value="under-25k">Under $25,000</option>
                    <option value="25k-50k">$25,000 - $50,000</option>
                    <option value="50k-100k">$50,000 - $100,000</option>
                    <option value="100k-200k">$100,000 - $200,000</option>
                    <option value="over-200k">Over $200,000</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-medium text-tv-text-primary">Payment Method</label>
                  <select
                    value={newContact.financial_info.payment_method || ''}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        financial_info: { ...prev.financial_info, payment_method: e.target.value },
                      }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                  >
                    <option value="">Select payment method</option>
                    <option value="credit-card">Credit Card</option>
                    <option value="bank-transfer">Bank Transfer</option>
                    <option value="check">Check</option>
                    <option value="cash">Cash</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div className="space-y-1 flex items-center">
                  <input
                    type="checkbox"
                    checked={newContact.financial_info.billing_address_same || false}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        financial_info: {
                          ...prev.financial_info,
                          billing_address_same: e.target.checked,
                        },
                      }))
                    }
                    className="h-4 w-4 rounded border-tv-border bg-tv-bg-secondary text-tv-accent-primary focus:outline-none"
                  />
                  <label className="ml-2 font-medium text-tv-text-primary">
                    Billing address same as contact address
                  </label>
                </div>
                <div className="space-y-1 md:col-span-2">
                  <label className="font-medium text-tv-text-primary">Financial Notes</label>
                  <textarea
                    rows={3}
                    value={newContact.financial_info.financial_notes || ''}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        financial_info: { ...prev.financial_info, financial_notes: e.target.value },
                      }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                    placeholder="Enter financial notes"
                  />
                </div>
              </div>
            )}

            {/* Emergency Contact Tab */}
            {activeContactTab === 'emergency' && (
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 text-xs">
                <div className="space-y-1">
                  <label className="font-medium text-tv-text-primary">Emergency Contact Name *</label>
                  <input
                    type="text"
                    value={newContact.emergency_contact.emergency_name || ''}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        emergency_contact: { ...prev.emergency_contact, emergency_name: e.target.value },
                      }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                    placeholder="Enter emergency contact name"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-medium text-tv-text-primary">Relationship</label>
                  <input
                    type="text"
                    value={newContact.emergency_contact.emergency_relationship || ''}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        emergency_contact: {
                          ...prev.emergency_contact,
                          emergency_relationship: e.target.value,
                        },
                      }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                    placeholder="Spouse, Parent, etc."
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-medium text-tv-text-primary">Emergency Phone *</label>
                  <input
                    type="tel"
                    value={newContact.emergency_contact.emergency_phone || ''}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        emergency_contact: { ...prev.emergency_contact, emergency_phone: e.target.value },
                      }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                    placeholder="(555) 123-4567"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-medium text-tv-text-primary">Emergency Email</label>
                  <input
                    type="email"
                    value={newContact.emergency_contact.emergency_email || ''}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        emergency_contact: { ...prev.emergency_contact, emergency_email: e.target.value },
                      }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                    placeholder="emergency@example.com"
                  />
                </div>
                <div className="space-y-1 md:col-span-2">
                  <label className="font-medium text-tv-text-primary">Emergency Address</label>
                  <textarea
                    rows={2}
                    value={newContact.emergency_contact.emergency_address || ''}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        emergency_contact: {
                          ...prev.emergency_contact,
                          emergency_address: e.target.value,
                        },
                      }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                    placeholder="Enter emergency contact address"
                  />
                </div>
              </div>
            )}

            {/* Communication Tab */}
            {activeContactTab === 'communication' && (
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 text-xs">
                <div className="space-y-1 md:col-span-2">
                  <label className="font-medium text-tv-text-primary">Preferred Contact Method</label>
                  <select
                    value={newContact.communication.preferred_contact_method || ''}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        communication: {
                          ...prev.communication,
                          preferred_contact_method: e.target.value as ContactCommunication['preferred_contact_method'],
                        },
                      }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary focus:border-tv-accent-primary focus:outline-none"
                  >
                    <option value="">Select preferred method</option>
                    <option value="email">Email</option>
                    <option value="phone">Phone</option>
                    <option value="sms">SMS</option>
                    <option value="mail">Mail</option>
                  </select>
                </div>
                <div className="space-y-3 md:col-span-2">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={newContact.communication.email_opt_in || false}
                      onChange={(e) =>
                        setNewContact((prev) => ({
                          ...prev,
                          communication: { ...prev.communication, email_opt_in: e.target.checked },
                        }))
                      }
                      className="h-4 w-4 rounded border-tv-border bg-tv-bg-secondary text-tv-accent-primary focus:outline-none"
                    />
                    <span className="font-medium text-tv-text-primary">Email Opt-In</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={newContact.communication.sms_opt_in || false}
                      onChange={(e) =>
                        setNewContact((prev) => ({
                          ...prev,
                          communication: { ...prev.communication, sms_opt_in: e.target.checked },
                        }))
                      }
                      className="h-4 w-4 rounded border-tv-border bg-tv-bg-secondary text-tv-accent-primary focus:outline-none"
                    />
                    <span className="font-medium text-tv-text-primary">SMS Opt-In (TCPA Compliant)</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={newContact.communication.mail_opt_in || false}
                      onChange={(e) =>
                        setNewContact((prev) => ({
                          ...prev,
                          communication: { ...prev.communication, mail_opt_in: e.target.checked },
                        }))
                      }
                      className="h-4 w-4 rounded border-tv-border bg-tv-bg-secondary text-tv-accent-primary focus:outline-none"
                    />
                    <span className="font-medium text-tv-text-primary">Mail Opt-In</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={newContact.communication.do_not_contact || false}
                      onChange={(e) =>
                        setNewContact((prev) => ({
                          ...prev,
                          communication: { ...prev.communication, do_not_contact: e.target.checked },
                        }))
                      }
                      className="h-4 w-4 rounded border-tv-border bg-tv-bg-secondary text-tv-accent-primary focus:outline-none"
                    />
                    <span className="font-medium text-tv-text-primary">Do Not Contact</span>
                  </label>
                </div>
                <div className="space-y-1 md:col-span-2">
                  <label className="font-medium text-tv-text-primary">Communication Notes</label>
                  <textarea
                    rows={3}
                    value={newContact.communication.communication_notes || ''}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        communication: { ...prev.communication, communication_notes: e.target.value },
                      }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                    placeholder="Enter communication preferences and notes"
                  />
                </div>
              </div>
            )}

            {/* Social Media Tab */}
            {activeContactTab === 'social' && (
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 text-xs">
                <div className="space-y-1">
                  <label className="font-medium text-tv-text-primary">LinkedIn</label>
                  <input
                    type="url"
                    value={newContact.social_media.linkedin || ''}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        social_media: { ...prev.social_media, linkedin: e.target.value },
                      }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                    placeholder="https://linkedin.com/in/username"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-medium text-tv-text-primary">Facebook</label>
                  <input
                    type="url"
                    value={newContact.social_media.facebook || ''}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        social_media: { ...prev.social_media, facebook: e.target.value },
                      }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                    placeholder="https://facebook.com/username"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-medium text-tv-text-primary">Twitter/X</label>
                  <input
                    type="url"
                    value={newContact.social_media.twitter || ''}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        social_media: { ...prev.social_media, twitter: e.target.value },
                      }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                    placeholder="https://twitter.com/username"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-medium text-tv-text-primary">Instagram</label>
                  <input
                    type="url"
                    value={newContact.social_media.instagram || ''}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        social_media: { ...prev.social_media, instagram: e.target.value },
                      }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                    placeholder="https://instagram.com/username"
                  />
                </div>
                <div className="space-y-1 md:col-span-2">
                  <label className="font-medium text-tv-text-primary">Website</label>
                  <input
                    type="url"
                    value={newContact.social_media.website || ''}
                    onChange={(e) =>
                      setNewContact((prev) => ({
                        ...prev,
                        social_media: { ...prev.social_media, website: e.target.value },
                      }))
                    }
                    className="w-full rounded-md border border-tv-border bg-tv-bg-primary px-3 py-2 text-sm text-tv-text-primary placeholder:text-tv-text-secondary focus:border-tv-accent-primary focus:outline-none"
                    placeholder="https://example.com"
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
                  onClick={handleSubmitNewContact}
                  disabled={isSubmitting}
                  className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 font-medium text-tv-text-primary shadow-md disabled:opacity-50"
                >
                  {isSubmitting ? 'Creating...' : 'Create Contact'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}


