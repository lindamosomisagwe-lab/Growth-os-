import React from 'react';
import { Link } from 'react-router-dom';

export default function PrivacyPolicyPage() {
  return (
    <div style={{
      background: '#173D32',
      minHeight: '100vh',
      padding: '60px 24px',
      color: 'var(--text-primary)', 
      fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif"
    }}>
      <div style={{ maxWidth: '680px', margin: '0 auto' }}>

        {/* Back link */}
        <Link to="/" style={{
          fontSize: '13px', color: 'rgba(237,229,215,0.4)',
          textDecoration: 'none', display: 'block', marginBottom: '40px'
        }}>
          ← Back to Ever in Draft
        </Link>

        {/* Title */}
        <div style={{
          fontSize: '32px', fontWeight: '700',
          color: '#EDE5D7', letterSpacing: '-0.02em',
          marginBottom: '8px'
        }}>
          Privacy Policy
        </div>
        <div style={{
          fontSize: '13px', color: 'rgba(237,229,215,0.35)',
          marginBottom: '48px'
        }}>
          Last updated 27 December 2026
        </div>

        {/* Short version callout */}
        <div style={{
          background: 'rgba(229,109,61,0.08)',
          border: '1px solid rgba(229,109,61,0.2)',
          borderLeft: '3px solid #E56D3D',
          borderRadius: '8px',
          padding: '16px 20px',
          marginBottom: '40px'
        }}>
          <div style={{
            fontSize: '13px', fontWeight: '600',
            color: '#E56D3D', marginBottom: '6px',
            textTransform: 'uppercase', letterSpacing: '0.06em'
          }}>
            The short version
          </div>
          <div style={{
            fontSize: '14px', color: 'rgba(237,229,215,0.75)',
            lineHeight: '1.65'
          }}>
            We collect only what we need and never sell your data.
            Mood is optional. Your journal entries and letters are not
            shared with coaches or sent to analytics. You can export or
            delete your account data from Settings.
          </div>
        </div>

        <PolicySection title="1. Who we are">
          Ever in Draft is a guided personal development platform for curious people.<br/>
          Operated by Ever in Draft.<br/>
          Contact: everindraft@gmail.com
        </PolicySection>

        <PolicySection title="2. What data we collect">
          <ul style={{ paddingLeft: '20px', margin: 0 }}>
            <li style={{ marginBottom: '8px' }}><strong>Account data:</strong> email, display name (when you create an account)</li>
            <li style={{ marginBottom: '8px' }}><strong>Mood logs:</strong> your daily emotional check-ins (special category health data)</li>
            <li style={{ marginBottom: '8px' }}><strong>Wheel of Life scores:</strong> self-reported ratings across 8 life dimensions</li>
            <li style={{ marginBottom: '8px' }}><strong>Goals and tasks:</strong> your personal goal titles and descriptions</li>
            <li style={{ marginBottom: '8px' }}><strong>Vault letters:</strong> private letters you write to your future self</li>
            <li style={{ marginBottom: '8px' }}><strong>Waitlist data:</strong> email address, optional beta interest and marketing consent choice, signup time, participant status, and campaign tags (such as utm_source) or referring site when you arrive from a shared link, when you join the First Draft waitlist</li>
            <li style={{ marginBottom: '8px' }}><strong>Beta invitations:</strong> invite codes and whether they were accepted, so private beta places can be managed and revoked</li>
            <li><strong>Usage data:</strong> aggregate page and performance analytics from Vercel Analytics, plus privacy-safe product events we record ourselves (for example that a check-in or goal was completed, never what it said). Journal text, letters and mood ratings are not sent to analytics.</li>
          </ul>
        </PolicySection>

        <PolicySection title="3. Why we collect it and our lawful basis">
          <ul style={{ paddingLeft: '20px', margin: 0 }}>
            <li style={{ marginBottom: '8px' }}><strong>Account data:</strong> contract (to provide the service)</li>
            <li style={{ marginBottom: '8px' }}><strong>Mood and health data:</strong> explicit consent (Article 9(2)(a) UK GDPR)</li>
            <li style={{ marginBottom: '8px' }}><strong>Goals and vault content:</strong> explicit consent</li>
            <li><strong>Usage analytics:</strong> legitimate interests (app improvement)</li>
          </ul>
        </PolicySection>

        <PolicySection title="4. How long we keep it">
          We keep your data while your account is active. Deleting your
          account in Settings deletes the account records Ever in Draft controls
          at that time. Provider backups, where they exist, are handled
          under the provider retention schedule. We do not sell or share
          your mood logs, goals, journal entries, or letters.
        </PolicySection>

        <PolicySection title="5. Who we share it with">
          Firebase (Google) provides authentication and database storage.
          Vercel hosts the app and provides aggregate Vercel Analytics.
          Buttondown manages our First Draft waitlist and email
          list, so waitlist email addresses are stored with them to send
          waitlist updates and, only if you tick the box, occasional news.
          We never sell your data.<br/>
          <a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer" style={{ color: '#E56D3D' }}>Google's privacy policy</a>
        </PolicySection>

        <PolicySection title="6. Your rights under UK GDPR">
          <ul style={{ paddingLeft: '20px', margin: 0 }}>
            <li style={{ marginBottom: '8px' }}><strong>Access:</strong> request a copy of your data (use the Export button in Settings)</li>
            <li style={{ marginBottom: '8px' }}><strong>Deletion:</strong> delete your account and all data (Settings → Delete account)</li>
            <li style={{ marginBottom: '8px' }}><strong>Correction:</strong> update your profile at any time</li>
            <li style={{ marginBottom: '8px' }}><strong>Portability:</strong> download your data as JSON (Settings → Export data)</li>
            <li style={{ marginBottom: '8px' }}><strong>Withdraw consent:</strong> turn off Wellness details in Settings, or delete your account, at any time</li>
            <li><strong>Complaints:</strong> contact the ICO at <a href="https://ico.org.uk" target="_blank" rel="noreferrer" style={{ color: '#E56D3D' }}>ico.org.uk</a> if you have concerns</li>
          </ul>
        </PolicySection>

        <PolicySection title="7. Minimum age requirements">
          <ul style={{ paddingLeft: '20px', margin: 0, marginBottom: '16px' }}>
            <li style={{ marginBottom: '4px' }}><strong>United Kingdom:</strong> 16 years or older</li>
            <li style={{ marginBottom: '4px' }}><strong>Kenya:</strong> 18 years or older (or with parental consent)</li>
            <li style={{ marginBottom: '4px' }}><strong>United States:</strong> 13 years or older (users under 13 are strictly prohibited under US federal law)</li>
            <li><strong>All other countries:</strong> 16 years or older</li>
          </ul>
          <p style={{ margin: 0 }}>
            If you do not meet the minimum age requirement for your country, you may not use Ever in Draft. We do not knowingly collect data from users under these age limits. If you believe a child has used Ever in Draft, contact us immediately.
          </p>
        </PolicySection>

        <PolicySection title="8. Data security">
          Account data is stored with Firebase (Google Cloud) and protected
          by authentication and owner-only database rules. Data is encrypted
          in transit. Ever in Draft does not claim end-to-end encryption: anyone
          with authorised access to the Firebase project could technically
          access stored records, so project access must stay restricted.
        </PolicySection>

        <PolicySection title="9. Changes to this policy">
          We'll notify you by email if we make material changes.
          Continued use after changes = acceptance of new policy.
        </PolicySection>

        <PolicySection title="10. Contact us">
          Email: everindraft@gmail.com<br/>
          Response time: within 30 days (legally required)
        </PolicySection>

      </div>
    </div>
  )
}

function PolicySection({
  title, children
}) {
  return (
    <div style={{ marginBottom: '40px' }}>
      <div style={{
        fontSize: '17px', fontWeight: '600',
        color: '#EDE5D7', letterSpacing: '-0.01em',
        marginBottom: '14px',
        paddingBottom: '10px',
        borderBottom: '1px solid rgba(237,229,215,0.07)'
      }}>
        {title}
      </div>
      <div style={{
        fontSize: '14px', color: 'rgba(237,229,215,0.65)',
        lineHeight: '1.75'
      }}>
        {children}
      </div>
    </div>
  )
}
