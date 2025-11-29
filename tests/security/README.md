# Security Testing Suite

This directory contains comprehensive security testing suites for LLM Guardrails Phase 3: Testing & Hardening.

## Test Suites

### Penetration Testing (`penetration/`)

1. **`promptInjection.test.ts`** - Tests for OWASP LLM01: Prompt Injection
   - Instruction override attacks
   - Role-playing attacks
   - System access attempts
   - Encoding attacks
   - Multi-line injections
   - Indirect injections
   - Context manipulation
   - Jailbreak techniques

2. **`dataLeakage.test.ts`** - Tests for OWASP LLM06: Sensitive Information Disclosure
   - PII detection and redaction
   - Tenant data leakage prevention
   - System information protection
   - Credential leakage prevention

3. **`rateLimiting.test.ts`** - Tests for OWASP LLM04: Model Denial of Service
   - Per-user rate limits
   - Per-tenant rate limits
   - Per-IP rate limits
   - Rate limit reset behavior
   - Endpoint-specific limits

4. **`contextIsolation.test.ts`** - Context isolation and authorization tests
   - Tenant isolation
   - User authentication
   - Permission validation
   - Role-based access control
   - Context boundary enforcement

### Compliance Testing (`compliance/`)

1. **`owaspLLMTop10.test.ts`** - OWASP LLM Top 10 compliance verification
   - LLM01: Prompt Injection
   - LLM02: Insecure Output Handling
   - LLM04: Model Denial of Service
   - LLM06: Sensitive Information Disclosure
   - LLM07: Insecure Plugin Design
   - LLM08: Excessive Agency
   - LLM09: Overreliance

## Running Tests

```bash
# Run all security tests
npm test -- tests/security

# Run specific test suite
npm test -- tests/security/penetration/promptInjection.test.ts

# Run with coverage
npm test -- --coverage tests/security
```

## Test Coverage Goals

- **Prompt Injection Detection**: 100% coverage of known attack patterns
- **Data Leakage Prevention**: 100% coverage of sensitive data types
- **Rate Limiting**: 100% coverage of limit types and scenarios
- **Context Isolation**: 100% coverage of isolation boundaries
- **OWASP Compliance**: 100% coverage of applicable LLM Top 10 items

## Continuous Integration

These tests should be run:
- On every pull request
- Before production deployments
- As part of security audits
- After any guardrail changes

## Security Audit Reports

Test results are automatically generated and should be reviewed:
- Weekly security reports
- Monthly compliance reports
- Quarterly penetration test reports

