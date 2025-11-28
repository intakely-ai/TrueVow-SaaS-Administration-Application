'use client'

import { useState } from 'react'
import Link from 'next/link'

interface CustomField {
  id: string
  name: string
  fieldType: 'text' | 'number' | 'date' | 'dropdown' | 'checkbox' | 'textarea'
  entityType: 'tenant' | 'lead' | 'contact' | 'ticket'
  required: boolean
  defaultValue?: string
  options?: string[]
  status: 'active' | 'inactive'
  usageCount: number
  createdAt: string
}

const MOCK_CUSTOM_FIELDS: CustomField[] = [
  {
    id: 'field-1',
    name: 'Firm Size',
    fieldType: 'dropdown',
    entityType: 'tenant',
    required: false,
    options: ['Solo', '2-5 attorneys', '6-20 attorneys', '21-50 attorneys', '50+ attorneys'],
    status: 'active',
    usageCount: 45,
    createdAt: '2024-01-15',
  },
  {
    id: 'field-2',
    name: 'Referral Source Details',
    fieldType: 'textarea',
    entityType: 'lead',
    required: false,
    status: 'active',
    usageCount: 28,
    createdAt: '2024-02-20',
  },
  {
    id: 'field-3',
    name: 'Preferred Contact Time',
    fieldType: 'dropdown',
    entityType: 'contact',
    required: false,
    options: ['Morning (9am-12pm)', 'Afternoon (12pm-5pm)', 'Evening (5pm-8pm)'],
    status: 'active',
    usageCount: 67,
    createdAt: '2024-03-10',
  },
]

export default function CustomFieldsPage() {
  const [selectedEntityType, setSelectedEntityType] = useState<string>('all')
  const [showAddModal, setShowAddModal] = useState(false)

  const filteredFields =
    selectedEntityType === 'all'
      ? MOCK_CUSTOM_FIELDS
      : MOCK_CUSTOM_FIELDS.filter((f) => f.entityType === selectedEntityType)

  const totalFields = MOCK_CUSTOM_FIELDS.length
  const activeFields = MOCK_CUSTOM_FIELDS.filter((f) => f.status === 'active').length

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h1 className="text-2xl font-semibold text-tv-text-primary">Custom Fields</h1>
          <p className="mt-1 text-sm text-tv-text-secondary">
            Create and manage custom fields for tenants, leads, contacts, and tickets to capture additional data.
          </p>
        </div>
        <div className="flex gap-2">
          <button className="rounded-pill border border-tv-border bg-tv-bg-secondary px-4 py-2 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-primary">
            Export
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="rounded-pill bg-gradient-to-r from-tv-accent-primary to-tv-accent-secondary px-4 py-2 text-xs font-medium text-tv-text-primary shadow-md"
          >
            + Create Field
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Total Fields</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{totalFields}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Active Fields</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">{activeFields}</p>
        </div>
        <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-4 shadow-soft">
          <p className="text-xs text-tv-text-secondary">Entity Types</p>
          <p className="mt-1 text-2xl font-semibold text-tv-text-primary">
            {Array.from(new Set(MOCK_CUSTOM_FIELDS.map((f) => f.entityType))).length}
          </p>
        </div>
      </div>

      {/* Entity Type Filter */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setSelectedEntityType('all')}
          className={`rounded-pill border px-3 py-1.5 text-xs font-medium transition-colors ${
            selectedEntityType === 'all'
              ? 'border-tv-accent-primary bg-tv-accent-primary/15 text-tv-accent-primary'
              : 'border-tv-border bg-tv-bg-secondary text-tv-text-secondary hover:bg-tv-bg-primary'
          }`}
        >
          All Entities
        </button>
        {Array.from(new Set(MOCK_CUSTOM_FIELDS.map((f) => f.entityType))).map((entityType) => (
          <button
            key={entityType}
            onClick={() => setSelectedEntityType(entityType)}
            className={`rounded-pill border px-3 py-1.5 text-xs font-medium transition-colors ${
              selectedEntityType === entityType
                ? 'border-tv-accent-primary bg-tv-accent-primary/15 text-tv-accent-primary'
                : 'border-tv-border bg-tv-bg-secondary text-tv-text-secondary hover:bg-tv-bg-primary'
            }`}
          >
            {entityType.charAt(0).toUpperCase() + entityType.slice(1)}
          </button>
        ))}
      </div>

      {/* Custom Fields Table */}
      <div className="rounded-lg border border-tv-border bg-tv-bg-secondary p-6 shadow-soft">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-tv-text-primary">Custom Fields</h2>
          <div className="flex gap-2">
            <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
              Filter
            </button>
            <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-xs font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
              Sort
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-xs">
            <thead className="bg-tv-bg-primary/60">
              <tr>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Field Name</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Type</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Entity</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Required</th>
                <th className="px-4 py-3 text-left font-semibold text-tv-text-secondary">Status</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Usage</th>
                <th className="px-4 py-3 text-right font-semibold text-tv-text-secondary">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredFields.map((field, idx) => {
                const statusColor =
                  field.status === 'active'
                    ? 'bg-emerald-500/10 text-emerald-300'
                    : 'bg-tv-bg-primary text-tv-text-secondary'
                const typeLabel =
                  field.fieldType === 'dropdown'
                    ? 'Dropdown'
                    : field.fieldType === 'textarea'
                    ? 'Text Area'
                    : field.fieldType.charAt(0).toUpperCase() + field.fieldType.slice(1)
                return (
                  <tr
                    key={field.id}
                    className={`border-t border-tv-border ${
                      idx % 2 === 0 ? 'bg-tv-bg-primary' : 'bg-tv-bg-secondary/60'
                    } hover:bg-tv-bg-secondary`}
                  >
                    <td className="px-4 py-3 font-medium text-tv-text-primary">{field.name}</td>
                    <td className="px-4 py-3 text-tv-text-secondary">{typeLabel}</td>
                    <td className="px-4 py-3 text-tv-text-secondary capitalize">{field.entityType}</td>
                    <td className="px-4 py-3">
                      {field.required ? (
                        <span className="inline-flex rounded-pill bg-red-500/10 px-2 py-[2px] text-[10px] font-semibold text-red-300">
                          Required
                        </span>
                      ) : (
                        <span className="text-tv-text-secondary/50">Optional</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-pill px-2 py-[2px] text-[10px] font-semibold ${statusColor}`}>
                        {field.status.charAt(0).toUpperCase() + field.status.slice(1)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-tv-text-primary">
                      {field.usageCount}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button className="rounded-pill border border-tv-border bg-tv-bg-primary px-3 py-1.5 text-[11px] font-medium text-tv-text-secondary hover:bg-tv-bg-secondary">
                        Edit
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

