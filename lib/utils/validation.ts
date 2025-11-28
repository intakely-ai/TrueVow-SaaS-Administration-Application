/**
 * Form validation utilities for SaaS Admin
 */

export interface ValidationError {
  field: string
  message: string
}

export interface ValidationResult {
  isValid: boolean
  errors: ValidationError[]
}

/**
 * Validate email address
 */
export function validateEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}

/**
 * Validate phone number (US format)
 */
export function validatePhone(phone: string): boolean {
  const phoneRegex = /^[\d\s\-\(\)]+$/
  const digitsOnly = phone.replace(/\D/g, '')
  return phoneRegex.test(phone) && digitsOnly.length >= 10
}

/**
 * Validate required field
 */
export function validateRequired(value: any, fieldName: string): ValidationError | null {
  if (value === null || value === undefined || value === '') {
    return {
      field: fieldName,
      message: `${fieldName} is required`,
    }
  }
  return null
}

/**
 * Validate email field
 */
export function validateEmailField(email: string, fieldName: string = 'Email'): ValidationError | null {
  if (!email) {
    return {
      field: fieldName.toLowerCase().replace(/\s+/g, '_'),
      message: `${fieldName} is required`,
    }
  }
  if (!validateEmail(email)) {
    return {
      field: fieldName.toLowerCase().replace(/\s+/g, '_'),
      message: `${fieldName} must be a valid email address`,
    }
  }
  return null
}

/**
 * Validate phone field
 */
export function validatePhoneField(phone: string, fieldName: string = 'Phone'): ValidationError | null {
  if (!phone) {
    return null // Phone is often optional
  }
  if (!validatePhone(phone)) {
    return {
      field: fieldName.toLowerCase().replace(/\s+/g, '_'),
      message: `${fieldName} must be a valid phone number`,
    }
  }
  return null
}

/**
 * Validate URL field
 */
export function validateUrl(url: string, fieldName: string = 'URL'): ValidationError | null {
  if (!url) {
    return null // URL is often optional
  }
  try {
    new URL(url)
    return null
  } catch {
    return {
      field: fieldName.toLowerCase().replace(/\s+/g, '_'),
      message: `${fieldName} must be a valid URL`,
    }
  }
}

/**
 * Validate form data object
 */
export function validateForm<T extends Record<string, any>>(
  data: T,
  rules: Record<keyof T, (value: any) => ValidationError | null>
): ValidationResult {
  const errors: ValidationError[] = []

  for (const [field, validator] of Object.entries(rules)) {
    const error = validator(data[field])
    if (error) {
      errors.push(error)
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
  }
}

/**
 * Get error message for a specific field
 */
export function getFieldError(errors: ValidationError[], fieldName: string): string | undefined {
  return errors.find((e) => e.field === fieldName)?.message
}

