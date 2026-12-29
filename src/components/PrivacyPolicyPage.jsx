import { Link } from 'react-router-dom';

export default function PrivacyPolicyPage() {
  return (
    <div>
      <div className="doc">
        <Link to="/">
          Back to Ever in Draft
        </Link>
        <h1>Privacy Policy</h1>
        <p className="soft">Last updated 28 December 2026</p>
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
            <li><strong>Account data:</strong> email, name, the picture you choose or your Google profile photo, when you joined, and when you confirmed your age and agreed to the terms</li>
            <li><strong>Check-ins:</strong> the lines you write each day</li>
            <li><strong>Wellbeing details, only if you say yes:</strong> your mood, sleep, energy, water and reflections, and your Wheel of Life scores and notes, which include mental and physical health (special category health data)</li>
            <li><strong>Goals:</strong> your goals, steps and notes, and the Library items you save</li>
            <li><strong>Letters:</strong> private letters you write to your future self</li>
            <li><strong>Waitlist data:</strong> email address, optional beta interest and marketing consent choice, signup time, participant status, and campaign tags (such as utm_source) or referring site when you arrive from a shared link, when you join the First Draft waitlist</li>
            <li><strong>Beta invitations:</strong> invite codes and whether they were accepted, so private beta places can be managed and revoked</li>
            <li><strong>Usage data:</strong> page visits from Vercel Analytics, without your account details, plus events we record ourselves, such as that a check-in or goal was completed. When you’re signed in, those events are stored with your account ID. They never include what you wrote, your letters, or your mood and wheel scores.</li>
          </ul>
        </PolicySection>

        <PolicySection title="3. Why we collect it and our lawful basis">
          <ul>
            <li><strong>Account data:</strong> contract (to provide the service)</li>
            <li><strong>Wellbeing details and wheel scores:</strong> explicit consent (Article 9(2)(a) UK GDPR), which we ask for before storing them</li>
            <li><strong>Check-ins, goals and letters:</strong> contract (to provide the service)</li>
            <li><strong>Waitlist and occasional news:</strong> consent, given when you join or tick the box</li>
            <li><strong>Usage analytics:</strong> legitimate interests (app improvement)</li>
          </ul>
        </PolicySection>

        <PolicySection title="4. How long we keep it">
          We keep your data while your account is active. Deleting your
          account from the You page deletes the account records Ever in Draft controls
          at that time. Provider backups, where they exist, are handled
          under the provider retention schedule. Two things are kept
          separately and are not removed with your account: the record that
          your invite was used, and your waitlist entry if you joined it.
          Email us and we will delete those too. We do not sell or share
          your moods, goals, check-ins or letters.
        </PolicySection>

        <PolicySection title="5. Who we share it with">
          Firebase (Google) provides authentication and database storage.
          Vercel hosts the app and provides aggregate Vercel Analytics.
          Buttondown manages our First Draft waitlist and email
          list, so waitlist email addresses are stored with them to send
          waitlist updates and, only if you tick the box, occasional news.
          The Library shows pictures from YouTube and Open Library, and plays
          videos through YouTube, so opening it lets those services see your
          IP address.
          We never sell your data.<br/>
          <a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer">Google's privacy policy</a>
        </PolicySection>

        <PolicySection title="6. Your rights under UK GDPR">
          <ul>
            <li><strong>Access:</strong> request a copy of your data (choose “Download a copy of everything” on the You page)</li>
            <li><strong>Deletion:</strong> delete your account and what’s stored in it (You page, “Delete my account”), and email us about your invite or waitlist record</li>
            <li><strong>Correction:</strong> update your profile at any time</li>
            <li><strong>Portability:</strong> download your data as JSON (You page, “Download a copy of everything”)</li>
            <li><strong>Withdraw consent:</strong> turn off “Store wellness details” on the You page, clear anything already saved, or delete your account, at any time</li>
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
          by authentication and database rules that keep your goals, check-ins,
          wheel, letters and settings readable only by you. The founders can see
          account records (such as your name, email, and whether you finished
          joining) and usage events, to run the beta. Data is encrypted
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
