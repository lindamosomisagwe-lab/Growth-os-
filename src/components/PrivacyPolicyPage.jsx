import { Link } from 'react-router-dom';

export default function PrivacyPolicyPage() {
  return (
    <div>
      <div className="doc">
        <Link to="/">
          Back to Ever in Draft
        </Link>
        <h1>Privacy Policy</h1>
        <p className="soft">Last updated 27 December 2026</p>
        <div className="doc-short">
          <strong>The short version</strong>
            We collect only what we need and never sell your data.
            Mood is optional. Your journal entries and letters are not
            shared with coaches or sent to analytics. You can export or
            delete your account data from the You page.
          </div>

        <PolicySection title="1. Who we are">
          Ever in Draft is a guided personal development platform for curious people.<br/>
          Operated by Ever in Draft.<br/>
          Contact: everindraft@gmail.com
        </PolicySection>

        <PolicySection title="2. What data we collect">
          <ul>
            <li><strong>Account data:</strong> email, display name (when you create an account)</li>
            <li><strong>Mood logs:</strong> your daily emotional check-ins (special category health data)</li>
            <li><strong>Wheel of Life scores:</strong> self-reported ratings across 8 life dimensions</li>
            <li><strong>Goals and tasks:</strong> your personal goal titles and descriptions</li>
            <li><strong>Vault letters:</strong> private letters you write to your future self</li>
            <li><strong>Waitlist data:</strong> email address, optional beta interest and marketing consent choice, signup time, participant status, and campaign tags (such as utm_source) or referring site when you arrive from a shared link, when you join the First Draft waitlist</li>
            <li><strong>Beta invitations:</strong> invite codes and whether they were accepted, so private beta places can be managed and revoked</li>
            <li><strong>Usage data:</strong> aggregate page and performance analytics from Vercel Analytics, plus privacy-safe product events we record ourselves (for example that a check-in or goal was completed, never what it said). Journal text, letters and mood ratings are not sent to analytics.</li>
          </ul>
        </PolicySection>

        <PolicySection title="3. Why we collect it and our lawful basis">
          <ul>
            <li><strong>Account data:</strong> contract (to provide the service)</li>
            <li><strong>Mood and health data:</strong> explicit consent (Article 9(2)(a) UK GDPR)</li>
            <li><strong>Goals and vault content:</strong> explicit consent</li>
            <li><strong>Usage analytics:</strong> legitimate interests (app improvement)</li>
          </ul>
        </PolicySection>

        <PolicySection title="4. How long we keep it">
          We keep your data while your account is active. Deleting your
          account from the You page deletes the account records Ever in Draft controls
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
          <a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer">Google's privacy policy</a>
        </PolicySection>

        <PolicySection title="6. Your rights under UK GDPR">
          <ul>
            <li><strong>Access:</strong> request a copy of your data (choose “Download a copy of everything” on the You page)</li>
            <li><strong>Deletion:</strong> delete your account and all data (You page, “Delete my account”)</li>
            <li><strong>Correction:</strong> update your profile at any time</li>
            <li><strong>Portability:</strong> download your data as JSON (You page, “Download a copy of everything”)</li>
            <li><strong>Withdraw consent:</strong> turn off “Store wellness details” on the You page, or delete your account, at any time</li>
            <li><strong>Complaints:</strong> contact the ICO at <a href="https://ico.org.uk" target="_blank" rel="noreferrer">ico.org.uk</a> if you have concerns</li>
          </ul>
        </PolicySection>

        <PolicySection title="7. Minimum age requirements">
          <ul>
            <li><strong>United Kingdom:</strong> 16 years or older</li>
            <li><strong>Kenya:</strong> 18 years or older (or with parental consent)</li>
            <li><strong>United States:</strong> 13 years or older (users under 13 are strictly prohibited under US federal law)</li>
            <li><strong>All other countries:</strong> 16 years or older</li>
          </ul>
          <p>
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

function PolicySection({ title, children }) {
  return (
    <section>
      <h2>{title}</h2>
      <div>{children}</div>
    </section>
  );
}
