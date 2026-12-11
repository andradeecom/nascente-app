// @ts-nocheck — Deno edge function; type-checked by Deno at deploy, not the app's tsserver.
import * as React from 'npm:react@19.2.8';
import { Body, Container, Hr, Html, Link, Preview, Text } from 'npm:@react-email/components@1.0.12';

const BRAND = {
  primary: '#4A6C4F',
  background: '#F5F0E6',
  surface: '#FFFFFF',
  textPrimary: '#1A1A1A',
  textSecondary: '#6B6B6B',
  textTertiary: '#9E9E9E',
  border: '#E6E0D4',
};

const styles = {
  body: {
    backgroundColor: BRAND.background,
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Helvetica, Arial, sans-serif",
    margin: 0,
    padding: '32px 12px',
  },
  container: {
    backgroundColor: BRAND.surface,
    borderRadius: '14px',
    border: `1px solid ${BRAND.border}`,
    margin: '0 auto',
    maxWidth: '520px',
    padding: '40px 36px',
  },
  brand: {
    color: BRAND.primary,
    fontSize: '20px',
    fontWeight: 700,
    letterSpacing: '0.4px',
    margin: '0 0 28px',
    textAlign: 'center',
  },
  paragraph: { color: BRAND.textPrimary, fontSize: '16px', lineHeight: '25px', margin: '0 0 14px' },
  question: { color: BRAND.textPrimary, fontSize: '16px', lineHeight: '25px', margin: '0 0 2px', fontWeight: 700 },
  hint: { color: BRAND.textSecondary, fontSize: '15px', lineHeight: '23px', margin: '0 0 16px' },
  hr: { borderColor: BRAND.border, margin: '30px 0 18px' },
  footer: { color: BRAND.textTertiary, fontSize: '13px', lineHeight: '19px', margin: '0 0 5px' },
  footerLink: { color: BRAND.textTertiary, textDecoration: 'underline' },
};

export function ResearchEmail({ greeting, intro, questions, outro, signOff, author, brand, footerNote, unsubscribeLabel, unsubscribeUrl }) {
  return (
    <Html>
      <Preview>{intro[0]}</Preview>
      <Body style={styles.body}>
        <Container style={styles.container}>
          <Text style={styles.brand}>{brand}</Text>
          <Text style={styles.paragraph}>{greeting}</Text>
          {intro.map((p, i) => (
            <Text key={i} style={styles.paragraph}>
              {p}
            </Text>
          ))}
          {questions.map((q, i) => (
            <React.Fragment key={i}>
              <Text style={styles.question}>
                {i + 1}. {q.title}
              </Text>
              <Text style={styles.hint}>{q.hint}</Text>
            </React.Fragment>
          ))}
          {outro.map((p, i) => (
            <Text key={i} style={styles.paragraph}>
              {p}
            </Text>
          ))}
          <Text style={styles.paragraph}>
            {signOff}
            <br />
            {author}
            <br />
            {brand}
          </Text>
          <Hr style={styles.hr} />
          <Text style={styles.footer}>{footerNote}</Text>
          <Text style={styles.footer}>
            <Link href={unsubscribeUrl} style={styles.footerLink}>
              {unsubscribeLabel}
            </Link>
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

export default ResearchEmail;
