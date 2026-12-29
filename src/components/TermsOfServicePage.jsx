import { Link } from 'react-router-dom';

export default function TermsOfServicePage() {
  return (
    <div>
      <div className="doc">
        <Link to="/">
          Back to Ever in Draft
        </Link>
        <h1>Terms of Service</h1>
        <p className="soft">Last updated June 2026</p>
        <div className="doc-short">
          <strong>The short version</strong>
            Ever in Draft is not a medical device. Your content belongs to you. 
            Don't use it for illegal things. We aren't liable for indirect losses.
          </div>

        <PolicySection title="1. Acceptance & Minimum Age">
          <p>
            By using Ever in Draft, you agree to these terms.
          </p>
          <div><strong>Minimum age requirements:</strong></div>
          <ul>
            <li><strong>United Kingdom:</strong> 16 years or older</li>
            <li><strong>Kenya:</strong> 18 years or older (or with parental consent)</li>
            <li><strong>United States:</strong> 13 years or older (users under 13 are strictly prohibited under US federal law)</li>
            <li><strong>All other countries:</strong> 16 years or older</li>
          </ul>
          <p>
            If you do not meet the minimum age requirement for your country, you may not use Ever in Draft.
          </p>
        </PolicySection>

        <PolicySection title="2. What Ever in Draft is">
          Ever in Draft is a personal productivity and wellness app.
          It is not a medical or mental health service.
          It is not a substitute for professional medical advice.
        </PolicySection>

        <PolicySection title="3. Your account">
          You are responsible for keeping your login credentials secure.
          You may only create one account per person.
          You must provide accurate information during signup.
        </PolicySection>

        <PolicySection title="4. Your content">
          You own everything you create in Ever in Draft (goals, letters, notes).
          We do not claim any ownership over your personal content.
          We use your content only to provide the service to you.
        </PolicySection>

        <PolicySection title="5. Acceptable use">
          You may not use Ever in Draft to store illegal content.
          You may not attempt to access other users' accounts or data.
          You may not use Ever in Draft for any commercial purpose without permission.
        </PolicySection>

        <PolicySection title="6. Our service">
          We provide Ever in Draft on an "as is" basis.
          We aim for 99% uptime but cannot guarantee uninterrupted service.
          We may update or change features with notice where possible.
        </PolicySection>

        <PolicySection title="7. Liability limitation">
          Ever in Draft is not liable for any indirect or consequential losses.
          Our total liability is limited to the amount you paid us in the
          last 12 months (or £0 if you're on the free tier).
        </PolicySection>

        <PolicySection title="8. Mental health disclaimer">
          Ever in Draft is a wellness and goal tracking tool, not a medical device.
          If you are experiencing a mental health crisis, please contact:<br/><br/>
          <ul>
            <li><strong>Samaritans:</strong> 116 123 (free, 24/7)</li>
            <li><strong>Crisis text line:</strong> Text SHOUT to 85258</li>
            <li><strong>NHS urgent mental health:</strong> 111</li>
          </ul><br/>
          Ever in Draft is not a substitute for professional support.
        </PolicySection>

        <PolicySection title="9. Termination">
          You may delete your account at any time.
          We may suspend accounts that violate these terms.
          On deletion, your data is removed within 30 days.
        </PolicySection>

        <PolicySection title="10. Governing law">
          <p>
            These Terms are primarily governed by the laws of England and Wales.
          </p>
          <div><strong>Additionally:</strong></div>
          <ul>
            <li>Users in Kenya are subject to the Kenya Data Protection Act 2019 and may raise data protection complaints with the ODPC at odpc.go.ke</li>
            <li>Users in California, USA have additional rights under the California Consumer Privacy Act (CCPA/CPRA) as described in our Privacy Policy</li>
            <li>Users under 13 in the United States may not use Ever in Draft under any circumstances (COPPA compliance)</li>
            <li>Users under 18 in Kenya require parental or guardian consent</li>
          </ul>
          <p>
            For any legal disputes, the courts of England and Wales have primary jurisdiction, without prejudice to mandatory local consumer protection rights in your country.
          </p>
        </PolicySection>

        <PolicySection title="11. Contact">
          everindraft@gmail.com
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
