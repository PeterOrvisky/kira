# Security Documentation

## Authentication & Authorization

### Password Security
- Passwords hashed with **bcrypt** (10+ rounds)
- Minimum 8 characters required
- Never stored in plain text
- Password reset tokens expire in 24 hours

### JWT Tokens
- HS256 signing algorithm
- Access token expiry: 24 hours
- Refresh token expiry: 7 days
- Tokens stored in `localStorage` (frontend)
- Authorization header: `Bearer {token}`

### Email Verification
- Email verification tokens expire in 24 hours
- Unique token generated per registration
- User account locked until email verified
- Resend verification link available

## API Security

### Rate Limiting
- **Auth endpoints**: 5 requests per 15 minutes
- **General API**: 100 requests per minute
- Returns 429 status when exceeded
- IP-based tracking

### CORS (Cross-Origin Resource Sharing)
```
Allowed Origins: http://localhost:5173 (dev), https://kira.example.com (prod)
Allowed Methods: GET, POST, PATCH, DELETE
Allowed Headers: Content-Type, Authorization
Credentials: Include
```

### CSRF Protection
- Token-based CSRF protection (if sessions used)
- SameSite cookies: Strict/Lax mode
- X-CSRF-Token header validation

### XSS (Cross-Site Scripting) Prevention
- Content-Security-Policy headers
- Input sanitization on all endpoints
- HTML encoding in templates
- React's built-in XSS protection

### SQL Injection Prevention
- **TypeORM parameterized queries**
- No raw SQL in user-facing code
- Query builders used for dynamic queries

## Data Protection

### GDPR Compliance

#### User Consent
- GDPR consent checkbox at registration
- Consent date recorded
- Users can withdraw consent anytime

#### Data Rights
- **Right to Access**: Export user data
- **Right to Rectification**: Update personal data
- **Right to Erasure**: Full account deletion
- **Right to Data Portability**: Download user data

#### Data Minimization
- Only necessary data collected
- Fields marked as optional where possible
- No tracking/cookies unless necessary

#### Data Retention
- Personal data anonymized after 24 months
- Audit logs retained for 36 months
- Completed reservations archived after 24 months
- Can be configured via `DATA_RETENTION_MONTHS`

#### Processing Basis
- User consent for marketing
- Legitimate interest for operations
- Legal obligation for audit
- Service provision for reservations

### Encryption
- **In Transit**: HTTPS/TLS only (production)
- **At Rest**: Database encryption at infrastructure level
- **Sensitive Passwords**: Bcrypt hashing

## Secure Coding Practices

### Environment Variables
- All secrets in `.env` file
- `.env` never committed to git
- `.env.example` provided with placeholders
- Secrets rotated regularly

### Error Handling
- Generic error messages to users
- Detailed logs for administrators only
- No stack traces exposed to clients
- SQL errors never shown to users

### Validation
- **Input validation**: Joi schemas
- **Type safety**: TypeScript strict mode
- **Request validation**: Size limits (10MB)
- **File upload**: MIME type validation

### Logging
- Audit logs for all sensitive operations
- Log entry: User, Action, Entity, Timestamp, IP
- Logs stored in database
- No passwords/tokens in logs

## Infrastructure Security

### Server Headers
```
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
X-XSS-Protection: 1; mode=block
Strict-Transport-Security: max-age=31536000
```

### HTTPS
- TLS 1.2+ only (production)
- Valid SSL certificate
- HSTS enabled
- Certificate pinning (optional)

### Database Security
- Separate DB user account
- Minimal privileges (least privilege principle)
- Connection pooling enabled
- SSL connection to database (production)

### Container Security
- Non-root user in Docker containers
- Read-only filesystem where possible
- Resource limits (memory, CPU)
- No exposed secrets in images

### Backups
- Daily automated backups
- Encrypted backup storage
- Point-in-time recovery available
- Backup integrity verified regularly

## Monitoring & Incident Response

### Security Monitoring
- Failed login attempts tracked
- Rate limit violations logged
- Audit log review (weekly)
- Intrusion detection alerts

### Incident Response
- Security incident response plan in place
- Incident classification levels defined
- Communication protocol established
- Post-incident review process

## Third-Party Services

### Email Service
- Nodemailer with secure SMTP
- App-specific passwords recommended
- No sensitive data in email templates

### reCAPTCHA
- Protected registration endpoint
- Configured in `.env`
- Server-side validation

## Security Checklist

- [ ] HTTPS enabled in production
- [ ] All secrets in environment variables
- [ ] Database backups automated
- [ ] Rate limiting enabled
- [ ] CORS properly configured
- [ ] Audit logging enabled
- [ ] GDPR consent implemented
- [ ] Password reset tested
- [ ] Email verification tested
- [ ] SQL injection prevented (TypeORM)
- [ ] Input validation on all endpoints
- [ ] Error messages generic
- [ ] Security headers set
- [ ] Dependencies up-to-date
- [ ] Code reviewed for security issues

---

**Last Updated**: March 18, 2026
