'use client'

import { useState, useEffect } from 'react'
import { adminSupabase } from '@/lib/supabaseClient'
import { useRouter } from 'next/navigation'

interface ModuleAccessToggleProps {
  tenantId: string
  subscriptionId?: string
}

interface Module {
  key: string
  name: string
  description: string
  enabled: boolean
  requiresPlan?: string
}

export function ModuleAccessToggle({ tenantId, subscriptionId }: ModuleAccessToggleProps) {
  const [modules, setModules] = useState<Module[]>([])
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState<string | null>(null)
  const router = useRouter()

  useEffect(() => {
    loadModules()
  }, [tenantId, subscriptionId])

  async function loadModules() {
    setLoading(true)
    try {
      // Get subscription and plan details
      let planModules: any = {}
      
      if (subscriptionId) {
        const { data: subscription } = await adminSupabase
          .from('pricing_subscriptions')
          .select('*, pricing_tiers(*)')
          .eq('subscription_id', subscriptionId)
          .single()

        if (subscription?.pricing_tiers) {
          const pricingTier = Array.isArray(subscription.pricing_tiers) 
            ? subscription.pricing_tiers[0] 
            : subscription.pricing_tiers
          
          if (pricingTier) {
            planModules = {
              intake: (pricingTier as any).module_intake_enabled || false,
              draft: (pricingTier as any).module_draft_enabled || false,
              settle: (pricingTier as any).module_settle_enabled || false,
              connect: (pricingTier as any).module_connect_enabled || false,
              verify: (pricingTier as any).module_verify_enabled || false,
            }
          }
        }
      }

      // Default modules configuration
      const defaultModules: Module[] = [
        {
          key: 'intake',
          name: 'Intake',
          description: 'Automated client intake system',
          enabled: planModules.intake ?? true,
          requiresPlan: undefined,
        },
        {
          key: 'draft',
          name: 'Draft',
          description: 'Document drafting module',
          enabled: planModules.draft ?? false,
          requiresPlan: 'Pro',
        },
        {
          key: 'settle',
          name: 'Settle',
          description: 'Settlement negotiation module',
          enabled: planModules.settle ?? false,
          requiresPlan: 'Enterprise',
        },
        {
          key: 'connect',
          name: 'Connect',
          description: 'Client communication module',
          enabled: planModules.connect ?? false,
          requiresPlan: 'Enterprise',
        },
        {
          key: 'verify',
          name: 'Verify',
          description: 'Identity verification module',
          enabled: planModules.verify ?? false,
          requiresPlan: 'Enterprise',
        },
      ]

      setModules(defaultModules)
    } catch (error) {
      console.error('Error loading modules:', error)
    } finally {
      setLoading(false)
    }
  }

  async function toggleModule(moduleKey: string, currentEnabled: boolean) {
    if (updating) return

    setUpdating(moduleKey)

    try {
      // For now, we'll update the subscription plan's module flags
      // In a real implementation, you might want to create a custom plan override
      if (subscriptionId) {
        const { data: subscription } = await adminSupabase
          .from('pricing_subscriptions')
          .select('plan_id, pricing_tiers(*)')
          .eq('subscription_id', subscriptionId)
          .single()

        if (subscription?.pricing_tiers) {
          const pricingTier = Array.isArray(subscription.pricing_tiers) 
            ? subscription.pricing_tiers[0] 
            : subscription.pricing_tiers
          
          if (pricingTier?.tier_id) {
            const moduleField = `module_${moduleKey}_enabled`
            
            // Update the pricing tier to enable/disable the module
            const { error } = await adminSupabase
              .from('pricing_tiers')
              .update({
                [moduleField]: !currentEnabled,
              })
              .eq('tier_id', pricingTier.tier_id)

            if (error) {
              alert(`Error: ${error.message}`)
            } else {
              // Update local state
              setModules(prev => prev.map(m => 
                m.key === moduleKey ? { ...m, enabled: !currentEnabled } : m
              ))
              router.refresh()
            }
          }
        }
      } else {
        alert('No active subscription found. Please create a subscription first.')
      }
    } catch (error) {
      alert('An error occurred while updating the module')
    } finally {
      setUpdating(null)
    }
  }

  if (loading) {
    return <div className="text-sm text-gray-500">Loading modules...</div>
  }

  return (
    <div className="space-y-4">
      {modules.map((module) => (
        <div
          key={module.key}
          className="flex items-center justify-between p-4 border border-gray-200 rounded-lg"
        >
          <div className="flex-1">
            <div className="flex items-center">
              <h3 className="text-sm font-medium text-gray-900">{module.name}</h3>
              {module.requiresPlan && (
                <span className="ml-2 px-2 py-1 text-xs font-medium text-gray-500 bg-gray-100 rounded">
                  Requires {module.requiresPlan}
                </span>
              )}
            </div>
            <p className="mt-1 text-sm text-gray-500">{module.description}</p>
            <p className="mt-1 text-xs text-gray-400">
              Status: {module.enabled ? 'Enabled' : 'Disabled'}
            </p>
          </div>
          <div className="ml-4">
            <button
              onClick={() => toggleModule(module.key, module.enabled)}
              disabled={updating === module.key || !subscriptionId}
              className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 ${
                module.enabled ? 'bg-indigo-600' : 'bg-gray-200'
              } ${updating === module.key ? 'opacity-50 cursor-not-allowed' : ''} ${
                !subscriptionId ? 'opacity-50 cursor-not-allowed' : ''
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                  module.enabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}

